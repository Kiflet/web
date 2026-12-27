"use client";

import type { Schema } from "@kiflet/api";
import { CircleDot, MapPin, PackageCheck, Truck, type LucideIcon } from "lucide-react";
import { type GeoJSONSource, LngLatBounds, type Map } from "maplibre-gl";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { Tiles } from "@/lib/map/tiles";
import { circle, spell, trailParts } from "@/lib/map/trail";
import { draw, draws } from "./draw";
import {
  kind,
  line,
  type Point,
  type Shapes,
  trailLayers,
  trailLines,
  useMarker,
} from "./parts";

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

// The road driven, on to the truck, and the circle around the drop-off.
function drawn(
  parts: ReturnType<typeof trailParts>,
  dropOff: TripMapProps["dropOff"],
  end?: [from: number[], to: number[]],
): Shapes {
  return {
    type: "FeatureCollection",
    features: [
      ...trailLines(parts),
      ...(end ? [line(end, "driven")] : []),
      ...(dropOff ? [line(circle(dropOff, dropOff.within), "near")] : []),
    ],
  };
}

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
      layers: (colours) => [
        {
          id: "near",
          type: "line",
          source: "trip",
          filter: kind("near"),
          paint: {
            "line-color": colours.green,
            "line-width": 2,
            "line-dasharray": [3, 2],
          },
        },
        ...trailLayers("trip", colours),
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
