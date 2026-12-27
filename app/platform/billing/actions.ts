"use server";

import type { PersonState } from "@/components/people/ask-first";
import { answer } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { once } from "@/lib/api/once";
import { api } from "@/lib/api/server";
import { typed } from "@/lib/form";

export async function refunded(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { refusal } = await answer(
    api().POST("/platform/payments/{id}/refunded", {
      // A payment is sent back once.
      params: { path: { id }, header: { "Idempotency-Key": `refunded-${id}` } },
      body: { reference: typed(form, "reference") },
    }),
  );
  return done(refusal, form, "The refund is recorded, and the company is told.");
}

export async function paid(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { data, refusal } = await answer(
    api().POST("/platform/invoices/{id}/paid", {
      params: { path: { id }, ...once(form) },
      body: {
        reference: typed(form, "reference"),
        note: typed(form, "note") || undefined,
      },
    }),
  );
  return done(
    refusal,
    form,
    `Invoice ${data?.invoice.number} is paid, and the company has its receipt.`,
  );
}

export async function cancel(
  id: string,
  _: PersonState,
  form: FormData,
): Promise<PersonState> {
  const { data, refusal } = await answer(
    api().POST("/platform/invoices/{id}/cancel", {
      params: { path: { id } },
      body: { reason: typed(form, "reason") || undefined },
    }),
  );
  return done(refusal, form, `Invoice ${data?.invoice.number} is cancelled.`);
}
