import type { Metadata } from "next";

import { AuditLog } from "@/components/audit/audit-log";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";

export const metadata: Metadata = { title: "Audit log" };

export default async function Page({ searchParams }: PageProps<"/app/audit">) {
  const asked = (await searchParams).after;
  const after = typeof asked === "string" ? asked : undefined;
  const [log, me] = await Promise.all([
    answer(api().GET("/audit", { params: { query: { after } } })),
    getMe(),
  ]);
  if (log.refusal) return refused(log.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <AuditLog
      {...log.data}
      older={after !== undefined}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/app"
    />
  );
}
