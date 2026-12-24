import { expect, it } from "vitest";

import { chooseLanguage, fromAcceptLanguage } from "./language";

it("prefers what was asked for, then the cookie, then the browser", () => {
  expect(chooseLanguage({ asked: "am", cookie: "en", accept: "en" })).toBe("am");
  expect(chooseLanguage({ asked: "fr", cookie: "am", accept: "en" })).toBe("am");
  expect(chooseLanguage({ accept: "fr, am-ET;q=0.9, en;q=0.8" })).toBe("am");
  expect(chooseLanguage({})).toBe("en");
});

it("reads the browser's order, not its spelling", () => {
  expect(fromAcceptLanguage("en;q=0.5, am")).toBe("am");
  expect(fromAcceptLanguage("am;q=0, en")).toBe("en");
  expect(fromAcceptLanguage("*")).toBeNull();
});
