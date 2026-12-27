"use client";

import type { Schema } from "@kiflet/api";
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Download,
  Plus,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Pages } from "@/components/ui/pages";
import { PageHead } from "@/components/ui/panel";
import { Search } from "@/components/ui/search";
import { Tabs } from "@/components/ui/tabs";
import { To } from "@/components/ui/to";
import type { FormAction } from "@/lib/form";
import { count } from "@/lib/format/numbers";
import {
  narrowed,
  searchedFor,
  shipmentsAt,
  viewOf,
  type ShipmentQuery,
  type Sort,
} from "@/lib/shipments";
import { AssignBar, type AssignOptions } from "./assign-bar";
import { shipmentColumns, shipmentMenu } from "./columns";
import { ColumnsMenu } from "./columns-menu";
import { Filters, Narrowed } from "./filters";
import { SaveView, Views, type ViewActions } from "./views";

type Shipment = Schema<"BoardShipment">;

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

  const all = shipmentColumns({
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
            columns={[...shown, shipmentMenu(base)]}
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
