"use client";

import type { Schema } from "@kiflet/api";

import { HealthPage } from "@/components/platform/health";
import { useLive } from "@/lib/live/use-live";

const EVERY = 15_000;

export function LiveHealth({
  health,
  asOf,
}: {
  health: Schema<"PlatformHealth">;
  asOf: number;
}) {
  const { data, now } = useLive(
    ["platform", "health"],
    (api) => api.GET("/platform/health"),
    health,
    asOf,
    { every: () => EVERY },
  );
  return <HealthPage health={data} now={now} base="/platform" />;
}
