import { expect, it } from "vitest";

import { numbers } from "./pages";

it("shows the first page, the last, and those around the open one", () => {
  expect(numbers(1, 2)).toEqual([1, 2]);
  expect(numbers(1, 9)).toEqual([1, 2, 0, 9]);
  expect(numbers(5, 9)).toEqual([1, 0, 4, 5, 6, 0, 9]);
  // No gap for one page.
  expect(numbers(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(numbers(9, 9)).toEqual([1, 0, 8, 9]);
});
