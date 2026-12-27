import { randomUUID } from "node:crypto";

import type { Metadata } from "next";
import { cache } from "react";

import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { resendEmailLink } from "../../../actions";
import { pay } from "../../actions";
import { LiveInvoice } from "../../live";

// Asked for once by the page and its title.
const invoiceOf = cache((id: string) =>
  answer(api().GET("/invoices/{id}", { params: { path: { id } } })),
);

type Props = PageProps<"/app/billing/invoices/[id]">;

// A browser names the PDF after it.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { data } = await invoiceOf((await params).id);
  return { title: `Invoice ${data?.number ?? ""}`.trim() };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const [invoice, me] = await Promise.all([invoiceOf(id), getMe()]);
  if (invoice.refusal) return refused(invoice.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <LiveInvoice
      invoice={invoice.data}
      asOf={new Date().getTime()}
      pay={pay}
      once={randomUUID()}
      resend={resendEmailLink}
      timeZone={me.data.time_zone}
    />
  );
}
