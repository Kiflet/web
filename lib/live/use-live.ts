"use client";

import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { fetched } from "@/lib/api/browser";

const MINUTE = 60_000;

// What the server drew a part of a page with, kept up to date while it is open:
// the live socket has it fetched again (messages.ts). `asOf` is when the server
// asked for it. `now` is what "4 min ago" counts from.
export function useLive<T>(
  key: QueryKey,
  ask: Parameters<typeof fetched<T>>[0],
  drawn: T,
  asOf: number,
): { data: T; now: Date } {
  const queries = useQueryClient();
  const name = JSON.stringify(key);
  // Drawn again by the server, as after a change made here.
  useEffect(() => {
    const queryKey = JSON.parse(name) as QueryKey;
    const last = queries.getQueryState(queryKey)?.dataUpdatedAt ?? 0;
    if (last < asOf) queries.setQueryData(queryKey, drawn, { updatedAt: asOf });
  }, [queries, name, drawn, asOf]);
  const { data, dataUpdatedAt } = useQuery<T>({
    queryKey: key,
    queryFn: () => fetched(ask),
    initialData: drawn as never,
    initialDataUpdatedAt: asOf,
  });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), MINUTE);
    return () => clearInterval(timer);
  }, []);
  return { data: data as T, now: new Date(Math.max(dataUpdatedAt, tick)) };
}
