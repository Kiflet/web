"use server";

import type { PasswordState } from "@/components/account/change-password";
import { answer } from "@/lib/api/answer";
import { typedTwice } from "@/lib/api/password";
import { api } from "@/lib/api/server";
import { secret, sentBack } from "@/lib/form";
import { leave } from "@/lib/leave";

export async function changePassword(
  given: boolean,
  _: PasswordState,
  form: FormData,
): Promise<PasswordState> {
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
  if (refusal) return sentBack(refusal, form);
  return given ? leave("/app") : { saved: true };
}
