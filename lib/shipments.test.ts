import { describe, expect, it } from "vitest";

import { narrowed, searchedFor, shipmentQuery, shipmentsAt, viewOf } from "./shipments";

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
