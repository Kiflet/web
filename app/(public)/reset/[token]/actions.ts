"use server";

import type { ResetState } from "@/components/account/new-password";
import { answerWithCookies } from "@/lib/api/cookies";
import { typedTwice } from "@/lib/api/password";
import { api } from "@/lib/api/server";
import { firstPage } from "@/lib/api/session";
import { secret, sentBack } from "@/lib/form";
import { leave } from "@/lib/leave";

export async function choosePassword(
  token: string,
  _: ResetState,
  form: FormData,
): Promise<ResetState> {
  const different = typedTwice(form);
  if (different) return different;
  const { data, refusal } = await answerWithCookies(
    api().POST("/password/reset/{token}", {
      params: { path: { token } },
      body: { new_password: secret(form, "new_password") },
    }),
  );
  if (refusal?.status === 404)
    return { problem: "This link has expired or has already been used.", gone: true };
  return refusal ? sentBack(refusal, form) : leave(firstPage(data));
}
