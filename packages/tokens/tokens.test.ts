import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { build } from "./build.mjs";
import { status, themes, type Colour } from "./dist/index.js";
import tokens from "./tokens.json" with { type: "json" };

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5]
    .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [dark = 0, light = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

const text: [Colour, Colour[]][] = [
  [
    "ink",
    ["ground", "surface", "sunk", "green-soft", "late-soft", "bad-soft", "map-wood"],
  ],
  ["mute", ["ground", "surface", "sunk", "green-soft", "map-wood", "map-water"]],
  ["green", ["ground", "surface"]],
  ["green-deep", ["surface", "green-soft"]],
  ["on-green", ["green", "green-deep"]],
  ["late-ink", ["ground", "surface", "late-soft"]],
  ["bad-ink", ["ground", "surface", "bad-soft"]],
  ["on-bad", ["bad"]],
  ["on-late", ["late"]],
];

// What a person must be able to make out, though it isn't text.
const shapes: [Colour, Colour[]][] = [
  ["edge", ["ground", "surface"]],
  ["bad", ["surface"]],
  // The road driven and the way still to go, over whatever the map has there.
  ["ink", ["map-main", "map-street"]],
  ["green", ["map-street", "map-wood", "map-water"]],
  ["line", ["road"]],
  ["truck", ["road"]],
  ["truck-late", ["road"]],
  ["truck-issue", ["road"]],
];

describe.each(["day", "night"] as const)("%s", (theme) => {
  const colours = themes[theme];

  it.each(text.flatMap(([a, on]) => on.map((b) => [a, b] as const)))(
    "%s can be read on %s",
    (a, b) => expect(contrast(colours[a], colours[b])).toBeGreaterThanOrEqual(4.5),
  );

  it.each(shapes.flatMap(([a, on]) => on.map((b) => [a, b] as const)))(
    "%s can be seen on %s",
    (a, b) => expect(contrast(colours[a], colours[b])).toBeGreaterThanOrEqual(3),
  );

  it.each(Object.entries(status))("the words of a %s load can be read", (_, look) => {
    const behind = look.background ?? "surface";
    expect(contrast(colours[look.text], colours[behind])).toBeGreaterThanOrEqual(4.5);
  });

  it("white can be read on the bar, the plate and a count", () => {
    for (const behind of ["bar", "plate", "count"] as const) {
      expect(contrast("#ffffff", colours[behind])).toBeGreaterThanOrEqual(4.5);
    }
  });
});

it("dist is what tokens.json builds (pnpm tokens)", () => {
  for (const [file, expected] of Object.entries(build(tokens))) {
    const written = readFileSync(new URL(`./dist/${file}`, import.meta.url), "utf8");
    expect(written, file).toBe(expected);
  }
});
