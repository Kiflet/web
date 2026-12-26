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
