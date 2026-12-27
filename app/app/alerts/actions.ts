"use server";

import type { Schema } from "@kiflet/api";

import type { PersonState } from "@/components/people/ask-first";
import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { editSentBack, ifUnchanged } from "@/lib/api/edit";
import { api } from "@/lib/api/server";
import { typed, type FormState } from "@/lib/form";

export async function resolve(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { refusal } = await answer(
    api().POST("/alerts/{id}/resolve", {
      params: { path: { id } },
      body: { note: typed(form, "note") || undefined },
    }),
  );
  return done(refusal, form, "The alert is resolved.");
}

const LIMITS = ["late_minutes", "offline_minutes", "stop_minutes", "route_km"] as const;

export async function saveRules(_: FormState, form: FormData): Promise<FormState> {
  const limit = (name: (typeof LIMITS)[number]) => Number(typed(form, name));
  const { refusal } = await answer(
    api().PUT("/alert-rules", {
      params: ifUnchanged(form),
      body: {
        problems_on: form.has("problems_on"),
        late_on: form.has("late_on"),
        late_minutes: limit("late_minutes"),
        offline_on: form.has("offline_on"),
        offline_minutes: limit("offline_minutes"),
        stop_on: form.has("stop_on"),
        stop_minutes: limit("stop_minutes"),
        route_on: form.has("route_on"),
        route_km: limit("route_km"),
      },
    }),
  );
  if (refusal)
    return editSentBack<Schema<"AlertRules">>(refusal, form, (now) =>
      Object.fromEntries(LIMITS.map((name) => [name, `${now[name]}`])),
    );
  return done(undefined, form, "It is saved.");
}

// Each person's two choices are fields named after them. One that can't be changed
// isn't sent, and stays.
export async function saveRecipients(_: FormState, form: FormData): Promise<FormState> {
  const people = new Map<string, Schema<"AlertRecipientChange">>();
  for (const [name, value] of form) {
    const [, by, id] = /^(emails|texts)-(.+)$/.exec(name) ?? [];
    if (!by || !id) continue;
    people.set(id, { ...people.get(id), id, [by]: value });
  }
  const { refusal } = await answer(
    api().PUT("/alert-recipients", { body: { people: [...people.values()] } }),
  );
  return done(refusal, form, "Who gets a copy is saved.", "/app/alerts");
}
