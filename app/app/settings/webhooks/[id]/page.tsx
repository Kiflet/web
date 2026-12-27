import type { Metadata } from "next";

import { answer } from "@/lib/api/answer";
import { listed } from "@/lib/api/listed";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import * as actions from "../actions";
import { LiveWebhook } from "./live-webhook";

export const metadata: Metadata = { title: "A webhook" };

export default async function Page({
  params,
  searchParams,
}: PageProps<"/app/settings/webhooks/[id]">) {
  const { id } = await params;
  const { page } = listed(await searchParams);
  const [webhook, all, deliveries, me] = await Promise.all([
    answer(api().GET("/webhooks/{id}", { params: { path: { id } } })),
    // For the events there are.
    answer(api().GET("/webhooks")),
    answer(
      api().GET("/webhooks/{id}/deliveries", {
        params: { path: { id }, query: { page } },
      }),
    ),
    getMe(),
  ]);
  if (webhook.refusal) return refused(webhook.refusal);
  if (all.refusal) return refused(all.refusal);
  if (deliveries.refusal) return refused(deliveries.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <LiveWebhook
      webhook={webhook.data}
      version={webhook.version}
      events={all.data.events}
      deliveries={deliveries.data}
      page={page}
      asOf={new Date().getTime()}
      actions={{
        save: actions.save.bind(null, id),
        test: actions.test.bind(null, id),
        pause: actions.pause.bind(null, id),
        resume: actions.resume.bind(null, id),
        secret: actions.secret.bind(null, id),
        newSecret: actions.newSecret.bind(null, id),
        remove: actions.remove.bind(null, id),
        resend: actions.resend.bind(null, id),
      }}
      timeZone={me.data.time_zone}
    />
  );
}
