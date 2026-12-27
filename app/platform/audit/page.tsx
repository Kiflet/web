import type { Metadata } from "next";

import { PlatformAuditPage, type AuditFilters } from "@/components/platform/audit";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";

export const metadata: Metadata = { title: "Audit log" };

// The most companies the API lists at once.
const COMPANIES = 100;

export default async function Page({ searchParams }: PageProps<"/platform/audit">) {
  const asked = await searchParams;
  const text = (name: string) => {
    const value = asked[name];
    return (typeof value === "string" && value.trim()) || undefined;
  };
  const chosen: AuditFilters = {
    company: text("company"),
    action: text("action"),
    ip: text("ip"),
    from: text("from"),
    to: text("to"),
  };
  const after = text("after");
  const read = (query: AuditFilters & { after?: string }) =>
    answer(api().GET("/platform/audit", { params: { query } }));
  const [log, companies, me] = await Promise.all([
    read({ ...chosen, after }),
    answer(
      api().GET("/platform/companies", { params: { query: { per_page: COMPANIES } } }),
    ),
    getMe(),
  ]);
  if (me.refusal) return refused(me.refusal);
  if (companies.refusal) return refused(companies.refusal);

  // Something it can't look for: the form says what, over an empty log.
  const problem = log.refusal?.status === 400 ? log.refusal.fields : undefined;
  if (log.refusal && !problem) return refused(log.refusal);
  let shown = log.data;
  if (!shown) {
    const all = await read({});
    if (all.refusal) return refused(all.refusal);
    shown = { ...all.data, entries: [], next: null };
  }

  const names = companies.data.companies.map(({ id, name }) => ({ id, name }));
  // An older one than those, whose own page leads here.
  if (chosen.company && !names.some(({ id }) => id === chosen.company)) {
    const { data } = await answer(
      api().GET("/platform/companies/{id}", { params: { path: { id: chosen.company } } }),
    );
    if (data) names.push({ id: data.id, name: data.name });
  }
  return (
    <PlatformAuditPage
      log={shown}
      companies={names.toSorted((a, b) => a.name.localeCompare(b.name))}
      chosen={chosen}
      problem={problem}
      older={after !== undefined}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/platform"
    />
  );
}
