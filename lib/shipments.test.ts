import { describe, expect, it } from "vitest";

import {
  narrowed,
  searchedFor,
  shipmentQuery,
  shipmentsAt,
  truckAt,
  viewOf,
} from "./shipments";

describe("what the shipments page's address asks for", () => {
  it("leaves out what isn't filled in, and what it doesn't know", () => {
    expect(
      shipmentQuery({ tab: "all", q: " 7K3M ", driver: "", colour: "red", page: "1" }),
    ).toEqual({ q: "7K3M" });
    expect(shipmentQuery({ status: ["pending", "issue"], page: "3" })).toEqual({
      status: ["pending", "issue"],
      page: 3,
    });
    expect(shipmentQuery({ status: "issue", page: "-2" })).toEqual({ status: ["issue"] });
  });

  it("starts at the first page of another list", () => {
    const query = { tab: "active", status: ["issue", "delayed"], page: 4 };
    expect(shipmentsAt("/app/shipments", query)).toBe(
      "/app/shipments?tab=active&status=issue&status=delayed",
    );
    expect(shipmentsAt("/app/shipments", query, { tab: undefined, page: 2 })).toBe(
      "/app/shipments?status=issue&status=delayed&page=2",
    );
  });

  it("knows a saved view, whatever the order it is written in", () => {
    const query = { q: "Dire Dawa", tab: "active", sort: "eta_asc", page: 2 } as const;
    expect(viewOf(query)).toBe(viewOf("tab=active&q=Dire+Dawa&sort=eta_asc"));
    expect(viewOf(query)).not.toBe(viewOf("tab=active&q=Dire+Dawa"));
  });

  it("is narrowed by anything but its tab, its order and its page", () => {
    expect(narrowed({ tab: "active", sort: "priority", page: 2 })).toBe(false);
    expect(narrowed({ vehicle: "7" })).toBe(true);
    expect(narrowed({ status: ["issue"] })).toBe(true);
  });
});

it("marks a phone number however it was typed", () => {
  for (const typed of ["+251 91 234 5601", "0912-345-601", "912345601"])
    expect(searchedFor(typed)).toBe("0912345601");
  expect(searchedFor("7K3M")).toBe("7K3M");
});

describe("where the truck is on the road of a shipment's stages", () => {
  const codes = ["pending", "assigned", "in_transit", "arrived", "delivered"];
  // So far along the stages; the last of them isn't a current one, but done.
  const trip = (reached: number, progress: number | null = null) => ({
    stages: codes.map((code, i) => ({
      code,
      label: code,
      at: null,
      done: i <= reached,
      current: i === reached && i < codes.length - 1,
    })),
    progress,
    total_km: null,
    left_km: null,
    last_seen: null,
    tolerance_m: 500,
  });

  it("is at its stage, and on the way as far on as the load is", () => {
    expect(truckAt(trip(0))).toBe(10);
    expect(truckAt(trip(2))).toBe(50);
    expect(truckAt(trip(2, 50))).toBe(60);
    expect(truckAt(trip(3, 100))).toBe(70);
    expect(truckAt(trip(4, 100))).toBe(90);
  });
});
