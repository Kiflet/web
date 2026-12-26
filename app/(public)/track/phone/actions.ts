"use server";

import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import type { PhoneStep } from "@/components/public/phone-form";
import { answer } from "@/lib/api/answer";
import { passCookies } from "@/lib/api/cookies";
import { api } from "@/lib/api/server";
import { typed } from "@/lib/form";

// Asks for a code, then sends it. The right one comes back with the cookie that
// opens /track/mine.
export async function findShipments(_: PhoneStep, form: FormData): Promise<PhoneStep> {
  const [lang, t] = await Promise.all([getLocale(), getTranslations("error")]);
  const params = { query: { lang } };
  const phone = typed(form, "phone");

  if (!form.has("code")) {
    const { data, refusal } = await answer(
      api().POST("/track/phone", { params, body: { phone } }),
    );
    if (data) return { sentTo: data.phone };
    const error = refusal.fields.phone;
    return {
      phone,
      error,
      problem: error ? undefined : refusal.message || t("internalDetail"),
    };
  }

  const code = typed(form, "code");
  let answered: Response | undefined;
  const { refusal } = await answer(
    api()
      .POST("/track/phone/verify", { params, body: { phone, code } })
      .then((result) => {
        answered = result.response;
        return result;
      }),
  );
  if (refusal || !answered) {
    const error = refusal?.fields.code;
    return {
      sentTo: phone,
      error,
      problem: error ? undefined : refusal?.message || t("internalDetail"),
    };
  }
  await passCookies(answered);
  redirect("/track/mine");
}
