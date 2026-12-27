import type { operations, Schema } from "@kiflet/api";

import { address, type Chosen } from "./address";

// What the shipments page's address asks for, by the names the API gives it, in
// the order it writes them: a saved view is this too, without the page.
const FILTERS = ["driver", "vehicle", "priority", "origin", "destination", "from", "to"];
const NAMES = ["tab", "q", ...FILTERS, "sort"] as const;

export type ShipmentQuery = Omit<
  NonNullable<operations["getShipmentBoard"]["parameters"]["query"]>,
  "per_page"
>;
export type Sort = NonNullable<ShipmentQuery["sort"]>;

type Asked = Record<string, string | string[] | undefined>;

// The API refuses a value it doesn't know, so it isn't checked here.
export function shipmentQuery(asked: Asked): ShipmentQuery {
  const all = (name: string) =>
    [asked[name] ?? []]
      .flat()
      .map((value) => value.trim())
      .filter(Boolean);
  const query: Record<string, unknown> = {};
  for (const name of NAMES) {
    const [value] = all(name);
    if (value) query[name] = value;
  }
  // All of them is the page without a tab.
  if (query.tab === "all") delete query.tab;
  const status = all("status");
  if (status.length > 0) query.status = status;
  const page = Math.trunc(Number(all("page")[0]));
  if (page > 1) query.page = page;
  return query as ShipmentQuery;
}

// Whether anything but the tab narrows the list.
export const narrowed = (query: ShipmentQuery) =>
  Boolean(query.q || query.status) ||
  FILTERS.some((name) => query[name as keyof ShipmentQuery]);

// The same list, but for what is changed, from its first page.
export const shipmentsAt = (
  path: string,
  query: ShipmentQuery,
  change: ShipmentQuery = {},
) => address(path, { ...query, page: undefined, ...change } as Chosen);

// A list as a saved view keeps it: what it asks for in one order, without its page.
export function viewOf(query: ShipmentQuery | string): string {
  const asked = new URLSearchParams(
    typeof query === "string" ? query : shipmentsAt("", query).slice(1),
  );
  asked.sort();
  return asked.toString();
}

export const PER_PAGE = 25;

// The columns that aren't shown, which this browser remembers.
export const COLUMNS_COOKIE = "shipment-columns-hidden";

// A number typed in any of the ways people write it, as the list shows it.
export function searchedFor(q = ""): string {
  const digits = q.replace(/[\s().-]/g, "");
  const local = /^(?:\+?251|0)?([79]\d{8})$/.exec(digits)?.[1];
  return local ? `0${local}` : q;
}

// The parts of a shipment's page, by the address of each.
export const TABS = ["overview", "activity", "documents", "charges"] as const;
export type Tab = (typeof TABS)[number];

// Where the truck is on a road with a place for each stage: at its own, and between
// leaving and arriving as far along as the load is.
export function truckAt({ stages, progress }: Schema<"Trip">): number {
  const place = 100 / stages.length;
  const now = stages.findIndex(({ current }) => current);
  const stage = now < 0 ? stages.findLastIndex(({ done }) => done) : now;
  const on = stages[stage]?.code === "in_transit" ? (progress ?? 0) / 100 : 0;
  return place * (stage + 0.5 + on);
}
