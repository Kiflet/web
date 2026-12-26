import type { Metadata } from "next";

import { VehicleForm } from "@/components/fleet/vehicle-form";
import { Back, PageHead } from "@/components/ui/panel";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { save } from "../../actions";

export const metadata: Metadata = { title: "Edit a vehicle" };

export default async function Page({ params }: PageProps<"/app/vehicles/[id]/edit">) {
  const { id } = await params;
  const [vehicle, options] = await Promise.all([
    answer(api().GET("/vehicles/{id}", { params: { path: { id } } })),
    answer(api().GET("/vehicles/options")),
  ]);
  if (vehicle.refusal) return refused(vehicle.refusal);
  if (options.refusal) return refused(options.refusal);
  const back = `/app/vehicles/${id}`;
  return (
    <>
      <PageHead
        back={<Back href={back}>{vehicle.data.plate}</Back>}
        title={`Edit ${vehicle.data.plate}`}
      />
      <VehicleForm
        action={save.bind(null, id)}
        vehicle={vehicle.data}
        version={vehicle.version}
        types={options.data.types}
        back={back}
      />
    </>
  );
}
