"use server";

import { refresh } from "next/cache";

import type { operations, Schema } from "@kiflet/api";
import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { editSentBack, ifUnchanged } from "@/lib/api/edit";
import { getMe } from "@/lib/api/me";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { bookingBody, bookingFields, bookingValues } from "@/lib/booking";
import { kept, sentBack, typed, type FormState } from "@/lib/form";
import { santim } from "@/lib/format/numbers";

const shipments = (n: number) => `${n} ${n === 1 ? "shipment" : "shipments"}`;

// The clock the form's times are on.
const clock = async () => (await getMe()).data?.time_zone ?? "Africa/Addis_Ababa";

export async function book(_: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/shipments", {
      params: once(form),
      body: {
        ...bookingBody(bookingFields(form), await clock()),
        driver_id: typed(form, "driver_id") || undefined,
        vehicle_id: typed(form, "vehicle_id") || undefined,
      },
    }),
  );
  return done(
    refusal,
    form,
    `${data?.tracking_number} is booked.`,
    `/app/shipments/${data?.id}`,
  );
}

export async function edit(id: string, _: FormState, form: FormData): Promise<FormState> {
  const timeZone = await clock();
  const path = { ref: id };
  const { data, refusal } = await answer(
    api().PATCH("/shipments/{ref}", {
      params: { path, ...ifUnchanged(form) },
      body: bookingBody(bookingFields(form), timeZone),
    }),
  );
  if (!refusal)
    return done(
      undefined,
      form,
      `${data.tracking_number} is changed.`,
      `/app/shipments/${id}`,
    );
  if (refusal.code !== "version_mismatch") return sentBack(refusal, form);
  // The shipment that comes with it doesn't say what the office gave and what was
  // worked out, like its due time.
  const now = await answer(api().GET("/shipments/{ref}/overview", { params: { path } }));
  if (now.refusal) return sentBack(refusal, form);
  return editSentBack(
    { ...refusal, current: now.data, version: now.version },
    form,
    (current: typeof now.data) => bookingValues(current, timeZone),
  );
}

export async function assignMany(_: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/shipments/assign", {
      body: {
        shipment_ids: form.getAll("shipment").map(String),
        driver_id: typed(form, "driver_id"),
        vehicle_id: typed(form, "vehicle_id") || undefined,
      },
    }),
  );
  if (refusal) return sentBack(refusal, form);
  refresh();
  const refused = data.shipments.filter(({ error }) => error);
  if (refused.length === 0) return { said: `${shipments(data.assigned)} assigned.` };
  const why = refused.map(
    ({ tracking_number, error }) => `${tracking_number}: ${error?.message}`,
  );
  return {
    problem: `${data.assigned} of ${data.shipments.length} assigned. ${why.join(" ")}`,
  };
}

type Moving = operations["cancelShipment"]["requestBody"]["content"]["application/json"];

export async function assign(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(
    api().POST("/shipments/{ref}/assign", {
      params: { path: { ref: id }, ...ifUnchanged(form) },
      body: {
        driver_id: typed(form, "driver_id"),
        vehicle_id: typed(form, "vehicle_id") || undefined,
      },
    }),
  );
  if (refusal?.code !== "version_mismatch") return done(refusal, form, "It is assigned.");
  // Someone else changed it since they were asked: the page now shows how, and
  // sending it again goes over that.
  refresh();
  return { ...sentBack(refusal, form), version: refusal.version };
}

export async function unassign(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(
    api().POST("/shipments/{ref}/assign", {
      params: { path: { ref: id } },
      body: { driver_id: null },
    }),
  );
  return done(refusal, form, "It waits for a driver again.");
}

export async function move(
  id: string,
  status: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/shipments/{ref}/status", {
      params: { path: { ref: id } },
      body: {
        status,
        reason: typed(form, "reason") || undefined,
        note: typed(form, "note") || undefined,
      },
    }),
  );
  return done(refusal, form, `Its status is now “${data?.status.label}”.`);
}

export async function cancel(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(
    api().POST("/shipments/{ref}/cancel", {
      params: { path: { ref: id } },
      body: {
        reason: typed(form, "reason") as Moving["reason"],
        note: typed(form, "note") || undefined,
      },
    }),
  );
  return done(refusal, form, "It is cancelled.");
}

export async function reopen(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/shipments/{ref}/reopen", { params: { path: { ref: id } } }),
  );
  return done(
    refusal,
    form,
    data?.driver_id ? "It is with its driver again." : "It waits for a driver again.",
  );
}

export async function review(
  id: string,
  pod: string,
  decision: "accept" | "dismiss",
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const params = { path: { ref: id, pod } };
  const { refusal } =
    decision === "accept"
      ? await answer(api().POST("/shipments/{ref}/pods/{pod}/accept", { params }))
      : await answer(api().POST("/shipments/{ref}/pods/{pod}/dismiss", { params }));
  return done(
    refusal,
    form,
    decision === "accept"
      ? "The delivery is accepted."
      : "It is dismissed. The shipment stays as it was.",
  );
}

export async function write(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const to = typed(form, "to") as Schema<"NewNote">["to"];
  const { data, refusal } = await answer(
    api().POST("/shipments/{ref}/notes", {
      params: { path: { ref: id }, ...once(form) },
      body: { text: typed(form, "text"), to, sms: typed(form, "sms") === "1" },
    }),
  );
  const sent = data?.texted ? "It is sent, by SMS too." : "It is sent.";
  return done(refusal, form, to === "driver" ? sent : "The note is saved.");
}

export async function removeDocument(
  id: string,
  document: string,
  name: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(
    api().DELETE("/shipments/{ref}/documents/{document}", {
      params: { path: { ref: id, document } },
    }),
  );
  return done(refusal, form, `${name} is removed.`);
}

export async function addCharge(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const amount = santim(typed(form, "amount"));
  if (amount === undefined)
    return {
      fields: { amount: "Write it in birr, like 1,250.50." },
      typed: kept(form),
    };
  const { refusal } = await answer(
    api().POST("/shipments/{ref}/charges", {
      params: { path: { ref: id }, ...once(form) },
      body: { description: typed(form, "description"), amount_santim: amount },
    }),
  );
  // The API calls the amount by the unit it takes.
  if (refusal?.fields.amount_santim) refusal.fields.amount = refusal.fields.amount_santim;
  delete refusal?.fields.amount_santim;
  return done(refusal, form, "The charge is added.");
}

export async function removeCharge(
  id: string,
  charge: string,
  description: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(
    api().DELETE("/shipments/{ref}/charges/{charge}", {
      params: { path: { ref: id, charge } },
    }),
  );
  return done(refusal, form, `${description} is removed.`);
}

export async function saveView(_: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/views", {
      body: { name: typed(form, "name"), query: typed(form, "query") },
    }),
  );
  return done(refusal, form, `The view ${data?.name} is saved.`);
}

export async function removeView(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(
    api().DELETE("/views/{id}", { params: { path: { id } } }),
  );
  return done(refusal, form, "The view is removed.");
}
