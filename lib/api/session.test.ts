import type { Schema } from "@kiflet/api";
import { beforeEach, expect, it, vi } from "vitest";

import { leave } from "@/lib/leave";
import { answerWithCookies } from "./cookies";
import { firstPage, signedIn } from "./session";
import { api } from "./server";

const incoming = new Headers();
const jar = { has: vi.fn(() => false), set: vi.fn() };
vi.mock("next/headers", () => ({
  headers: async () => incoming,
  cookies: async () => jar,
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));

const sent = vi.fn<(request: Request) => Promise<Response>>();
const json = (status: number, body: unknown, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

beforeEach(() => {
  vi.stubEnv("API_INTERNAL_URL", "http://backend:8080");
  vi.stubGlobal("fetch", sent);
  sent.mockReset();
  jar.set.mockReset();
  incoming.delete("next-action");
});

const who = (of: Partial<Schema<"SignedIn">> = {}): Schema<"SignedIn"> => ({
  role: { code: "dispatcher", label: "Dispatcher" },
  must_change_password: false,
  invoice_id: null,
  ...of,
});
const operator = { code: "platform_admin", label: "Operator" };

it("starts each person on their own page", () => {
  expect(firstPage(who())).toBe("/app");
  expect(firstPage(who(), "/app/alerts")).toBe("/app/alerts");
  expect(firstPage(who({ role: operator }), "/app")).toBe("/app/platform");
  expect(firstPage(who({ role: operator }), "/app/platform/audit")).toBe(
    "/app/platform/audit",
  );
  expect(firstPage(who({ invoice_id: "7" }))).toBe("/app/billing/invoices/7");
  expect(firstPage(who({ must_change_password: true }), "/app/alerts")).toBe(
    "/app/account/password",
  );
});

it("asks the API whether a session is still good, if there is one", async () => {
  expect(await signedIn()).toBe(false);
  expect(sent).not.toHaveBeenCalled();
  jar.has.mockReturnValue(true);
  sent.mockResolvedValueOnce(json(200, { person: {} }));
  expect(await signedIn()).toBe(true);
  sent.mockResolvedValueOnce(json(401, { error: { code: "unauthorized" } }));
  expect(await signedIn()).toBe(false);
});

it("gives the browser the session, and none when it is refused", async () => {
  const signIn = () =>
    answerWithCookies(
      api().POST("/session", { body: { identifier: "a", password: "b" } }),
    );
  sent.mockResolvedValueOnce(
    json(201, who(), { "set-cookie": "session=abc; Path=/; HttpOnly; SameSite=Lax" }),
  );
  expect((await signIn()).data).toEqual(who());
  expect(jar.set).toHaveBeenCalledExactlyOnceWith("session", "abc", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
  });
  jar.set.mockReset();
  sent.mockResolvedValueOnce(json(401, { error: { code: "unauthorized" } }));
  expect((await signIn()).refusal?.status).toBe(401);
  expect(jar.set).not.toHaveBeenCalled();
});

it("tells a browser with JavaScript where to go, and redirects one without", async () => {
  await expect(leave("/app")).rejects.toThrow("redirect /app");
  incoming.set("next-action", "abc");
  expect(await leave("/app")).toEqual({ go: "/app" });
});
