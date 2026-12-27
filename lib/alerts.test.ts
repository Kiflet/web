import { expect, test } from "vitest";

import { alertQuery } from "./alerts";

test("an address without anything asks for what is open", () => {
  expect(alertQuery({})).toEqual({});
  expect(alertQuery({ tab: "open", page: "1", type: "" })).toEqual({});
});

test("an address says which alerts, of what kind and how bad", () => {
  expect(
    alertQuery({ tab: "resolved", type: "long_stop", severity: "critical", page: "3" }),
  ).toEqual({ tab: "resolved", type: "long_stop", severity: "critical", page: 3 });
});

test("a page that is none, or a name given twice, is left out", () => {
  expect(alertQuery({ page: "-2", type: ["long_stop", "delivered"] })).toEqual({});
});
