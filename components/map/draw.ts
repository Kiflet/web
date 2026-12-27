import { type LngLatLike, Map, NavigationControl, setWorkerUrl } from "maplibre-gl";

import type { Tiles } from "@/lib/map/tiles";
import "./map.css";

setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
);

export const draws = () => Boolean(document.createElement("canvas").getContext("webgl2"));

// A map in a part of the page, to be removed with it.
export function draw(
  container: HTMLElement,
  {
    label,
    center,
    zoom,
    tiles: { url, credit },
  }: { label: string; center: LngLatLike; zoom: number; tiles: Tiles },
): Map {
  const map = new Map({
    container,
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
    center,
    zoom,
    maxZoom: 18,
    // The page scrolls past the map: it takes two fingers, or Ctrl.
    cooperativeGestures: true,
    dragRotate: false,
    pitchWithRotate: false,
    attributionControl: { compact: false },
    locale: { "Map.Title": `Map: ${label}` },
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), "top-right");
  return map;
}
