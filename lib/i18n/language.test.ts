import { expect, it } from "vitest";

import { fromAcceptLanguage } from "./language";

it("reads the browser's order, not its spelling", () => {
  expect(fromAcceptLanguage("en;q=0.5, am")).toBe("am");
  expect(fromAcceptLanguage("fr, am-ET;q=0.9, en;q=0.8")).toBe("am");
  expect(fromAcceptLanguage("am;q=0, en")).toBe("en");
  expect(fromAcceptLanguage("*")).toBeNull();
});
