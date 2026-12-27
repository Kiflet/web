import type { Schema } from "@kiflet/api";

type Load = Schema<"MapShipment">;
type Driver = Schema<"MapDriver">;
export type Fleet = Pick<Schema<"FleetMap">, "drivers" | "shipments">;

// Which loads and drivers a map shows; empty for all.
export interface FleetFilter {
  loads: "" | "road" | "trouble" | "waiting";
  driver: string;
  region: string;
}
export const EVERYTHING: FleetFilter = { loads: "", driver: "", region: "" };

export const isNarrowed = (filter: FleetFilter) => Object.values(filter).some(Boolean);

const hasLeft = ({ status }: Load) => status.code !== "assigned";
const inTrouble = ({ status, late }: Load) =>
  late || ["delayed", "issue"].includes(status.code);

const which: Record<FleetFilter["loads"], (load: Load) => boolean> = {
  "": () => true,
  road: hasLeft,
  trouble: inTrouble,
  waiting: (load) => !hasLeft(load),
};

export const loadsOf = ({ shipments }: Fleet, driver: string) =>
  shipments.filter(({ driver_id }) => driver_id === driver);

// A driver is there with a load that is, and in their region with whatever they carry;
// without a choice of loads, also with none.
export function narrowed(fleet: Fleet, { loads, driver, region }: FleetFilter): Fleet {
  const shipments = fleet.shipments.filter(
    (load) =>
      which[loads](load) &&
      (!driver || load.driver_id === driver) &&
      (!region || load.regions.includes(region)),
  );
  const carrying = new Set(shipments.map(({ driver_id }) => driver_id));
  const there = (d: Driver) =>
    carrying.has(d.id) ||
    (region
      ? d.region === region && (!loads || loadsOf(fleet, d.id).some(which[loads]))
      : !loads);
  return {
    shipments,
    drivers: fleet.drivers.filter((d) => (!driver || d.id === driver) && there(d)),
  };
}

export interface Lane {
  from: string;
  to: string;
  // Where each is, in percent from the first town, whichever way it goes.
  loads: { load: Load; at: number; back: boolean }[];
}

const town = ({ town }: Schema<"MapPlace">) => town ?? "Elsewhere";
const worst = ({ loads }: Lane) => loads.filter(({ load }) => inTrouble(load)).length;

// Those that have left, by the road they are on: the ones with trouble first, then the
// busiest. A road is named the way most of its trucks go.
export function lanes(shipments: Load[]): Lane[] {
  const roads = new Map<string, Load[]>();
  for (const load of shipments.filter(hasLeft)) {
    const ends = [town(load.origin), town(load.destination)].sort().join("\n");
    roads.set(ends, [...(roads.get(ends) ?? []), load]);
  }
  return [...roads]
    .map(([ends, loads]): Lane => {
      const [a, b] = ends.split("\n") as [string, string];
      const there = loads.filter(({ origin }) => town(origin) === a).length;
      const [from, to] = there * 2 >= loads.length ? [a, b] : [b, a];
      return {
        from,
        to,
        loads: loads.map((load) => {
          const back = town(load.origin) !== from;
          const done = load.progress ?? 0;
          return { load, back, at: back ? 100 - done : done };
        }),
      };
    })
    .sort(
      (a, b) =>
        worst(b) - worst(a) ||
        b.loads.length - a.loads.length ||
        `${a.from} ${a.to}`.localeCompare(`${b.from} ${b.to}`),
    );
}

// The same places in the same order, but none closer to the next than `gap` where
// there is room, so that a truck doesn't hide another.
export function apart(places: number[], gap: number, from = 0, to = 100): number[] {
  const space = Math.min(gap, (to - from) / Math.max(1, places.length - 1));
  const order = places.map((_, i) => i).sort((a, b) => places[a]! - places[b]!);
  const spread = [...places];
  let least = from;
  for (const i of order) {
    spread[i] = Math.max(least, places[i]!);
    least = spread[i] + space;
  }
  let most = to;
  for (const i of order.toReversed()) {
    spread[i] = Math.min(most, spread[i]!);
    most = spread[i] - space;
  }
  return spread;
}
