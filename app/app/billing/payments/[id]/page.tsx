import type { Metadata } from "next";

import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { LivePayment } from "../../live";

export const metadata: Metadata = { title: "Your payment" };

export default async function Page({ params }: PageProps<"/app/billing/payments/[id]">) {
  const { id } = await params;
  const { data, refusal } = await answer(
    api().GET("/payments/{id}", { params: { path: { id } } }),
  );
  if (refusal) return refused(refusal);
  return <LivePayment payment={data} asOf={new Date().getTime()} />;
}
