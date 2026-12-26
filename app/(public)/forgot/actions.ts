"use server";

import type { RecoverState } from "@/components/account/recover";
import { answer } from "@/lib/api/answer";
import { answerWithCookies } from "@/lib/api/cookies";
import { typedTwice } from "@/lib/api/password";
import { api } from "@/lib/api/server";
import { firstPage } from "@/lib/api/session";
import { secret, sentBack, typed } from "@/lib/form";
import { leave } from "@/lib/leave";

// Asks for a link or a code. The code comes back with the new password.
export async function recover(
  { sent }: RecoverState,
  form: FormData,
): Promise<RecoverState> {
  if (!form.has("code")) {
    const { data, refusal } = await answer(
      api().POST("/password/forgot", {
        body: { identifier: typed(form, "identifier") },
      }),
    );
    return refusal ? sentBack(refusal, form) : { sent: data };
  }
  const different = typedTwice(form);
  if (different) return { ...different, sent };
  const { data, refusal } = await answerWithCookies(
    api().POST("/password/reset-phone", {
      body: {
        phone: typed(form, "phone"),
        code: typed(form, "code"),
        new_password: secret(form, "new_password"),
      },
    }),
  );
  return refusal ? { ...sentBack(refusal, form), sent } : leave(firstPage(data));
}
