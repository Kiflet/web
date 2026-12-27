import type { Metadata } from "next";

import { MessageSettings } from "@/components/settings/messages";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { saveMessages } from "../actions";

export const metadata: Metadata = { title: "Messages" };

export default async function Page() {
  const { data, refusal, version } = await answer(api().GET("/settings"));
  if (refusal) return refused(refusal);
  return (
    <MessageSettings settings={data} version={version} save={saveMessages} base="/app" />
  );
}
