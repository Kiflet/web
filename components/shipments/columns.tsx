import type { Schema } from "@kiflet/api";
import { Ellipsis, ExternalLink, Package, Phone, Printer } from "lucide-react";
import type { ReactNode } from "react";

import { Plate } from "@/components/road/plate";
import { Progress } from "@/components/road/road";
import { IconButton } from "@/components/ui/button";
import type { Column } from "@/components/ui/data-table";
import { Marked } from "@/components/ui/marked";
import { Menu } from "@/components/ui/menu";
import { Status } from "@/components/ui/status";
import { To } from "@/components/ui/to";
import { count, kilograms } from "@/lib/format/numbers";
import { ago, capitalised, day, dayAndTime, lateBy } from "@/lib/format/time";
import type { Sort } from "@/lib/shipments";
import { Priority } from "./priority";

type Shipment = Schema<"BoardShipment">;

const place = ({ town, address }: Schema<"BoardPlace">) => town ?? address;

// Once it is over, how lately the driver was heard from says nothing of it.
const over = ({ status }: Shipment) => ["delivered", "cancelled"].includes(status.code);

function Cargo({ cargo: { description, weight_kg, pieces, unit } }: Shipment) {
  const words = [
    description,
    pieces > 0 && `${count(pieces)} ${unit}`,
    weight_kg > 0 && kilograms(weight_kg),
  ].filter(Boolean);
  return words.length > 0 && <span className="under">{words.join(" · ")}</span>;
}

function Driver({
  shipment,
  search,
  now,
  base,
}: {
  shipment: Shipment;
  search: string;
  now: Date;
  base: string;
}) {
  const { id, tracking_number, driver, vehicle, actions } = shipment;
  if (!driver)
    return actions.includes("assign") ? (
      <To
        href={`${base}/shipments/${id}`}
        aria-label={`Choose a driver for ${tracking_number}`}
      >
        Choose a driver
      </To>
    ) : (
      <span className="text-mute">None</span>
    );
  const { connection, last_sync_at } = driver;
  const quiet = !over(shipment) && connection.code !== "live";
  return (
    <>
      <To href={`${base}/drivers/${driver.id}`} className="name font-medium!">
        <Marked search={search}>{driver.name}</Marked>
      </To>
      {quiet && (
        <span className="under font-semibold text-bad-ink!">
          {last_sync_at
            ? `Heard from ${ago(new Date(last_sync_at), now)}`
            : "Never used the app"}
        </span>
      )}
      {vehicle && (
        <span className="mt-1 block">
          <Plate number={vehicle.plate} />
        </span>
      )}
    </>
  );
}

function Due({
  shipment: { due, late, delivered_at },
  now,
  timeZone,
}: {
  shipment: Shipment;
  now: Date;
  timeZone: string;
}) {
  const reader = { language: "en", timeZone } as const;
  if (delivered_at)
    return (
      <>
        {day(new Date(delivered_at), reader)}
        <span className="under">Delivered</span>
      </>
    );
  if (!due) return null;
  const at = new Date(due);
  return (
    <>
      <span className="font-semibold">{capitalised(dayAndTime(at, now, reader))}</span>
      {late && (
        <span className="under font-semibold text-late-ink!">
          {capitalised(lateBy(at, now))}
        </span>
      )}
    </>
  );
}

function More({ shipment, base }: { shipment: Shipment; base: string }) {
  const { id, tracking_number, tracking_url, customer } = shipment;
  return (
    <Menu
      trigger={
        <IconButton label={`More for ${tracking_number}`}>
          <Ellipsis aria-hidden />
        </IconButton>
      }
      items={[
        {
          label: "Open",
          icon: <Package aria-hidden />,
          href: `${base}/shipments/${id}`,
        },
        {
          label: "What the customer sees",
          icon: <ExternalLink aria-hidden />,
          href: tracking_url,
          aside: true,
        },
        {
          label: `Call ${customer.name}`,
          icon: <Phone aria-hidden />,
          href: `tel:${customer.phone}`,
        },
        {
          label: "Print the waybill",
          icon: <Printer aria-hidden />,
          href: `${base}/shipments/${id}/waybill`,
        },
      ]}
    />
  );
}

export type ShipmentColumn = Column<Shipment> & {
  key: string;
  sorts?: [up: Sort, down: Sort];
};

// What a list says of each shipment.
export function shipmentColumns({
  search = "",
  now,
  timeZone,
  base,
  tick,
}: {
  search?: string;
  now: Date;
  timeZone: string;
  base: string;
  tick?: (shipment: Shipment) => ReactNode;
}): ShipmentColumn[] {
  return [
    {
      key: "shipment",
      title: "Shipment",
      width: 21,
      sorts: ["tracking", "tracking_desc"],
      cell: (s) => (
        <div className="flex items-start gap-3">
          {tick?.(s)}
          <div>
            <To href={`${base}/shipments/${s.id}`} className="name number">
              <Marked search={search}>{s.tracking_number}</Marked>
            </To>{" "}
            <Priority {...s.priority} />
            <Cargo {...s} />
          </div>
        </div>
      ),
    },
    {
      key: "route",
      title: "Route",
      width: 16,
      sorts: ["route", "route_desc"],
      cell: (s) => `${place(s.origin)} → ${place(s.destination)}`,
    },
    {
      key: "customer",
      title: "Customer",
      width: 16,
      wide: true,
      sorts: ["customer", "customer_desc"],
      cell: ({ customer, receiver }) => (
        <>
          <Marked search={search}>{customer.name}</Marked>
          <span className="under">
            <Marked search={search}>{customer.phone}</Marked>
          </span>
          {receiver && (
            <span className="under">
              to <Marked search={search}>{receiver.name}</Marked>{" "}
              <Marked search={search}>{receiver.phone}</Marked>
            </span>
          )}
        </>
      ),
    },
    {
      key: "driver",
      title: "Driver",
      width: 15,
      sorts: ["driver", "driver_desc"],
      cell: (s) => <Driver shipment={s} search={search} now={now} base={base} />,
    },
    {
      key: "status",
      title: "Status",
      width: 12,
      sorts: ["status", "status_desc"],
      cell: ({ status, status_reason }) => (
        <>
          <Status {...status} />
          {status_reason && <span className="under">{status_reason.label}</span>}
        </>
      ),
    },
    {
      key: "progress",
      title: "On the road",
      width: 9,
      wide: true,
      cell: ({ progress }) =>
        progress !== null && (
          <>
            <Progress percent={progress} />
            <span className="under">{progress}%</span>
          </>
        ),
    },
    {
      key: "due",
      title: "Due",
      width: 11,
      sorts: ["eta_asc", "eta_desc"],
      cell: (s) => <Due shipment={s} now={now} timeZone={timeZone} />,
    },
  ];
}

// What can be done from the list, in the last column.
export const shipmentMenu = (base: string): Column<Shipment> => ({
  title: "",
  width: 5,
  right: true,
  cell: (s) => <More shipment={s} base={base} />,
});
