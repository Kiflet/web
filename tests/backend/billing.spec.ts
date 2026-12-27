// The plan, its invoices and what is paid.
import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { emailTo, newCompany, newPhone, WALLET_PIN } from "./world";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.14.${test.info().retry}.${++people}`,
  }),
);

const plan = (page: Page, name: string) => page.getByRole("article", { name });

test.describe.serial("a company on its trial", () => {
  let company: Awaited<ReturnType<typeof newCompany>>;
  test.beforeAll(async () => {
    company = await newCompany("Gibe Haulage");
  });

  async function billing(page: Page) {
    await page.goto("/login?next=/app/billing");
    await signIn(page, company.phone, company.password);
    await expect(heading(page)).toHaveText("Billing");
  }

  test("chooses a plan, and pays its invoice at telebirr", async ({ page, context }) => {
    await billing(page);
    await expect(page.getByRole("heading", { name: /^Free trial, \d+/ })).toBeVisible();
    await expect(page.getByRole("meter", { name: "Active drivers" })).toBeVisible();
    await accessible(page);

    // By the year, two months are free.
    const monthly = await plan(page, "Starter").getByText(/^ETB/).innerText();
    await button(page, "Yearly").click();
    await expect(plan(page, "Starter").getByText(/^ETB/)).not.toHaveText(monthly);
    await expect(plan(page, "Starter")).toContainText("a year, plus 15% VAT");
    await button(page, "Monthly").click();
    await button(page, "Choose Starter").click();

    await expect(page).toHaveURL(/\/app\/billing\/invoices\/[0-9a-f-]{36}$/);
    await expect(heading(page)).toHaveText(/^Invoice /);
    const number = (await heading(page).innerText()).replace("Invoice ", "");
    await expect(page).toHaveTitle(new RegExp(`^Invoice ${number}`));
    const sheet = page.getByRole("article");
    await expect(sheet).toContainText("Gibe Haulage");
    await expect(sheet).toContainText("it lapses and nothing is owed");

    // The receipt needs somewhere to go first.
    await expect(button(page, "Pay with telebirr")).toHaveCount(0);
    await page
      .locator(".panel", { hasText: "Confirm your email address first" })
      .getByRole("button", { name: "Send the link again" })
      .click();
    await expect(page.getByText("Sent. It can take a few minutes.")).toBeVisible();
    await accessible(page);
    const link = await emailTo(company.email, /http\S+\/verify-email\/\S+/);
    const other = await context.newPage();
    await other.goto(new URL(link).pathname);
    await expect(heading(other)).toHaveText("Your email is confirmed");

    const invoice = new URL(page.url()).pathname;
    await page.reload();
    await button(page, "Pay with telebirr").click();
    await expect(page.getByText("Sandbox", { exact: true })).toBeVisible();

    // Meanwhile the invoice knows that a payment was started.
    await other.goto(invoice);
    await accessible(other);
    await other.getByRole("link", { name: "See how it stands" }).click();
    await expect(heading(other)).toHaveText("Waiting for telebirr to confirm");
    await accessible(other);

    await page.getByLabel("telebirr number").fill(newPhone());
    await page.getByLabel("PIN").fill(WALLET_PIN);
    await page.getByRole("button", { name: /^Pay ETB/ }).click();
    // The provider's own notice can't reach this backend, so the page's asking has it
    // ask the provider, which it does every ten seconds at most.
    await expect(heading(other)).toHaveText("Paid. Thank you", { timeout: 25_000 });
    await accessible(other);
    await other.getByRole("link", { name: "See the invoice" }).click();
    await expect(other.getByRole("article")).toContainText("Paid");
    await expect(button(other, "Pay with telebirr")).toHaveCount(0);
    await other.getByRole("link", { name: "Billing", exact: true }).first().click();
    await expect(other.getByRole("heading", { name: "Starter plan" })).toBeVisible();
    await expect(
      other.getByRole("table", { name: "Invoices" }).getByRole("link", { name: number }),
    ).toBeVisible();
  });

  test("changes its plan, and takes it back", async ({ page }) => {
    await billing(page);
    await expect(plan(page, "Starter")).toContainText("Your plan");
    await button(page, "Yearly").click();
    await plan(page, "Starter")
      .getByRole("button", { name: /^Pay yearly from/ })
      .click();
    await expect(page.getByText("paid by the year.", { exact: false })).toBeVisible();
    await button(page, "Keep it as it is").click();
    await expect(button(page, "Keep it as it is")).toHaveCount(0);

    await button(page, "Stop renewing").click();
    const asked = page.getByRole("dialog");
    await expect(asked).toContainText("Stop renewing the plan?");
    await accessible(page);
    await asked.getByRole("button", { name: "Stop renewing" }).click();
    await expect(asked).toHaveCount(0);
    await expect(page.getByText(/then it ends$/)).toBeVisible();
    await accessible(page);
    await button(page, "Renew it after all").click();
    await expect(page.getByText(/then it renews for a month$/)).toBeVisible();
    await expect(button(page, "Stop renewing")).toBeVisible();
  });

  test("starts a larger plan by paying the difference", async ({ page }) => {
    await billing(page);
    await button(page, "Upgrade to Business").click();
    await expect(heading(page)).toHaveText(/^Invoice /);
    await expect(page.getByRole("article")).toContainText(
      "The larger plan starts as soon as this is paid.",
    );
    // From a phone, with the merchant and the reference.
    await expect(
      page.getByRole("heading", { name: "With CBE Birr, on your phone" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Billing", exact: true }).first().click();
    await expect(
      page.getByRole("heading", { name: "To pay", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: /^Pay / }).click();
    await expect(heading(page)).toHaveText(/^Invoice /);
  });
});

test("a dispatcher is told that billing is for admins", async ({ page }) => {
  await page.goto("/login?next=/app/billing");
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("You don’t have access to this page");
  await expect(said(page, "Billing")).toHaveCount(0);
});
