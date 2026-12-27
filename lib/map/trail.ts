import type { Schema } from "@kiflet/api";

// As GeoJSON writes a place: the longitude first.
type At = [lng: number, lat: number];

export interface Silence {
  from: At;
  to: At;
  minutes: number;
}

const at = ([lat, lng]: number[]): At => [lng!, lat!];

// The road driven, and between its parts the times the phone said nothing.
export function trailParts({ points, gaps }: Pick<Schema<"Trail">, "points" | "gaps">): {
  driven: At[][];
  silences: Silence[];
} {
  const starts = [0, ...gaps.map((gap) => gap.at)];
  const parts = starts.map((start, i) => points.slice(start, starts[i + 1]).map(at));
  return {
    driven: parts.filter((part) => part.length > 1),
    silences: gaps.flatMap(({ at: i, minutes }) => {
      const [from, to] = [points[i - 1], points[i]];
      return from && to ? { from: at(from), to: at(to), minutes } : [];
    }),
  };
}

const METRES_A_DEGREE = 111_320;

// The outline of all that is so many metres from a place, on a map.
export function circle(
  { lat, lng }: { lat: number; lng: number },
  metres: number,
  corners = 64,
): At[] {
  const north = metres / METRES_A_DEGREE;
  const east = north / Math.cos((lat * Math.PI) / 180);
  return Array.from({ length: corners + 1 }, (_, i) => {
    const turn = (2 * Math.PI * (i % corners)) / corners;
    return [lng + east * Math.sin(turn), lat + north * Math.cos(turn)];
  });
}

// "35 min", "2 h 10 min".
export function spell(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours} h`, (rest > 0 || hours === 0) && `${rest} min`]
    .filter(Boolean)
    .join(" ");
}
