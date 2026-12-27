"use server";

import type { Schema } from "@kiflet/api";

import type { PersonState } from "@/components/people/ask-first";
import type { KeyState } from "@/components/settings/api-keys";
import type { SimulatedState } from "@/components/settings/sms-log";
import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { editSentBack, ifUnchanged } from "@/lib/api/edit";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { kept, sentBack, typed, type FormState } from "@/lib/form";
import { refresh } from "next/cache";

type Settings = Schema<"CompanySettings">;

// Each part of the settings sends its own; the rest stays.
async function change(
  form: FormData,
  body: Schema<"CompanySettingsChange">,
): Promise<FormState> {
  const { refusal } = await answer(
    api().PATCH("/settings", { params: ifUnchanged(form), body }),
  );
  if (refusal)
    return editSentBack<Settings>(refusal, form, (now) => ({
      name: now.name,
      tin: now.tin ?? "",
      contact_phone: now.contact_phone ?? "",
      contact_email: now.contact_email ?? "",
      region_city: now.region_city,
      customer_language: now.customer_language,
      max_active_per_driver: `${now.max_active_per_driver}`,
    }));
  return done(undefined, form, "It is saved.");
}

export async function saveCompany(_: FormState, form: FormData): Promise<FormState> {
  return change(form, {
    name: typed(form, "name"),
    tin: typed(form, "tin"),
    contact_phone: typed(form, "contact_phone"),
    contact_email: typed(form, "contact_email"),
    region_city: typed(form, "region_city"),
  });
}

export async function saveMessages(_: FormState, form: FormData): Promise<FormState> {
  return change(form, {
    customer_language: typed(form, "customer_language"),
    sms_on_created: form.has("sms_on_created"),
    sms_on_dispatched: form.has("sms_on_dispatched"),
    sms_on_delayed: form.has("sms_on_delayed"),
    sms_on_arrived: form.has("sms_on_arrived"),
    sms_on_delivered: form.has("sms_on_delivered"),
    sms_on_cancelled: form.has("sms_on_cancelled"),
    sms_driver_on_assign: form.has("sms_driver_on_assign"),
    alert_on_delivery: form.has("alert_on_delivery"),
    max_active_per_driver: Number(typed(form, "max_active_per_driver")),
  });
}

export async function makeKey(_: KeyState, form: FormData): Promise<KeyState> {
  const { data, refusal } = await answer(
    api().POST("/api-keys", { params: once(form), body: { name: typed(form, "name") } }),
  );
  if (refusal) return sentBack(refusal, form);
  refresh();
  return { made: data };
}

export async function revokeKey(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { refusal } = await answer(
    api().POST("/api-keys/{id}/revoke", { params: { path: { id } } }),
  );
  return done(refusal, form, "The key is revoked.");
}

// What comes of a driver's text, on a server where texts are simulated.
export async function simulate(
  _: SimulatedState,
  form: FormData,
): Promise<SimulatedState> {
  const { data, refusal } = await answer(
    api().POST("/sms/simulate", {
      body: { from: typed(form, "from"), body: typed(form, "body") },
    }),
  );
  if (refusal) return sentBack(refusal, form);
  refresh();
  return { came: data, typed: kept(form) };
}
