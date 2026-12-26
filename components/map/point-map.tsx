"use client";

import { Truck } from "lucide-react";
import { Map, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { Tiles } from "@/lib/map/tiles";
import "./map.css";

setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
);

// Near enough to tell the town and the road.
const ZOOM = 10;

interface PointMapProps {
  // Whose truck.
  label: string;
  lat: number;
  lng: number;
  tiles: Tiles;
}

function pin(label: string) {
  const element = document.createElement("div");
  element.className = "map-truck";
  element.setAttribute("role", "img");
  element.setAttribute("aria-label", label);
  return element;
}

const draws = () => Boolean(document.createElement("canvas").getContext("webgl2"));

// One truck on a map, which moves when its position does.
export default function PointMap(props: PointMapProps) {
  const [can] = useState(draws);
  if (!can) return <p className="map map-words">This browser can’t draw the map.</p>;
  return <Drawn {...props} />;
}

function Drawn({ label, lat, lng, tiles: { url, credit } }: PointMapProps) {
  const place = useRef<HTMLDivElement>(null);
  const [truck] = useState(() => pin(label));
  const [marker] = useState(() => new Marker({ element: truck }).setLngLat([lng, lat]));
  const [map, setMap] = useState<Map>();

  useEffect(() => {
    const drawn = new Map({
      container: place.current!,
      style: {
        version: 8,
        sources: {
          tiles: {
            type: "raster",
            tiles: [url],
            tileSize: 256,
            maxzoom: 19,
            attribution: credit,
          },
        },
        layers: [{ id: "tiles", type: "raster", source: "tiles" }],
      },
      center: marker.getLngLat(),
      zoom: ZOOM,
      maxZoom: 18,
      // The page scrolls past the map: it takes two fingers, or Ctrl.
      cooperativeGestures: true,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: { compact: false },
      locale: { "Map.Title": `Map: ${label}` },
    });
    drawn.touchZoomRotate.disableRotation();
    drawn.addControl(new NavigationControl({ showCompass: false }), "top-right");
    marker.addTo(drawn);
    setMap(drawn);
    return () => drawn.remove();
  }, [marker, url, credit, label]);

  useEffect(() => {
    marker.setLngLat([lng, lat]);
    // Someone who looks elsewhere on the map brought it there; a truck that drives
    // off its edge is followed.
    if (map && !map.isMoving() && !map.getBounds().contains([lng, lat]))
      map.panTo([lng, lat]);
  }, [marker, map, lat, lng]);

  return (
    <>
      <div ref={place} className="map" />
      {createPortal(<Truck aria-hidden />, truck)}
    </>
  );
}
