import { UserRound } from "lucide-react";
import Link from "next/link";

import { Plate } from "@/components/road/plate";
import { Progress } from "@/components/road/road";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Status } from "@/components/ui/status";
import { cx } from "@/lib/cx";
import { capitalised, dayAndTime } from "@/lib/format/time";
import type { ShipmentSummary } from "./types";

const due = (shipment: ShipmentSummary, now: Date) =>
  capitalised(dayAndTime(new Date(shipment.due), now, { language: "en" }));

const troubleColour = (shipment: ShipmentSummary) =>
  shipment.going === "issue" ? "text-bad-ink" : "text-late-ink";

function columns(now: Date): Column<ShipmentSummary>[] {
  return [
    {
      title: "Load",
      width: 8,
      cell: (s) => (
        <Link href={s.href} className="name number">
          {s.ref}
        </Link>
      ),
    },
    {
      title: "Route and customer",
      width: 25,
      cell: (s) => (
        <>
          <span className="font-semibold">
            {s.from} to {s.to}
          </span>
          <span className="under">{s.customer}</span>
        </>
      ),
    },
    {
      title: "Truck and driver",
      width: 25,
      cell: (s) =>
        s.driver ? (
          <div className="flex items-center gap-2.5">
            {s.plate && <Plate number={s.plate} />}
            <Link href={s.driver.href} className="name font-medium!">
              {s.driver.name}
            </Link>
          </div>
        ) : (
          <ButtonLink href={s.href}>
            <UserRound aria-hidden />
            Choose a driver
          </ButtonLink>
        ),
    },
    { title: "Status", width: 12, cell: (s) => <Status {...s.status} /> },
    {
      title: "On the road",
      width: 15,
      cell: (s) =>
        s.progress === undefined ? (
          <span className="text-mute">{s.place}</span>
        ) : (
          <>
            <Progress percent={s.progress} />
            <span className="under">{s.place}</span>
          </>
        ),
    },
    {
      title: "Due",
      width: 15,
      cell: (s) => (
        <>
          <span className="font-semibold">{due(s, now)}</span>
          {s.trouble && (
            <span
              className={cx(
                "under",
                s.going === "issue" ? "text-bad-ink!" : "text-late-ink!",
              )}
            >
              {s.trouble}
            </span>
          )}
        </>
      ),
    },
  ];
}

// A table where there is room for one, and cards on a phone.
export function ShipmentTable({
  label,
  shipments,
  now,
}: {
  label: string;
  shipments: ShipmentSummary[];
  now: Date;
}) {
  return (
    <>
      <div className="max-desk:hidden">
        <DataTable
          label={label}
          columns={columns(now)}
          rows={shipments}
          rowKey={(s) => s.number}
          minWidth={1020}
        />
      </div>
      <ul className="list desk:hidden" aria-label={label}>
        {shipments.map((s) => (
          <li key={s.number} className="px-5! py-4!">
            <Link
              href={s.href}
              className="flex flex-col gap-2 text-ink no-underline hover:text-ink"
            >
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[1.0625rem] font-semibold">
                  {s.from} to {s.to}
                </span>
                <Status {...s.status} />
              </span>
              <span className="flex justify-between gap-3 text-mute">
                <span>{s.customer}</span>
                <span className="number">{s.ref}</span>
              </span>
              {s.progress !== undefined && <Progress percent={s.progress} />}
              <span className="flex justify-between gap-3">
                <span>{s.place}</span>
                <span className={cx("font-semibold", s.trouble && troubleColour(s))}>
                  {s.trouble ?? due(s, now)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
