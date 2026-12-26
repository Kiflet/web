"use server";

import { redirect } from "next/navigation";

import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { sentBack, typed, type FormState } from "@/lib/form";

export async function ask(_: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/tickets", {
      params: once(form),
      body: { subject: typed(form, "subject"), body: typed(form, "body") },
    }),
  );
  if (refusal) return sentBack(refusal, form);
  redirect(`/app/help/${data.id}`);
}

export async function reply(id: string, _: FormState, form: FormData) {
  const { refusal } = await answer(
    api().POST("/tickets/{id}/reply", {
      params: { path: { id }, ...once(form) },
      body: { body: typed(form, "body") },
    }),
  );
  return done(refusal, form, "Your reply is sent.");
}

export async function close(id: string, _: FormState, form: FormData) {
  const { refusal } = await answer(
    api().POST("/tickets/{id}/close", { params: { path: { id } } }),
  );
  return done(refusal, form, "The question is closed.");
}
