import { useSyncExternalStore } from "react";

export interface Position {
  lat: number;
  lng: number;
  at: string;
  speed_kph?: number | null;
}

export type Moved = Position & { driver_id: string };

const latest = new Map<string, Position>();
const watching = new Set<() => void>();

const newer = (a: Position, b: Position) => Date.parse(a.at) > Date.parse(b.at);

// Where trucks are now, from the live socket. One worker may be a little behind
// another, so an older position than the last is left out.
export function moved(drivers: Moved[]) {
  for (const { driver_id, ...position } of drivers) {
    const last = latest.get(driver_id);
    if (!last || newer(position, last)) latest.set(driver_id, position);
  }
  for (const look of watching) look();
}

function watch(look: () => void) {
  watching.add(look);
  return () => watching.delete(look);
}

// A driver's position: the one the page came with, until they move.
export function usePosition(driver: string, drawn: Position | null): Position | null {
  const live = useSyncExternalStore(
    watch,
    () => latest.get(driver),
    () => undefined,
  );
  return live && (!drawn || newer(live, drawn)) ? live : drawn;
}
