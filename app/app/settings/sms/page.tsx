import type { Metadata } from "next";

import { SmsLogPage } from "@/components/settings/sms-log";
import { answer } from "@/lib/api/answer";
import { listed } from "@/lib/api/listed";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { simulate } from "../actions";

export const metadata: Metadata = { title: "SMS log" };

export default async function Page({ searchParams }: PageProps<"/app/settings/sms">) {
  const { page } = listed(await searchParams);
  const [log, me] = await Promise.all([
    answer(api().GET("/sms", { params: { query: { page, per_page: 50 } } })),
    getMe(),
  ]);
  if (log.refusal) return refused(log.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <SmsLogPage
      log={log.data}
      simulate={simulate}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/app"
    />
  );
}
