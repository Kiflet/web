import {
  type GeoJSONSourceSpecification,
  type LayerSpecification,
  type Map,
  Marker,
} from "maplibre-gl";
import { useEffect, useState } from "react";

import { trailParts } from "@/lib/map/trail";

export type Shapes = Exclude<GeoJSONSourceSpecification["data"], string>;

export interface Point {
  lat: number;
  lng: number;
}

// By day; a filter turns them with the tiles by night.
export const INK = "#1d2621";
export const GREEN = "#006838";

export const line = (coordinates: number[][], kind: string) => ({
  type: "Feature" as const,
  properties: { kind },
  geometry: { type: "LineString" as const, coordinates },
});

export const kind = (is: string) =>
  ["==", ["get", "kind"], is] as ["==", ["get", string], string];

// The road driven, dashed where the phone said nothing.
export const trailLines = ({ driven, silences }: ReturnType<typeof trailParts>) => [
  ...driven.map((part) => line(part, "driven")),
  ...silences.map(({ from, to }) => line([from, to], "silent")),
];

const round = { "line-cap": "round", "line-join": "round" } as const;

export const trailLayers = (source: string): LayerSpecification[] => [
  {
    id: "edge",
    type: "line",
    source,
    filter: kind("driven"),
    layout: round,
    paint: { "line-color": "#ffffff", "line-width": 8 },
  },
  {
    id: "driven",
    type: "line",
    source,
    filter: kind("driven"),
    layout: round,
    paint: { "line-color": INK, "line-width": 5 },
  },
  {
    id: "silent",
    type: "line",
    source,
    filter: kind("silent"),
    paint: { "line-color": INK, "line-width": 3, "line-dasharray": [1.5, 2] },
  },
];

// Something of the page at a place on the map: draw it into the element this gives.
export function useMarker(map: Map, { lat, lng }: Point, className: string) {
  const [element] = useState(() => {
    const element = document.createElement("div");
    element.className = className;
    return element;
  });
  const [marker] = useState(() => new Marker({ element }));
  useEffect(() => {
    marker.setLngLat([lng, lat]).addTo(map);
  }, [marker, map, lat, lng]);
  useEffect(() => () => void marker.remove(), [marker]);
  return element;
}
