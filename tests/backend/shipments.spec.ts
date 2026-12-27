// The company's shipments.
import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { noTiles } from "../tiles";
import { booked, DriversPhone, newPhone, signedIn, textTo } from "./world";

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
  await expect(heading(page)).toHaveText("Addis Ababa Adama");
  await expect(page.getByText(/^ET-\d{8}-\w+ is booked\.$/).first()).toBeVisible();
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

// A demo driver without loads of their own.
const HANA = { name: "Hana Girma", phone: "0912345604" };

async function openShipment(page: Page, ref: string, tab = "") {
  await noTiles(page.context());
  const next = `/app/shipments/${ref}${tab && `?tab=${tab}`}`;
  await page.goto(`/login?${new URLSearchParams({ next })}`);
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText(/^Addis Ababa/);
}

const dialog = (page: Page) => page.getByRole("dialog");
const panel = (page: Page, title: string) =>
  page
    .locator("section.panel")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });

const idOf = async (
  api: Awaited<ReturnType<typeof signedIn>>,
  driver: string,
): Promise<string> => {
  const { data } = await api.GET("/shipments/options");
  return data!.drivers.find(({ name }) => name === driver)!.id;
};

test("a trip is followed on its page, from its driver to its delivery", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const [load] = await booked(someone(), { to: "Adama" });
  const path = { ref: load!.id };
  // By its number too.
  await openShipment(page, load!.tracking_number);
  await expect(page).toHaveTitle(new RegExp(load!.tracking_number));
  await expect(page.getByText("Nobody has it yet.")).toBeVisible();
  await accessible(page);

  await button(page, "Assign a driver").click();
  await accessible(page);
  await page
    .getByLabel("Driver", { exact: true })
    .selectOption(await idOf(api, HANA.name));
  // Someone else changes it while this is open.
  const { error } = await api.PATCH("/shipments/{ref}", {
    params: { path },
    body: { instructions: "Ask for Selam." },
  });
  expect(error).toBeUndefined();
  await expect(page.getByText("Ask for Selam.")).toBeVisible();
  await dialog(page).getByRole("button", { name: "Assign" }).click();
  await expect(dialog(page).getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("Driver", { exact: true })).not.toHaveValue("");
  await dialog(page).getByRole("button", { name: "Assign" }).click();
  await expect(said(page, "It is assigned.")).toBeVisible();
  await expect(page.getByRole("link", { name: HANA.name, exact: true })).toBeVisible();

  const phone = await DriversPhone.of(HANA.phone);
  await phone.report(load!.id, "in_transit");
  await expect(page.locator(".status-in_transit")).toBeVisible();
  await phone.drives(load!.id, 8.9, 38.85, 48);
  // The page asks how far along it is at most every half minute.
  const truck = page.locator(".map-truck");
  await expect(truck).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText(/ km to go, at 48 km\/h\. Last seen/)).toBeVisible();
  await accessible(page);
  const before = await truck.getAttribute("style");
  await phone.drives(load!.id, 8.75, 39.05, 52);
  await expect(truck).not.toHaveAttribute("style", before!);

  await button(page, "Delayed").click();
  await dialog(page).getByLabel("Why").selectOption({ label: "Road conditions" });
  await dialog(page).getByLabel("Note (optional)").fill("Mud after Dukem.");
  await dialog(page).getByRole("button", { name: "Save it" }).click();
  await expect(page.locator(".status-delayed")).toBeVisible();
  await expect(page.getByText("“Mud after Dukem.”")).toBeVisible();
  await button(page, "Back on the road").click();
  await expect(page.locator(".status-in_transit")).toBeVisible();

  await phone.deliver(load!.id, "Girma Wolde");
  const proof = panel(page, "Proof of delivery");
  await expect(proof).toContainText("Girma Wolde");
  await expect(proof).toContainText("The customer has a link to say it arrived.");
  for (const picture of await proof.locator("img").all())
    await expect
      .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  await expect(proof.locator("img")).toHaveCount(2);
  await expect(page.getByText(/^Delivered today /)).toBeVisible();
  await expect(button(page, "Reassign")).toHaveCount(0);
  await accessible(page);
});

