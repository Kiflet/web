import type { Metadata } from "next";

import { SupportPage } from "@/components/platform/support";
import { answer } from "@/lib/api/answer";
import { listed } from "@/lib/api/listed";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";

export const metadata: Metadata = { title: "Support" };

export default async function Page({ searchParams }: PageProps<"/platform/support">) {
  const asked = await searchParams;
  const { page } = listed(asked);
  // Without one, those that wait for an answer: here, all of them is a tab.
  const tab = typeof asked.tab === "string" ? asked.tab : undefined;
  const { data, refusal } = await answer(
    api().GET("/platform/tickets", { params: { query: { tab, page } } }),
  );
  if (refusal) return refused(refusal);
  return <SupportPage inbox={data} tab={tab} now={new Date()} base="/platform" />;
}
