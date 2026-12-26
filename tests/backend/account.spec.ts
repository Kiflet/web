// A person's own account.
import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { colleague, emailTo, newPhone, signedIn } from "./world";

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.4.${test.info().retry}.${++people}`,
  }),
);

async function open(page: Page, who: { phone: string; password: string }) {
  await page.goto("/login?next=/app/account");
  await signIn(page, who.phone, who.password);
  await expect(heading(page)).toHaveText("Your account");
}

test("someone changes their details, and the frame says who they are now", async ({
  page,
}) => {
  const who = await colleague("Hirut Alemu");
  await open(page, who);
  await expect(page.getByText("Dispatcher at Abay Freight PLC")).toBeVisible();

  await page.getByLabel("Full name").fill("Hirut Bekele");
  await page.getByLabel("Mobile number").fill("12");
  await button(page, "Save").first().click();
  await expect(page.getByLabel("Mobile number")).toBeFocused();
  await expect(page.getByLabel("Mobile number")).toHaveValue("12");
  await expect(page.getByLabel("Full name")).toHaveValue("Hirut Bekele");
  await expect(page.getByLabel("Mobile number")).toHaveAccessibleDescription(
    /an Ethiopian mobile number/,
  );
  await accessible(page);

  const email = `hirut.${who.phone}@abay.example`;
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mobile number").fill(newPhone());
  await button(page, "Save").first().click();
  await expect(page.getByText(/^Your details are saved. Open the link/)).toBeVisible();
  await expect(button(page, "HB, your menu: Hirut Bekele")).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("Hirut Bekele");
  await expect(page.getByLabel("Email", { exact: true })).toHaveAccessibleDescription(
    /Not confirmed yet/,
  );

  // The frame asks for it too, until the link is opened.
  await expect(page.getByText("Please confirm your email address")).toBeVisible();
  await page.goto(new URL(await emailTo(email, /http\S+\/verify-email\/\S+/)).pathname);
  await page.goto("/app/account");
  await expect(page.getByLabel("Email", { exact: true })).toHaveAccessibleDescription(
    /^Confirmed/,
  );
  await expect(page.getByText("Please confirm your email address")).toHaveCount(0);
});

test("someone chooses which alerts are emailed to them", async ({ page }) => {
  await open(page, await colleague("Samuel Tadesse"));
  const choice = (label: string) => page.getByRole("checkbox", { name: label });
  await choice("Issue reported").check();
  await choice("Long stop").check();
  await button(page, "Save alert emails").click();
  await expect(said(page, "Your alert emails are saved.")).toBeVisible();
  await expect(choice("Long stop")).toBeChecked();
  await page.reload();
  await expect(choice("Issue reported")).toBeChecked();
  await choice("Long stop").uncheck();
  await button(page, "Save alert emails").click();
  await expect(said(page, "Your alert emails are saved.")).toBeVisible();
  await page.reload();
  await expect(choice("Issue reported")).toBeChecked();
  await expect(choice("Long stop")).not.toBeChecked();
});

test("someone signs their other browsers out", async ({ page }) => {
  const who = await colleague("Rahel Girma");
  await open(page, who);
  const others = page.getByRole("button", { name: /^Sign out (?!everywhere)/ });
  // The one that chose the password.
  await expect(others).toHaveCount(1);
  const phone = await signedIn(who.phone, who.password);
  await signedIn(who.phone, who.password);
  await page.reload();
  await expect(page.getByText("This browser", { exact: true })).toHaveCount(1);
  await expect(others).toHaveCount(3);

  await others.first().click();
  await expect(said(page, "It is signed out.")).toBeVisible();
  await expect(others).toHaveCount(2);
  await button(page, "Sign out everywhere else").click();
  await expect(said(page, "Every other browser is signed out.")).toBeVisible();
  await expect(others).toHaveCount(0);
  expect((await phone.GET("/me")).response.status).toBe(401);
  await page.reload();
  await expect(heading(page)).toHaveText("Your account");
});

test("someone turns on notifications in a browser that allows them", async ({ page }) => {
  // Without a screen, Chromium blocks them whatever it is told.
  await page.addInitScript(() => {
    let permission = localStorage.getItem("allowed") ?? "default";
    Object.defineProperties(Notification, {
      permission: { get: () => permission },
      requestPermission: {
        value: async () => {
          permission = "granted";
          localStorage.setItem("allowed", permission);
          return permission;
        },
      },
    });
  });
  await open(page, await colleague("Yonas Haile"));
  await expect(page.getByText("Off in this browser.")).toBeVisible();
  await button(page, "Turn on notifications").click();
  await expect(page.getByText("On in this browser.")).toBeVisible();
  // The Go app reads the same choice.
  await page.reload();
  await expect(button(page, "Turn off notifications")).toBeVisible();
});

test("the operator has an account too, without a company's alerts", async ({ page }) => {
  await open(page, { phone: "admin@kiflet.et", password: "kiflet-admin" });
  await expect(page.getByLabel("Full name")).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
});
