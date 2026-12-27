"use server";

import { refresh } from "next/cache";

import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { api } from "@/lib/api/server";
import { sentBack, typed, type FormState } from "@/lib/form";

const shipments = (n: number) => `${n} ${n === 1 ? "shipment" : "shipments"}`;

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
