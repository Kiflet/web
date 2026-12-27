"use server";

import type { Schema } from "@kiflet/api";

import type { PersonState } from "@/components/people/ask-first";
import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { editSentBack, ifUnchanged } from "@/lib/api/edit";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { typed, type FormState } from "@/lib/form";

const PAGE = "/app/settings/webhooks";
const EVENT = /^event-(.+)$/;

// Each event is a checkbox named after it.
const details = (form: FormData) => ({
  url: typed(form, "url"),
  events: [...form.keys()].flatMap((name) => EVENT.exec(name)?.[1] ?? []),
});

export async function add(_: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/webhooks", { params: once(form), body: details(form) }),
  );
  return done(refusal, form, "The webhook is added.", data && `${PAGE}/${data.id}`);
}

export async function save(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { refusal } = await answer(
    api().PATCH("/webhooks/{id}", {
      params: { path: { id }, ...ifUnchanged(form) },
      body: details(form),
    }),
  );
  if (refusal)
    return editSentBack<Schema<"Webhook">>(refusal, form, (now) => ({ url: now.url }));
  return done(undefined, form, "The webhook is saved.");
}

const to = (id: string) => ({ params: { path: { id } } });

export async function test(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { refusal } = await answer(api().POST("/webhooks/{id}/test", to(id)));
  return done(refusal, form, "A test is on its way.");
}

export async function pause(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(api().POST("/webhooks/{id}/pause", to(id)));
  return done(refusal, form, "It is paused.");
}

export async function resume(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(api().POST("/webhooks/{id}/resume", to(id)));
  return done(refusal, form, "It is resumed. What waited is sent now.");
}

export async function secret(id: string): Promise<string | undefined> {
  const { data } = await answer(api().GET("/webhooks/{id}/secret", to(id)));
  return data?.secret;
}

export async function newSecret(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { refusal } = await answer(api().POST("/webhooks/{id}/secret", to(id)));
  return done(refusal, form, "It has a new secret.");
}

export async function remove(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { refusal } = await answer(api().DELETE("/webhooks/{id}", to(id)));
  return done(refusal, form, "The webhook is removed.", PAGE);
}

export async function resend(
  id: string,
  delivery: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(
    api().POST("/webhooks/{id}/deliveries/{delivery}/resend", {
      params: { path: { id, delivery } },
    }),
  );
  return done(refusal, form, "It is sent again.");
}
