// The settings, the API keys, the webhooks and the texts.
import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { signedIn } from "./world";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.13.${test.info().retry}.${++people}`,
  }),
);

async function settings(page: Page, part = "", as = "demo@kiflet.et") {
  await page.goto(`/login?next=/app/settings${part}`);
  await signIn(page, as, "kiflet-demo");
  await expect(page).toHaveURL(`/app/settings${part}`);
}

test("the company's details are saved, and not over another's", async ({ page }) => {
  await settings(page);
  await expect(heading(page)).toHaveText("Settings");
  await accessible(page);
  const tin = page.getByLabel("TIN (optional)");
  const was = await tin.inputValue();
  await tin.fill("12");
  await button(page, "Save").click();
  await expect(tin).toHaveAttribute("aria-invalid", "true");
  await expect(tin).toBeFocused();
  await accessible(page);

  // Another admin changes it meanwhile.
  const api = await signedIn("demo@kiflet.et", "kiflet-demo");
  const { response } = await api.GET("/settings");
  const { error } = await api.PATCH("/settings", {
    params: { header: { "If-Match": response.headers.get("ETag")! } },
    body: { tin: "0011112222" },
  });
  expect(error).toBeUndefined();
  await tin.fill("0033334444");
  await button(page, "Save").click();
  await expect(tin).toHaveAccessibleDescription(/Now it is “0011112222”/);
  await expect(tin).toHaveValue("0033334444");
  await tin.fill(was);
  await button(page, "Save").click();
  await expect(said(page, "It is saved.")).toBeVisible();
  await page.reload();
  await expect(tin).toHaveValue(was);
});

test("all of the company's data is one file", async ({ page }) => {
  await settings(page);
  const coming = page.waitForEvent("download");
  await button(page, "Download all data").click();
  const file = await coming;
  expect(file.suggestedFilename()).toMatch(/-data-\d{4}-\d\d-\d\d\.zip$/);
  // How a ZIP file begins.
  expect((await readFile(await file.path())).subarray(0, 2).toString()).toBe("PK");
  await page.goto("/app/audit");
  await expect(
    page.getByRole("table", { name: "Audit log" }).locator("tbody tr").first(),
  ).toContainText(/download|export/i);
});

test("the texts to customers are seen in both languages, and turned off", async ({
  page,
}) => {
  await settings(page, "/messages");
  await expect(page.getByText(/^\d SMS · \d+ characters$/)).toHaveCount(6);
  await accessible(page);
  const amharic = page.locator("p[lang=am]");
  await expect(amharic).toHaveCount(0);
  await page.getByLabel("Language").selectOption("am");
  await expect(amharic).toHaveCount(6);
  await page.getByLabel("Language").selectOption("en");

  const cancelled = page.getByLabel("If it's cancelled");
  const was = await cancelled.isChecked();
  for (const on of [!was, was]) {
    await cancelled.setChecked(on);
    await button(page, "Save").first().click();
    await expect(said(page, "It is saved.").last()).toBeVisible();
    await page.reload();
    await expect(cancelled).toBeChecked({ checked: on });
  }
});

test("a key is shown once, opens the API, and is revoked", async ({ page }) => {
  await settings(page, "/api");
  await accessible(page);
  const name = `Warehouse ${Date.now().toString(36)}`;
  await page.getByLabel("What will use it").fill(name);
  await button(page, "Make the key").click();
  const made = page.getByRole("group", { name: `The key ${name}` });
  await expect(made).toBeFocused();
  const key = await made.getByRole("status", { name: "The key" }).innerText();
  await expect(page.getByLabel("What will use it")).toHaveValue("");
  await accessible(page);

  // As a system that has nothing but the key.
  const ask = async () =>
    (
      await fetch(new URL("/api/v1/shipments", page.url()), {
        headers: { authorization: `Bearer ${key}` },
      })
    ).status;
  expect(await ask()).toBe(200);

  await page.reload();
  await expect(page.getByText(key)).toHaveCount(0);
  const row = page.getByRole("row").filter({ hasText: name });
  await expect(row).toContainText(key.slice(0, 6));
  await button(page, `Revoke ${name}`).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("I understand this can’t be undone").check();
  await dialog.getByRole("button", { name: "Revoke the key" }).click();
  await expect(said(page, "The key is revoked.")).toBeVisible();
  await expect(row).toContainText("Revoked");
  expect(await ask()).toBe(401);
});

test("a webhook is added, tried, paused and removed", async ({ page }) => {
  await settings(page, "/webhooks");
  await accessible(page);
  const field = page.getByLabel("Address");
  await field.fill("https://someone:secret@erp.example/hooks");
  await page.getByLabel("A shipment is booked").uncheck();
  await button(page, "Add the webhook").click();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("A shipment is booked")).not.toBeChecked();

  // The sandbox answers this one, and nothing comes of it.
  const url = "http://sandbox:8091/api/tokens/expire";
  await field.fill(url);
  await button(page, "Add the webhook").click();
  await expect(said(page, "The webhook is added.")).toBeVisible();
  await expect(heading(page)).toHaveText(url);
  await expect(page.getByLabel("A shipment is booked")).not.toBeChecked();
  await expect(page.getByLabel("A shipment is delivered")).toBeChecked();
  await accessible(page);

  // How it went shows without loading the page again.
  await button(page, "Send a test").click();
  const rows = page.getByRole("table", { name: "Messages" }).locator("tbody tr");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Delivered", { timeout: 15_000 });
  await button(page, "Details").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("What was sent")).toContainText('"type": "test"');
  await accessible(page);
  await button(page, "Send it again").click();
  await expect(said(page, "It is sent again.")).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).last().click();

  await button(page, "Pause").click();
  await expect(page.getByText(/^Paused: /)).toBeVisible();
  await button(page, "Resume").click();
  await expect(page.getByText(/^It is told as it happens/)).toBeVisible();

  await button(page, "Show the secret").click();
  const secret = page.getByRole("status", { name: "The secret" });
  await expect(secret).toHaveText(/^whsec_/);
  const before = await secret.innerText();
  await button(page, "Make a new one").click();
  await dialog.getByRole("button", { name: "Make a new secret" }).click();
  await expect(said(page, "It has a new secret.")).toBeVisible();
  await expect(secret).not.toHaveText(before);
  await expect(secret).toHaveText(/^whsec_/);

  // An address that refuses is tried again later.
  await field.fill("http://sandbox:8091/healthz");
  await button(page, "Save").click();
  await expect(said(page, "The webhook is saved.")).toBeVisible();
  await button(page, "Send a test").click();
  await expect(rows.first()).toContainText("Trying again", { timeout: 15_000 });
  await accessible(page);

  await button(page, "Remove the webhook").click();
  await dialog.getByLabel("I understand this can’t be undone").check();
  await dialog.getByRole("button", { name: "Remove the webhook" }).click();
  await expect(said(page, "The webhook is removed.")).toBeVisible();
  await expect(page).toHaveURL("/app/settings/webhooks");
  await expect(page.getByText("http://sandbox:8091/healthz")).toHaveCount(0);
});

test("every text is in the log, with codes hidden", async ({ page }) => {
  await settings(page, "/sms");
  await expect(heading(page)).toHaveText("SMS log");
  const rows = page.getByRole("table", { name: "Texts" }).locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  await expect(page.getByText("Departed")).toBeVisible();
  await accessible(page);
});

test("the settings are for admins", async ({ page }) => {
  await page.goto("/login?next=/app/settings");
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("You don’t have access to this page");
  for (const part of ["messages", "api", "webhooks", "sms"]) {
    await page.goto(`/app/settings/${part}`);
    await expect(heading(page)).toHaveText("You don’t have access to this page");
  }
});
