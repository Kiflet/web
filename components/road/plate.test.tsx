import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { Plate } from "./plate";

const words = (number: string) =>
  [...renderToStaticMarkup(<Plate number={number} />).matchAll(/>([^<]+)</g)].map(
    ([, text]) => text,
  );

it("reads a plate however it was written", () => {
  expect(words("3-AA-47210")).toEqual(["3", "አአ", "AA", "47210"]);
  expect(words("3-A47210 AA")).toEqual(["3", "አአ", "AA", "A47210"]);
  expect(words("2-C77881 ZZ")).toEqual(["2", "ZZ", "C77881"]);
  expect(words("UN 0142")).toEqual(["UN 0142"]);
});
