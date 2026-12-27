import { expect, it } from "vitest";

import { securityHeaders } from "./security";

const tiles = "https://tiles.example/{z}/{x}/{y}.png";

const scripts = (headers: ReturnType<typeof securityHeaders>) =>
  headers["Content-Security-Policy"].split("; ").find((d) => d.startsWith("script-src"));

it("lets only this request's scripts run", () => {
  expect(scripts(securityHeaders("abc", { tiles }))).toBe(
    "script-src 'self' 'nonce-abc' 'strict-dynamic'",
  );
});

it("evaluates strings only in development", () => {
  expect(scripts(securityHeaders("abc", { tiles, development: true }))).toContain(
    "unsafe-eval",
  );
});

it("lets the maps fetch their tiles, from there alone", () => {
  expect(securityHeaders("abc", { tiles })["Content-Security-Policy"]).toContain(
    "connect-src 'self' https://tiles.example;",
  );
});

it("asks nobody else for the platform's own map", () => {
  expect(
    securityHeaders("abc", { tiles: "/tiles/{z}/{x}/{y}.mvt" })[
      "Content-Security-Policy"
    ],
  ).toContain("connect-src 'self';");
});
