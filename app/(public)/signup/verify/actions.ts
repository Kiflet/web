"use server";

import { redirect } from "next/navigation";

import type { VerifyState } from "@/components/account/verify";
import { answer, type Refusal } from "@/lib/api/answer";
import { answerWithCookies } from "@/lib/api/cookies";
import { api } from "@/lib/api/server";
import { firstPage } from "@/lib/api/session";
import { sentBack, typed } from "@/lib/form";
import { leave } from "@/lib/leave";

function back(refusal: Refusal, form: FormData): VerifyState {
  if (refusal.status === 404) redirect("/signup?expired");
  return sentBack(refusal, form);
}

// Creates the company with the code, or asks for another code.
export async function verify(_: VerifyState, form: FormData): Promise<VerifyState> {
  if (form.has("resend")) {
    const { refusal } = await answer(api().POST("/signup/resend"));
    return refusal ? back(refusal, form) : { resent: true };
  }
  const { data, refusal } = await answerWithCookies(
    api().POST("/signup/verify", { body: { code: typed(form, "code") } }),
  );
  return refusal ? back(refusal, form) : leave(firstPage(data));
}
