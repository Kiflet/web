import type { Metadata } from "next";

import { Recipients } from "@/components/alerts/recipients";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { saveRecipients } from "../actions";

export const metadata: Metadata = { title: "Who gets a copy" };

export default async function Page() {
  const { data, refusal } = await answer(api().GET("/alert-recipients"));
  if (refusal) return refused(refusal);
  return <Recipients {...data} save={saveRecipients} base="/app" />;
}
