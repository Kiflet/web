import type { Metadata } from "next";
import { randomUUID } from "node:crypto";

import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { LiveImport } from "./live-import";

export const metadata: Metadata = { title: "Import shipments" };

export default async function Page() {
  const [guide, me] = await Promise.all([
    answer(api().GET("/shipments/import")),
    getMe(),
  ]);
  if (guide.refusal) return refused(guide.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <LiveImport
      guide={guide.data}
      once={randomUUID()}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/app"
    />
  );
}
