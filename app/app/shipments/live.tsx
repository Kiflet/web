"use client";

import { useState, type ComponentProps } from "react";

import { Board } from "@/components/shipments/board";
import { useLive } from "@/lib/live/use-live";
import { PER_PAGE } from "@/lib/shipments";

// The list as its address asks for it, kept up to date, but for while some of it is
// ticked.
export function LiveBoard({
  board,
  asOf,
  ...page
}: { asOf: number } & Omit<ComponentProps<typeof Board>, "now" | "ticked" | "onTick">) {
  const { query } = page;
  // Another list, or this one after they were assigned, starts with none.
  const [ticks, setTicks] = useState({ asOf, ids: [] as string[] });
  const ticked = ticks.asOf === asOf ? ticks.ids : [];
  const { data, now } = useLive(
    ["shipments", "board", query],
    (api) =>
      api.GET("/shipments/board", {
        params: { query: { ...query, per_page: PER_PAGE } },
      }),
    board,
    asOf,
    { inUse: ticked.length > 0 },
  );
  return (
    <Board
      board={data}
      now={now}
      ticked={ticked}
      onTick={(ids) => setTicks({ asOf, ids })}
      {...page}
    />
  );
}
