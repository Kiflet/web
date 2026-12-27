import type { Metadata } from "next";

import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { LiveHealth } from "./live-health";

export const metadata: Metadata = { title: "System health" };

export default async function Page() {
  const { data, refusal } = await answer(api().GET("/platform/health"));
  if (refusal) return refused(refusal);
  return <LiveHealth health={data} asOf={new Date().getTime()} />;
}
