import {
  type LayerSpecification,
  type LngLatLike,
  Map,
  NavigationControl,
  setWorkerUrl,
  type SourceSpecification,
  type StyleSpecification,
} from "maplibre-gl";

import { type Colours, coloursOf, land, names, type Theme } from "@/lib/map/style";
import { isOwn, type Tiles } from "@/lib/map/tiles";
import "./map.css";

setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
);

export const draws = () => Boolean(document.createElement("canvas").getContext("webgl2"));

const root = () => document.documentElement;
const dark = () => matchMedia("(prefers-color-scheme: dark)");

function theme(): Theme {
  const chosen = root().dataset.theme;
  if (chosen === "day" || chosen === "night") return chosen;
  return dark().matches ? "night" : "day";
}

// Calls back when the page turns to day or to night, until it is told to stop.
function onTheme(turned: () => void) {
  const chosen = new MutationObserver(turned);
  chosen.observe(root(), { attributeFilter: ["data-theme"] });
  const system = dark();
  system.addEventListener("change", turned);
  return () => {
    chosen.disconnect();
    system.removeEventListener("change", turned);
  };
}

// The page's fonts, by the names it knows them by.
const family = (font: string) =>
  getComputedStyle(root())
    .getPropertyValue(font)
    .split(",")[0]!
    .replaceAll(/["']/g, "")
    .trim();

// A map in a part of the page, to be removed with it.
export function draw(
  container: HTMLElement,
  {
    label,
    center,
    zoom,
    tiles,
    sources,
    layers = () => [],
  }: {
    label: string;
    center: LngLatLike;
    zoom: number;
    tiles: Tiles;
    // What is drawn over the map, in the colours it is in.
    sources?: Record<string, SourceSpecification>;
    layers?: (colours: Colours) => LayerSpecification[];
  },
): Map {
  const own = isOwn(tiles);
  const latin = family("--font-barlow");
  const ethiopic = family("--font-ethiopic");
  let lettered = false;

  const style = (): StyleSpecification => {
    const colours = coloursOf(theme(), own);
    return {
      version: 8,
      sources: {
        map: own
          ? {
              type: "vector",
              tiles: [location.origin + tiles.url],
              maxzoom: 15,
              attribution: tiles.credit,
            }
          : {
              type: "raster",
              tiles: [tiles.url],
              tileSize: 256,
              maxzoom: 19,
              attribution: tiles.credit,
            },
        ...sources,
      },
      layers: [
        ...(own
          ? [
              ...land(colours),
              ...(lettered ? names(colours, [`${latin} Medium`, latin, ethiopic]) : []),
            ]
          : [{ id: "map", type: "raster", source: "map" } as const]),
        ...layers(colours),
      ],
    };
  };

  const map = new Map({
    container,
    style: style(),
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

  if (own) {
    container.classList.add("map-own");
    let removed = false;
    // Only what differs is drawn again, and what has moved since stays where it is.
    const again = () => {
      if (!removed)
        map.setStyle(style(), {
          transformStyle: (now, next) => ({
            ...next,
            sources: now?.sources ?? next.sources,
          }),
        });
    };
    const stop = onTheme(again);
    map.on("remove", () => {
      removed = true;
      stop();
    });
    // The library keeps a letter as it first drew it, so its font is there first.
    void Promise.allSettled([
      map.once("style.load"),
      document.fonts.load(`500 48px ${latin}`),
      document.fonts.load(`500 48px ${ethiopic}`, "አ"),
    ]).then(() => {
      lettered = true;
      again();
    });
  }
  return map;
}
