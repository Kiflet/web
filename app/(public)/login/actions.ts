"use server";

import type { SignInState } from "@/components/account/sign-in";
import { answerWithCookies } from "@/lib/api/cookies";
import { api } from "@/lib/api/server";
import { firstPage } from "@/lib/api/session";
import { secret, sentBack, typed } from "@/lib/form";
import { leave } from "@/lib/leave";
import { safeNext } from "@/lib/path";

export async function signIn(_: SignInState, form: FormData): Promise<SignInState> {
  const { data, refusal } = await answerWithCookies(
    api().POST("/session", {
      body: {
        identifier: typed(form, "identifier"),
        password: secret(form, "password"),
        remember: form.has("remember"),
      },
    }),
  );
  if (refusal)
    return { ...sentBack(refusal, form), driver: refusal.code === "wrong_app" };
  return leave(firstPage(data, safeNext(form.get("next"))));
}
