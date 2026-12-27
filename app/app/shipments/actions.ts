"use server";

import { refresh } from "next/cache";

import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { editSentBack, ifUnchanged } from "@/lib/api/edit";
import { getMe } from "@/lib/api/me";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { bookingBody, bookingFields, bookingValues } from "@/lib/booking";
import { sentBack, typed, type FormState } from "@/lib/form";
import { leave } from "@/lib/leave";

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
  return refusal ? sentBack(refusal, form) : leave(`/app/shipments/${data.id}`);
}

export async function edit(id: string, _: FormState, form: FormData): Promise<FormState> {
  const timeZone = await clock();
  const path = { ref: id };
  const { refusal } = await answer(
    api().PATCH("/shipments/{ref}", {
      params: { path, ...ifUnchanged(form) },
      body: bookingBody(bookingFields(form), timeZone),
    }),
  );
  if (!refusal) return leave(`/app/shipments/${id}`);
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
