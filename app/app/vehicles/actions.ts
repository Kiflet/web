"use server";

import type { Schema } from "@kiflet/api";

import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { editSentBack, ifUnchanged } from "@/lib/api/edit";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { typed, type FormState } from "@/lib/form";

// An empty field is one that isn't recorded. The browser lets only a number
// through as the capacity.
function details(form: FormData) {
  const capacity = typed(form, "capacity_kg");
  return {
    plate: typed(form, "plate"),
    type: typed(form, "type") || null,
    capacity_kg: capacity ? Number(capacity) : null,
    insurance_expires_on: typed(form, "insurance_expires_on") || null,
    inspection_due_on: typed(form, "inspection_due_on") || null,
  };
}

export async function add(_: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/vehicles", { params: once(form), body: details(form) }),
  );
  return done(
    refusal,
    form,
    `${data?.plate} is added.`,
    data && `/app/vehicles/${data.id}`,
  );
}

export async function save(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(
    api().PATCH("/vehicles/{id}", {
      params: { path: { id }, ...ifUnchanged(form) },
      body: { ...details(form), in_service: form.has("in_service") },
    }),
  );
  if (refusal)
    return editSentBack<Schema<"VehicleDetail">>(refusal, form, (now) => ({
      plate: now.plate,
      type: now.type?.code ?? "",
      capacity_kg: `${now.capacity_kg ?? ""}`,
      insurance_expires_on: now.insurance?.until ?? "",
      inspection_due_on: now.inspection?.until ?? "",
    }));
  return done(undefined, form, `${data.plate} is saved.`, `/app/vehicles/${id}`);
}
