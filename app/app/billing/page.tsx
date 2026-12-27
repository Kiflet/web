import type { Metadata } from "next";

import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { choose, resume, stop } from "./actions";
import { LiveBilling } from "./live";

export const metadata: Metadata = { title: "Billing" };

export default async function Page() {
  const [billing, me] = await Promise.all([answer(api().GET("/billing")), getMe()]);
  if (billing.refusal) return refused(billing.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <LiveBilling
      billing={billing.data}
      asOf={new Date().getTime()}
      actions={{ choose, stop, resume }}
      timeZone={me.data.time_zone}
    />
  );
}
