// The company's vehicles.
import { randomInt } from "node:crypto";

import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { signedIn } from "./world";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.8.${test.info().retry}.${++people}`,
  }),
);

const newPlate = () => `3-${randomInt(10_000, 100_000)}X AA`;

const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

async function vehicles(page: Page, who = "demo@kiflet.et") {
  await page.goto("/login?next=/app/vehicles");
  await signIn(page, who, "kiflet-demo");
  await expect(heading(page)).toHaveText("Vehicles");
}

const table = (page: Page) => page.getByRole("table", { name: "Vehicles" });

test("a vehicle is added, found, edited and taken out of service", async ({ page }) => {
  const plate = newPlate();
  await vehicles(page);
  await accessible(page);
  await page.getByRole("link", { name: "Add a vehicle" }).click();
  await expect(heading(page)).toHaveText("Add a vehicle");
  await page.getByLabel("Plate number").fill(plate);
  await page.getByLabel("Type").selectOption("Tanker");
  await page.getByLabel("Carries, in kg").fill("250000");
  await page.getByLabel("Insured until").fill(inDays(12));
  await button(page, "Add the vehicle").click();

  // Sent back as it was typed.
  const capacity = page.getByLabel("Carries, in kg");
  await expect(capacity).toBeFocused();
  await expect(page.getByText(/capacity between 0 and 100,000 kg/)).toBeVisible();
  await expect(page.getByLabel("Type")).toHaveValue("tanker");
  await capacity.fill("25000");
  await button(page, "Add the vehicle").click();
  await expect(said(page, `${plate} is added.`)).toBeVisible();
  await expect(heading(page).getByRole("img")).toHaveAccessibleName(`Plate ${plate}`);
  await expect(page.getByText("Runs out soon")).toBeVisible();
  await expect(page.getByText("It hasn’t carried a shipment yet.")).toBeVisible();
  await accessible(page);

  // It is found by its plate, and its insurance is among the papers due.
  await page.getByRole("link", { name: "Vehicles" }).last().click();
  await page.getByLabel("Find a vehicle").fill(plate.slice(0, 7));
  await page.getByLabel("Find a vehicle").press("Enter");
  await expect(page).toHaveURL(/q=3-/);
  await expect(table(page).locator("tbody tr")).toHaveCount(1);
  await expect(table(page)).toContainText("25,000 kg");
  await page.getByRole("link", { name: /^Papers due/ }).click();
  await expect(page).toHaveURL(/tab=papers.*q=3-|q=3-.*tab=papers/);
  await expect(table(page).getByRole("img", { name: `Plate ${plate}` })).toBeVisible();

  await table(page)
    .getByRole("link", { name: `Plate ${plate}` })
    .click();
  await page.getByRole("link", { name: "Edit" }).click();
  await accessible(page);
  await page.getByLabel("Insured until").fill(inDays(300));
  await page.getByLabel("In service").uncheck();
  await button(page, "Save").click();
  await expect(said(page, `${plate} is saved.`)).toBeVisible();
  await expect(page.getByText("Out of service", { exact: true })).toBeVisible();
  await expect(page.getByText("Runs out soon")).toHaveCount(0);
});

test("two people edit a vehicle, and neither saves over the other unseen", async ({
  page,
}) => {
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const { data } = await api.POST("/vehicles", {
    body: { plate: newPlate(), type: "van", capacity_kg: 900 },
  });
  await page.goto(`/login?next=/app/vehicles/${data!.id}/edit`);
  await signIn(page, "demo@kiflet.et", "kiflet-demo");
  await expect(page.getByLabel("Plate number")).toHaveValue(data!.plate);
  const { error } = await api.PATCH("/vehicles/{id}", {
    params: { path: { id: data!.id } },
    body: { type: "pickup", capacity_kg: null, insurance_expires_on: "2028-02-29" },
  });
  expect(error).toBeUndefined();

  await page.getByLabel("Carries, in kg").fill("1000");
  await button(page, "Save").click();
  await expect(page.getByText("Now it is “Pickup”")).toBeVisible();
  await expect(page.getByText("Now it is empty")).toBeVisible();
  await expect(page.getByText("Now it is “29 Feb 2028”")).toBeVisible();
  await accessible(page);
  await page.getByLabel("Type").selectOption("Pickup");
  await page.getByLabel("Insured until").fill("2028-02-29");
  await button(page, "Save").click();
  await expect(said(page, `${data!.plate} is saved.`)).toBeVisible();
  await expect(page.getByText("Pickup · carries 1,000 kg")).toBeVisible();
});

test("a dispatcher sees the vehicles, and changes none", async ({ page }) => {
  await vehicles(page, "dispatch@kiflet.et");
  await expect(page.getByRole("link", { name: "Add a vehicle" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Record the new date" })).toHaveCount(0);
  await page.getByRole("link", { name: /^On the road/ }).click();
  await expect(page).toHaveURL("/app/vehicles?tab=road");
  await table(page).getByRole("link").first().click();
  await expect(page.getByRole("table", { name: "Recent shipments" })).toBeVisible();
  await accessible(page);
  await expect(page.getByRole("link", { name: "Edit" })).toHaveCount(0);
  await page.goto(`${page.url()}/edit`);
  await expect(heading(page)).toHaveText("You don’t have access to this page");
  await page.goto("/app/vehicles/new");
  await expect(heading(page)).toHaveText("You don’t have access to this page");
  await page.goto("/app/vehicles/00000000-0000-4000-8000-000000000000");
  await expect(heading(page)).toHaveText("Page not found");
});
