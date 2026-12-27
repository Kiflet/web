"use server";

import type { PersonState } from "@/components/people/ask-first";
import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { sentBack, typed, type FormState } from "@/lib/form";
import { santim } from "@/lib/format/numbers";

const its = (id: string) => ({ path: { id } });

export async function extend(id: string, _: FormState, form: FormData) {
  const days = Number(typed(form, "days"));
  const { refusal } = await answer(
    api().POST("/platform/companies/{id}/trial", {
      params: { ...its(id), ...once(form) },
      body: { days },
    }),
  );
  return done(refusal, form, `The trial has ${days} more days.`);
}

export async function offer(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { refusal } = await answer(
    api().PUT("/platform/companies/{id}/offer", {
      params: its(id),
      body: {
        // The API refuses what isn't an amount, in its own words.
        monthly_santim: santim(typed(form, "monthly_santim")) ?? 0,
        drivers: Number(typed(form, "drivers")),
        texts: Number(typed(form, "texts")),
      },
    }),
  );
  return done(refusal, form, "The terms are saved, and the company is told.");
}

export async function withdraw(id: string, _: FormState, form: FormData) {
  const { refusal } = await answer(
    api().DELETE("/platform/companies/{id}/offer", { params: its(id) }),
  );
  return done(refusal, form, "The offer is withdrawn.");
}

export async function suspend(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { data, refusal } = await answer(
    api().POST("/platform/companies/{id}/suspend", { params: its(id) }),
  );
  return done(refusal, form, `${data?.name} is suspended.`);
}

export async function restore(id: string, _: FormState, form: FormData) {
  const { data, refusal } = await answer(
    api().POST("/platform/companies/{id}/restore", { params: its(id) }),
  );
  return done(refusal, form, `${data?.name} is restored.`);
}

export async function remove(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const confirm = typed(form, "confirm");
  const { refusal } = await answer(
    api().POST("/platform/companies/{id}/delete", {
      params: its(id),
      body: { confirm },
    }),
  );
  if (refusal) return sentBack(refusal, form);
  return { said: `${confirm} is deleted.`, to: "/platform" };
}
