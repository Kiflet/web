import { type Colour, themes } from "@kiflet/tokens";
import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
} from "maplibre-gl";

// The platform's own map in our colours, by day and by night: quiet, so that the
// trucks and their roads stand out, and with nothing yellow, which is only for late
// (docs/design.md, section 16). What is in it: https://docs.protomaps.com/basemaps/layers
export type Colours = Record<Colour, string>;
export type Theme = keyof typeof themes;

// Pictures are drawn on by day; a filter turns both by night.
export const coloursOf = (theme: Theme, own: boolean): Colours =>
  themes[own ? theme : "day"];

const SOURCE = "map";

const among = (field: string, ...values: string[]): FilterSpecification => [
  "in",
  ["get", field],
  ["literal", values],
];

// So wide at each zoom, and between them in step with the map.
const wide = (...stops: [zoom: number, px: number][]): ExpressionSpecification => [
  "interpolate",
  ["exponential", 1.6],
  ["zoom"],
  ...stops.flat(),
];

const inEnglish: ExpressionSpecification = [
  "coalesce",
  ["get", "name:en"],
  ["get", "name2"],
  ["get", "name"],
];

// What is there, without its names.
export function land(colours: Colours): LayerSpecification[] {
  const road = {
    type: "line",
    source: SOURCE,
    "source-layer": "roads",
    layout: { "line-cap": "round", "line-join": "round" },
  } as const;
  return [
    // Also where the map ends: bare land. The sea is water like any other.
    { id: "land", type: "background", paint: { "background-color": colours.ground } },
    {
      id: "town",
      type: "fill",
      source: SOURCE,
      "source-layer": "landuse",
      filter: among("kind", "residential", "industrial", "commercial", "aerodrome"),
      paint: { "fill-color": colours.sunk },
    },
    {
      id: "wood",
      type: "fill",
      source: SOURCE,
      "source-layer": "landuse",
      filter: among(
        "kind",
        ...["forest", "wood", "park", "national_park", "nature_reserve", "golf_course"],
      ),
      paint: { "fill-color": colours["map-wood"] },
    },
    {
      id: "water",
      type: "fill",
      source: SOURCE,
      "source-layer": "water",
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: { "fill-color": colours["map-water"] },
    },
    {
      id: "river",
      type: "line",
      source: SOURCE,
      "source-layer": "water",
      filter: among("kind", "river", "canal", "stream"),
      paint: {
        "line-color": colours["map-water"],
        "line-width": wide([7, 0.8], [15, 4]),
      },
    },
    {
      id: "building",
      type: "fill",
      source: SOURCE,
      "source-layer": "buildings",
      minzoom: 14,
      paint: { "fill-color": colours.rule, "fill-opacity": 0.7 },
    },
    {
      id: "region",
      type: "line",
      source: SOURCE,
      "source-layer": "boundaries",
      filter: among("kind", "region"),
      paint: { "line-color": colours.edge, "line-width": 0.8, "line-dasharray": [3, 3] },
    },
    {
      ...road,
      id: "rail",
      filter: among("kind", "rail"),
      minzoom: 9,
      layout: {},
      paint: { "line-color": colours.edge, "line-width": 1, "line-dasharray": [5, 2] },
    },
    {
      ...road,
      id: "path",
      filter: among("kind", "path"),
      minzoom: 14,
      paint: { "line-color": colours.rule, "line-width": 1, "line-dasharray": [2, 2] },
    },
    {
      ...road,
      id: "street-edge",
      filter: among("kind", "minor_road"),
      minzoom: 13,
      paint: { "line-color": colours.rule, "line-width": wide([13, 2], [18, 20]) },
    },
    {
      ...road,
      id: "street",
      filter: among("kind", "minor_road"),
      minzoom: 11,
      paint: {
        "line-color": colours["map-street"],
        "line-width": wide([11, 0.5], [13, 1.2], [18, 17]),
      },
    },
    {
      ...road,
      id: "main",
      filter: among("kind", "major_road"),
      paint: {
        "line-color": colours["map-main"],
        "line-width": wide([6, 1], [12, 2.4], [18, 20]),
      },
    },
    {
      ...road,
      id: "highway",
      filter: among("kind", "highway"),
      paint: {
        "line-color": colours["map-main"],
        "line-width": wide([5, 1], [12, 3.6], [18, 26]),
      },
    },
    {
      id: "country",
      type: "line",
      source: SOURCE,
      "source-layer": "boundaries",
      filter: among("kind", "country"),
      paint: { "line-color": colours.mute, "line-width": wide([4, 1], [10, 2.5]) },
    },
  ];
}

// The names, in English, and under a town's its own. In the page's fonts.
export function names(colours: Colours, fonts: string[]): LayerSpecification[] {
  const name = {
    type: "symbol",
    source: SOURCE,
    paint: {
      "text-color": colours.mute,
      "text-halo-color": colours.ground,
      "text-halo-width": 1.5,
    },
  } as const;
  const place = { ...name, "source-layer": "places" } as const;
  return [
    {
      ...name,
      id: "road-name",
      "source-layer": "roads",
      filter: among("kind", "highway", "major_road", "minor_road"),
      minzoom: 12,
      layout: {
        "symbol-placement": "line",
        "text-field": inEnglish,
        "text-font": fonts,
        "text-size": 12,
      },
    },
    {
      ...name,
      id: "water-name",
      "source-layer": "water",
      filter: among("kind", "lake", "water", "reservoir", "sea", "ocean"),
      layout: { "text-field": inEnglish, "text-font": fonts, "text-size": 12 },
    },
    {
      ...name,
      id: "landmark",
      "source-layer": "pois",
      filter: among(
        "kind",
        ...["fuel", "hospital", "marketplace", "stadium", "university", "bus_station"],
      ),
      minzoom: 14,
      layout: { "text-field": inEnglish, "text-font": fonts, "text-size": 12 },
    },
    {
      ...place,
      id: "quarter",
      filter: among("kind", "neighbourhood", "macrohood"),
      minzoom: 11,
      layout: { "text-field": inEnglish, "text-font": fonts, "text-size": 12.5 },
    },
    {
      ...place,
      id: "town-name",
      filter: among("kind", "locality"),
      layout: {
        "text-field": [
          "case",
          [
            "all",
            ["==", ["get", "script"], "Ethiopic"],
            ["!=", inEnglish, ["get", "name"]],
            [">=", ["coalesce", ["get", "population_rank"], 0], 9],
          ],
          ["concat", inEnglish, "\n", ["get", "name"]],
          inEnglish,
        ],
        "text-font": fonts,
        // The larger the town, the larger its name, and the sooner it is there.
        "text-size": [
          "interpolate",
          ["linear"],
          ["coalesce", ["get", "population_rank"], 0],
          ...[5, 12.5, 9, 14, 13, 18],
        ],
        "symbol-sort-key": ["-", 0, ["coalesce", ["get", "population_rank"], 0]],
      },
      paint: { ...name.paint, "text-color": colours.ink },
    },
    {
      ...place,
      id: "country-name",
      filter: among("kind", "country"),
      maxzoom: 7,
      layout: {
        "text-field": inEnglish,
        "text-font": fonts,
        "text-size": 15,
        "text-letter-spacing": 0.12,
        "text-transform": "uppercase",
      },
    },
  ];
}
