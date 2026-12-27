import { readFileSync } from "node:fs";
import type { BrowserContext } from "@playwright/test";

// One grey dot.
const DOT = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGO4AwAA3gDdXeHJVgAAAABJRU5ErkJggg==",
  "base64",
);

// Maps in the tests ask nobody for their tiles. Counts what they asked for.
export async function noTiles(context: BrowserContext) {
  const asked: string[] = [];
  await context.route("https://tile.openstreetmap.org/**", (route) => {
    asked.push(route.request().url());
    return route.fulfill({
      contentType: "image/png",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: DOT,
    });
  });
  return asked;
}

// A piece of the platform's own map, around Addis Ababa: © OpenStreetMap contributors,
// under the Open Database License, from Protomaps' build of 27 December 2026.
const PIECE = readFileSync(new URL("./piece.mvt", import.meta.url));

// Caddy serves the platform's own map in production. Here every piece is the same one.
export async function ownTiles(context: BrowserContext) {
  const asked: string[] = [];
  await context.route("**/tiles/**", (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: "application/x-protobuf", body: PIECE });
  });
  return asked;
}
