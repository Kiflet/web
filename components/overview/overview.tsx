"use client";

import type { Schema } from "@kiflet/api";
import { Plus, Upload } from "lucide-react";

import { AlertList } from "@/components/alerts/alert-list";
import { Plate } from "@/components/road/plate";
import { shipmentColumns, shipmentMenu } from "@/components/shipments/columns";
import { History } from "@/components/shipments/history";
import { ButtonLink } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Figures } from "@/components/ui/figures";
import { Columns, PageHead, Panel } from "@/components/ui/panel";
import { Tabs } from "@/components/ui/tabs";
import { To } from "@/components/ui/to";
import { address } from "@/lib/address";
import { count, kilometres } from "@/lib/format/numbers";
import { ago, calendarDay, clock } from "@/lib/format/time";
import { localTime } from "@/lib/format/local";
import { Fleet, type FleetProps } from "./fleet";
import { useFirst } from "./rest";
import { SetUp } from "./set-up";

type Overview = Schema<"Overview">;

// "14 loads on the road, 3 need you".
function headline({ on_the_road, attention }: Schema<"OverviewFigures">): string {
  const road =
    on_the_road === 0
      ? "Nothing on the road"
      : `${count(on_the_road)} ${on_the_road === 1 ? "load" : "loads"} on the road`;
  if (attention === 0) return road;
  return `${road}, ${count(attention)} ${attention === 1 ? "needs" : "need"} you`;
}

const nothingHere: Record<string, string> = {
  active: "Nothing is on the road right now.",
  attention: "Nothing is late or has a problem.",
  waiting: "Every load has a driver and has left.",
  delivered: "Nothing has been delivered yet.",
};

function Loads({
  board: { tabs, tab, shipments, total, list_tab },
  progress,
  now,
  timeZone,
  base,
}: {
  board: Overview["board"];
  // As the road shows it, which is asked for more often.
  progress: Map<string, number | null>;
  now: Date;
  timeZone: string;
  base: string;
}) {
  return (
    <Panel
      title="Loads"
      flush
      actions={<To href={`${base}/shipments`}>All shipments</To>}
    >
      <Tabs
        stay
        label="Loads by where they are"
        className="px-3"
        views={tabs.map(({ code, label, count }) => ({
          label,
          count: count ?? undefined,
          href: address(base, { board: code === "active" ? undefined : code }),
          current: code === tab,
        }))}
      />
      {shipments.length === 0 ? (
        <p className="px-5.5 py-5 text-mute">{nothingHere[tab] ?? "Nothing is here."}</p>
      ) : (
        <DataTable
          cards
          label="Loads"
          columns={[...shipmentColumns({ now, timeZone, base }), shipmentMenu(base)]}
          rows={shipments.map((s) => ({
            ...s,
            progress: progress.get(s.id) ?? s.progress,
          }))}
          rowKey={({ id }) => id}
          minWidth={1080}
        />
      )}
      {total > shipments.length && (
        <p className="px-5.5 py-4 text-mute">
          {count(shipments.length)} of {count(total)}.{" "}
          <To href={address(`${base}/shipments`, { tab: list_tab })}>
            See them all in Shipments
          </To>
        </p>
      )}
    </Panel>
  );
}

const NEAR = 15;

function where({ near, near_km, seen_at }: Schema<"FreeDriver">, now: Date): string {
  if (!near || near_km === null || !seen_at) return "Not seen this week";
  const place =
    near_km < NEAR ? `In or near ${near}` : `${kilometres(near_km)} from ${near}`;
  return `${place}, ${ago(new Date(seen_at), now)}`;
}

