"use client";

import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { fetched } from "@/lib/api/browser";

const MINUTE = 60_000;

const FREE_FOR = 5000;

// Whether something on the page is in use, and for five seconds after: what moves
// under someone's hand waits.
function useHeld(inUse: boolean): boolean {
  const [held, setHeld] = useState(inUse);
  if (inUse && !held) setHeld(true);
  useEffect(() => {
    if (inUse) return;
    const timer = setTimeout(() => setHeld(false), FREE_FOR);
    return () => clearTimeout(timer);
  }, [inUse]);
  return held;
}

// What the server drew a part of a page with, kept up to date while it is open:
// the live socket has it fetched again (messages.ts). `asOf` is when the server
// asked for it. `now` is what "4 min ago" counts from.
export function useLive<T>(
  key: QueryKey,
  ask: Parameters<typeof fetched<T>>[0],
  drawn: T,
  asOf: number,
  {
    inUse = false,
    every,
  }: {
    // It stays as it is while someone is using it.
    inUse?: boolean;
    // For what the live socket says nothing of: how long until it is asked for
    // again, if at all.
    every?: (data: T) => number | false;
  } = {},
): { data: T; now: Date } {
  const held = useHeld(inUse);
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
    // What changes meanwhile is asked for once it is free.
    enabled: !held,
    queryFn: () => fetched(ask),
    initialData: drawn as never,
    initialDataUpdatedAt: asOf,
    refetchInterval: ({ state }) => (state.data && every?.(state.data)) || false,
  });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), MINUTE);
    return () => clearInterval(timer);
  }, []);
  return { data: data as T, now: new Date(Math.max(dataUpdatedAt, tick)) };
}
