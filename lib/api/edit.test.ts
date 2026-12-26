import { expect, it } from "vitest";

import type { Refusal } from "./answer";
import { editSentBack } from "./edit";

const form = new FormData();
form.set("version", '"3"');
form.set("name", "Dawit B.");
form.set("phone", "0911000003");

const fields = (current: { name: string; phone: string }) => ({
  ...current,
  // Not on this form.
  role: "admin",
});

const refusal: Refusal = {
  status: 412,
  code: "version_mismatch",
  message: "Someone else changed this.",
  fields: {},
  current: { name: "Dawit Bekele", phone: "0911000003" },
  version: '"4"',
};

it("says what someone else changed, and takes the form sent again", () => {
  expect(editSentBack(refusal, form, fields)).toMatchObject({
    problem: "Someone else changed this.",
    typed: { name: "Dawit B." },
    now: { name: "Dawit Bekele" },
    version: '"4"',
  });
});

it("sends any other refusal back as it is", () => {
  const other = { ...refusal, status: 400, code: "validation_error" };
  const state = editSentBack({ ...other, fields: { name: "Too short." } }, form, fields);
  expect(state.fields).toEqual({ name: "Too short." });
  expect(state.now).toBeUndefined();
});
