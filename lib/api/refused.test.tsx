import { beforeEach, expect, it, vi } from "vitest";

import { NoAccess } from "@/components/shell/no-access";
import { ApiError, type Refusal } from "./answer";
import { refused } from "./refused";

const { getMe } = vi.hoisted(() => ({ getMe: vi.fn() }));
vi.mock("./me", () => ({ getMe }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-kiflet-path": "/app/reports?period=week" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`to ${to}`);
  },
  notFound: () => {
    throw new Error("not found");
  },
}));

const refusal = (status: number, code = "forbidden"): Refusal => ({
  status,
  code,
  message: "No.",
  fields: {},
});

beforeEach(() => getMe.mockResolvedValue({ data: { company: { id: "1" } } }));

it("asks someone whose session ended to sign in, and brings them back", async () => {
  await expect(refused(refusal(401, "unauthorized"))).rejects.toThrow(
    "to /login?next=%2Fapp%2Freports%3Fperiod%3Dweek",
  );
});

it("has someone with a password they were given choose their own", async () => {
  await expect(refused(refusal(403, "password_change_required"))).rejects.toThrow(
    "to /app/account/password",
  );
});

it("says a page isn't for someone's role, and leads the operator to their own", async () => {
  expect(await refused(refusal(403))).toEqual(<NoAccess />);
  getMe.mockResolvedValue({ data: { company: null } });
  await expect(refused(refusal(403))).rejects.toThrow("to /app/platform");
});

it("leaves the rest to the not-found and error pages", async () => {
  await expect(refused(refusal(404))).rejects.toThrow("not found");
  await expect(refused(refusal(500))).rejects.toThrow(ApiError);
});
