"use client";

import { useState, type ComponentProps } from "react";

import { Board } from "@/components/shipments/board";
import { refuse } from "../../refuse";
import { base, now, savedViews, shipmentFilters } from "../../samples";

const given = {
  filters: shipmentFilters,
  views: savedViews,
  viewActions: { save: refuse, remove: refuse },
  assign: refuse,
  hiddenColumns: [],
  now,
  timeZone: "Africa/Addis_Ababa",
  base,
};

export function SampleBoard({
  start = [],
  ...page
}: Pick<ComponentProps<typeof Board>, "board" | "query" | "options"> & {
  // What is ticked.
  start?: string[];
}) {
  const [ticked, setTicked] = useState(start);
  return <Board {...given} {...page} ticked={ticked} onTick={setTicked} />;
}
