"use server";

import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { api } from "@/lib/api/server";
import { typed, type FormState } from "@/lib/form";

export async function saveDetails(_: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(
    api().PATCH("/me", {
      body: {
        full_name: typed(form, "full_name"),
        email: typed(form, "email"),
        phone: typed(form, "phone"),
      },
    }),
  );
  const { email, email_confirmed } = data?.person ?? {};
  const confirm = email && !email_confirmed;
  return done(
    refusal,
    form,
    `Your details are saved.${confirm ? ` Open the link we sent to ${email} to confirm it.` : ""}`,
  );
}

export async function saveAlertEmails(_: FormState, form: FormData): Promise<FormState> {
  const codes = form.getAll("alert").map(String);
  const { refusal } = await answer(api().PUT("/me/alert-emails", { body: { codes } }));
  return done(refusal, form, "Your alert emails are saved.");
}

export async function signOut(id: string, _: FormState, form: FormData) {
  const { refusal } = await answer(
    api().POST("/me/sessions/{id}/revoke", { params: { path: { id } } }),
  );
  return done(refusal, form, "It is signed out.");
}

export async function signOutElsewhere(_: FormState, form: FormData) {
  const { refusal } = await answer(api().POST("/me/sessions/revoke-others"));
  return done(refusal, form, "Every other browser is signed out.");
}
