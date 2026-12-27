import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { noTiles } from "./tiles";

const pages = [
  "/",
  "/dev",
  "/dev/components",
  "/dev/app",
  "/dev/app?show=map",
  "/dev/app?show=new",
  "/dev/app/shipments",
  "/dev/app/shipments/waiting",
  "/dev/app/shipments/filtered",
  "/dev/app/shipments/none",
  "/dev/app/shipments/4F2K",
  "/dev/app/shipments/4F2K?tab=activity",
  "/dev/app/shipments/4F2K?tab=documents",
  "/dev/app/shipments/4F2K?tab=charges",
  "/dev/app/shipments/delivered",
  "/dev/app/shipments/held",
  "/dev/app/shipments/unassigned",
  "/dev/app/shipments/unassigned?tab=documents",
  "/dev/app/shipments/cancelled",
  "/dev/app/shipments/4F2K/waybill",
  "/dev/app/shipments/import",
  "/dev/app/shipments/import?file=ready",
  "/dev/app/shipments/import?file=wrong",
  "/dev/app/shipments/new",
  "/dev/app/shipments/new/filled",
  "/dev/app/shipments/new/changed",
  "/dev/app/drivers",
  "/dev/app/drivers/none",
  "/dev/app/drivers/3",
  "/dev/app/drivers/gone",
  "/dev/app/drivers/new",
  "/dev/app/drivers/added",
  "/dev/app/drivers/3/edit",
  "/dev/app/drivers/message",
  "/dev/app/alerts",
  "/dev/app/alerts?show=none",
  "/dev/app/alerts/recipients",
  "/dev/app/vehicles",
  "/dev/app/vehicles/none",
  "/dev/app/vehicles/1",
  "/dev/app/vehicles/new",
  "/dev/app/vehicles/1/edit",
  "/dev/app/team",
  "/dev/app/team/new",
  "/dev/app/team/invited",
  "/dev/app/team/2/edit",
  "/dev/app/reports",
  "/dev/app/reports/empty",
  "/dev/app/audit",
  "/dev/app/billing",
  "/dev/app/billing?show=overdue",
  "/dev/app/billing?show=trial",
  "/dev/app/billing/invoices/open",
  "/dev/app/billing/invoices/email",
  "/dev/app/billing/invoices/texts",
  "/dev/app/billing/payments/pending",
  "/dev/app/billing/payments/paid",
  "/dev/app/billing/payments/twice",
  "/dev/app/billing/payments/failed",
  "/dev/app/settings",
  "/dev/app/settings/messages",
  "/dev/app/settings/api",
  "/dev/app/settings/api?show=made",
  "/dev/app/settings/webhooks",
  "/dev/app/settings/webhooks/1",
  "/dev/app/settings/sms",
  "/dev/app/account",
  "/dev/app/help",
  "/dev/app/help/new",
  "/dev/app/help/1",
  "/dev/platform",
  "/dev/platform/tenants/1",
  "/dev/platform/tenants/2",
  "/dev/platform/tenants/4",
  "/dev/platform/billing",
  "/dev/platform/invoices/1",
  "/dev/platform/support",
  "/dev/platform/support/31",
  "/dev/platform/audit",
  "/dev/platform/health",
  "/dev/platform/health?show=trouble",
  "/dev/track/on-the-way",
  "/dev/track/on-the-way?lang=am",
  "/dev/track/late",
  "/dev/track/delivered",
  "/dev/track/cancelled",
  "/dev/track/phone",
  "/dev/track/mine",
  "/dev/track/mine?lang=am",
  "/dev/track/too-many",
  "/dev/confirm/open",
  "/dev/confirm/open?lang=am",
  "/dev/confirm/confirmed",
  "/dev/confirm/problem",
  "/dev/frame/operator",
  "/dev/frame/dispatcher",
  "/dev/frame/trial",
  "/dev/frame/read-only",
  "/dev/frame/messages",
  "/dev/frame/password",
  "/dev/frame/password-given",
  "/dev/account/login",
  "/dev/account/login-refused",
  "/dev/account/login-driver",
  "/dev/account/signup",
  "/dev/account/signup-refused",
  "/dev/account/verify",
  "/dev/account/forgot",
  "/dev/account/forgot-email",
  "/dev/account/forgot-code",
  "/dev/account/forgot-expired",
  "/dev/account/reset",
  "/dev/account/email-confirmed",
  "/dev/account/email-expired",
  "/dev/landing",
  "/track",
  "/track/phone",
  "/nothing-here",
];

for (const theme of ["light", "dark"] as const) {
  test.describe(theme === "light" ? "by day" : "by night", () => {
    test.use({ colorScheme: theme });

    for (const path of pages) {
      test(path, async ({ page }) => {
        const problems: string[] = [];
        page.on("pageerror", (error) => problems.push(error.message));
        page.on("console", (message) => {
          const missing = path === "/nothing-here" && message.text().includes("404");
          if (message.type() === "error" && !missing) problems.push(message.text());
        });

        await noTiles(page.context());
        await page.goto(path);
        expect(problems, "errors in the browser, blocked scripts included").toEqual([]);

        const sideways = await page.evaluate(
          () =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(sideways, "the page scrolls sideways").toBeLessThanOrEqual(0);

        const tiny = await page.evaluate(() =>
          [...document.querySelectorAll<SVGTextElement>("svg text")]
            .filter((text) => text.checkVisibility() && text.getScreenCTM())
            .map((text) => ({
              words: text.textContent,
              size: parseFloat(getComputedStyle(text).fontSize) * text.getScreenCTM()!.a,
            }))
            .filter(({ size }) => size < 11),
        );
        expect(tiny, "words in a drawing too small to read").toEqual([]);

        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(
          violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`),
          "accessibility",
        ).toEqual([]);
      });
    }
  });
}
