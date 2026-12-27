import "server-only";

import { createKifletClient } from "@kiflet/api";
import { headers } from "next/headers";

import { traced } from "@/lib/tracing/call";

const TIMEOUT = 10_000;

// What goes along from the browser's request (docs/architecture.md, section 6).
// The address is the one Caddy saw: adding this server's own would put everyone
// under one rate limit. Never Origin or Sec-Fetch-*, which the API would take
// for a request from another site.
const PASSED_ON = ["accept-language", "cookie", "x-forwarded-for"];

async function send(request: Request): Promise<Response> {
  const from = await headers();
  for (const name of PASSED_ON) {
    const value = from.get(name);
    if (value) request.headers.set(name, value);
  }
  const attempt = () =>
    traced(request, () =>
      fetch(request.clone(), { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) }),
    );
  try {
    return await attempt();
  } catch (error) {
    // A connection that broke, as when the API restarts. A change isn't sent
    // twice, and a slow API isn't asked again.
    const slow = error instanceof Error && error.name === "TimeoutError";
    if (request.method !== "GET" || slow) throw error;
    return attempt();
  }
}

// The API, called as the person whose request this is.
export function api() {
  const host = process.env.API_INTERNAL_URL;
  if (!host) throw new Error("API_INTERNAL_URL is not set (README.md)");
  return createKifletClient({ baseUrl: `${host}/api/v1`, fetch: send });
}
