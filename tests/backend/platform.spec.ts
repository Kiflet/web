// What Kiflet's operator sees of every company, and does about it.
import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import {
  emailTo,
  newCompany,
  newPhone,
  opensOffice,
  signedIn,
  WALLET_PIN,
} from "./world";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.15.${test.info().retry}.${++people}`,
  }),
);

async function operator(page: Page, next = "/platform") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await signIn(page, "admin@kiflet.et", "kiflet-admin");
}

// A company nobody else is called, for its search.
async function company(name: string) {
  const its = await newCompany(name);
  const api = await signedIn(its.phone, its.password);
  const { data } = await api.GET("/me");
  return { ...its, name, api, id: data!.company!.id };
}

// The invoice of a plan that a company chose.
async function invoiced({ api }: Awaited<ReturnType<typeof company>>) {
  const { data, error } = await api.POST("/billing/plan", {
    body: { plan: "starter", cycle: "monthly" },
  });
  if (!data?.invoice) throw new Error(`No invoice: ${JSON.stringify(error)}`);
  return data.invoice;
}

const figure = (page: Page, label: string) =>
  page.locator(".figures > *", { hasText: label }).locator("strong");

test("a company is found, helped, kept out, and deleted", async ({ page }) => {
  const its = await company(`Wabe Cargo ${newPhone()}`);
  // The address in emails already sent.
  await operator(page, "/app/platform");
  await expect(page).toHaveURL("/platform");
  await expect(heading(page)).toHaveText("Companies");
  await accessible(page);

  await page.getByRole("searchbox", { name: "Find a company" }).fill(its.name);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?q=Wabe/);
  const row = page.getByRole("row", { name: its.name });
  await expect(row).toContainText("Free trial");
  await row.getByRole("link", { name: its.name }).click();
  await expect(heading(page)).toHaveText(its.name);
  await expect(page).toHaveTitle(new RegExp(`^${its.name}`));
  await accessible(page);

  const plan = page.locator(".panel", {
    has: page.getByRole("heading", { name: "The company" }),
  });
  const ends = await plan.getByText(/^Ends /).innerText();
  await page.getByLabel("Give it more days").selectOption("30 days");
  await button(page, "Extend the trial").click();
  await expect(said(page, "The trial has 30 more days.")).toBeVisible();
  await expect(plan.getByText(/^Ends /)).not.toHaveText(ends);

  await page.getByLabel("Price a month, in birr").fill("a lot");
  await page.getByLabel("Drivers", { exact: true }).fill("120");
  await page.getByLabel("Texts a month").fill("8000");
  await button(page, "Offer Enterprise").click();
  await expect(page.getByLabel("Price a month, in birr")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await accessible(page);
  await page.getByLabel("Price a month, in birr").fill("30,000");
  await button(page, "Offer Enterprise").click();
  await expect(said(page, "The terms are saved, and the company is told.")).toBeVisible();
  await expect(page.getByLabel("Drivers", { exact: true })).toHaveValue("120");
  const { data: billing } = await its.api.GET("/billing");
  expect(billing!.plans.find(({ code }) => code === "enterprise")).toMatchObject({
    monthly_santim: 3_000_000,
  });
  await button(page, "Withdraw the offer").click();
  await expect(said(page, "The offer is withdrawn.")).toBeVisible();
  await expect(button(page, "Withdraw the offer")).toHaveCount(0);

  await button(page, "Suspend it").click();
  const asked = page.getByRole("dialog");
  await expect(asked).toContainText("signed out at once");
  await accessible(page);
  await asked.getByRole("button", { name: "Suspend it" }).click();
  await expect(said(page, `${its.name} is suspended.`)).toBeVisible();
  await expect(page.getByText("Nobody in the company can sign in.")).toBeVisible();
  expect(await opensOffice(its.phone, its.password)).toBe(false);
  await button(page, "Restore it").click();
  await expect(said(page, `${its.name} is restored.`)).toBeVisible();
  expect(await opensOffice(its.phone, its.password)).toBe(true);

  await button(page, "Delete it for good").click();
  const name = asked.getByLabel("The company’s name, to be sure");
  await name.fill("Another company");
  await asked.getByRole("button", { name: "Delete it for good" }).click();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toHaveValue("Another company");
  await accessible(page);
  await name.fill(its.name);
  await asked.getByRole("button", { name: "Delete it for good" }).click();
  await expect(page).toHaveURL("/platform");
  await expect(said(page, `${its.name} is deleted.`)).toBeVisible();
  await page.goto(`/platform?q=${encodeURIComponent(its.name)}`);
  await expect(page.getByText("No company matches")).toBeVisible();
  await page.goto(`/platform/tenants/${its.id}`);
  await expect(heading(page)).toHaveText("Page not found");
});

test("a transfer pays an invoice, and what comes twice is sent back", async ({
  page,
  context,
}) => {
  const its = await company(`Dawa Lines ${newPhone()}`);
  const invoice = await invoiced(its);
  // The company starts to pay by telebirr, which needs a confirmed address.
  await its.api.POST("/me/verify-email");
  const link = await emailTo(its.email, /http\S+\/verify-email\/\S+/);
  const theirs = await context.newPage();
  await theirs.goto(new URL(link).pathname);
  await expect(heading(theirs)).toHaveText("Your email is confirmed");
  const { data: started, error } = await its.api.POST("/invoices/{id}/pay", {
    params: { path: { id: invoice.id }, header: { "Idempotency-Key": invoice.id } },
    body: { provider: "telebirr" },
  });
  if (!started) throw new Error(`Not started: ${JSON.stringify(error)}`);

  await operator(page, "/platform/billing");
  await expect(heading(page)).toHaveText("Billing");
  await accessible(page);
  const unpaid = page.getByRole("table", { name: "Unpaid invoices" });
  const row = unpaid.getByRole("row", { name: its.name });
  await expect(row).toContainText("Starter");
  await row.getByRole("link", { name: /^Record a transfer/ }).click();
  await expect(heading(page)).toHaveText(`Invoice ${invoice.number}`);
  await accessible(page);
  await button(page, "Record a transfer").click();
  const asked = page.getByRole("dialog");
  // A reference is taken once, and is kept as the bank writes it.
  const reference = `FT${newPhone()}`;
  await asked.getByLabel("The bank’s reference").fill(` ${reference.toLowerCase()} `);
  await asked.getByLabel(/^Note for the company/).fill("Thank you");
  await accessible(page);
  await asked.getByRole("button", { name: "Mark it paid" }).click();
  await expect(
    said(page, `Invoice ${invoice.number} is paid, and the company has its receipt.`),
  ).toBeVisible();
  await expect(page.getByText(reference)).toBeVisible();
  await expect(button(page, "Record a transfer")).toHaveCount(0);
  await expect(button(page, "Cancel the invoice")).toHaveCount(0);

  // The same invoice, paid again from the phone.
  await theirs.goto(started.checkout_url);
  await theirs.getByLabel("telebirr number").fill(newPhone());
  await theirs.getByLabel("PIN").fill(WALLET_PIN);
  await theirs.getByRole("button", { name: /^Pay ETB/ }).click();
  // The provider's notice can't reach this backend: it asks, every ten seconds at most.
  await expect
    .poll(
      async () => {
        const { data } = await its.api.GET("/payments/{id}", {
          params: { path: { id: started.payment_id } },
        });
        return data?.status.code;
      },
      { timeout: 25_000, intervals: [2000] },
    )
    .toBe("paid");

  await page.goto("/platform/billing");
  const refunds = page.getByRole("table", { name: "Refunds to send" });
  const refund = refunds.getByRole("row", { name: its.name });
  await accessible(page);
  await refund.getByRole("button", { name: /^Record the refund/ }).click();
  await expect(asked).toContainText(its.name);
  await asked.getByLabel("Reference of the transfer").fill("   ");
  await asked.getByRole("button", { name: "Record the refund" }).click();
  await expect(asked.getByLabel("Reference of the transfer")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await accessible(page);
  await asked.getByLabel("Reference of the transfer").fill(`KF${reference}`);
  await asked.getByRole("button", { name: "Record the refund" }).click();
  await expect(
    said(page, "The refund is recorded, and the company is told."),
  ).toBeVisible();
  await expect(refund).toHaveCount(0);
  await expect(
    page
      .getByRole("table", { name: "Latest payments" })
      .getByRole("row", { name: `reference KF${reference}` }),
  ).toBeVisible();
});

test("an invoice sent by mistake is cancelled", async ({ page }) => {
  const its = await company(`Genale Haulage ${newPhone()}`);
  const { id, number } = await invoiced(its);
  await operator(page, `/platform/invoices/${id}`);
  await button(page, "Cancel the invoice").click();
  const asked = page.getByRole("dialog");
  await asked.getByLabel(/^Reason/).fill("Sent twice");
  await asked.getByRole("button", { name: "Cancel the invoice" }).click();
  await expect(said(page, `Invoice ${number} is cancelled.`)).toBeVisible();
  await expect(page.getByRole("article")).toContainText("Cancelled");
  await expect(button(page, "Cancel the invoice")).toHaveCount(0);
  await expect(button(page, "Record a transfer")).toHaveCount(0);
  const { data } = await its.api.GET("/invoices/{id}", { params: { path: { id } } });
  expect(data!.status.code).toBe("void");
});

test("a question is answered, and closed", async ({ page }) => {
  const its = await company(`Omo Transit ${newPhone()}`);
  const subject = `A question of ${its.phone}`;
  await its.api.POST("/tickets", {
    params: { header: { "Idempotency-Key": subject } },
    body: { subject, body: "How do we add a second truck?" },
  });
  await operator(page, "/platform/support");
  await expect(heading(page)).toHaveText("Support");
  await accessible(page);
  const row = page.getByRole("row", { name: subject });
  await expect(row).toContainText(its.name);
  await row.getByRole("link", { name: subject }).click();
  await expect(heading(page)).toHaveText(subject);
  await expect(page.getByText(`by Meron Haile at ${its.name}`)).toBeVisible();
  await page.getByLabel("Reply").fill("From Vehicles, with “Add a vehicle”.");
  await button(page, "Send").click();
  await expect(said(page, "Your reply is sent.")).toBeVisible();
  await accessible(page);
  await emailTo(its.email, /with “Add a vehicle”/);

  await page.getByRole("link", { name: "Support" }).last().click();
  await expect(heading(page)).toHaveText("Support");
  await expect(row).toHaveCount(0);
  const views = page.getByRole("navigation", { name: "Questions by how they stand" });
  await views.getByRole("link", { name: /^Answered/ }).click();
  await row.getByRole("link", { name: subject }).click();
  await button(page, "Close the question").click();
  await expect(said(page, "The question is closed.")).toBeVisible();
  await page.goto("/platform/support?tab=closed");
  await expect(row).toBeVisible();
  await views.getByRole("link", { name: /^All/ }).click();
  await expect(page).toHaveURL("/platform/support?tab=all");
  await expect(row).toBeVisible();
});

test("the audit log is narrowed down", async ({ page }) => {
  const its = await company(`Baro Freight ${newPhone()}`);
  await operator(page, `/platform/tenants/${its.id}`);
  await page.getByRole("link", { name: "Its audit log" }).click();
  await expect(heading(page)).toHaveText("Audit log");
  await expect(page.getByLabel("Company")).toHaveValue(its.id);
  const log = page.getByRole("table", { name: "Audit log" });
  await expect(log.getByRole("link", { name: its.name }).first()).toBeVisible();
  await accessible(page);

  await page.getByLabel("What was done").selectOption("login");
  await button(page, "Show").click();
  await expect(page).toHaveURL(/action=login/);
  const signIns = log.getByRole("row", { name: "Meron Haile" });
  await expect(signIns).toHaveCount(await log.locator("tbody tr").count());
  // Everything else from where they were.
  const from = signIns.first().getByRole("link", { name: /^Everything from/ });
  const ip = await from.innerText();
  await from.click();
  await expect(page.getByLabel("Internet address")).toHaveValue(ip);

  // An address that asks for something that isn't a day.
  await page.goto("/platform/audit?from=tomorrow");
  await expect(page.getByLabel("From")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Nothing matches.")).toBeVisible();
  await page.getByRole("link", { name: "Show everything" }).click();
  await expect(page).toHaveURL("/platform/audit");
  await expect(log.getByRole("row").nth(1)).toBeVisible();
});

test("the system's health is watched", async ({ page }) => {
  await operator(page, "/platform/health");
  await expect(heading(page)).toHaveText("System health");
  await expect(
    page.getByRole("table", { name: "Jobs" }).getByRole("row"),
  ).not.toHaveCount(0);
  await expect(figure(page, "The database answers in")).toHaveText(/ ms$/);
  await accessible(page);
  // Asked for again while the page is open.
  await page.waitForResponse(/\/api\/v1\/platform\/health/, { timeout: 20_000 });
});

test("a company's own people have no business there", async ({ page }) => {
  await page.goto("/login?next=/platform/billing");
  await signIn(page, "demo@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("You don’t have access to this page");
  await expect(page.getByText("Collected this month")).toHaveCount(0);
});
