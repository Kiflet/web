"use server";

import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import type { Report } from "@/components/public/report-form";
import { answer, ApiError } from "@/lib/api/answer";
import { api } from "@/lib/api/server";
import { typed } from "@/lib/form";

// The same answer sent twice changes nothing, so neither needs a key of its own
// (docs/architecture.md, section 5).
const send = async (
  token: string,
  body: { answer: "received" | "problem"; note?: string },
) =>
  answer(
    api().POST("/confirm/{token}", {
      params: { path: { token }, query: { lang: await getLocale() } },
      body,
    }),
  );

export async function confirmDelivery(token: string) {
  const { refusal } = await send(token, { answer: "received" });
  // A link that has expired since says so on its own page.
  if (refusal && refusal.status !== 404) throw new ApiError(refusal);
  redirect(`/c/${token}`);
}

export async function reportProblem(
  token: string,
  _: Report,
  form: FormData,
): Promise<Report> {
  const note = typed(form, "note");
  const { refusal } = await send(token, { answer: "problem", note });
  if (!refusal || refusal.status === 404) redirect(`/c/${token}`);
  const t = await getTranslations("error");
  return {
    note,
    error: refusal.fields.note ?? (refusal.message || t("internalDetail")),
  };
}
