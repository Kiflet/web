import { expect, it } from "vitest";

import { mentions, wordsOf } from "./words";

it("reads the words of something drawn", () => {
  const drawn = (
    <>
      Open the <a href="/app/team">Team</a> page{", "}
      {false}
      <strong>
        {2} <em>times</em>
      </strong>
    </>
  );
  expect(wordsOf(drawn)).toBe("Open the Team page, 2 times");
});

it("finds a text by its words, in any order", () => {
  expect(mentions("A driver forgot their PIN", "pin DRIVER")).toBe(true);
  expect(mentions("A driver forgot their PIN", " ")).toBe(true);
  expect(mentions("A driver forgot their PIN", "pin invoice")).toBe(false);
});
