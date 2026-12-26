import { randomUUID } from "node:crypto";

import type { Metadata } from "next";

import { VehicleForm } from "@/components/fleet/vehicle-form";
import { Back, PageHead } from "@/components/ui/panel";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { add } from "../actions";

export const metadata: Metadata = { title: "Add a vehicle" };

export default async function Page() {
  const { data, refusal } = await answer(api().GET("/vehicles/options"));
  if (refusal) return refused(refusal);
  return (
    <>
      <PageHead back={<Back href="/app/vehicles">Vehicles</Back>} title="Add a vehicle" />
      <VehicleForm
        action={add}
        once={randomUUID()}
        types={data.types}
        back="/app/vehicles"
      />
    </>
  );
}
