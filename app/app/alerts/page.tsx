import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { alertQuery } from "@/lib/alerts";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { resolve, saveRules } from "./actions";
import { LiveAlerts } from "./live-alerts";

export const metadata: Metadata = { title: "Alerts" };

export default async function Page({ searchParams }: PageProps<"/app/alerts">) {
  const query = alertQuery(await searchParams);
  const [list, resolved, rules] = await Promise.all([
    answer(api().GET("/alerts", { params: { query } })),
    query.tab
      ? undefined
      : answer(
          api().GET("/alerts", { params: { query: { tab: "resolved", per_page: 5 } } }),
        ),
    answer(api().GET("/alert-rules")),
  ]);
  if (list.refusal) {
    // Typed by hand, or a kind there is no more.
    if (list.refusal.status === 400 && Object.values(query).some(Boolean))
      redirect("/app/alerts");
    return refused(list.refusal);
  }
  if (resolved?.refusal) return refused(resolved.refusal);
  if (rules.refusal) return refused(rules.refusal);
  return (
    <LiveAlerts
      list={list.data}
      resolved={resolved?.data}
      asOf={new Date().getTime()}
      query={query}
      resolve={resolve}
      rules={{ rules: rules.data, version: rules.version, save: saveRules }}
    />
  );
}
