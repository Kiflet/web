import type { Schema } from "@kiflet/api";
import { describe, expect, it } from "vitest";

import {
  again,
  bookingBody,
  bookingValues,
  pieces,
  roadTime,
  routeOf,
  townNamed,
} from "./booking";

const zone = "Africa/Addis_Ababa";

const shipment = {
  priority: { code: "high", label: "High" },
  origin: { city: "Addis Ababa", address: "Kality", lat: 8.9, lng: 38.76 },
  destination: { city: "Mekelle", address: "Industrial park", lat: 13.5, lng: 39.47 },
  customer: { name: "Mekelle Steel", phone: "0922334455" },
  receiver: { name: "Tana Wholesale", phone: "0918330022" },
  cargo: {
    description: "Rebar",
    weight_kg: 18_000,
    pieces: 450,
    unit: "bars",
    value_santim: 145_000_050,
  },
  instructions: "Gate 3",
  planned_pickup: "2026-12-28T06:00:00Z",
  estimated_delivery: "2026-12-29T15:00:00Z",
} as Schema<"Shipment">;

const overview = {
  shipment,
  origin_pinned: false,
  destination_pinned: true,
  due_by_office: true,
};

const town = (name: string, ...other_names: string[]) => ({
  name,
  other_names,
  region: "",
  lat: 0,
  lng: 0,
});
const towns = [town("Addis Ababa", "አዲስ አበባ"), town("Adama", "Nazret")];

describe("a booking", () => {
  it("is what the form shows of a shipment, and back", () => {
    const values = bookingValues(overview, zone);
    expect(values).toMatchObject({
      planned_pickup: "2026-12-28T09:00",
      estimated_delivery: "2026-12-29T18:00",
      cargo_pieces: "450 bars",
      cargo_value: "1450000.5",
      origin_lat: "",
      destination_lat: "13.5",
    });
    expect(bookingBody(values, zone)).toEqual({
      priority: "high",
      origin: { city: "Addis Ababa", address: "Kality", lat: null, lng: null },
      destination: shipment.destination,
      customer: shipment.customer,
      receiver: shipment.receiver,
      cargo: shipment.cargo,
      instructions: "Gate 3",
      planned_pickup: "2026-12-28T06:00:00.000Z",
      estimated_delivery: "2026-12-29T15:00:00.000Z",
    });
  });

  it("leaves an estimated time to be estimated again, and one more to its day", () => {
    const values = bookingValues({ ...overview, due_by_office: false }, zone);
    expect(values.estimated_delivery).toBe("");
    expect(bookingBody(values, zone).estimated_delivery).toBeNull();
    expect(again(values)).toMatchObject({
      planned_pickup: "",
      customer_name: "Mekelle Steel",
    });
  });

  it("has no receiver unless someone else receives it", () => {
    const values = { ...bookingValues(overview, zone), has_receiver: undefined };
    expect(bookingBody(values, zone).receiver).toBeNull();
  });
});

it("reads pieces as people write them", () => {
  expect(pieces("1,200 bags")).toEqual({ pieces: 1200, unit: "bags" });
  expect(pieces("152")).toEqual({ pieces: 152, unit: "" });
  expect(pieces("bales")).toEqual({ pieces: 0, unit: "bales" });
  expect(pieces("")).toEqual({ pieces: 0, unit: "" });
});

it("knows a town by any of its names, and a route by two of them", () => {
  expect(townNamed(towns, " nazret ")?.name).toBe("Adama");
  expect(townNamed(towns, "Nazr")).toBeUndefined();
  const values = { origin_city: "አዲስ አበባ", destination_city: "Nazret" };
  expect(routeOf(values, towns, zone)).toEqual({ from: "Addis Ababa", to: "Adama" });
  expect(routeOf({ ...values, destination_city: "Addis" }, towns, zone)).toBeUndefined();
  expect(
    routeOf({ ...values, destination_city: "Addis Ababa" }, towns, zone),
  ).toBeUndefined();
});

it("writes a time on the road", () => {
  expect([0.4, 9.3, 23.7, 28, 50.2].map(roadTime)).toEqual([
    "1 h",
    "9 h",
    "1 day",
    "1 day 4 h",
    "2 days 2 h",
  ]);
});
