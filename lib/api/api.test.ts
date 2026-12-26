import { beforeEach, expect, it, vi } from "vitest";

import { answer, ApiError } from "./answer";
import { parseSetCookie, passCookies } from "./cookies";
import { api } from "./server";

const incoming = new Headers();
const jar = { set: vi.fn() };
vi.mock("next/headers", () => ({
  headers: async () => incoming,
  cookies: async () => jar,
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
  vi.spyOn(console, "error").mockImplementation(() => {});
  sent.mockReset();
  jar.set.mockReset();
  for (const name of [...incoming.keys()]) incoming.delete(name);
});

const track = () =>
  answer(api().GET("/track/{number}", { params: { path: { number: "ET-1" } } }));
const ask = () => answer(api().POST("/track/phone", { body: { phone: "0911" } }));

it("asks as the browser's own request, but for where it came from", async () => {
  incoming.set("cookie", "lookup=abc");
  incoming.set("x-forwarded-for", "196.188.1.2");
  incoming.set("accept-language", "am");
  incoming.set("origin", "https://kiflet.et");
  incoming.set("sec-fetch-site", "same-origin");
  incoming.set("authorization", "Bearer x");
  sent.mockResolvedValue(json(200, {}));
  await track();
  const request = sent.mock.calls[0]![0];
  expect(request.url).toBe("http://backend:8080/api/v1/track/ET-1");
  expect(Object.fromEntries(request.headers)).toEqual({
    "accept-language": "am",
    cookie: "lookup=abc",
    "x-forwarded-for": "196.188.1.2",
  });
});

it("asks again once when the connection breaks, unless it changes something", async () => {
  sent.mockRejectedValueOnce(new TypeError("fetch failed"));
  sent.mockResolvedValueOnce(json(200, { tracking_number: "ET-1" }));
  expect((await track()).data).toEqual({ tracking_number: "ET-1" });
  expect(sent).toHaveBeenCalledTimes(2);

  sent.mockReset();
  sent.mockRejectedValue(new TypeError("fetch failed"));
  expect((await ask()).refusal).toMatchObject({ status: 503, code: "unreachable" });
  expect(sent).toHaveBeenCalledTimes(1);
});

it("doesn't ask a slow API again", async () => {
  sent.mockRejectedValue(new DOMException("too slow", "TimeoutError"));
  expect((await track()).refusal?.status).toBe(503);
  expect(sent).toHaveBeenCalledTimes(1);
});

it("gives a refusal's words, fields and number to quote", async () => {
  sent.mockResolvedValue(
    json(400, {
      error: {
        code: "validation_error",
        message: "Check the form.",
        fields: { phone: "Enter an Ethiopian mobile number." },
        request_id: "r1",
      },
    }),
  );
  const { refusal } = await ask();
  expect(refusal).toMatchObject({
    status: 400,
    fields: { phone: "Enter an Ethiopian mobile number." },
    requestId: "r1",
  });
  expect(new ApiError(refusal!).digest).toBe("r1");
});

it("reads a refusal that isn't the API's own", async () => {
  sent.mockResolvedValue(new Response("Bad gateway", { status: 502 }));
  expect((await track()).refusal).toMatchObject({ status: 502, message: "", fields: {} });
  sent.mockResolvedValue(
    json(429, { error: { code: "rate_limited", message: "" } }, { "retry-after": "42" }),
  );
  expect((await track()).refusal).toMatchObject({ status: 429, retryAfter: 42 });
});

// As the backend writes it.
const lookup =
  "lookup=MDkxMQ.c2ln-_X; Path=/track; Max-Age=1800; HttpOnly; Secure; SameSite=Lax";

it("passes a cookie on as it came", async () => {
  await passCookies(new Response(null, { headers: { "set-cookie": lookup } }));
  expect(jar.set).toHaveBeenCalledExactlyOnceWith("lookup", "MDkxMQ.c2ln-_X", {
    path: "/track",
    maxAge: 1800,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
  });
  expect(
    parseSetCookie("s=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Domain=kiflet.et"),
  ).toEqual({
    name: "s",
    value: "",
    options: { expires: new Date(0), domain: "kiflet.et" },
  });
});

it("refuses to change a cookie's value on the way", async () => {
  const response = new Response(null, { headers: { "set-cookie": "s=a+b=" } });
  await expect(passCookies(response)).rejects.toThrow("unchanged");
});