test("the driver gets a message, and the office keeps its notes", async ({ page }) => {
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const [load] = await booked(someone(), { to: "Adama" });
  const path = { ref: load!.id };
  await api.POST("/shipments/{ref}/assign", {
    params: { path },
    body: { driver_id: await idOf(api, HANA.name) },
  });
  await openShipment(page, load!.id);
  await page.getByRole("link", { name: "Message Hana", exact: true }).click();
  await expect(page.getByLabel("Your message")).toBeFocused();
  await accessible(page);
  await page.getByLabel("A note for the office").check();
  await page.getByLabel("Your note").fill("The customer pays on arrival.");
  await button(page, "Save the note").click();
  await expect(said(page, "The note is saved.")).toBeVisible();

  // Back to writing to the driver, which is what the page says it does.
  await expect(page.getByLabel("To Hana")).toBeChecked();
  const words = `Take gate ${newPhone()}.`;
  await page.getByLabel("Your message").fill(words);
  await page.getByLabel("By SMS in any case").check();
  await button(page, "Send it").click();
  await expect(said(page, "It is sent, by SMS too.")).toBeVisible();
  await textTo(HANA.phone, new RegExp(words));
  await expect(page.getByLabel("Your message")).toHaveValue("");

  const { data } = await api.GET("/shipments/{ref}/timeline", { params: { path } });
  expect(data!.items.map(({ kind, note }) => [kind, note]).slice(0, 2)).toEqual([
    ["message", words],
    ["note", "The customer pays on arrival."],
  ]);
  await expect(page.getByText(`“${words}”`)).toBeVisible();
  await api.POST("/shipments/{ref}/cancel", {
    params: { path },
    body: { reason: "customer_request" },
  });
  // Once it is over there is nobody to write to.
  await expect(button(page, "Send it")).toHaveCount(0);
});

test("a delivery that came in after the load was given away is decided on", async ({
  page,
}) => {
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const loads = await booked(someone(), { to: "Adama" }, { to: "Adama" });
  const phone = await DriversPhone.of(HANA.phone);
  const [hana, tigist] = await Promise.all([
    idOf(api, HANA.name),
    idOf(api, "Tigist Haile"),
  ]);
  for (const { id } of loads) {
    const params = { path: { ref: id } };
    const give = (driver_id: string) =>
      api.POST("/shipments/{ref}/assign", { params, body: { driver_id } });
    await give(hana);
    await phone.report(id, "in_transit");
    expect((await give(tigist)).error).toBeUndefined();
    await phone.deliver(id, "Girma Wolde");
  }
  await openShipment(page, loads[0]!.id);
  const held = panel(page, "A delivery to look at");
  await expect(held).toContainText("Hana Girma recorded this");
  await accessible(page);
  await held.getByRole("button", { name: "Accept the delivery" }).click();
  await expect(said(page, "The delivery is accepted.")).toBeVisible();
  await expect(panel(page, "Proof of delivery")).toContainText("by Hana Girma");
  await expect(page.locator(".status-delivered")).toBeVisible();

  await page.goto(`/app/shipments/${loads[1]!.id}`);
  await held.getByRole("button", { name: "Dismiss it" }).click();
  await expect(held).toHaveCount(0);
  await expect(panel(page, "A delivery that was dismissed")).toContainText(
    "by Dawit Bekele",
  );
  await expect(page.locator(".status-in_transit")).toBeVisible();
  await api.POST("/shipments/{ref}/cancel", {
    params: { path: { ref: loads[1]!.id } },
    body: { reason: "customer_request" },
  });
});

test("documents and charges are kept with a shipment", async ({ page }) => {
  const [load] = await booked(someone(), { to: "Mekelle" });
  await openShipment(page, load!.id, "documents");
  await expect(page.getByText(/^None yet\. Keep the signed waybill/)).toBeVisible();
  const add = async (name: string, buffer: Buffer, mimeType = "application/pdf") => {
    await page.getByLabel("File").setInputFiles({ name, mimeType, buffer });
    await button(page, "Add it").click();
  };
  await add("huge.pdf", Buffer.alloc(11 * 1024 * 1024));
  await expect(page.getByText(/^It is larger than 10 MB\./)).toBeVisible();
  // What it is, is read from what is in it.
  await add("notes.pdf", Buffer.from("not a PDF"));
  await expect(page.locator(".field-error")).toContainText("PDF");
  await page.getByLabel("What it is").selectOption({ index: 1 });
  await add("Customs 8841.pdf", Buffer.from("%PDF-1.4\n%%EOF\n"));
  const its = page.getByRole("link", { name: "Customs 8841.pdf", exact: true });
  await expect(its).toBeVisible();
  await expect(page.getByRole("link", { name: "Documents 1" })).toBeVisible();
  await accessible(page);
  const file = await page.request.get((await its.getAttribute("href"))!);
  expect(file.headers()["content-type"]).toBe("application/pdf");
  await button(page, "Remove Customs 8841.pdf").click();
  await dialog(page).getByRole("button", { name: "Remove it" }).click();
  await expect(its).toHaveCount(0);

  await page.getByRole("link", { name: "Charges" }).click();
  const charge = async (what: string, amount: string) => {
    await page.getByLabel("What for").fill(what);
    await page.getByLabel("Amount, ETB").fill(amount);
    await button(page, "Add it").click();
  };
  await charge("Freight", "twelve");
  await expect(page.getByText("Write it in birr, like 1,250.50.")).toBeVisible();
  await expect(page.getByLabel("What for")).toHaveValue("Freight");
  await charge("Freight", "1,250.50");
  await expect(page.getByLabel("What for")).toHaveValue("");
  await charge("Discount", "-250");
  await expect(page.getByText("ETB -250.00")).toBeVisible();
  await expect(page.getByText("ETB 1,000.50")).toBeVisible();
  await accessible(page);
  await button(page, "Remove Discount").click();
  await expect(page.getByText("ETB -250.00")).toHaveCount(0);
  await expect(page.getByText("ETB 1,250.50")).toHaveCount(2);
});

