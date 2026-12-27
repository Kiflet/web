// The company's shipments.
import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { noTiles } from "../tiles";
import { booked, newPhone, signedIn, textTo } from "./world";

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

// Where the browser is once the shipment is booked or saved: its own page.
const its = /\/app\/shipments\/([0-9a-f-]{36})$/;

test("a shipment is booked, with its summary, and once more another day", async ({
  page,
}) => {
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const [vehicle] = (await api.GET("/shipments/options")).data!.vehicles.filter(
    ({ capacity_kg }) => capacity_kg,
  );
  const driver = { full_name: someone().name, phone: newPhone() };
  await api.POST("/drivers", { body: { ...driver, vehicle_id: vehicle!.id } });
  const customer = someone();
  const receiver = someone();
  await noTiles(page.context());
  await shipments(page);
  await page.getByRole("link", { name: "New shipment" }).first().click();
  await expect(heading(page)).toHaveText("Book a shipment");
  await accessible(page);
  await expect(page.getByLabel("From town")).toHaveValue("Addis Ababa");
  await expect(page.getByLabel("Receiver", { exact: true })).toBeHidden();
  await page.getByLabel("Customer").fill(customer.name);
  await page.getByLabel("Their mobile number").fill("12");
  await page.getByLabel("Someone else receives it").check();
  await page.getByLabel("Receiver", { exact: true }).fill(receiver.name);
  await page.getByLabel("Receiver’s mobile number").fill(receiver.phone);
  await page.getByLabel("Pickup place").fill("Kality, gate 2");
  // By another of its names.
  await page.getByLabel("To town").fill("Nazret");
  await page.getByLabel("Drop-off place").fill("Bus station");
  await expect(page.getByText(/^About \d+ km, .* on the road/)).toBeVisible();
  await expect(page.getByText("Arrives about")).toBeVisible();
  await page.getByLabel("Weight, kg").fill(`${vehicle!.capacity_kg! + 500}`);
  await page.getByLabel("Pieces").fill("152 bales");
  await page
    .getByLabel("Driver", { exact: true })
    .selectOption({ label: `${driver.full_name} (free)` });
  await expect(page.getByText("500 kg more than")).toBeVisible();
  await page.getByLabel("Weight, kg").fill("900");
  await expect(page.getByText(/% of the .* it carries/)).toBeVisible();
  await page.getByLabel("High").check();

  await button(page, "Put a pin on the drop-off").click();
  await button(page, "Put the pin in the middle").click();
  await expect(button(page, "Remove the pin")).toBeVisible();
  await accessible(page);
  await button(page, "Book and give to Selam").click();

  // The number is wrong; everything else is still there.
  await expect(page.getByLabel("Their mobile number")).toBeFocused();
  await expect(page.getByLabel("High")).toBeChecked();
  await expect(page.getByLabel("Someone else receives it")).toBeChecked();
  await expect(page.getByLabel("Driver", { exact: true })).not.toHaveValue("");
  await page.getByLabel("Their mobile number").fill(customer.phone);
  await button(page, "Book and give to Selam").click();
  await page.waitForURL(its);
  const [, id = ""] = its.exec(page.url()) ?? [];
  const { data } = await api.GET("/shipments/{ref}/overview", {
    params: { path: { ref: id } },
  });
  expect(data).toMatchObject({
    destination_pinned: true,
    due_by_office: false,
    driver: { name: driver.full_name },
    shipment: {
      status: { code: "assigned" },
      priority: { code: "high" },
      destination: { city: "Adama", address: "Bus station" },
      customer,
      receiver,
      cargo: { weight_kg: 900, pieces: 152, unit: "bales" },
    },
  });
  await textTo(receiver.phone, /track/);

  await page.goto(`/app/shipments/new?copy=${id}`);
  await expect(page.getByLabel("Customer")).toHaveValue(customer.name);
  await expect(button(page, "Remove the pin")).toBeVisible();
  await expect(page.getByLabel("Pieces")).toHaveValue("152 bales");
  await page.getByLabel("Pickup (optional)").fill("2027-01-04T07:30");
  await expect(page.getByText("Mon 4 Jan 07:30")).toBeVisible();
  await button(page, "Book the shipment").click();
  await page.waitForURL(its);
  const again = await api.GET("/shipments/{ref}", {
    params: { path: { ref: its.exec(page.url())![1]! } },
  });
  expect(again.data!.id).not.toBe(id);
  expect(again.data!.planned_pickup).toBe("2027-01-04T04:30:00Z");
});

test("two people edit a shipment, and neither saves over the other unseen", async ({
  page,
}) => {
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const [shipment] = await booked(someone(), { to: "Mekelle" });
  const path = { ref: shipment!.id };
  await page.goto(`/login?next=/app/shipments/${shipment!.id}/edit`);
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("Edit the shipment");
  await expect(page.getByText(/^Now estimated for/)).toBeVisible();
  await accessible(page);
  const { error } = await api.PATCH("/shipments/{ref}", {
    params: { path },
    body: {
      destination: { city: "Gondar", address: "Piassa" },
      estimated_delivery: "2027-01-08T15:00:00Z",
    },
  });
  expect(error).toBeUndefined();

  await page.getByLabel("What it is").fill("Cement, in bags");
  await button(page, "Save").click();
  await expect(page.getByText("Now it is “Gondar”")).toBeVisible();
  await expect(page.getByText("Now it is “Piassa”")).toBeVisible();
  await expect(page.getByText("Now it is “Fri 8 Jan 18:00”")).toBeVisible();
  await expect(page.getByLabel("What it is")).toHaveValue("Cement, in bags");
  await page.getByLabel("To town").fill("Gondar");
  await page.getByLabel("Drop-off place").fill("Piassa");
  await page.getByLabel("Due (optional)").fill("2027-01-08T18:00");
  await button(page, "Save").click();
  await page.waitForURL(its);
  const { data } = await api.GET("/shipments/{ref}", { params: { path } });
  expect(data).toMatchObject({
    destination: { city: "Gondar", address: "Piassa" },
    cargo: { description: "Cement, in bags" },
    estimated_delivery: "2027-01-08T15:00:00Z",
  });

  // One that is over is a record, which its page shows.
  await api.POST("/shipments/{ref}/cancel", {
    params: { path },
    body: { reason: "duplicate" },
  });
  await page.goto(`/app/shipments/${shipment!.id}/edit`);
  await expect(page).toHaveURL(its);
});
