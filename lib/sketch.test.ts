import { describe, expect, it } from "vitest";

import { around, shareAt, along, path, projection } from "./sketch";

describe("projection", () => {
  const to = projection({ south: 8, north: 12, west: 38, east: 42 }, 400, 800);

  it("puts north at the top and west on the left", () => {
    expect(to([12, 38])).toEqual([0, 200]);
    expect(to([8, 42])).toEqual([400, 600]);
  });
});

describe("along", () => {
  const line = [
    [0, 0],
    [10, 0],
    [10, 30],
  ] as const;

  it("finds the point and the direction a share of the way", () => {
    expect(along(line, 0.5)).toEqual({
      point: [10, 10],
      heading: 90,
      travelled: [
        [0, 0],
        [10, 0],
        [10, 10],
      ],
    });
  });

  it("stays on the line past its ends", () => {
    expect(along(line, 2).point).toEqual([10, 30]);
    expect(along(line, -1).point).toEqual([0, 0]);
  });
});

it("writes a path", () => {
  expect(
    path([
      [0, 1],
      [2, 3],
    ]),
  ).toBe("M0 1L2 3");
});

it("puts every point in the picture, clear of its edges", () => {
  const points = [
    [9.03, 38.74],
    [11.85, 39.6],
    [13.497, 39.475],
  ] as const;
  const at = projection(around(points, 390, 340, 60), 390, 340);
  const drawn = points.map(at);
  for (const [x, y] of drawn) {
    expect(x).toBeGreaterThanOrEqual(60);
    expect(x).toBeLessThanOrEqual(330);
    expect(y).toBeGreaterThanOrEqual(60);
    expect(y).toBeLessThanOrEqual(280);
  }
  // North is up, and the longer way fills the picture.
  expect(drawn[0]![1]).toBeCloseTo(280, 0);
  expect(drawn[2]![1]).toBeCloseTo(60, 0);
});

it("draws towns that are next to each other", () => {
  const box = around(
    [
      [9.03, 38.74],
      [9.03, 38.74],
    ],
    390,
    340,
    60,
  );
  expect(projection(box, 390, 340)([9.03, 38.74])).toEqual([195, 170]);
});

it("knows how far along a route each of its points is", () => {
  const route = [
    [0, 0],
    [0, 3],
    [4, 3],
  ] as const;
  expect([0, 1, 2].map((i) => shareAt(route, i))).toEqual([0, 3 / 7, 1]);
  expect(
    shareAt(
      [
        [1, 1],
        [1, 1],
      ],
      1,
    ),
  ).toBe(0);
});
