import type { Schema } from "@kiflet/api";
import { expect, it } from "vitest";

import { toTracked } from "./view";

const load: Schema<"TrackedShipment"> = {
  tracking_number: "ET-20261226-WH2K66P79S",
  language: "en",
  carrier: { name: "Abay Freight PLC", phone: "0911000002" },
  status: { code: "in_transit", label: "In transit" },
  late: false,
  origin: { town: "Addis Ababa", lat: 9.03, lng: 38.74 },
  destination: { town: "Mekelle", lat: 13.4967, lng: 39.4753 },
  expected_at: "2026-12-27T11:20:00Z",
  delivered_at: null,
  confirmed: false,
  confirm_by_text: true,
  km_left: 505,
  last_seen: {
    place: "25 km from Debre Sina",
    lat: 10.05,
    lng: 39.9,
    at: "2026-12-26T06:04:57Z",
  },
  steps: [
    { code: "booked", label: "Booked", state: "done", at: "2026-12-25T17:10:17Z" },
    { code: "on_the_way", label: "On the way", state: "now", at: null },
  ],
  updates: [
    {
      at: "2026-12-26T06:07:57Z",
      event: { code: "delayed", label: "Delayed" },
      detail: "Road conditions",
    },
  ],
};

it("shows a load on the road, and where it was seen", () => {
  expect(toTracked(load)).toMatchObject({
    late: false,
    reason: undefined,
    kilometresLeft: 505,
    seen: { place: "25 km from Debre Sina" },
    journey: { from: { at: [9.03, 38.74] }, truck: [10.05, 39.9] },
  });
});

it("is late when its time has passed or its driver says so, and why", () => {
  expect(toTracked({ ...load, late: true })).toMatchObject({ late: true });
  for (const code of ["delayed", "issue"]) {
    expect(toTracked({ ...load, status: { code, label: "Delayed" } })).toMatchObject({
      late: true,
      reason: "Road conditions",
    });
  }
});

it("leaves out what isn't known", () => {
  const shown = toTracked({
    ...load,
    carrier: { name: "Abay", phone: "" },
    destination: { town: "Somewhere", lat: null, lng: null },
    km_left: null,
    expected_at: null,
  });
  expect(shown.company.phone).toBeUndefined();
  expect(shown.journey).toBeUndefined();
  expect(shown.expected).toBeUndefined();
  expect(shown.steps[1]?.at).toBeUndefined();
});
