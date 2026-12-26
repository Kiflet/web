import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ReportsPage, type ReportFilters } from "@/components/reports/reports-page";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";

export const metadata: Metadata = { title: "Reports" };

const FILTERS = ["from", "to", "driver", "origin", "destination", "group"];

export default async function Page({ searchParams }: PageProps<"/app/reports">) {
  const asked = await searchParams;
  // An empty field of the form is one that wasn't filled in.
  const chosen: ReportFilters = Object.fromEntries(
    FILTERS.map((name) => [name, asked[name]]).filter(
      ([, value]) => typeof value === "string" && value.trim(),
    ),
  );
  const [report, me] = await Promise.all([
    answer(api().GET("/reports", { params: { query: chosen } })),
    getMe(),
  ]);
  if (report.refusal) {
    // An address from before a driver was removed, or typed by hand.
    if (report.refusal.status === 400 && Object.keys(chosen).length > 0)
      redirect("/app/reports");
    return refused(report.refusal);
  }
  if (me.refusal) return refused(me.refusal);
  return (
    <ReportsPage
      report={report.data}
      chosen={chosen}
      timeZone={me.data.time_zone}
      base="/app"
    />
  );
}
