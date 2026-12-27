import { expect, it } from "vitest";

import { fromLocal, localTime } from "./local";

it("reads and writes a time on the company's clock", () => {
  const addis = "Africa/Addis_Ababa";
  expect(fromLocal("2026-12-28T01:30", addis).toISOString()).toBe(
    "2026-12-27T22:30:00.000Z",
  );
  expect(localTime("2026-12-27T22:30:59Z", addis)).toBe("2026-12-28T01:30");
  expect(localTime("2026-12-27T21:00:00Z", addis)).toBe("2026-12-28T00:00");
  expect(fromLocal("2026-07-01T09:00", "America/New_York").toISOString()).toBe(
    "2026-07-01T13:00:00.000Z",
  );
});
