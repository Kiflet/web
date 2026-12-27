"use client";

import type { Schema } from "@kiflet/api";
import { Phone, X } from "lucide-react";
import { useId, useRef, useState } from "react";

import { FleetMap } from "@/components/map";
import { Lane, RoadKey } from "@/components/road/road";
import type { Going } from "@/components/road/truck";
import { goingOf } from "@/components/shipments/going";
import { IconButton } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { Status } from "@/components/ui/status";
import { To } from "@/components/ui/to";
import {
  apart,
  EVERYTHING,
  isNarrowed,
  lanes,
  loadsOf,
  narrowed,
  type FleetFilter,
} from "@/lib/fleet";
import { cx } from "@/lib/cx";
import { count } from "@/lib/format/numbers";
import { ago } from "@/lib/format/time";
import { usePosition } from "@/lib/live/positions";
import type { Tiles } from "@/lib/map/tiles";
import { FLEET_COOKIE, type FleetView } from "@/lib/overview";
import { remember } from "@/lib/remember";
import { useFirst } from "./rest";

type Load = Schema<"MapShipment">;
type Driver = Schema<"MapDriver">;

const doing: Record<Going, string> = {
  ok: "",
  late: ", late",
  issue: ", with a problem",
};

// What someone who can't see the road is told of a truck on it.
const words = (load: Load) =>
  `${load.driver_name ?? load.tracking_number} to ${load.destination.town ?? "the drop-off"}` +
  (load.progress === null ? "" : `, ${load.progress}% of the way`) +
  doing[goingOf(load)];

// How far apart two trucks are drawn at least, in percent of the road.
const GAP = 9;

function Road({ loads, base }: { loads: Load[]; base: string }) {
  const { shown, rest } = useFirst(lanes(loads), 6, (more) =>
    more === 1 ? "Show 1 more road" : `Show ${more} more roads`,
  );
  if (shown.length === 0)
    return (
      <p className="text-mute">
        Nothing is on the road right now. A truck shows here once its driver leaves.
      </p>
    );
  return (
    <>
      <div className="flex flex-col gap-6">
        {shown.map(({ from, to, loads }) => {
          // Those that go one way are beside those that go the other.
          const placed = [false, true].flatMap((way) => {
            const its = loads.filter(({ back }) => back === way);
            const places = apart(
              its.map(({ at }) => at),
              GAP,
            );
            return its.map((each, i) => ({ ...each, at: places[i]! }));
          });
          return (
            <Lane
              key={`${from} ${to}`}
              from={from}
              to={to}
              trucks={placed.map(({ load, at, back }) => ({
                at,
                back,
                going: goingOf(load),
                href: `${base}/shipments/${load.id}`,
                label: words(load),
              }))}
            />
          );
        })}
      </div>
      {rest && <div className="mt-4.5">{rest}</div>}
      <RoadKey>Trucks sit where they were last heard from.</RoadKey>
    </>
  );
}

const worstOf = (loads: Load[]): Going =>
  loads.reduce<Going>((worst, load) => {
    const going = goingOf(load);
    return worst === "issue" || going === "ok" ? worst : going;
  }, "ok");

