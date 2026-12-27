import { expect, it } from "vitest";

import am from "./am.json";
import en from "./en.json";
import failed from "./failed.json";
import waybill from "./waybill.json";

// { "track": { "from": "From" } } as { "track.from": "From" }.
function flat(messages: object, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(messages).flatMap(([key, value]) =>
      typeof value === "string"
        ? [[prefix + key, value]]
        : Object.entries(flat(value, `${prefix}${key}.`)),
    ),
  );
}

const args = (words: string) =>
  [...new Set([...words.matchAll(/\{(\w+)[},]/g)].map((match) => match[1]))]
    .filter((name) => words.includes(`{${name},`) || words.includes(`{${name}}`))
    .sort();

const english = flat({ ...en, failed: failed.en, waybill: waybill.en });
const amharic = flat({ ...am, failed: failed.am, waybill: waybill.am });

it("has every key in both languages", () => {
  expect(Object.keys(amharic)).toEqual(Object.keys(english));
});

it.each(Object.keys(english))("%s has words, with the same blanks", (key) => {
  expect(amharic[key]?.trim()).toBeTruthy();
  const names = (words = "") => args(words.replace(/(one|other) \{[^}]*\}/g, ""));
  expect(names(amharic[key])).toEqual(names(english[key]));
});
