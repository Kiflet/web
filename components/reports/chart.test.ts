import { expect, it } from "vitest";

import { periodName, ticks } from "./chart";

it("draws a few round steps, whole deliveries only", () => {
  expect(ticks(0)).toEqual([0, 1]);
  expect(ticks(3)).toEqual([0, 1, 2, 3]);
  expect(ticks(8)).toEqual([0, 2, 4, 6, 8]);
  expect(ticks(9)).toEqual([0, 5, 10]);
  expect(ticks(130)).toEqual([0, 50, 100, 150]);
  for (let most = 1; most < 3000; most += 7) {
    const steps = ticks(most);
    expect(steps.at(-1)).toBeGreaterThanOrEqual(most);
    expect(steps.length).toBeLessThanOrEqual(6);
  }
});

it("names what a bar covers", () => {
  expect(periodName("2026-11-28", "day")).toBe("Sat 28 Nov 2026");
  expect(periodName("2026-11-23", "week")).toBe("Week of 23 Nov 2026");
  expect(periodName("2026-11-01", "month")).toBe("November 2026");
});
