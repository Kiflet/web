import type { Schema } from "@kiflet/api";
import { Pencil } from "lucide-react";

import { Plate } from "@/components/road/plate";
import { RecentShipments } from "@/components/shipments/recent";
import { ButtonLink } from "@/components/ui/button";
import { Back, Columns, Facts, PageHead, Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import { address } from "@/lib/address";
import { kilograms } from "@/lib/format/numbers";
import { Group } from "./group";
import { PaperDate } from "./paper";

export function VehiclePage({
  vehicle,
  timeZone,
  base,
}: {
  vehicle: Schema<"VehicleDetail">;
  timeZone: string;
  base: string;
}) {
  const { id, plate, type, capacity_kg, in_service, insurance, inspection } = vehicle;
  const { drivers, recent_shipments, actions } = vehicle;
  const about = [type?.label, capacity_kg !== null && `carries ${kilograms(capacity_kg)}`]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <PageHead
        back={<Back href={`${base}/vehicles`}>Vehicles</Back>}
        title={<Plate number={plate} large />}
        about={
          <>
            {about}
            {!in_service && <Group code="out" label="Out of service" />}
          </>
        }
        actions={
          actions.includes("edit") && (
            <ButtonLink href={`${base}/vehicles/${id}/edit`}>
              <Pencil aria-hidden />
              Edit
            </ButtonLink>
          )
        }
      />
      <Columns
        side={
          <>
            <Panel title="Papers">
              <Facts
                facts={[
                  ["Insured until", <PaperDate key="insurance" paper={insurance} />],
                  [
                    "Annual inspection (ቦሎ)",
                    <PaperDate key="inspection" paper={inspection} />,
                  ],
                ]}
              />
              <p className="mt-3 text-mute">
                You’re reminded under Alerts 30 days before each date.
              </p>
            </Panel>
            <Panel title="Usual drivers">
              {drivers.length === 0 ? (
                <p className="text-mute">
                  It is nobody’s usual vehicle. Choose it on a driver’s page.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {drivers.map(({ id, name, active }) => (
                    <li key={id}>
                      <To href={`${base}/drivers/${id}`}>{name}</To>
                      {!active && <span className="text-mute"> (inactive)</span>}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        }
      >
        <RecentShipments
          shipments={recent_shipments}
          who="driver"
          all={address(`${base}/shipments`, { vehicle: id })}
          none="It hasn’t carried a shipment yet."
          base={base}
          timeZone={timeZone}
        />
      </Columns>
    </>
  );
}
