import type { Schema } from "@kiflet/api";
import { MessageSquareText, Phone, UserPlus } from "lucide-react";
import Link from "next/link";

import { Group } from "@/components/fleet/group";
import { PaperDate, PapersDue } from "@/components/fleet/paper";
import { Plate } from "@/components/road/plate";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Act } from "@/components/ui/form";
import { PageHead } from "@/components/ui/panel";
import { Pages } from "@/components/ui/pages";
import { Search } from "@/components/ui/search";
import { Tabs } from "@/components/ui/tabs";
import { To } from "@/components/ui/to";
import { address } from "@/lib/address";
import { count } from "@/lib/format/numbers";
import { ago } from "@/lib/format/time";
import type { About } from "@/components/people/ask-first";

type Roster = Schema<"DriverRoster">;
type Driver = Schema<"RosterDriver">;

const firstName = (name: string) => name.split(" ")[0]!;

// The end of its number, which people say on the phone.
const shortRef = (trackingNumber: string) => trackingNumber.slice(-4);

function Load({ driver, base }: { driver: Driver; base: string }) {
  const { group, current_load, active_loads, name } = driver;
  if (!current_load)
    return (
      group.code === "available" && (
        <To
          href={address(`${base}/shipments`, { tab: "pending" })}
          aria-label={`Give a trip to ${name}`}
        >
          Give a trip
        </To>
      )
    );
  const { id, tracking_number, status } = current_load;
  return (
    <>
      <To href={`${base}/shipments/${id}`} className="number">
        {shortRef(tracking_number)}
      </To>{" "}
      {status.label}
      {active_loads > 1 && <span className="under">{active_loads} active loads</span>}
    </>
  );
}

function LastSeen({ driver, now }: { driver: Driver; now: Date }) {
  const { last_sync_at, last_seen, battery, location_off } = driver;
  if (!last_sync_at) return <span className="text-mute">Not signed in yet</span>;
  const heard = ago(new Date(last_sync_at), now);
  return (
    <>
      {last_seen
        ? `${last_seen.inside ? "In" : "Near"} ${last_seen.town}`
        : driver.connection.label}
      <span className="under">
        {[heard, battery !== null && `${battery}% battery`].filter(Boolean).join(" · ")}
        {location_off && (
          <strong className="font-semibold text-bad-ink"> · location off</strong>
        )}
      </span>
    </>
  );
}

const columns = (base: string, now: Date): Column<Driver>[] => [
  {
    title: "Driver",
    width: 18,
    cell: ({ id, name, phone }) => (
      <>
        <Link href={`${base}/drivers/${id}`} className="name">
          {name}
        </Link>
        <span className="under">{phone}</span>
      </>
    ),
  },
  { title: "Now", width: 14, cell: ({ group }) => <Group {...group} /> },
  { title: "Shipment", width: 16, cell: (d) => <Load driver={d} base={base} /> },
  {
    title: "Usual vehicle",
    width: 14,
    wide: true,
    cell: ({ vehicle }) => vehicle && <Plate number={vehicle.plate} />,
  },
  { title: "Last seen", width: 19, cell: (d) => <LastSeen driver={d} now={now} /> },
  {
    title: "Licence until",
    width: 13,
    wide: true,
    cell: ({ licence }) => <PaperDate paper={licence} />,
  },
  {
    title: "",
    width: 6,
    right: true,
    cell: ({ name, phone }) =>
      phone && (
        <a className="icon-btn" href={`tel:${phone}`} aria-label={`Call ${name}`}>
          <Phone aria-hidden />
        </a>
      ),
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
        No driver matches “{search}”.{" "}
        <Link href={address(here, { tab })}>Clear the search</Link>
      </p>
    );
  if (tab) return <p>No driver is here right now.</p>;
  return (
    <p>
      No drivers yet. Add them with their phone numbers: each gets a PIN by SMS and signs
      in to the driver app.{" "}
      {canAdd && <Link href={`${here}/new`}>Add the first one</Link>}
    </p>
  );
}

export function RosterPage({
  roster: { tabs, places, licences_due, drivers, page, per_page, total, actions },
  tab = "",
  search = "",
  now,
  remind,
  base,
}: {
  roster: Roster;
  // The tab that is open: all but the inactive without one.
  tab?: string;
  search?: string;
  now: Date;
  // Texts a driver to renew their licence.
  remind: About<[id: string]>;
  base: string;
}) {
  const here = `${base}/drivers`;
  const canAdd = actions.includes("add_driver");
  return (
    <>
      <PageHead
        title="Drivers"
        about={`${count(places.used)} of ${count(places.allowed)} places on your ${places.plan} plan are taken`}
        actions={
          <>
            {actions.includes("message_drivers") && (
              <ButtonLink href={`${here}/message`}>
                <MessageSquareText aria-hidden />
                Message drivers
              </ButtonLink>
            )}
            {canAdd && (
              <ButtonLink look="primary" href={`${here}/new`}>
                <UserPlus aria-hidden />
                Add a driver
              </ButtonLink>
            )}
          </>
        }
      />
      <PapersDue
        title="Licences running out"
        papers={licences_due.flatMap(({ id, name, licence, actions }) =>
          licence
            ? {
                key: id,
                subject: (
                  <>
                    <Link href={`${here}/${id}`}>{name}</Link>’s driving licence
                  </>
                ),
                until: licence.until,
                state: licence.state,
                about:
                  licence.state.code === "lapsed"
                    ? "They can’t be given trips until the new one is recorded."
                    : undefined,
                action: (
                  <span className="flex flex-wrap items-center gap-4">
                    {actions.includes("remind_licence") && (
                      <Act
                        action={remind.bind(null, id)}
                        doing="Sending…"
                        label={`Send a reminder to ${firstName(name)}`}
                      >
                        Send a reminder
                      </Act>
                    )}
                    {actions.includes("edit") && (
                      <Link
                        href={`${here}/${id}/edit`}
                        aria-label={`Record the new date of ${name}’s licence`}
                      >
                        Record the new date
                      </Link>
                    )}
                  </span>
                ),
              }
            : [],
        )}
        more={`And ${count(licences_due.length - 3)} more.`}
      />
      <section className="panel panel-flush">
        <Tabs
          label="Drivers by what they are doing"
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
          label="Find a driver"
          placeholder="Name or phone"
          value={search}
          keep={{ tab }}
        />
        {drivers.length === 0 ? (
          <div className="px-5.5 pb-5 text-mute">
            <None {...{ tab, search, here, canAdd }} />
          </div>
        ) : (
          <DataTable
            cards
            label="Drivers"
            columns={columns(base, now)}
            rows={drivers}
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
