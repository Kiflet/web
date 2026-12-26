import { expect, it } from "vitest";

import type { Refusal } from "@/lib/api/answer";
import { kept, secret, sentBack, typed } from "./form";
import { safeNext } from "./path";

const form = (values: Record<string, string | File>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};
const refusal = (of: Partial<Refusal>): Refusal => ({
  status: 400,
  code: "validation_error",
  message: "",
  fields: {},
  ...of,
});

it("reads what was typed, and a password as it is", () => {
  const sent = form({ phone: " 0911 ", password: " a b " });
  expect(typed(sent, "phone")).toBe("0911");
  expect(secret(sent, "password")).toBe(" a b ");
  expect(typed(sent, "nothing")).toBe("");
});

it("never sends a password, a file or Next.js's own fields back", () => {
  const sent = form({
    phone: "0911",
    password: "x",
    new_password: "x",
    confirm_password: "x",
    $ACTION_KEY: "k",
    photo: new File(["x"], "x.jpg"),
  });
  expect(kept(sent)).toEqual({ phone: "0911" });
});

it("says what is wrong beside its field, or above the form", () => {
  const sent = form({ phone: "12", password: "x" });
  const fields = { phone: "Not a number.", email: "Already used." };
  expect(sentBack(refusal({ message: "Not a number.", fields }), sent)).toEqual({
    fields: { phone: "Not a number." },
    problem: "Already used.",
    typed: { phone: "12" },
  });
  expect(sentBack(refusal({ fields: { phone: "No." } }), sent).problem).toBeUndefined();
  expect(sentBack(refusal({ message: "Locked." }), sent).problem).toBe("Locked.");
  // The API didn't answer.
  expect(sentBack(refusal({ status: 503 }), sent).problem).toMatch(/Please try again/);
});

it.each([
  ["/app", "/app"],
  ["/app/shipments?tab=late&page=2", "/app/shipments?tab=late&page=2"],
  ["/platform/tenants/1", "/platform/tenants/1"],
  ["/app/../login", undefined],
  ["/apple", undefined],
  ["/track", undefined],
  ["//elsewhere.example/app", undefined],
  ["/\\elsewhere.example/app", undefined],
  ["/\t/elsewhere.example/app", undefined],
  ["https://elsewhere.example/app", undefined],
  ["javascript:alert(1)", undefined],
  [["/app", "/app"], undefined],
  [undefined, undefined],
])("goes on to %j as %j", (next, to) => {
  expect(safeNext(next)).toBe(to);
});
