"use server";

import type { Schema } from "@kiflet/api";

import type { PersonState } from "@/components/people/ask-first";
import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { editSentBack, ifUnchanged } from "@/lib/api/edit";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { kept, sentBack, typed, type FormState } from "@/lib/form";

const details = (form: FormData) => ({
  full_name: typed(form, "full_name"),
  phone: typed(form, "phone"),
  vehicle_id: typed(form, "vehicle_id") || null,
  licence_expires_on: typed(form, "licence_expires_on") || null,
});

export async function add(_: PersonState, form: FormData): Promise<PersonState> {
  const { data, refusal } = await answer(
    api().POST("/drivers", { params: once(form), body: details(form) }),
  );
  if (refusal) return sentBack(refusal, form);
  return { typed: kept(form), credential: data.credential };
}

export async function save(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { data, refusal } = await answer(
    api().PATCH("/drivers/{id}", {
      params: { path: { id }, ...ifUnchanged(form) },
      body: details(form),
    }),
  );
  if (refusal)
    return editSentBack<Schema<"DriverDetail">>(refusal, form, (now) => ({
      full_name: now.name,
      phone: now.phone ?? "",
      vehicle_id: now.vehicle?.id ?? "",
      licence_expires_on: now.licence?.until ?? "",
    }));
  return done(undefined, form, `${data.name}’s details are saved.`, `/app/drivers/${id}`);
}

// The page isn't drawn again: it would take the PIN from the screen.
export async function reset(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { data, refusal } = await answer(
    api().POST("/drivers/{id}/reset", { params: { path: { id } } }),
  );
  return refusal ? sentBack(refusal, form) : { credential: data };
}

export async function setActive(
  id: string,
  active: boolean,
  _: PersonState,
  form: FormData,
) {
  const { data, refusal } = await answer(
    api().POST("/drivers/{id}/active", { params: { path: { id } }, body: { active } }),
  );
  return done(
    refusal,
    form,
    active ? `${data?.name} can sign in again.` : `${data?.name} can’t sign in any more.`,
  );
}

export async function anonymise(id: string, _: PersonState, form: FormData) {
  const { refusal } = await answer(
    api().POST("/drivers/{id}/anonymise", { params: { path: { id } } }),
  );
  return done(refusal, form, "Their details are removed.");
}

export async function remind(id: string, _: PersonState, form: FormData) {
  const { refusal } = await answer(
    api().POST("/drivers/{id}/licence-reminder", { params: { path: { id } } }),
  );
  return done(refusal, form, "The reminder is on its way.");
}

export async function message(_: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/broadcasts", {
      params: once(form),
      body: { body: typed(form, "body") },
    }),
  );
  const { drivers = 0, by_sms = 0 } = data ?? {};
  const texted = by_sms > 0 ? `, ${by_sms} by SMS too` : "";
  return done(
    refusal,
    form,
    `Sent to ${drivers} ${drivers === 1 ? "driver" : "drivers"}${texted}.`,
  );
}