test("a shipment is cancelled with a reason, and brought back", async ({ page }) => {
  const [load] = await booked(someone(), { to: "Mekelle" });
  await openShipment(page, load!.id);
  const more = button(page, `More for ${load!.tracking_number}`);
  await more.click();
  await page.getByRole("menuitem", { name: "Cancel the shipment" }).click();
  await accessible(page);
  await dialog(page).getByLabel("Why").selectOption({ label: "Customer request" });
  await dialog(page).getByRole("button", { name: "Cancel the shipment" }).click();
  await expect(said(page, "It is cancelled.")).toBeVisible();
  await expect(page.locator(".status-cancelled")).toBeVisible();
  await expect(page.getByText("Customer request").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit", exact: true })).toHaveCount(0);

  await more.click();
  await page.getByRole("menuitem", { name: "Reopen" }).click();
  await dialog(page).getByRole("button", { name: "Reopen" }).click();
  await expect(said(page, "It waits for a driver again.")).toBeVisible();
  await expect(page.locator(".status-pending")).toBeVisible();
  await expect(more).toBeVisible();
});

test("shipments are imported from a file, all of them or none", async ({ page }) => {
  const customer = someone();
  await shipments(page);
  await page.getByRole("link", { name: "Import a list" }).click();
  await expect(heading(page)).toHaveText("Import shipments");
  await accessible(page);
  const template = await page.request.get(
    (await page
      .getByRole("link", { name: "Start from the template" })
      .getAttribute("href"))!,
  );
  expect(template.headers()["content-type"]).toContain("text/csv");

  const check = async (csv: string) => {
    await page
      .getByLabel("CSV file")
      .setInputFiles({ name: "may.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await button(page, "Check the file").click();
  };
  await check("Origin,Colour\nAdama,red\n");
  await expect(page.locator(".field-error")).toContainText("Destination, Customer");

  const file = (town: string) =>
    [
      "Origin,Destination,Customer,Customer phone,Colour",
      `Addis Ababa,Mekelle,${customer.name},${customer.phone},red`,
      `Addis Ababa,${town},${customer.name},${customer.phone},blue`,
    ].join("\n");
  await check(file("Atlantis"));
  await expect(
    page.getByText("1 row of 2 can’t be booked, so nothing was."),
  ).toBeVisible();
  const wrong = page.getByRole("table", { name: "Rows to correct" });
  await expect(wrong.locator("tbody tr")).toHaveCount(1);
  await expect(wrong).toContainText("Destination:");
  await expect(page.getByText("Columns that aren’t read: Colour.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Book / })).toHaveCount(0);
  await accessible(page);

  await check(file("Gondar"));
  await expect(button(page, "Book 2 shipments")).toBeVisible();
  await accessible(page);
  // Another file can still be chosen.
  await button(page, "Choose another file").click();
  await check(file("Gondar"));
  await button(page, "Book 2 shipments").click();
  await expect(said(page, "2 shipments are booked.")).toBeVisible();
  await expect(heading(page)).toHaveText("Shipments");
  await expect(rows(page).filter({ hasText: customer.name })).toHaveCount(2);
});

test("a waybill is one sheet, without the page around it", async ({ page }) => {
  const customer = someone();
  const [load] = await booked(customer, { to: "Mekelle" });
  await openShipment(page, load!.id);
  await button(page, `More for ${load!.tracking_number}`).click();
  await page.getByRole("menuitem", { name: /waybill/i }).click();
  await expect(heading(page)).toHaveText("Waybill");
  await expect(page).toHaveTitle(new RegExp(`^Waybill ${load!.tracking_number}`));
  const sheet = page.getByRole("article");
  for (const words of [customer.name, customer.phone, "Mekelle", "ተቀባይ"])
    await expect(sheet).toContainText(words);
  await accessible(page);
});
