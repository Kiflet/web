// Reports, and the audit log.
import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { accessible, button, heading, signIn } from "./page";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.6.${test.info().retry}.${++people}`,
  }),
);

test("a dispatcher narrows a report down, and downloads what it shows", async ({
  page,
}) => {
  await page.goto("/login?next=/app/reports");
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("Reports");
  await expect(page.getByRole("img", { name: /^Deliveries per day/ })).toBeVisible();
  await accessible(page);

  const routes = page.getByRole("table", { name: "Routes" }).locator("tbody tr");
  expect(await routes.count()).toBeGreaterThan(1);
  await page.getByLabel("Driver", { exact: true }).selectOption("Hana Girma");
  await page.getByLabel("To town").fill("Hawassa");
  await page.getByLabel("Chart").selectOption("Per week");
  await button(page, "Show").click();
  await expect(page.getByText(/Hana Girma · anywhere → Hawassa$/)).toBeVisible();
  await expect(page.getByRole("img", { name: /^Deliveries per week/ })).toBeVisible();
  for (const route of await routes.allInnerTexts()) expect(route).toContain("→ Hawassa");

  // The period changes, and the rest stays.
  const last90 = page.getByRole("link", { name: "Last 90 days" });
  await last90.click();
  await expect(last90).toHaveAttribute("aria-current", /./);
  await expect(page).toHaveURL(/destination=Hawassa/);
  await expect(page.getByLabel("Driver", { exact: true })).toHaveValue(/.+/);
  await expect(page.getByLabel("To town")).toHaveValue("Hawassa");
  const from = await page.getByLabel("From", { exact: true }).inputValue();

  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "CSV of routes" }).click(),
  ]);
  expect(file.suggestedFilename()).toContain(from);
  const rows = (await readFile(await file.path(), "utf8")).trim().split("\n").slice(1);
  expect(rows.length).toBe(await routes.count());

  await page.getByRole("link", { name: "Any driver and route" }).click();
  await expect(page.getByText("Hana Girma ·")).toHaveCount(0);
  await expect(page.getByLabel("From", { exact: true })).toHaveValue(from);

  // An address with a driver who isn't the company's starts over.
  await page.goto("/app/reports?driver=00000000-0000-4000-8000-000000000000");
  await expect(page).toHaveURL("/app/reports");
  await expect(heading(page)).toHaveText("Reports");
});

test("an admin reads who did what, back to the first", async ({ page }) => {
  await page.goto("/login?next=/app/audit");
  await signIn(page, "demo@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("Audit log");
  const rows = page.getByRole("table", { name: "Audit log" }).locator("tbody tr");
  await expect(rows.first()).toContainText("Signed in");
  await expect(rows.first()).toContainText("10.6.");
  await accessible(page);
  const newest = await rows.first().innerText();
  const older = page.getByRole("link", { name: "Older" });
  if ((await older.count()) > 0) {
    await older.click();
    await expect(page).toHaveURL(/after=/);
    await expect(rows.first()).not.toHaveText(newest);
    await page.getByRole("link", { name: "Newest" }).click();
  }
  await expect(page).toHaveURL("/app/audit");
});

test("the audit log is for admins", async ({ page }) => {
  await page.goto("/login?next=/app/audit");
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("You don’t have access to this page");
  await accessible(page);

  // The operator has a log of their own.
  await page.context().clearCookies();
  await page.goto("/login?next=/app/audit");
  await signIn(page, "admin@kiflet.et", "kiflet-admin");
  await expect(page).toHaveURL("/app/platform");
});
