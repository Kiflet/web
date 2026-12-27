"use client";

import type { Schema } from "@kiflet/api";
import { Clock, TriangleAlert, Truck } from "lucide-react";
import {
  type GeoJSONSource,
  type LayerSpecification,
  LngLatBounds,
  type Map,
} from "maplibre-gl";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { Going } from "@/components/road/truck";
import { cx } from "@/lib/cx";
import { usePosition } from "@/lib/live/positions";
import type { Colours } from "@/lib/map/style";
import type { Tiles } from "@/lib/map/tiles";
import { trailParts } from "@/lib/map/trail";
import { draw, draws } from "./draw";
import { kind, line, type Shapes, trailLayers, trailLines, useMarker } from "./parts";

type Load = Schema<"MapShipment">;

export interface FleetDriver {
  driver: Schema<"MapDriver">;
  // How the worst of their loads is doing.
  going: Going;
  // What someone who can't see the map is told.
  label: string;
}

export interface FleetMapProps {
  drivers: FleetDriver[];
  loads: Load[];
  // The driver whose loads stand out, with the roads driven with them.
  chosen?: string;
  onChoose: (driver: string) => void;
  trails: Schema<"Trail">[];
  // What it opens on when nothing is there.
  center: Schema<"MapCenter">;
  // The region looked at, if one is.
  bounds?: number[][];
  // What was chosen to be shown: the map moves to it when this changes.
  shows: string;
  tiles: Tiles;
}

const ROOM = { top: 40, bottom: 40, left: 40, right: 70 };

const at = ({ lat, lng }: Schema<"MapPlace">) =>
  lat === null || lng === null ? undefined : [lng, lat];

// From where to where each load goes, those of the chosen driver on top.
function drawn(loads: Load[], chosen: string | undefined, trails: Schema<"Trail">[]) {
  const theirs = (load: Load) => chosen !== undefined && load.driver_id === chosen;
  // The dashes of two loads between the same towns would fill each other's gaps.
  const there = new Set<string>();
  const roads = loads.flatMap((load) => {
    const [from, to] = [at(load.origin), at(load.destination)];
    if (!to) return [];
    const mark = theirs(load) ? "chosen" : "planned";
    const way = [mark, ...[`${from}`, `${to}`].sort()].join(" ");
    const again = there.has(way);
    there.add(way);
    return [
      ...(from && !again ? [line([from, to], mark)] : []),
      {
        type: "Feature" as const,
        properties: { kind: "end" },
        geometry: { type: "Point" as const, coordinates: to },
      },
    ];
  });
  return {
    type: "FeatureCollection",
    features: [...roads, ...trails.flatMap((trail) => trailLines(trailParts(trail)))],
  } satisfies Shapes;
}

const layers = (colours: Colours): LayerSpecification[] => [
  {
    id: "planned",
    type: "line",
    source: "fleet",
    filter: kind("planned"),
    paint: { "line-color": colours.ink, "line-width": 1.5, "line-dasharray": [4, 4] },
  },
  {
    id: "chosen",
    type: "line",
    source: "fleet",
    filter: kind("chosen"),
    paint: { "line-color": colours.green, "line-width": 4, "line-dasharray": [2, 1.5] },
  },
  ...trailLayers("fleet", colours),
  {
    id: "ends",
    type: "circle",
    source: "fleet",
    filter: kind("end"),
    paint: {
      "circle-radius": 5.5,
      "circle-color": colours.surface,
      "circle-stroke-color": colours.green,
      "circle-stroke-width": 3,
    },
  },
];

// Every truck where it was last heard from, and where its loads go.
export default function FleetMap(props: FleetMapProps) {
  const [can] = useState(draws);
  if (!can) return <p className="map map-words">This browser can’t draw the map.</p>;
  return <Drawn {...props} />;
}

function Drawn({
  drivers,
  loads,
  chosen,
  onChoose,
  trails,
  center,
  bounds,
  shows,
  tiles: { url, credit },
}: FleetMapProps) {
  const place = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map>();
  const data = useMemo(() => drawn(loads, chosen, trails), [loads, chosen, trails]);

  // All that is on it, or the region, or where the company is.
  const look = useEffectEvent((map: Map) => {
    const all = new LngLatBounds();
    for (const { driver } of drivers) all.extend(driver);
    for (const { origin, destination } of loads)
      for (const end of [at(origin), at(destination)])
        if (end) all.extend(end as [number, number]);
    if (all.isEmpty()) for (const [lat, lng] of bounds ?? []) all.extend([lng!, lat!]);
    if (all.isEmpty()) map.jumpTo({ center, zoom: center.zoom });
    else map.fitBounds(all, { padding: ROOM, maxZoom: 11, animate: false });
  });
  const start = useEffectEvent(() => ({ data, center }));

  useEffect(() => {
    const { data, center } = start();
    const map = draw(place.current!, {
      label: "Your trucks",
      center,
      zoom: center.zoom,
      tiles: { url, credit },
      sources: { fleet: { type: "geojson", data } },
      layers,
    });
    setMap(map);
    return () => map.remove();
  }, [url, credit]);

  useEffect(() => {
    if (map) look(map);
  }, [map, shows]);

  useEffect(() => {
    // Until its style is read the map has what it was made with.
    map?.getSource<GeoJSONSource>("fleet")?.setData(data);
  }, [map, data]);

  return (
    <>
      <div ref={place} className="map" />
      {map &&
        drivers.map((each) => (
          <Sign
            key={each.driver.id}
            map={map}
            {...each}
            chosen={each.driver.id === chosen}
            onChoose={onChoose}
          />
        ))}
    </>
  );
}

const badges = { ok: null, late: Clock, issue: TriangleAlert };

function Sign({
  map,
  driver,
  going,
  label,
  chosen,
  onChoose,
}: FleetDriver & { map: Map; chosen: boolean; onChoose: (driver: string) => void }) {
  const position = usePosition(driver.id, driver) ?? driver;
  const element = useMarker(map, position, "map-driver-place");
  const Badge = badges[going];
  return createPortal(
    <button
      type="button"
      className={cx(
        "map-driver",
        `map-driver-${driver.connection.code}`,
        going !== "ok" && `map-driver-${going}`,
      )}
      aria-label={label}
      aria-pressed={chosen}
      title={driver.name}
      onClick={() => onChoose(driver.id)}
    >
      <Truck aria-hidden />
      {Badge && (
        <span className="map-driver-badge">
          <Badge aria-hidden />
        </span>
      )}
    </button>,
    element,
  );
}
