"use server";

import { redirect } from "next/navigation";

import { answerWithCookies } from "@/lib/api/cookies";
import { api } from "@/lib/api/server";
import { secret, sentBack, typed, type FormState } from "@/lib/form";

// Asks for the code that finishes it, on the next page.
export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const [plan, cycle] = typed(form, "plan").split(":");
  const { refusal } = await answerWithCookies(
    api().POST("/signup", {
      body: {
        company: typed(form, "company"),
        city: typed(form, "city"),
        full_name: typed(form, "full_name"),
        email: typed(form, "email"),
        phone: typed(form, "phone"),
        password: secret(form, "password"),
        plan,
        cycle,
      },
    }),
  );
  if (refusal) return sentBack(refusal, form);
  redirect("/signup/verify");
}
