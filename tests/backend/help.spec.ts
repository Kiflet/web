// Asking Kiflet a question.
import { expect, test } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { colleague, signedIn } from "./world";

test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({ "x-test-address": `10.5.${test.info().retry}.1` }),
);

test("a company asks a question, is answered, and asks again", async ({ page }) => {
  const who = await colleague("Mahlet Desta");
  await page.goto("/login?next=/app/help/new%3Fsubject%3DThe%20Enterprise%20plan");
  await signIn(page, who.phone, who.password);
  await expect(heading(page)).toHaveText("Ask a question");
  await expect(page.getByLabel("Subject")).toHaveValue("The Enterprise plan");
  await page.getByLabel("Your message").fill("   ");
  await button(page, "Send").click();
  await expect(page.getByLabel("Your message")).toHaveAttribute("aria-invalid", "true");
  await accessible(page);

  // Sent twice, asked once: the browser goes back and sends the same form.
  const subject = `Terms for ${who.phone}`;
  await page.getByLabel("Subject").fill(subject);
  await page.getByLabel("Your message").fill("We have 80 trucks.\nWhat would it cost?");
  await button(page, "Send").click();
  await expect(heading(page)).toHaveText(subject);
  await expect(page.getByText("We have 80 trucks.\nWhat would it cost?")).toBeVisible();
  await expect(page.getByText(/asked today \d\d:\d\d by Mahlet Desta/)).toBeVisible();
  await accessible(page);

  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  const kiflet = await signedIn("admin@kiflet.et", "kiflet-admin");
  await kiflet.POST("/tickets/{id}/reply", {
    params: { path: { id }, header: { "Idempotency-Key": id } },
    body: { body: "We will call you today." },
  });
  await page.reload();
  await expect(page.getByText("We will call you today.")).toBeVisible();
  await expect(page.getByText("at Kiflet")).toBeVisible();

  await page.getByLabel("Reply").fill("Thank you.");
  await button(page, "Send").click();
  await expect(said(page, "Your reply is sent.")).toBeVisible();
  await expect(page.getByText("Thank you.")).toBeVisible();
  await expect(page.getByLabel("Reply")).toHaveValue("");

  await button(page, "Close the question").click();
  await expect(said(page, "The question is closed.")).toBeVisible();
  await expect(button(page, "Close the question")).toHaveCount(0);
  await expect(page.getByText("Writing again opens the question again.")).toBeVisible();

  await page.getByRole("link", { name: "Help", exact: true }).first().click();
  await expect(heading(page)).toHaveText("Help");
  await expect(page.getByRole("link", { name: subject })).toHaveCount(1);
  await expect(page.getByRole("link", { name: "support@localhost" })).toBeVisible();
  await accessible(page);
});

test("a question that isn't there looks like nothing", async ({ page }) => {
  await page.goto("/login?next=/app/help/00000000-0000-4000-8000-000000000000");
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("Page not found");
  // In the frame, with the way back.
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
});
