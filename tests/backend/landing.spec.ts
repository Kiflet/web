// The front page: what Kiflet does and costs, and the ways in.
import { expect, test } from "@playwright/test";

import { accessible, button, heading, signIn } from "./page";

test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({ "x-test-address": `10.16.${test.info().retry}.1` }),
);

test("the plans are the API's, and one is chosen to sign up with", async ({ page }) => {
  await page.goto("/");
  await expect(heading(page)).toHaveText("Follow every load. Prove every delivery.");
  await expect(page).toHaveTitle("Kiflet: follow every load, prove every delivery");
  await expect(
    page.getByRole("link", { name: "Start a free 14-day trial" }),
  ).toBeVisible();
  await expect(page.getByText("Pay for a year and 2 months are free.")).toBeVisible();
  await expect(page.getByText("for ETB 0.50 each")).toBeVisible();
  const plan = (name: string) => page.getByRole("article").filter({ hasText: name });
  await expect(plan("Business")).toContainText("ETB 9,000 a month");
  await expect(plan("Business")).toContainText("Up to 50 drivers");
  await expect(
    plan("Enterprise").getByRole("link", { name: "Ask for an offer" }),
  ).toHaveAttribute("href", "mailto:support@localhost?subject=Enterprise%20plan");
  await accessible(page);

  await plan("Business").getByRole("link", { name: "Start with Business" }).click();
  await expect(page).toHaveURL("/signup?plan=business");
  await expect(page.locator("select[name=plan]")).toHaveValue("business:monthly");
});

test("a shipment is followed from there", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Waiting for a load?").fill("et-20200101-aaaa");
  await button(page, "Follow it").click();
  await expect(page).toHaveURL(/\/track\/et-20200101-aaaa$/i);
  await expect(page.getByRole("textbox")).toHaveValue(/et-20200101-aaaa/i);
});

test("someone who is signed in is led to their dashboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in" }).click();
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(page).toHaveURL("/app");
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveCount(0);
  await page.getByRole("link", { name: "Your dashboard" }).click();
  await expect(page).toHaveURL("/app");
});
