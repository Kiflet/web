"use client";

import type { Schema } from "@kiflet/api";
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Download,
  Ellipsis,
  ExternalLink,
  Package,
  Phone,
  Plus,
  Printer,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { Plate } from "@/components/road/plate";
import { Progress } from "@/components/road/road";
import { ButtonLink, IconButton } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Marked } from "@/components/ui/marked";
import { Menu } from "@/components/ui/menu";
import { Pages } from "@/components/ui/pages";
import { PageHead } from "@/components/ui/panel";
import { Search } from "@/components/ui/search";
import { Status } from "@/components/ui/status";
import { Tabs } from "@/components/ui/tabs";
import { To } from "@/components/ui/to";
import type { FormAction } from "@/lib/form";
import { count, kilograms } from "@/lib/format/numbers";
import { ago, capitalised, day, dayAndTime, lateBy } from "@/lib/format/time";
import {
  narrowed,
  searchedFor,
  shipmentsAt,
  viewOf,
  type ShipmentQuery,
  type Sort,
} from "@/lib/shipments";
import { AssignBar, type AssignOptions } from "./assign-bar";
import { ColumnsMenu } from "./columns-menu";
import { Filters, Narrowed } from "./filters";
import { SaveView, Views, type ViewActions } from "./views";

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

function Priority({ code, label }: Schema<"CodeLabel">) {
  if (code === "normal") return null;
  return <span className={`priority priority-${code}`}>{label}</span>;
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

type Named = Column<Shipment> & { key: string; sorts?: [up: Sort, down: Sort] };

function columns({
  search,
  now,
  timeZone,
  base,
  tick,
}: {
  search: string;
  now: Date;
  timeZone: string;
  base: string;
  tick?: (shipment: Shipment) => ReactNode;
}): Named[] {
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

// A heading that sorts by its column, and the other way round once it does.
function Heading({
  title,
  sorts: [up, down],
  query,
  here,
}: {
  title: string;
  sorts: [up: Sort, down: Sort];
  query: ShipmentQuery;
  here: string;
}) {
  const Icon =
    query.sort === up ? ChevronUp : query.sort === down ? ChevronDown : ChevronsUpDown;
  return (
    <Link
      href={shipmentsAt(here, query, { sort: query.sort === up ? down : up })}
      className="sorts"
    >
      {title}
      <Icon aria-hidden />
    </Link>
  );
}

function None({
  total,
  query,
  here,
  canBook,
}: {
  // How many there are on other pages.
  total: number;
  query: ShipmentQuery;
  here: string;
  canBook: boolean;
}) {
  const { tab } = query;
  if (total > 0)
    return (
      <p>
        Nothing is on this page any more.{" "}
        <Link href={shipmentsAt(here, query)}>Go to the first page</Link>
      </p>
    );
  if (narrowed(query))
    return (
      <p>
        No shipment matches.{" "}
        <Link href={shipmentsAt(here, { tab })}>Clear the search and the filters</Link>
      </p>
    );
  if (tab) return <p>No shipment is here right now.</p>;
  return (
    <p>
      No shipments yet. Book one and give it to a driver: it appears on their phone, and
      the customer gets a link to follow it.{" "}
      {canBook && <To href={`${here}/new`}>Book the first one</To>}
    </p>
  );
}

export interface BoardProps {
  board: Schema<"ShipmentBoard">;
  query: ShipmentQuery;
  filters: Schema<"ShipmentFilters">;
  views: Schema<"SavedView">[];
  viewActions: ViewActions;
  // Who can take the shipments that are ticked, where some can be.
  options?: AssignOptions;
  assign: FormAction;
  // The ticked ones, which the page that shows this keeps.
  ticked: string[];
  onTick: (ticked: string[]) => void;
  hiddenColumns: string[];
  now: Date;
  timeZone: string;
  base: string;
}

export function Board({
  board: { tabs, shipments, page, per_page, total, actions },
  query,
  filters,
  views,
  viewActions,
  options,
  assign,
  ticked,
  onTick,
  hiddenColumns,
  now,
  timeZone,
  base,
}: BoardProps) {
  const here = `${base}/shipments`;
  const open = viewOf(query);
  const [hidden, setHidden] = useState(hiddenColumns);
  // What was here when this list was opened: what isn't among them has just come.
  const [first, setFirst] = useState({ here: open, page, shipments });
  if (first.here !== open || first.page !== page)
    setFirst({ here: open, page, shipments });

  const canTick = (s: Shipment) => Boolean(options) && s.actions.includes("assign");
  const there = shipments.filter(canTick).map(({ id }) => id);
  const chosen = there.filter((id) => ticked.includes(id));
  const tick = ({ id, tracking_number }: Shipment) => (
    <input
      type="checkbox"
      className="tick"
      aria-label={`Choose ${tracking_number}`}
      checked={chosen.includes(id)}
      onChange={({ target }) =>
        onTick(target.checked ? [...chosen, id] : chosen.filter((other) => other !== id))
      }
    />
  );

  const all = columns({
    search: searchedFor(query.q),
    now,
    timeZone,
    base,
    tick: there.length > 0 ? (s) => canTick(s) && tick(s) : undefined,
  });
  const shown = all
    .filter(({ key }) => !hidden.includes(key))
    .map(({ sorts, ...column }): Column<Shipment> => {
      if (!sorts) return column;
      const heading = <Heading {...{ title: column.title, sorts, query, here }} />;
      return {
        ...column,
        sorted:
          query.sort === sorts[0]
            ? "ascending"
            : query.sort === sorts[1]
              ? "descending"
              : undefined,
        head:
          column.key === "shipment" && there.length > 0 ? (
            <span className="flex items-center gap-3">
              <input
                type="checkbox"
                className="tick"
                aria-label="Choose every shipment here"
                checked={chosen.length === there.length}
                onChange={({ target }) => onTick(target.checked ? there : [])}
              />
              {heading}
            </span>
          ) : (
            heading
          ),
      };
    });

  const isNarrowed = narrowed(query);
  const canSave =
    (isNarrowed || query.sort) && !views.some((v) => viewOf(v.query) === open);
  return (
    <>
      <PageHead
        title="Shipments"
        about={
          isNarrowed
            ? `${count(total)} ${total === 1 ? "matches" : "match"}`
            : `${count(total)} ${total === 1 ? "shipment" : "shipments"}`
        }
        actions={
          <>
            <a
              href={shipmentsAt("/api/v1/shipments.csv", query)}
              download
              className="btn"
            >
              <Download aria-hidden />
              Download
            </a>
            {actions.includes("import") && (
              <ButtonLink href={`${here}/import`}>
                <Upload aria-hidden />
                Import a list
              </ButtonLink>
            )}
            {/* The bar at the top has it where there is room. */}
            {actions.includes("book") && (
              <ButtonLink look="primary" href={`${here}/new`} className="desk:hidden">
                <Plus aria-hidden />
                New shipment
              </ButtonLink>
            )}
          </>
        }
      />
      <Views views={views} open={open} here={here} remove={viewActions.remove} />
      <section className="panel panel-flush">
        <Tabs
          label="Shipments by where they are"
          className="px-3 pt-1.5"
          views={tabs.map(({ code, label, count }) => {
            const its = code === "all" ? undefined : code;
            return {
              label,
              count,
              href: shipmentsAt(here, query, { tab: its }),
              current: its === query.tab,
            };
          })}
        />
        <div className="flex flex-wrap items-center gap-3 px-5.5 py-4">
          <Search
            action={here}
            label="Find a shipment"
            placeholder="Number, customer, phone or driver"
            value={query.q ?? ""}
            keep={{ ...query, q: undefined, page: undefined }}
            className="flex-[1_1_320px]"
          />
          <Filters choices={filters} query={query} here={here} />
          {canSave && <SaveView open={open} save={viewActions.save} />}
          <ColumnsMenu columns={all.slice(1)} hidden={hidden} onChange={setHidden} />
        </div>
        <Narrowed choices={filters} query={query} here={here} />
        {options && (
          <AssignBar
            chosen={chosen}
            some={there.length > 0}
            options={options}
            action={assign}
          />
        )}
        {shipments.length === 0 ? (
          <div className="px-5.5 pb-5 text-mute">
            <None
              total={total}
              query={query}
              here={here}
              canBook={actions.includes("book")}
            />
          </div>
        ) : (
          <DataTable
            cards
            label="Shipments"
            columns={[
              ...shown,
              {
                title: "",
                width: 5,
                right: true,
                cell: (s) => <More shipment={s} base={base} />,
              },
            ]}
            rows={shipments}
            rowKey={({ id }) => id}
            minWidth={1080}
            isNew={({ id }) => !first.shipments.some((other) => other.id === id)}
          />
        )}
        <Pages
          page={page}
          perPage={per_page}
          total={total}
          href={(page) => shipmentsAt(here, query, { page })}
        />
      </section>
    </>
  );
}
