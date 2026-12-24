import { describe, expect, it } from "vitest";

import { along, path, projection } from "./sketch";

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
