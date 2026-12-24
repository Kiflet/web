import {
  BatteryLow,
  BatteryMedium,
  MessageSquareText,
  Phone,
  UserPlus,
} from "lucide-react";
import Link from "next/link";

import { Plate } from "@/components/road/plate";
import { ButtonLink, IconButton } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHead } from "@/components/ui/panel";
import { Status, type Coded } from "@/components/ui/status";
import { Tabs, type View } from "@/components/ui/tabs";
import { cx } from "@/lib/cx";
import { ago } from "@/lib/format/time";

export interface DriverSummary {
  name: string;
  href: string;
  phone: string;
  plate?: string;
  load?: { status: Coded; route: string };
  place: string;
  seenAt: string;
  // The phone hasn't been heard from for too long.
  quiet?: boolean;
  battery?: number;
}

function Battery({ percent }: { percent?: number }) {
  if (percent === undefined) return <span className="text-mute">Not known</span>;
  const low = percent < 35;
  const Icon = low ? BatteryLow : BatteryMedium;
  return (
    <span
      className={cx("flex items-center gap-1.5", low && "font-semibold text-late-ink")}
    >
      <Icon aria-hidden className="size-5" />
      {percent}%
    </span>
  );
}

const columns = (now: Date): Column<DriverSummary>[] => [
  {
    title: "Driver",
    width: 18,
    cell: (d) => (
      <Link href={d.href} className="name">
        {d.name}
      </Link>
    ),
  },
  { title: "Truck", width: 13, cell: (d) => d.plate && <Plate number={d.plate} /> },
  {
    title: "Now",
    width: 34,
    cell: (d) =>
      d.load ? (
        <span className="flex flex-wrap items-center gap-2.5">
          <Status {...d.load.status} />
          {d.load.route}
        </span>
      ) : (
        <span className="font-semibold">Free</span>
      ),
  },
  {
    title: "Last seen",
    width: 16,
    cell: (d) => (
      <>
        {d.place}
        <span className={cx("under", d.quiet && "text-late-ink!")}>
          {ago(new Date(d.seenAt), now)}
          {d.quiet && ", phone quiet"}
        </span>
      </>
    ),
  },
  { title: "Battery", width: 10, cell: (d) => <Battery percent={d.battery} /> },
  {
    title: "",
    width: 9,
    right: true,
    cell: (d) => (
      <span className="flex justify-end">
        <a
          className="icon-btn"
          href={`tel:${d.phone.replaceAll(" ", "")}`}
          aria-label={`Call ${d.name}`}
        >
          <Phone aria-hidden />
        </a>
        <IconButton label={`Message ${d.name}`}>
          <MessageSquareText aria-hidden />
        </IconButton>
      </span>
    ),
  },
];

export function DriverList({
  title,
  views,
  drivers,
  now,
  base,
}: {
  title: string;
  views: View[];
  drivers: DriverSummary[];
  now: Date;
  base: string;
}) {
  return (
    <>
      <PageHead
        title={title}
        actions={
          <>
            <ButtonLink href={`${base}/drivers/message`}>
              <MessageSquareText aria-hidden />
              Message drivers
            </ButtonLink>
            <ButtonLink look="primary" href={`${base}/drivers/new`}>
              <UserPlus aria-hidden />
              Add a driver
            </ButtonLink>
          </>
        }
      />
      <section className="panel panel-flush">
        <Tabs views={views} className="px-3 pt-1.5" />
        <form role="search" className="px-5.5 py-4">
          <input
            type="search"
            name="q"
            className="input max-w-[420px]"
            aria-label="Find a driver"
            placeholder="Name, phone or plate"
          />
        </form>
        <DataTable
          label="Drivers"
          columns={columns(now)}
          rows={drivers}
          rowKey={(d) => d.href}
          minWidth={1020}
        />
      </section>
    </>
  );
}
