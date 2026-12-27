import { randomUUID } from "node:crypto";

import type { Metadata } from "next";

import { WebhooksPage } from "@/components/settings/webhooks";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { add } from "./actions";

export const metadata: Metadata = { title: "Webhooks" };

export default async function Page() {
  const { data, refusal } = await answer(api().GET("/webhooks"));
  if (refusal) return refused(refusal);
  return (
    <WebhooksPage
      webhooks={data}
      add={add}
      once={randomUUID()}
      now={new Date()}
      base="/app"
    />
  );
}
