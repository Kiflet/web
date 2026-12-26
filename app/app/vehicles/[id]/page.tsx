import type { Metadata } from "next";

import { VehiclePage } from "@/components/fleet/vehicle-page";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";

export const metadata: Metadata = { title: "A vehicle" };

export default async function Page({ params }: PageProps<"/app/vehicles/[id]">) {
  const { id } = await params;
  const [vehicle, me] = await Promise.all([
    answer(api().GET("/vehicles/{id}", { params: { path: { id } } })),
    getMe(),
  ]);
  if (vehicle.refusal) return refused(vehicle.refusal);
  if (me.refusal) return refused(me.refusal);
  return <VehiclePage vehicle={vehicle.data} timeZone={me.data.time_zone} base="/app" />;
}
