"use server";

import type { Schema } from "@kiflet/api";

import type { PersonState } from "@/components/people/ask-first";
import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { editSentBack, ifUnchanged } from "@/lib/api/edit";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { kept, sentBack, typed } from "@/lib/form";

const details = (form: FormData) => ({
  full_name: typed(form, "full_name"),
  phone: typed(form, "phone"),
  email: typed(form, "email"),
});

export async function invite(_: PersonState, form: FormData): Promise<PersonState> {
  const { data, refusal } = await answer(
    api().POST("/team", {
      params: once(form),
      body: { ...details(form), role: typed(form, "role") },
    }),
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
    api().PATCH("/team/{id}", {
      params: { path: { id }, ...ifUnchanged(form) },
      // Someone whose role isn't theirs to change has no field for it.
      body: { ...details(form), role: typed(form, "role") || undefined },
    }),
  );
  if (refusal)
    return editSentBack<Schema<"TeamMember">>(refusal, form, (now) => ({
      full_name: now.name,
      phone: now.phone ?? "",
      email: now.email ?? "",
      role: now.role.code,
    }));
  return done(undefined, form, `${data.name}’s details are saved.`, "/app/team");
}

// The page isn't drawn again: it would take the password from the screen.
export async function reset(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { data, refusal } = await answer(
    api().POST("/team/{id}/reset", { params: { path: { id } } }),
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
    api().POST("/team/{id}/active", { params: { path: { id } }, body: { active } }),
  );
  return done(
    refusal,
    form,
    active ? `${data?.name} can sign in again.` : `${data?.name} can’t sign in any more.`,
  );
}

export async function anonymise(id: string, _: PersonState, form: FormData) {
  const { refusal } = await answer(
    api().POST("/team/{id}/anonymise", { params: { path: { id } } }),
  );
  return done(refusal, form, "Their details are removed.");
}
