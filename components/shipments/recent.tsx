import type { Schema } from "@kiflet/api";

import { DataTable, type Column } from "@/components/ui/data-table";
import { Panel } from "@/components/ui/panel";
import { Status } from "@/components/ui/status";
import { To } from "@/components/ui/to";
import { day } from "@/lib/format/time";

type Line = Schema<"ShipmentLine">;

const columns = (
  base: string,
  timeZone: string,
  who: "driver" | "customer",
): Column<Line>[] => [
  {
    title: "Shipment",
    width: 26,
    cell: ({ id, tracking_number }) => (
      <To href={`${base}/shipments/${id}`} className="name number">
        {tracking_number}
      </To>
    ),
  },
  { title: "Route", width: 26, cell: (s) => `${s.origin} → ${s.destination}` },
  who === "driver"
    ? { title: "Driver", width: 18, cell: (s) => s.driver ?? "–" }
    : { title: "Customer", width: 18, cell: (s) => s.customer },
  { title: "Status", width: 16, cell: (s) => <Status {...s.status} /> },
  {
    title: "Booked",
    width: 14,
    right: true,
    cell: (s) => day(new Date(s.created_at), { language: "en", timeZone }),
  },
];

// The last loads of a driver or a vehicle, and the way to all of them.
export function RecentShipments({
  shipments,
  who,
  all,
  none,
  base,
  timeZone,
}: {
  shipments: Line[];
  // Whose name says more here.
  who: "driver" | "customer";
  all: string;
  none: string;
  base: string;
  timeZone: string;
}) {
  return (
    <Panel
      flush
      title="Recent shipments"
      actions={shipments.length > 0 && <To href={all}>All of them</To>}
    >
      {shipments.length === 0 ? (
        <p className="px-5.5 pb-5 text-mute">{none}</p>
      ) : (
        <DataTable
          cards
          label="Recent shipments"
          columns={columns(base, timeZone, who)}
          rows={shipments}
          rowKey={({ id }) => id}
          minWidth={760}
        />
      )}
    </Panel>
  );
}
