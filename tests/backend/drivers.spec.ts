// The company's drivers.
import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { noTiles } from "../tiles";
import { DriversPhone, newPhone, signedIn, textTo } from "./world";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.9.${test.info().retry}.${++people}`,
  }),
);

// The demo company's driver whose load has a problem, and whose licence runs out
// soon.
const YONAS = "0912345605";

const unique = (name: string) => `${name} ${newPhone().slice(4)}`;

async function drivers(page: Page, search = "", who = "demo@kiflet.et") {
  const next = `/app/drivers${search && `?q=${encodeURIComponent(search)}`}`;
  await page.goto(`/login?${new URLSearchParams({ next })}`);
  await signIn(page, who, "kiflet-demo");
  await expect(heading(page)).toHaveText("Drivers");
}

const rows = (page: Page) =>
  page.getByRole("table", { name: "Drivers" }).locator("tbody tr");

// Chooses something to do to the driver whose page is open, and says yes to it.
async function choose(page: Page, action: string) {
  await button(page, "More").click();
  await page.getByRole("menuitem", { name: action }).click();
  const dialog = page.getByRole("dialog");
  await accessible(page);
  const sure = dialog.getByLabel("I understand this can’t be undone");
  if ((await sure.count()) > 0) await sure.check();
  await dialog.getByRole("button", { name: action }).click();
}

test("a driver is added, signs in with their PIN, gets another, and leaves", async ({
  page,
}) => {
  const name = unique("Meron");
  const phone = newPhone();
  await drivers(page);
  await accessible(page);
  await page.getByRole("link", { name: "Add a driver" }).click();
  await expect(heading(page)).toHaveText("Add a driver");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Mobile number").fill(YONAS);
  const vehicle = page.getByLabel("Usual vehicle");
  await vehicle.selectOption({ index: 1 });
  const chosen = await vehicle.inputValue();
  await button(page, "Add the driver").click();

  // That number is someone else's.
  await expect(page.getByLabel("Mobile number")).toBeFocused();
  await expect(vehicle).toHaveValue(chosen);
  await accessible(page);
  await page.getByLabel("Mobile number").fill(phone);
  await button(page, "Add the driver").click();
  await expect(heading(page)).toHaveText(`${name} is added`);
  await accessible(page);
  const pin = await page.getByLabel("The PIN").innerText();
  expect(await DriversPhone.opens(phone, pin)).toBe(true);
  await page.getByRole("link", { name: "Done" }).click();

  await page.getByLabel("Find a driver").fill(phone);
  await page.getByLabel("Find a driver").press("Enter");
  await expect(rows(page)).toHaveCount(1);
  await rows(page).getByRole("link", { name, exact: true }).click();
  await expect(heading(page)).toHaveText(name);
  await expect(page.getByText("No shipments yet.")).toBeVisible();
  await accessible(page);

  await choose(page, "Give a new PIN");
  const another = await page.getByLabel("The PIN").innerText();
  await button(page, "Done").click();
  expect(await DriversPhone.opens(phone, pin)).toBe(false);
  expect(await DriversPhone.opens(phone, another)).toBe(true);

  await choose(page, "Deactivate");
  await expect(said(page, `${name} can’t sign in any more.`)).toBeVisible();
  await expect(page.getByText("Deactivated", { exact: true })).toBeVisible();
  expect(await DriversPhone.opens(phone, another)).toBe(false);
  await choose(page, "Reactivate");
  await expect(said(page, `${name} can sign in again.`)).toBeVisible();
  await choose(page, "Deactivate");
  await expect(page.getByText("Deactivated", { exact: true })).toBeVisible();
  await choose(page, "Remove their details");
  await expect(said(page, "Their details are removed.")).toBeVisible();
  await expect(heading(page)).not.toHaveText(name);
  await expect(button(page, "More")).toHaveCount(0);
});

test("two people edit a driver, and neither saves over the other unseen", async ({
  page,
}) => {
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const [first, second] = (await api.GET("/drivers/options")).data!.vehicles;
  const name = unique("Dagim");
  const { data } = await api.POST("/drivers", {
    body: { full_name: name, phone: newPhone(), vehicle_id: first!.id },
  });
  const id = data!.id;
  await page.goto(`/login?next=/app/drivers/${id}/edit`);
  await signIn(page, "demo@kiflet.et", "kiflet-demo");
  await expect(page.getByLabel("Usual vehicle")).toHaveValue(first!.id);
  const { error } = await api.PATCH("/drivers/{id}", {
    params: { path: { id } },
    body: { vehicle_id: second!.id, licence_expires_on: "2029-01-31" },
  });
  expect(error).toBeUndefined();

  await page.getByLabel("Full name").fill(`${name} T.`);
  await button(page, "Save").click();
  await expect(page.getByText(`Now it is “${second!.plate}”`)).toBeVisible();
  await expect(page.getByText("Now it is “31 Jan 2029”")).toBeVisible();
  await page.getByLabel("Usual vehicle").selectOption(second!.id);
  await page.getByLabel("Driving licence until").fill("2029-01-31");
  await button(page, "Save").click();
  await expect(said(page, `${name} T.’s details are saved.`)).toBeVisible();
  await expect(heading(page)).toHaveText(`${name} T.`);
  await expect(page.getByText("31 Jan 2029")).toBeVisible();
});

test("what a driver reports is in the list and on their page within seconds", async ({
  page,
  context,
}) => {
  const phone = await DriversPhone.of(YONAS);
  const [load] = await phone.loads("in_transit", "delayed", "issue");
  if (load!.status !== "in_transit") await phone.report(load!.id, "in_transit");
  await drivers(page, YONAS);
  await expect(rows(page)).toContainText("In transit");
  await rows(page).getByRole("link", { name: "Yonas Tadesse", exact: true }).click();
  await expect(heading(page)).toHaveText("Yonas Tadesse");
  const recent = page.getByRole("table", { name: "Recent shipments" });
  await expect(recent.locator("tbody tr").first()).toContainText("In transit");
  await accessible(page);
  const list = await context.newPage();
  await list.goto(`/app/drivers?q=${YONAS}`);
  await expect(rows(list)).toContainText("In transit");

  await phone.report(load!.id, "issue", "breakdown", "Near Awash");
  await expect(rows(list)).toContainText("Issue");
  await expect(recent.locator("tbody tr").first()).toContainText("Issue");

  // Someone with a load can't be deactivated, and the dialog says why.
  await choose(page, "Deactivate");
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  await button(page, "Not now").click();
  await expect(page.getByText("On a trip", { exact: true })).toBeVisible();
});

test("the truck moves on its driver's page as the phone says where it is", async ({
  page,
}) => {
  const phone = await DriversPhone.of(YONAS);
  const [load] = await phone.loads("in_transit", "delayed", "issue");
  await phone.drives(load!.id, 9.1, 40.42, 45);
  await noTiles(page.context());
  await drivers(page, YONAS);
  await rows(page).getByRole("link", { name: "Yonas Tadesse", exact: true }).click();
  const truck = page.getByRole("img", { name: "Yonas Tadesse" });
  await expect(truck).toBeVisible();
  const where = () => truck.evaluate((element) => element.style.transform);
  await expect(page.getByText("at 45 km/h")).toBeVisible();
  const centre = await where();
  await accessible(page);

  // Before the page is asked for again: positions only are half a minute apart.
  await phone.drives(load!.id, 9.11, 40.45, 47);
  await expect(page.getByText("just now, at 47 km/h")).toBeVisible({ timeout: 15_000 });
  await expect.poll(where).not.toBe(centre);

  // Off the map's edge, which follows.
  await phone.drives(load!.id, 9.31, 40.71, 49);
  await expect(page.getByText("just now, at 49 km/h")).toBeVisible({ timeout: 15_000 });
  await expect.poll(where).toBe(centre);
});

test("a driver is reminded of their licence by SMS", async ({ page }) => {
  await drivers(page);
  await expect(page.getByRole("heading", { name: "Licences running out" })).toBeVisible();
  await button(page, "Send a reminder to Yonas").click();
  await expect(said(page, "The reminder is on its way.")).toBeVisible();
  await textTo(YONAS, /licen[cs]e|መንጃ/i);
});

test("a dispatcher messages the drivers on the road, and changes none of them", async ({
  page,
}) => {
  await drivers(page, "", "dispatch@kiflet.et");
  await expect(page.getByRole("link", { name: "Add a driver" })).toHaveCount(0);
  await rows(page).getByRole("link", { name: "Yonas Tadesse", exact: true }).click();
  await expect(heading(page)).toHaveText("Yonas Tadesse");
  await expect(page.getByRole("link", { name: "Edit" })).toHaveCount(0);
  await expect(button(page, "More")).toHaveCount(0);
  await page.goto(`${page.url()}/edit`);
  await expect(heading(page)).toHaveText("You don’t have access to this page");

  await page.goto("/app/drivers/message");
  await accessible(page);
  await button(page, "Call the office as soon as you can.").click();
  const message = page.getByLabel("Your message");
  await expect(message).toHaveValue("Call the office as soon as you can.");
  const words = `Fuel up at Metehara, stop ${newPhone().slice(4)}.`;
  await message.fill(words);
  await button(page, "Send to").click();
  await expect(page.getByText(/^Sent to \d+ drivers?[^.]*\.$/)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: words })).toContainText(
    "Dawit Bekele",
  );
  await expect(message).toHaveValue("");
});
