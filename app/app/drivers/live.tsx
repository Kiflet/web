"use client";

import type { Schema } from "@kiflet/api";
import type { ComponentProps } from "react";

import { DriverPage } from "@/components/drivers/driver-page";
import { RosterPage } from "@/components/drivers/roster-page";
import { useLive } from "@/lib/live/use-live";

// The list, as its address asks for it, kept up to date.
export function LiveRoster({
  roster,
  asOf,
  query,
  ...page
}: {
  roster: Schema<"DriverRoster">;
  asOf: number;
  query: { tab?: string; q?: string; page: number };
} & Pick<ComponentProps<typeof RosterPage>, "remind" | "base">) {
  const { data, now } = useLive(
    ["drivers", "roster", query],
    (api) => api.GET("/drivers/roster", { params: { query } }),
    roster,
    asOf,
  );
  return (
    <RosterPage roster={data} tab={query.tab} search={query.q} now={now} {...page} />
  );
}

// A driver, kept up to date.
export function LiveDriver({
  driver,
  asOf,
  ...page
}: { driver: Schema<"DriverDetail">; asOf: number } & Omit<
  ComponentProps<typeof DriverPage>,
  "driver" | "now"
>) {
  const { id } = driver;
  const { data, now } = useLive(
    ["drivers", id],
    (api) => api.GET("/drivers/{id}", { params: { path: { id } } }),
    driver,
    asOf,
  );
  return <DriverPage driver={data} now={now} {...page} />;
}