function Card({
  driver,
  loads,
  now,
  base,
  onClose,
}: {
  driver: Driver;
  loads: Load[];
  now: Date;
  base: string;
  onClose: () => void;
}) {
  const { id, name, phone, battery, paused, power_saving } = driver;
  const { at, speed_kph } = usePosition(id, driver) ?? driver;
  return (
    <section className="map-card" aria-label={name}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <To href={`${base}/drivers/${id}`} className="font-semibold">
            {name}
          </To>
          <p className="text-mute">
            {`There ${ago(new Date(at), now)}`}
            {(speed_kph ?? 0) > 3 && `, at ${Math.round(speed_kph!)} km/h`}
          </p>
        </div>
        <IconButton label={`Close ${name}`} onClick={onClose}>
          <X aria-hidden />
        </IconButton>
      </div>
      {battery !== null && (
        <p>
          Battery {battery}%{power_saving && ", saving it: a position every 15 minutes"}
        </p>
      )}
      {paused && (
        <p className="font-semibold text-bad-ink">Their location is turned off</p>
      )}
      {loads.length === 0 ? (
        <p>Nothing to carry.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {loads.map(({ id, tracking_number, destination, status }) => (
            <li key={id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <To href={`${base}/shipments/${id}`} className="number">
                {tracking_number.slice(-4)}
              </To>
              {destination.town && <span>to {destination.town}</span>}
              <Status {...status} />
            </li>
          ))}
        </ul>
      )}
      {phone && (
        <a className="btn mt-3" href={`tel:${phone}`}>
          <Phone aria-hidden />
          Call {name.split(" ")[0]}
        </a>
      )}
    </section>
  );
}

const signs = [
  ["map-driver-live", "Online"],
  ["map-driver-stale", "Quiet"],
  ["map-driver-offline", "Offline"],
];

function OnTheMap({
  fleet,
  trails,
  onFollow,
  tiles,
  now,
  base,
}: Omit<FleetProps, "view">) {
  const [filter, setFilter] = useState(EVERYTHING);
  const [chosen, choose] = useState<string>();
  const map = useRef<HTMLDivElement>(null);
  const { drivers, shipments } = narrowed(fleet, filter);
  const driver = drivers.find(({ id }) => id === chosen);
  const region = fleet.regions.find(({ name }) => name === filter.region);
  const follow = (id?: string) => {
    choose(id);
    onFollow(id === undefined ? [] : loadsOf(fleet, id).map(({ id }) => id));
  };
  const pick = (name: keyof FleetFilter) => ({
    name: `map-${name}`,
    value: filter[name],
    onChange: ({ target }: { target: HTMLSelectElement }) => {
      follow();
      setFilter({ ...filter, [name]: target.value });
    },
  });
  return (
    <>
      <div className="flex flex-wrap items-end gap-3 px-5.5 pb-4">
        <Select label="Which loads" className="flex-[1_1_135px]" {...pick("loads")}>
          <option value="">All that have a driver</option>
          <option value="road">On the road</option>
          <option value="trouble">Late or with a problem</option>
          <option value="waiting">Not collected yet</option>
        </Select>
        <Select label="Driver" className="flex-[1_1_135px]" {...pick("driver")}>
          <option value="">Every driver</option>
          {fleet.drivers.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
        <Select label="Region" className="flex-[1_1_135px]" {...pick("region")}>
          <option value="">Every region</option>
          {fleet.regions.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
        <p role="status" className="w-full text-mute empty:hidden">
          {isNarrowed(filter) &&
            `${count(drivers.length)} ${drivers.length === 1 ? "driver" : "drivers"} and ${count(shipments.length)} ${shipments.length === 1 ? "load" : "loads"}`}
        </p>
      </div>
      <div ref={map} className="map-with-card">
        <FleetMap
          drivers={drivers.map((driver) => {
            const going = worstOf(loadsOf(fleet, driver.id));
            return {
              driver,
              going,
              label: `${driver.name}: ${driver.connection.label}${doing[going]}`,
            };
          })}
          loads={shipments}
          chosen={driver?.id}
          onChoose={(id) => follow(id === chosen ? undefined : id)}
          trails={driver ? trails : NONE}
          center={fleet.center}
          bounds={region?.bounds}
          shows={JSON.stringify(filter)}
          tiles={tiles}
        />
        {driver && (
          <Card
            key={driver.id}
            driver={driver}
            loads={loadsOf(fleet, driver.id)}
            now={now}
            base={base}
            onClose={() => {
              follow();
              map.current
                ?.querySelector<HTMLElement>(".map-driver[aria-pressed='true']")
                ?.focus();
            }}
          />
        )}
      </div>
      <ul className="flex flex-wrap items-center gap-x-5.5 gap-y-2 px-5.5 py-4 text-sm text-mute">
        {signs.map(([look, words]) => (
          <li key={words} className="flex items-center gap-2">
            <span className={`map-driver map-driver-key ${look}`} />
            {words}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="map-driver map-driver-key map-driver-late" />
          Late
        </li>
        <li className="flex items-center gap-2">
          <span className="map-driver map-driver-key map-driver-issue" />
          Has a problem
        </li>
        <li>
          {fleet.drivers.length === 0
            ? "A driver shows here once their phone has sent a position."
            : "Choose a truck to see its loads and the road it drove."}
        </li>
      </ul>
    </>
  );
}

const NONE: Schema<"Trail">[] = [];

export interface FleetProps {
  fleet: Schema<"FleetMap">;
  // The roads driven with the loads that are followed.
  trails: Schema<"Trail">[];
  onFollow: (shipments: string[]) => void;
  // As this browser last had it.
  view: FleetView;
  tiles: Tiles;
  now: Date;
  base: string;
}

// Where every load is: along its road, or on the map.
export function Fleet({ view: first, ...props }: FleetProps) {
  const [view, setView] = useState(first);
  const title = useId();
  const show = (view: FleetView) => {
    remember(FLEET_COOKIE, view);
    setView(view);
    props.onFollow([]);
  };
  return (
    <Panel
      title="On the road"
      flush={view === "map"}
      // The map fills the height beside it; a few roads stay together.
      className={cx("flex flex-col", view === "map" && "flex-1")}
      actions={
        <div role="group" aria-labelledby={title} className="segmented">
          <span id={title} hidden>
            Show it as
          </span>
          {(
            [
              ["road", "Roads"],
              ["map", "Map"],
            ] as const
          ).map(([each, words]) => (
            <button
              key={each}
              type="button"
              aria-pressed={view === each}
              onClick={() => show(each)}
            >
              {words}
            </button>
          ))}
        </div>
      }
    >
      {view === "map" ? (
        <OnTheMap {...props} />
      ) : (
        <Road loads={props.fleet.shipments} base={props.base} />
      )}
    </Panel>
  );
}
