"use client";

import type { ComponentProps } from "react";

import { BillingPage } from "@/components/billing/billing-page";
import { InvoicePage, type Pay } from "@/components/billing/invoice";
import { PaymentPage } from "@/components/billing/payment";
import { useLive } from "@/lib/live/use-live";

type Live<Page extends (props: never) => unknown> = Omit<
  Parameters<Page>[0],
  "now" | "base"
> & { asOf: number };

export function LiveBilling({ billing, asOf, ...props }: Live<typeof BillingPage>) {
  const { data, now } = useLive(["billing"], (api) => api.GET("/billing"), billing, asOf);
  return <BillingPage {...props} billing={data} now={now} base="/app" />;
}

export function LiveInvoice({
  invoice,
  asOf,
  pay,
  once,
  ...props
}: Omit<Live<typeof InvoicePage>, "pay"> & {
  pay: (id: string, attempt: string, ...args: Parameters<Pay>) => ReturnType<Pay>;
  once: string;
}) {
  const { id } = invoice;
  const { data, now } = useLive(
    ["invoice", id],
    (api) => api.GET("/invoices/{id}", { params: { path: { id } } }),
    invoice,
    asOf,
  );
  // Once a payment has failed or been left, the next is another one.
  const attempt = `${once}-${data.payments.length}`;
  return (
    <InvoicePage
      {...props}
      invoice={data}
      pay={pay.bind(null, id, attempt)}
      now={now}
      base="/app"
    />
  );
}

export function LivePayment({
  payment,
  asOf,
}: Pick<ComponentProps<typeof PaymentPage>, "payment"> & { asOf: number }) {
  const { id } = payment;
  const { data } = useLive(
    ["payment", id],
    (api) => api.GET("/payments/{id}", { params: { path: { id } } }),
    payment,
    asOf,
    // Each time, the provider may be asked too.
    { every: ({ status }) => status.code === "pending" && 5000 },
  );
  return <PaymentPage payment={data} base="/app" />;
}
