// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";

import { moved, usePosition } from "./positions";

const at = (minute: number, lat = 9) => ({
  lat,
  lng: 40,
  at: `2026-12-26T10:${String(minute).padStart(2, "0")}:00Z`,
});

it("shows where a driver is now, and never goes back in time", () => {
  const drawn = at(10, 1);
  const { result } = renderHook(() => usePosition("1", drawn));
  expect(result.current).toBe(drawn);
  const says = (minute: number, lat: number, driver_id = "1") =>
    act(() => moved([{ driver_id, ...at(minute, lat) }]));
  says(5, 2);
  expect(result.current).toBe(drawn);
  says(12, 3);
  expect(result.current?.lat).toBe(3);
  says(11, 4);
  says(20, 5, "2");
  expect(result.current?.lat).toBe(3);
});
