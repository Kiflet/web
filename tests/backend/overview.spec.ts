// The dispatcher's first page.
import { expect, test, type Page } from "@playwright/test";

import { noTiles } from "../tiles";
import { accessible, button, heading, signIn } from "./page";
import { booked, DriversPhone, newPhone, signedIn } from "./world";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(async ({ context }) => {
  await noTiles(context);
  await context.setExtraHTTPHeaders({
    "x-test-address": `10.11.${test.info().retry}.${++people}`,
  });
});

const ABEBE = "0912345601";

async function overview(page: Page) {
  await page.goto("/login");
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(page).toHaveURL("/app");
  await expect(heading(page)).toHaveText(/ on the road/);
}

test("how things stand is said, and follows what happens", async ({ page }) => {
  await overview(page);
  await accessible(page);
  const api = await signedIn("dispatch@kiflet.et", "kiflet-demo");
  const { figures } = (await api.GET("/overview")).data!;
  await expect(page.getByRole("link", { name: /Drivers on duty/ })).toContainText(
    `${figures.on_duty} of ${figures.drivers}`,
  );
  for (const title of [
    "On the road",
    "Needs you",
    "Loads",
    "Free for a load",
    "Just now",
  ])
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();

  // Another group of loads, without going back to the top of the page.
  const tab = page.getByRole("link", { name: /^Waiting \d+$/ });
  await tab.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);
  await tab.click();
  await expect(page).toHaveURL("/app?board=waiting");
  await expect(tab).toHaveAttribute("aria-current", "page");
  expect(await page.evaluate(() => window.scrollY)).toBe(before);

  // One is booked elsewhere.
  const customer = { name: `Selam ${newPhone().slice(4)}`, phone: newPhone() };
  const [load] = await booked(customer, { to: "Mekelle" });
  const booking = page
    .getByRole("listitem")
    .filter({ hasText: "Shipment booked" })
    .filter({ hasText: load!.tracking_number });
  await expect(booking).toBeVisible();
  await booking.getByRole("link").click();
  await expect(page).toHaveURL(`/app/shipments/${load!.id}`);
});

test("a truck is on its road, and moves on the map", async ({ page }) => {
  const phone = await DriversPhone.of(ABEBE);
  const [load] = await phone.loads("in_transit", "delayed", "issue");
  await phone.drives(load!.id, 10.2, 40.6, 45);
  await overview(page);
  const onTheRoad = page.getByRole("link", { name: /^Abebe Kebede to / });
  await expect(onTheRoad.first()).toBeVisible();

  await button(page, "Map").click();
  const truck = page.getByRole("button", { name: /^Abebe Kebede: / });
  await expect(truck).toBeVisible();
  await accessible(page);
  await truck.click();
  await expect(truck).toHaveAttribute("aria-pressed", "true");
  const card = page.getByRole("region", { name: "Abebe Kebede" });
  await expect(card).toContainText("at 45 km/h");
  await expect(
    card.getByRole("link", { name: load!.tracking_number.slice(-4) }),
  ).toHaveAttribute("href", `/app/shipments/${load!.id}`);
  await accessible(page);
  const where = () => truck.evaluate((element) => element.parentElement!.style.transform);
  const before = await where();
  await phone.drives(load!.id, 10.9, 40.2, 52);
  await expect(card).toContainText("at 52 km/h", { timeout: 15_000 });
  expect(await where()).not.toBe(before);
  await card.getByRole("button", { name: "Close Abebe Kebede" }).click();
  await expect(card).toHaveCount(0);
  await expect(truck).toBeFocused();

  // Only someone else's.
  await page.getByLabel("Driver", { exact: true }).selectOption({ label: "Hana Girma" });
  await expect(truck).toHaveCount(0);
  await expect(page.getByText(/^1 driver and \d+ loads?$/)).toBeVisible();

  // It is remembered which of the two they look at.
  await page.reload();
  await expect(button(page, "Map")).toHaveAttribute("aria-pressed", "true");
  await expect(truck).toBeVisible();
});
