"use client";

import type { Schema } from "@kiflet/api";
import type { ComponentProps } from "react";

import { WebhookPage } from "@/components/settings/webhook-page";
import { useLive } from "@/lib/live/use-live";

// The live socket says nothing of webhooks, so a message on its way is asked about
// until it is there or put off.
const ON_ITS_WAY = ["waiting", "sending"];

export function LiveWebhook({
  deliveries,
  page,
  asOf,
  ...props
}: Omit<ComponentProps<typeof WebhookPage>, "now" | "base"> & {
  page: number;
  asOf: number;
}) {
  const { id } = props.webhook;
  const { data, now } = useLive<Schema<"WebhookDeliveries">>(
    ["webhook", id, "deliveries", page],
    (api) =>
      api.GET("/webhooks/{id}/deliveries", {
        params: { path: { id }, query: { page } },
      }),
    deliveries,
    asOf,
    {
      every: ({ deliveries }) =>
        deliveries.some(({ status }) => ON_ITS_WAY.includes(status.code)) && 2000,
    },
  );
  return <WebhookPage {...props} deliveries={data} now={now} base="/app" />;
}
