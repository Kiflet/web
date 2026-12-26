import type { Schema } from "@kiflet/api";
import { Plus } from "lucide-react";
import Link from "next/link";

import { Plate } from "@/components/road/plate";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHead } from "@/components/ui/panel";
import { Pages } from "@/components/ui/pages";
import { Search } from "@/components/ui/search";
import { Tabs } from "@/components/ui/tabs";
import { address } from "@/lib/address";
import { count, kilograms } from "@/lib/format/numbers";
import { Group } from "./group";
import { PaperDate, PapersDue } from "./paper";

type Vehicles = Schema<"Vehicles">;
type Vehicle = Schema<"VehicleRow">;

const columns = (base: string, tab: string): Column<Vehicle>[] => [
  {
    title: "Plate",
    width: 15,
    cell: ({ id, plate }) => (
      <Link href={`${base}/vehicles/${id}`} className="inline-block">
        <Plate number={plate} />
      </Link>
    ),
  },
  {
    title: "Vehicle",
    width: 19,
    wide: true,
    cell: ({ type }) => type?.label ?? <span className="text-mute">Not recorded</span>,
  },
  {
    title: "Carries",
    width: 10,
    right: true,
    wide: true,
    cell: ({ capacity_kg }) => (capacity_kg === null ? "–" : kilograms(capacity_kg)),
  },
  { title: "Now", width: 15, cell: ({ group }) => <Group {...group} /> },
  {
    title: "Usual driver",
    width: 15,
    cell: ({ drivers }) => drivers || <span className="text-mute">Nobody</span>,
  },
  {
    title: "Insured until",
    width: 13,
    wide: tab !== "papers",
    cell: ({ insurance }) => <PaperDate paper={insurance} />,
  },
  {
    title: "Inspection (ቦሎ)",
    width: 13,
    wide: tab !== "papers",
    cell: ({ inspection }) => <PaperDate paper={inspection} />,
  },
];

function None({
  tab,
  search,
  here,
  canAdd,
}: {
  tab: string;
  search: string;
  here: string;
  canAdd: boolean;
}) {
  if (search)
    return (
      <p>
        No vehicle matches “{search}”.{" "}
        <Link href={address(here, { tab })}>Clear the search</Link>
      </p>
    );
  if (tab) return <p>No vehicle is here right now.</p>;
  return (
    <p>
      No vehicles yet. Add your trucks to put the right one on each shipment, with its
      plate on the waybill.{" "}
      {canAdd && <Link href={`${here}/new`}>Add the first one</Link>}
    </p>
  );
}

export function VehiclesPage({
  fleet: { tabs, capacity_kg, papers_due, vehicles, page, per_page, total, actions },
  tab = "",
  search = "",
  base,
}: {
  fleet: Vehicles;
  // The tab that is open: all of them without one.
  tab?: string;
  search?: string;
  base: string;
}) {
  const here = `${base}/vehicles`;
  const canAdd = actions.includes("add_vehicle");
  const all = tabs.find(({ code }) => code === "all")?.count ?? total;
  return (
    <>
      <PageHead
        title="Vehicles"
        about={[
          `${count(all)} ${all === 1 ? "vehicle" : "vehicles"}`,
          capacity_kg > 0 && `${kilograms(capacity_kg)} of capacity in service`,
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          canAdd && (
            <ButtonLink look="primary" href={`${here}/new`}>
              <Plus aria-hidden />
              Add a vehicle
            </ButtonLink>
          )
        }
      />
      <PapersDue
        title="Papers running out"
        papers={papers_due.map(({ vehicle, paper, until, state, on_road, drivers }) => ({
          key: `${vehicle.id} ${paper.code}`,
          subject: (
            <>
              <Link href={`${here}/${vehicle.id}`}>{vehicle.plate}</Link>: {paper.label}
            </>
          ),
          until,
          state,
          about: on_road
            ? `It is on the road now${drivers && ` with ${drivers}`}.`
            : undefined,
          action: canAdd && (
            <Link href={`${here}/${vehicle.id}/edit`}>Record the new date</Link>
          ),
        }))}
        more={
          <Link href={address(here, { tab: "papers" })}>
            All {count(papers_due.length)} dates
          </Link>
        }
      />
      <section className="panel panel-flush">
        <Tabs
          label="Vehicles by what they are doing"
          className="px-3 pt-1.5"
          views={tabs.map(({ code, label, count }) => {
            const its = code === "all" ? "" : code;
            return {
              label,
              count,
              href: address(here, { tab: its, q: search }),
              current: its === tab,
            };
          })}
        />
        <Search
          action={here}
          label="Find a vehicle"
          placeholder="Plate or driver"
          value={search}
          keep={{ tab }}
        />
        {vehicles.length === 0 ? (
          <div className="px-5.5 pb-5 text-mute">
            <None {...{ tab, search, here, canAdd }} />
          </div>
        ) : (
          <DataTable
            cards
            label="Vehicles"
            columns={columns(base, tab)}
            rows={vehicles}
            rowKey={({ id }) => id}
            minWidth={1060}
          />
        )}
        <Pages
          page={page}
          perPage={per_page}
          total={total}
          href={(page) => address(here, { tab, q: search, page })}
        />
      </section>
    </>
  );
}
