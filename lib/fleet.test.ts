import type { Schema } from "@kiflet/api";
import { describe, expect, it } from "vitest";

import { apart, EVERYTHING, isNarrowed, lanes, narrowed } from "./fleet";

const place = (town: string | null) => ({ town, lat: 9, lng: 39 });

function load(
  id: string,
  from: string | null,
  to: string | null,
  more: Partial<Schema<"MapShipment">> = {},
): Schema<"MapShipment"> {
  return {
    id,
    tracking_number: `ET-${id}`,
    status: { code: "in_transit", label: "On the road" },
    priority: { code: "normal", label: "Normal" },
    customer: "Adama Flour Mill",
    origin: place(from),
    destination: place(to),
    due: null,
    late: false,
    driver_id: id,
    driver_name: `Driver ${id}`,
    progress: 40,
    regions: ["Oromia"],
    ...more,
  };
}

const driver = (id: string, region = "Oromia") =>
  ({ id, name: `Driver ${id}`, region }) as Schema<"MapDriver">;

const assigned = { status: { code: "assigned", label: "Assigned" }, progress: null };

describe("the roads", () => {
  it("has one for both ways, named the way most go", () => {
    const [road, ...others] = lanes([
      load("1", "Djibouti", "Adama", { progress: 30 }),
      load("2", "Djibouti", "Adama", { progress: null }),
      load("3", "Adama", "Djibouti", { progress: 25 }),
    ]);
    expect(others).toEqual([]);
    expect([road!.from, road!.to]).toEqual(["Djibouti", "Adama"]);
    expect(road!.loads.map(({ at, back }) => [at, back])).toEqual([
      [30, false],
      [0, false],
      [75, true],
    ]);
  });

  it("puts trouble first, then the busiest, and leaves out what hasn't left", () => {
    const names = lanes([
      load("1", "Adama", "Jimma"),
      load("2", "Adama", "Mekelle"),
      load("3", "Mekelle", "Adama"),
      load("4", "Adama", "Gondar", { late: true }),
      load("5", "Adama", null),
      load("6", "Adama", "Harar", assigned),
    ]).map(({ from, to }) => `${from} ${to}`);
    expect(names).toEqual([
      "Adama Gondar",
      "Adama Mekelle",
      "Adama Elsewhere",
      "Adama Jimma",
    ]);
  });

  it("keeps trucks apart, in their order and on the road", () => {
    expect(apart([50, 50, 10], 9)).toEqual([50, 59, 10]);
    expect(apart([100, 98], 9)).toEqual([100, 91]);
    expect(apart([0, 0, 0], 60)).toEqual([0, 50, 100]);
    expect(apart([], 9)).toEqual([]);
    expect(apart([30], 9)).toEqual([30]);
  });
});

describe("the map", () => {
  const fleet = {
    drivers: [driver("1"), driver("2", "Afar"), driver("3"), driver("4", "Afar")],
    shipments: [
      load("1", "Adama", "Jimma"),
      load("2", "Adama", "Mekelle", { late: true, regions: ["Oromia", "Tigray"] }),
      load("3", "Adama", "Harar", { ...assigned, regions: ["Oromia", "Harari"] }),
    ],
  };
  const shown = (of: Partial<typeof EVERYTHING>) => {
    const { drivers, shipments } = narrowed(fleet, { ...EVERYTHING, ...of });
    const ids = (all: { id: string }[]) => all.map(({ id }) => id).join("");
    return `${ids(drivers)}/${ids(shipments)}`;
  };

  it.each([
    [{}, "1234/123"],
    [{ loads: "road" }, "12/12"],
    [{ loads: "trouble" }, "2/2"],
    [{ loads: "waiting" }, "3/3"],
    [{ driver: "4" }, "4/"],
    [{ driver: "1", loads: "waiting" }, "/"],
    // Those there, and those whose load comes from there or goes there.
    [{ region: "Afar" }, "24/"],
    [{ region: "Tigray" }, "2/2"],
    [{ region: "Afar", loads: "road" }, "2/"],
  ] as const)("with %j shows %s", (filter, expected) => {
    expect(shown(filter)).toBe(expected);
  });

  it("says whether anything is chosen", () => {
    expect(isNarrowed(EVERYTHING)).toBe(false);
    expect(isNarrowed({ ...EVERYTHING, region: "Afar" })).toBe(true);
  });
});
