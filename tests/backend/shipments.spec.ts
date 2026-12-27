// The company's shipments.
import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { booked, newPhone, signedIn } from "./world";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.10.${test.info().retry}.${++people}`,
  }),
);

function someone() {
  const phone = newPhone();
  return { name: `Selam ${phone.slice(4)}`, phone };
}

async function shipments(page: Page, asked: Record<string, string> = {}) {
  const next = `/app/shipments?${new URLSearchParams(asked)}`;
  await page.goto(`/login?${new URLSearchParams({ next })}`);
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("Shipments");
}

const table = (page: Page) => page.getByRole("table", { name: "Shipments" });
const rows = (page: Page) => table(page).locator("tbody tr");

test("the list is narrowed, sorted, saved as a view and downloaded", async ({ page }) => {
  const customer = someone();
  const [mekelle, gondar] = await booked(
    customer,
    { to: "Mekelle", priority: "urgent" },
    { to: "Gondar" },
  );
  await shipments(page);
  await accessible(page);
  const search = page.getByLabel("Find a shipment", { exact: true }).last();
  await search.fill(customer.phone.replace(/^0(..)(...)/, "+251 $1 $2 "));
  await search.press("Enter");
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first().locator("mark")).toHaveText(customer.phone);

  await button(page, "Filters").click();
  await accessible(page);
  await page.getByLabel("Priority").selectOption({ label: "Urgent" });
  await button(page, "Show the shipments").click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText(mekelle!.tracking_number);
  const on = page.getByRole("list", { name: "Filters that are on" });
  await expect(on).toContainText("Priority: Urgent");
  await accessible(page);

  // Under a name of one's own.
  const name = `Urgent ${customer.phone.slice(4)}`;
  await button(page, "Save this view").click();
  await page.getByLabel("Name").fill(name);
  await button(page, "Save").last().click();
  await expect(said(page, `The view ${name} is saved.`)).toBeVisible();
  const view = page.getByRole("link", { name, exact: true });
  await expect(view).toHaveAttribute("aria-current", "page");
  await expect(button(page, "Save this view")).toHaveCount(0);

  await on.getByRole("link", { name: "Remove Priority" }).click();
  await expect(rows(page)).toHaveCount(2);
  await expect(view).not.toHaveAttribute("aria-current");
  const route = page.getByRole("columnheader", { name: "Route" });
  await route.getByRole("link").click();
  await expect(route).toHaveAttribute("aria-sort", "ascending");
  await expect(rows(page).first()).toContainText(gondar!.tracking_number);
  await route.getByRole("link").click();
  await expect(route).toHaveAttribute("aria-sort", "descending");
  await expect(rows(page).first()).toContainText(mekelle!.tracking_number);

  const file = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download" }).click();
  const csv = await (await file).createReadStream();
  const lines = (await csv.toArray()).join("").trim().split("\n");
  expect(lines).toHaveLength(3);
  expect(lines[1]).toContain(mekelle!.tracking_number);

  await view.click();
  await expect(rows(page)).toHaveCount(1);
  await button(page, `Remove the view ${name}`).click();
  await expect(said(page, "The view is removed.")).toBeVisible();
  await expect(view).toHaveCount(0);

  await on.getByRole("link", { name: "Clear them all" }).click();
  await expect(on).toHaveCount(0);
  await expect(page).toHaveURL(/\/app\/shipments$/);
});

test("a column that is hidden stays hidden", async ({ page }) => {
  await shipments(page);
  const customer = page.getByRole("columnheader", { name: "Customer" });
  await expect(customer).toBeVisible();
  await button(page, "Columns").click();
  await page.getByRole("menuitemcheckbox", { name: "Customer" }).click();
  await page.keyboard.press("Escape");
  await expect(customer).toHaveCount(0);
  await page.reload();
  await expect(table(page)).toBeVisible();
  await expect(customer).toHaveCount(0);
});

test("several go to one driver, and what can't says why", async ({ page }) => {
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const driver = { full_name: someone().name, phone: newPhone() };
  await api.POST("/drivers", { body: driver });
  const customer = someone();
  const loads = await booked(
    customer,
    { to: "Mekelle" },
    { to: "Gondar" },
    { to: "Adama" },
  );
  await shipments(page, { tab: "pending", q: customer.name });
  await expect(rows(page)).toHaveCount(3);
  await page.getByLabel("Choose every shipment here").check();
  // The list waits while they are ticked, so this one is still there.
  const [gone] = loads;
  const { error } = await api.POST("/shipments/{ref}/cancel", {
    params: { path: { ref: gone!.id } },
    body: { reason: "customer_request" },
  });
  expect(error).toBeUndefined();
  await page
    .getByRole("form", { name: "Give to a driver" })
    .getByLabel("Driver")
    .selectOption({ label: `${driver.full_name} (free)` });
  await accessible(page);
  await button(page, "Assign 3 shipments").click();
  const answer = page.getByRole("alert").filter({ hasText: "2 of 3 assigned." });
  await expect(answer).toContainText(`${gone!.tracking_number}: `);
  await expect(page.getByText("No shipment matches.")).toBeVisible();
  await accessible(page);

  await page.goto(`/app/shipments?q=${encodeURIComponent(driver.full_name)}`);
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first()).toContainText("Assigned");
});

test("the list follows what happens, but not while some of it is ticked", async ({
  page,
}) => {
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const customer = someone();
  const [first] = await booked(customer, { to: "Mekelle" });
  await shipments(page, { tab: "pending", q: customer.name });
  await expect(rows(page)).toHaveCount(1);
  await booked(customer, { to: "Gondar" });
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first()).toHaveClass("just-come");
  await expect(rows(page).last()).not.toHaveClass("just-come");

  await page.getByLabel(`Choose ${first!.tracking_number}`).check();
  await booked(customer, { to: "Adama" });
  await api.POST("/shipments/{ref}/cancel", {
    params: { path: { ref: first!.id } },
    body: { reason: "customer_request" },
  });
  await page.waitForTimeout(3000);
  await expect(rows(page)).toHaveCount(2);
  await page.getByLabel(`Choose ${first!.tracking_number}`).uncheck();
  await expect(rows(page).first()).toContainText("Adama", { timeout: 10_000 });
  await expect(rows(page)).toHaveCount(2);
  await expect(page.getByText(first!.tracking_number)).toHaveCount(0);
});

test("an address that asks for what isn't there starts over", async ({ page }) => {
  await shipments(page, { status: "lost" });
  await expect(page).toHaveURL(/\/app\/shipments$/);
  await page.goto("/app/shipments?page=900");
  await page.getByRole("link", { name: "Go to the first page" }).click();
  await expect(rows(page)).toHaveCount(25);
});
