import { expect, it } from "vitest";

import { circle, spell, trailParts } from "./trail";

it("breaks a trail where the phone said nothing", () => {
  const points = [
    [9, 38],
    [9.1, 38.1],
    [9.5, 38.5],
    [9.6, 38.6],
    [9.9, 38.9],
  ];
  const gaps = [
    { at: 2, minutes: 130 },
    { at: 4, minutes: 25 },
  ];
  expect(trailParts({ points, gaps })).toEqual({
    // The last point stands alone after its silence.
    driven: [
      [
        [38, 9],
        [38.1, 9.1],
      ],
      [
        [38.5, 9.5],
        [38.6, 9.6],
      ],
    ],
    silences: [
      { from: [38.1, 9.1], to: [38.5, 9.5], minutes: 130 },
      { from: [38.6, 9.6], to: [38.9, 9.9], minutes: 25 },
    ],
  });
  expect(trailParts({ points: [], gaps: [] })).toEqual({ driven: [], silences: [] });
});

it("draws a circle that closes, as wide as it is high on the ground", () => {
  const ring = circle({ lat: 9, lng: 38.7 }, 500, 4);
  expect(ring).toHaveLength(5);
  expect(ring[0]).toEqual(ring[4]);
  const [north, east] = [ring[0]![1] - 9, ring[1]![0] - 38.7];
  expect(north * 111_320).toBeCloseTo(500);
  expect(east * 111_320 * Math.cos((9 * Math.PI) / 180)).toBeCloseTo(500);
});

it("spells how long it was", () => {
  expect([0, 35, 60, 130].map(spell)).toEqual(["0 min", "35 min", "1 h", "2 h 10 min"]);
});
