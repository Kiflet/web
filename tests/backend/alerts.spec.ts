// What needs someone, when the company is told, and who gets a copy.
import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { colleague, DriversPhone, settle } from "./world";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.12.${test.info().retry}.${++people}`,
  }),
);

async function alerts(page: Page, asked = "", as = "dispatch@kiflet.et") {
  await page.goto(`/login?next=${encodeURIComponent(`/app/alerts${asked}`)}`);
  await signIn(page, as, "kiflet-demo");
  await expect(page).toHaveURL(/\/app\/alerts/);
}

test("a problem comes up on the page, is seen, and is resolved", async ({ page }) => {
  const phone = await DriversPhone.of("0912345603");
  const [load] = await phone.loads("in_transit", "delayed", "issue");
  if (load!.status === "issue") await phone.report(load!.id, "in_transit");
  await settle(load!.id);
  await alerts(page);
  await expect(heading(page)).toHaveText(/need(s)? you$/);
  await accessible(page);

  await phone.report(load!.id, "issue", "breakdown", "Near Woldiya");
  const its = page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ hasText: load!.tracking_number })
    .filter({ hasText: "reported a problem" })
    // Not one that is over, beside them.
    .filter({ has: page.getByRole("button", { name: /^Resolve:/ }) });
  await expect(its).toHaveCount(1, { timeout: 15_000 });
  await expect(its.getByRole("link", { name: /^Call / })).toHaveAttribute(
    "href",
    "tel:0912345603",
  );
  // Whoever has the page open has seen it.
  const badge = page.getByRole("navigation", { name: "Main" }).getByRole("link", {
    name: /^Alerts/,
  });
  await expect(badge).toHaveText("Alerts");

  await its.getByRole("button", { name: /^Resolve:/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/What was done/).fill("A mechanic is on the way.");
  await accessible(page);
  await dialog.getByRole("button", { name: "Resolve" }).click();
  await expect(said(page, "The alert is resolved.")).toBeVisible();
  const over = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Resolved today" }),
  });
  await expect(over).toContainText("Dawit Bekele resolved it");
  await expect(over).toContainText("“A mechanic is on the way.”");
  await expect(its).toHaveCount(0);

  await page.getByRole("link", { name: /^Resolved today/ }).click();
  await expect(page).toHaveURL("/app/alerts?tab=resolved");
  await expect(
    page
      .getByRole("main")
      .getByRole("listitem")
      .filter({ hasText: "reported a" })
      .first(),
  ).toContainText("“A mechanic is on the way.”");
  await accessible(page);
  await phone.report(load!.id, "in_transit");
});

test("the list is narrowed to a kind, and back", async ({ page }) => {
  await alerts(page, "?tab=all");
  await page.getByLabel("Kind").selectOption({ label: "Long stop" });
  await expect(page).toHaveURL("/app/alerts?tab=all&type=long_stop");
  await expect(heading(page)).toHaveText("Alerts");
  await page.getByLabel("How bad it is").selectOption({ label: "Critical" });
  await expect(page.getByText("None of this kind.")).toBeVisible();
  await page.getByRole("link", { name: "Show every kind" }).click();
  await expect(page).toHaveURL("/app/alerts?tab=all");
  await expect(page.getByLabel("Kind")).toHaveValue("");

  // What the API doesn't know starts over.
  await page.goto("/app/alerts?type=lost");
  await expect(page).toHaveURL("/app/alerts");
});

test("an admin says when to be told, and nobody saves over another", async ({
  page,
  browser,
}) => {
  await alerts(page, "", "demo@kiflet.et");
  const late = page.getByLabel("Minutes past its due time");
  const was = await late.inputValue();

  // The same page, open on another computer.
  const other = await (
    await browser.newContext({
      extraHTTPHeaders: { "x-test-address": "10.12.9.1" },
      viewport: { width: 1280, height: 900 },
    })
  ).newPage();
  await alerts(other, "", "demo@kiflet.et");
  await other.getByLabel("Minutes past its due time").fill("45");
  await button(other, "Save").click();
  await expect(said(other, "It is saved.")).toBeVisible();

  await late.fill("50");
  await button(page, "Save").click();
  await expect(late).toHaveValue("50");
  await expect(late).toHaveAccessibleDescription(/45/);
  await accessible(page);
  await button(page, "Save").click();
  await expect(said(page, "It is saved.")).toBeVisible();
  await other.reload();
  await expect(other.getByLabel("Minutes past its due time")).toHaveValue("50");

  await other.getByLabel("Minutes past its due time").fill(was);
  await button(other, "Save").click();
  await expect(said(other, "It is saved.")).toBeVisible();
  await other.context().close();
});

test("a dispatcher sees the rules, and doesn't change them", async ({ page }) => {
  await alerts(page);
  await expect(page.getByLabel("Minutes past its due time")).toBeDisabled();
  await expect(page.getByText("Only admins can change these.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Who gets a copy" })).toHaveCount(0);
  await page.goto("/app/alerts/recipients");
  await expect(heading(page)).not.toHaveText("Who gets a copy");
});

test("an admin chooses who gets a copy", async ({ page }) => {
  const name = `Liya ${Date.now().toString(36)}`;
  await colleague(name);
  await alerts(page, "", "demo@kiflet.et");
  await page.getByRole("link", { name: "Who gets a copy" }).click();
  await expect(heading(page)).toHaveText("Who gets a copy");
  // Nobody can be emailed where there is no address.
  await expect(page.getByLabel(`Alerts by email for ${name}`)).toBeDisabled();
  await expect(
    page.getByLabel(`Alerts by email for ${name}`),
  ).toHaveAccessibleDescription("No confirmed email address");
  await page.getByLabel(`Alerts by SMS for ${name}`).selectOption("Problems only");
  await accessible(page);
  await button(page, "Save").click();
  await expect(said(page, "Who gets a copy is saved.")).toBeVisible();
  await expect(page).toHaveURL("/app/alerts");
  await page.goto("/app/alerts/recipients");
  await expect(page.getByLabel(`Alerts by SMS for ${name}`)).toHaveValue("problems");
  await page.getByLabel(`Alerts by SMS for ${name}`).selectOption("None");
  await button(page, "Save").click();
  await expect(page).toHaveURL("/app/alerts");
});
