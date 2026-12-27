import { randomUUID } from "node:crypto";

import type { Metadata } from "next";
import { cache } from "react";

import { CompanyPage } from "@/components/platform/company";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { extend, offer, remove, restore, suspend, withdraw } from "../actions";

// Asked for once by the page and its title.
const companyOf = cache((id: string) =>
  answer(api().GET("/platform/companies/{id}", { params: { path: { id } } })),
);

type Props = PageProps<"/platform/tenants/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { data } = await companyOf((await params).id);
  return { title: data?.name ?? "A company" };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const [company, me] = await Promise.all([companyOf(id), getMe()]);
  if (company.refusal) return refused(company.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <CompanyPage
      company={company.data}
      actions={{
        extend: extend.bind(null, id),
        offer: offer.bind(null, id),
        withdraw: withdraw.bind(null, id),
        suspend: suspend.bind(null, id),
        restore: restore.bind(null, id),
        remove: remove.bind(null, id),
      }}
      once={randomUUID()}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/platform"
    />
  );
}
