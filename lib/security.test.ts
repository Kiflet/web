import { expect, it } from "vitest";

import { securityHeaders } from "./security";

const scripts = (headers: ReturnType<typeof securityHeaders>) =>
  headers["Content-Security-Policy"].split("; ").find((d) => d.startsWith("script-src"));

it("lets only this request's scripts run", () => {
  expect(scripts(securityHeaders("abc"))).toBe(
    "script-src 'self' 'nonce-abc' 'strict-dynamic'",
  );
});

it("evaluates strings only in development", () => {
  expect(scripts(securityHeaders("abc", { development: true }))).toContain("unsafe-eval");
});
