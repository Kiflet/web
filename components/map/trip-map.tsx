"use client";

import type { Schema } from "@kiflet/api";
import { CircleDot, MapPin, PackageCheck, Truck, type LucideIcon } from "lucide-react";
import {
  type GeoJSONSource,
  type GeoJSONSourceSpecification,
  LngLatBounds,
  type Map,
  Marker,
} from "maplibre-gl";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { Tiles } from "@/lib/map/tiles";
import { circle, spell, trailParts } from "@/lib/map/trail";
import { draw, draws } from "./draw";

type Shapes = Exclude<GeoJSONSourceSpecification["data"], string>;

interface Point {
  lat: number;
  lng: number;
}

export interface TripMapProps {
  label: string;
  pickup?: Point;
  // With how near to it a delivery counts, in metres.
  dropOff?: Point & { within: number };
  trail: Schema<"Trail">;
  truck?: Point & { label: string };
  // Where the delivery was recorded.
  delivered?: Point;
  tiles: Tiles;
}

// Around the places, clear of the signs and the buttons.
const ROOM = { top: 52, bottom: 40, left: 36, right: 78 };

// By day; a filter turns them with the tiles by night.
const INK = "#1d2621";
const GREEN = "#006838";

const line = (coordinates: number[][], kind: string) => ({
  type: "Feature" as const,
  properties: { kind },
  geometry: { type: "LineString" as const, coordinates },
});

// The road driven, dashed where the phone said nothing, and on to the truck.
function drawn(
  { driven, silences }: ReturnType<typeof trailParts>,
  dropOff: TripMapProps["dropOff"],
  end?: [from: number[], to: number[]],
): Shapes {
  return {
    type: "FeatureCollection",
    features: [
      ...driven.map((part) => line(part, "driven")),
      ...silences.map(({ from, to }) => line([from, to], "silent")),
      ...(end ? [line(end, "driven")] : []),
      ...(dropOff ? [line(circle(dropOff, dropOff.within), "near")] : []),
    ],
  };
}

const kind = (is: string) =>
  ["==", ["get", "kind"], is] as ["==", ["get", string], string];
const round = { "line-cap": "round", "line-join": "round" } as const;

// A trip: from where to where, the road driven, and the truck, which moves.
export default function TripMap(props: TripMapProps) {
  const [can] = useState(draws);
  if (!can) return <p className="map map-words">This browser can’t draw the map.</p>;
  return <Drawn {...props} />;
}

function Drawn({ label, pickup, dropOff, trail, truck, delivered, tiles }: TripMapProps) {
  const place = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map>();
  const parts = useMemo(() => trailParts(trail), [trail]);
  const last = trail.points.at(-1);
  const data = drawn(
    parts,
    dropOff,
    last && truck ? [last.toReversed(), [truck.lng, truck.lat]] : undefined,
  );

  // As it is when the map is made; it is kept up to date below.
  const start = useEffectEvent(() => {
    const all = new LngLatBounds();
    for (const point of [pickup, dropOff, truck, delivered]) if (point) all.extend(point);
    for (const [lat, lng] of trail.points) all.extend([lng!, lat!]);
    if (dropOff) for (const edge of circle(dropOff, dropOff.within)) all.extend(edge);
    return { data, all };
  });
  const { url, credit } = tiles;
  useEffect(() => {
    const { data, all } = start();
    const map = draw(place.current!, {
      label,
      center: all.isEmpty() ? [39.5, 9] : all.getCenter(),
      zoom: 5,
      tiles: { url, credit },
      sources: { trip: { type: "geojson", data } },
      layers: [
        {
          id: "near",
          type: "line",
          source: "trip",
          filter: kind("near"),
          paint: { "line-color": GREEN, "line-width": 2, "line-dasharray": [3, 2] },
        },
        {
          id: "edge",
          type: "line",
          source: "trip",
          filter: kind("driven"),
          layout: round,
          paint: { "line-color": "#ffffff", "line-width": 8 },
        },
        {
          id: "driven",
          type: "line",
          source: "trip",
          filter: kind("driven"),
          layout: round,
          paint: { "line-color": INK, "line-width": 5 },
        },
        {
          id: "silent",
          type: "line",
          source: "trip",
          filter: kind("silent"),
          paint: { "line-color": INK, "line-width": 3, "line-dasharray": [1.5, 2] },
        },
      ],
    });
    if (!all.isEmpty())
      map.fitBounds(all, { padding: ROOM, maxZoom: 13, animate: false });
    setMap(map);
    return () => map.remove();
  }, [label, url, credit]);

  const trip = JSON.stringify(data);
  useEffect(() => {
    // Until its style is read the map has what it was made with.
    map?.getSource<GeoJSONSource>("trip")?.setData(JSON.parse(trip) as Shapes);
  }, [map, trip]);

  return (
    <>
      <div ref={place} className="map map-trip" />
      {map && (
        <>
          {parts.silences.map(({ from, to, minutes }) => (
            <Label
              key={from.join()}
              map={map}
              lat={(from[1] + to[1]) / 2}
              lng={(from[0] + to[0]) / 2}
              words={spell(minutes)}
            />
          ))}
          {pickup && <Sign map={map} {...pickup} icon={CircleDot} label="The pickup" />}
          {dropOff && <Sign map={map} {...dropOff} icon={MapPin} label="The drop-off" />}
          {delivered && (
            <Sign
              map={map}
              {...delivered}
              icon={PackageCheck}
              label="Where the delivery was recorded"
            />
          )}
          {truck && <Sign map={map} {...truck} icon={Truck} look="map-truck" />}
        </>
      )}
    </>
  );
}

// Something of the page at a place on the map.
function useMarker(map: Map, { lat, lng }: Point, className: string) {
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

function Sign({
  map,
  lat,
  lng,
  icon: Icon,
  label,
  look = "map-place",
}: Point & { map: Map; icon: LucideIcon; label: string; look?: string }) {
  const element = useMarker(map, { lat, lng }, look);
  return createPortal(<Icon role="img" aria-label={label} />, element);
}

function Label({ map, lat, lng, words }: Point & { map: Map; words: string }) {
  const element = useMarker(map, { lat, lng }, "map-label");
  return createPortal(<span>{words} without signal</span>, element);
}
