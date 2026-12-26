import type { Metadata } from "next";

import { answer } from "@/lib/api/answer";
import { listed } from "@/lib/api/listed";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { remind } from "./actions";
import { LiveRoster } from "./live";

export const metadata: Metadata = { title: "Drivers" };

export default async function Page({ searchParams }: PageProps<"/app/drivers">) {
  const query = listed(await searchParams);
  const { data, refusal } = await answer(
    api().GET("/drivers/roster", { params: { query } }),
  );
  if (refusal) return refused(refusal);
  return (
    <LiveRoster
      roster={data}
      asOf={new Date().getTime()}
      query={query}
      remind={remind}
      base="/app"
    />
  );
}
