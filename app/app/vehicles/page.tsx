import type { Metadata } from "next";

import { VehiclesPage } from "@/components/fleet/vehicles-page";
import { answer } from "@/lib/api/answer";
import { listed } from "@/lib/api/listed";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";

export const metadata: Metadata = { title: "Vehicles" };

export default async function Page({ searchParams }: PageProps<"/app/vehicles">) {
  const { tab, q, page } = listed(await searchParams);
  const { data, refusal } = await answer(
    api().GET("/vehicles", { params: { query: { tab, q, page } } }),
  );
  if (refusal) return refused(refusal);
  return <VehiclesPage fleet={data} tab={tab} search={q} base="/app" />;
}