function Free({
  drivers,
  total,
  onDuty,
  now,
  base,
}: {
  drivers: Overview["free_drivers"];
  total: number;
  onDuty: number;
  now: Date;
  base: string;
}) {
  const all = address(`${base}/drivers`, { tab: "available" });
  return (
    <Panel title="Free for a load" actions={<To href={all}>All free drivers</To>}>
      {drivers.length === 0 ? (
        <p className="text-mute">
          {onDuty === 0
            ? "No driver is on duty."
            : "Every driver on duty has something to carry."}
        </p>
      ) : (
        <ul className="list">
          {drivers.map((driver) => (
            <li key={driver.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <To href={`${base}/drivers/${driver.id}`} className="name">
                  {driver.name}
                </To>
                <p className="text-mute">{where(driver, now)}</p>
              </div>
              {driver.vehicle && <Plate number={driver.vehicle.plate} />}
            </li>
          ))}
        </ul>
      )}
      {total > drivers.length && (
        <p className="mt-3 text-mute">And {count(total - drivers.length)} more.</p>
      )}
    </Panel>
  );
}

// The dispatcher's first page: how things stand, and what needs them.
export function OverviewPage({
  overview,
  timeZone,
  ...fleet
}: { overview: Overview; timeZone: string } & FleetProps) {
  const { now, base } = fleet;
  const { figures, setup, alerts, open_alerts, board, activity } = overview;
  const reader = { language: "en", timeZone } as const;
  const { shown, rest } = useFirst(activity, 5, (more) => `Show ${more} more`);
  const shipments = (tab: string, sort?: string) =>
    address(`${base}/shipments`, { tab, sort });
  return (
    <>
      <PageHead
        title={headline(figures)}
        about={
          <p>
            {calendarDay(localTime(now, timeZone).slice(0, 10), {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
            , {clock(now, reader)}
          </p>
        }
        actions={
          <>
            <ButtonLink href={`${base}/shipments/import`}>
              <Upload aria-hidden />
              Import a list
            </ButtonLink>
            {/* The bar at the top has it where there is room. */}
            <ButtonLink
              look="primary"
              href={`${base}/shipments/new`}
              className="desk:hidden"
            >
              <Plus aria-hidden />
              New shipment
            </ButtonLink>
          </>
        }
      />
      {setup && <SetUp setup={setup} base={base} />}
      <Figures
        figures={[
          {
            value: count(figures.active),
            label: "Active loads",
            href: shipments("active"),
          },
          {
            value: count(figures.on_duty),
            of: figures.drivers,
            label: "Drivers on duty",
            href: `${base}/drivers`,
          },
          {
            value: count(figures.attention),
            label: "Late or with a problem",
            href: shipments("attention"),
            needsYou: figures.attention > 0,
          },
          {
            value: count(figures.waiting),
            label: "Waiting for a driver",
            href: shipments("pending"),
          },
          {
            value: count(figures.delivered_today),
            label: "Delivered today",
            href: shipments("delivered", "updated_desc"),
          },
        ]}
      />
      <Columns
        side={
          <Panel
            title="Needs you"
            flush
            actions={
              <To href={`${base}/alerts`}>
                {open_alerts > alerts.length ? `All ${count(open_alerts)}` : "All alerts"}
              </To>
            }
          >
            {alerts.length === 0 ? (
              <p className="px-5.5 pb-5 text-mute">Nothing needs you right now.</p>
            ) : (
              <AlertList alerts={alerts} now={now} base={base} brief />
            )}
          </Panel>
        }
      >
        <Fleet {...fleet} />
      </Columns>
      <Loads
        board={board}
        progress={
          new Map(fleet.fleet.shipments.map(({ id, progress }) => [id, progress]))
        }
        now={now}
        timeZone={timeZone}
        base={base}
      />
      <Columns
        side={
          <Free
            drivers={overview.free_drivers}
            total={overview.free_driver_count}
            onDuty={figures.on_duty}
            now={now}
            base={base}
          />
        }
      >
        <Panel title="Just now">
          {activity.length === 0 ? (
            <p className="text-mute">What happens to your loads shows here.</p>
          ) : (
            <History
              items={shown.map(({ event, shipment }) => ({
                ...event,
                of: {
                  label: shipment.tracking_number,
                  href: `${base}/shipments/${shipment.id}`,
                },
              }))}
              now={now}
              reader={reader}
            />
          )}
          {rest && <div className="mt-3">{rest}</div>}
        </Panel>
      </Columns>
    </>
  );
}
