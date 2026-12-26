"use server";

import { answer } from "@/lib/api/answer";
import { typedTwice } from "@/lib/api/password";
import { done } from "@/lib/api/done";
import { api } from "@/lib/api/server";
import { secret, type FormState } from "@/lib/form";
import { leave } from "@/lib/leave";

export async function changePassword(
  given: boolean,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const different = typedTwice(form);
  if (different) return different;
  const { refusal } = await answer(
    api().POST("/me/password", {
      body: {
        current_password: given ? undefined : secret(form, "current_password"),
        new_password: secret(form, "new_password"),
      },
    }),
  );
  if (given && !refusal) return leave("/app");
  return done(
    refusal,
    form,
    "Your password is changed, and every other browser signed out.",
  );
}
