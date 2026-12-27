"use client";

import type { Schema } from "@kiflet/api";
import { useQueries } from "@tanstack/react-query";
import { useState, type ComponentProps } from "react";

import { OverviewPage } from "@/components/overview/overview";
import { fetched } from "@/lib/api/browser";
import { useLive } from "@/lib/live/use-live";

const trailOf = (ref: string) => ({
  queryKey: ["of-shipment", ref, "trail"],
  queryFn: () =>
    fetched<Schema<"Trail">>((api) =>
      api.GET("/shipments/{ref}/trail", { params: { path: { ref } } }),
    ),
});

// The overview, kept up to date. The trucks on its map move with each position; how
// far along they are is asked for more seldom (lib/live/messages.ts).
export function LiveOverview({
  overview,
  fleet,
  board,
  asOf,
  ...page
}: {
  overview: Schema<"Overview">;
  fleet: Schema<"FleetMap">;
  board?: string;
  asOf: number;
} & Pick<ComponentProps<typeof OverviewPage>, "view" | "tiles" | "timeZone">) {
  const { data, now } = useLive(
    ["overview", { board }],
    (api) => api.GET("/overview", { params: { query: { board } } }),
    overview,
    asOf,
  );
  const { data: map } = useLive(
    ["map", "fleet"],
    (api) => api.GET("/map/fleet"),
    fleet,
    asOf,
  );
  const [followed, follow] = useState<string[]>([]);
  const trails = useQueries({
    queries: followed.map(trailOf),
    combine: (results) => results.flatMap(({ data }) => data ?? []),
  });
  return (
    <OverviewPage
      {...page}
      overview={data}
      fleet={map}
      trails={trails}
      onFollow={follow}
      now={now}
      base="/app"
    />
  );
}
