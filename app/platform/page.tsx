import type { Metadata } from "next";

import { CompaniesPage } from "@/components/platform/companies";
import { answer } from "@/lib/api/answer";
import { listed } from "@/lib/api/listed";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";

export const metadata: Metadata = { title: "Companies" };

export default async function Page({ searchParams }: PageProps<"/platform">) {
  const { q, page } = listed(await searchParams);
  const [list, me] = await Promise.all([
    answer(api().GET("/platform/companies", { params: { query: { q, page } } })),
    getMe(),
  ]);
  if (list.refusal) return refused(list.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <CompaniesPage
      list={list.data}
      search={q}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/platform"
    />
  );
}
