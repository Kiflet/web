"use server";

import type { Schema } from "@kiflet/api";

import type { PersonState } from "@/components/people/ask-first";
import { answer, type Refusal } from "@/lib/api/answer";
import { done } from "@/lib/api/done";
import { api } from "@/lib/api/server";
import type { FormState } from "@/lib/form";

// A change either has an invoice to pay first, or says when it comes.
const changed = (
  data: Schema<"BillingChange"> | undefined,
  refusal: Refusal | undefined,
  form: FormData,
) =>
  done(
    refusal,
    form,
    data?.invoice
      ? `Pay invoice ${data.invoice.number} to start it.`
      : (data?.message ?? "It is saved."),
    data?.invoice ? `/app/billing/invoices/${data.invoice.id}` : undefined,
  );

export async function choose(
  plan: string,
  cycle: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/billing/plan", { body: { plan, cycle } }),
  );
  return changed(data, refusal, form);
}

export async function stop(_: PersonState, form: FormData): Promise<PersonState> {
  const { data, refusal } = await answer(api().POST("/billing/cancel"));
  return changed(data, refusal, form);
}

export async function resume(_: FormState, form: FormData): Promise<FormState> {
  const { data, refusal } = await answer(api().POST("/billing/resume"));
  return changed(data, refusal, form);
}

// Starts a payment, and sends the browser to the provider's own page. `attempt`
// keeps a button that is pressed twice from starting two.
export async function pay(
  id: string,
  attempt: string,
  provider: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { data, refusal } = await answer(
    api().POST("/invoices/{id}/pay", {
      params: { path: { id }, header: { "Idempotency-Key": `${attempt}-${provider}` } },
      body: { provider },
    }),
  );
  if (refusal) return done(refusal, form, "");
  return { go: data.checkout_url };
}
