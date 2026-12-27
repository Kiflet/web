import type { Metadata } from "next";

import { PlatformBillingPage } from "@/components/platform/billing";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { refunded } from "./actions";

export const metadata: Metadata = { title: "Billing" };

export default async function Page() {
  const [billing, me] = await Promise.all([
    answer(api().GET("/platform/billing")),
    getMe(),
  ]);
  if (billing.refusal) return refused(billing.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <PlatformBillingPage
      billing={billing.data}
      refunded={refunded}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/platform"
    />
  );
}
