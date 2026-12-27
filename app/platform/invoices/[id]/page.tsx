import { randomUUID } from "node:crypto";

import type { Metadata } from "next";
import { cache } from "react";

import { PlatformInvoicePage } from "@/components/platform/invoice";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { cancel, paid } from "../../billing/actions";

// Asked for once by the page and its title.
const invoiceOf = cache((id: string) =>
  answer(api().GET("/platform/invoices/{id}", { params: { path: { id } } })),
);

type Props = PageProps<"/platform/invoices/[id]">;

// A browser names the PDF after it.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { data } = await invoiceOf((await params).id);
  return { title: `Invoice ${data?.invoice.number ?? ""}`.trim() };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const [invoice, me] = await Promise.all([invoiceOf(id), getMe()]);
  if (invoice.refusal) return refused(invoice.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <PlatformInvoicePage
      invoice={invoice.data}
      paid={paid.bind(null, id)}
      cancel={cancel.bind(null, id)}
      once={randomUUID()}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/platform"
    />
  );
}
