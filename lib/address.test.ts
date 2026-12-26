import { expect, it } from "vitest";

import { address } from "./address";

it("leaves out what isn't chosen", () => {
  expect(address("/app/vehicles", { tab: "", q: undefined, page: null })).toBe(
    "/app/vehicles",
  );
  expect(address("/app/vehicles", { tab: "road", q: "3-A 12&", page: 2 })).toBe(
    "/app/vehicles?tab=road&q=3-A+12%26&page=2",
  );
});
