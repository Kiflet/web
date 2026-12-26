// The office's team, by an admin.
import { expect, test, type Page } from "@playwright/test";

import { accessible, button, heading, said, signIn } from "./page";
import { colleague, invited, newPhone, signedIn } from "./world";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false });

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.7.${test.info().retry}.${++people}`,
  }),
);

const unique = (name: string) => `${name} ${newPhone().slice(4)}`;

async function team(page: Page) {
  await page.goto("/login?next=/app/team");
  await signIn(page, "demo@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("Team");
}

const row = (page: Page, name: string) => page.getByRole("row").filter({ hasText: name });

// Chooses something to do to a member, and says yes to it.
async function choose(page: Page, name: string, action: string) {
  await button(page, `More for ${name}`).click();
  await page.getByRole("menuitem", { name: action }).click();
  const dialog = page.getByRole("dialog");
  await accessible(page);
  const sure = dialog.getByLabel("I understand this can’t be undone");
  if ((await sure.count()) > 0) await sure.check();
  await dialog.getByRole("button", { name: action }).click();
}

test("someone is invited, and signs in with the password shown once", async ({
  page,
}) => {
  const name = unique("Saron");
  const phone = newPhone();
  await team(page);
  await accessible(page);
  await page.getByRole("link", { name: "Invite someone" }).click();
  await expect(heading(page)).toHaveText("Invite someone");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Mobile number").fill("12");
  await page.getByRole("radio", { name: "Fleet manager" }).check();
  await button(page, "Send the invitation").click();

  // Sent back as it was typed.
  await expect(page.getByLabel("Mobile number")).toBeFocused();
  await expect(page.getByLabel("Full name")).toHaveValue(name);
  await expect(page.getByRole("radio", { name: "Fleet manager" })).toBeChecked();
  await page.getByLabel("Mobile number").fill(phone);
  await button(page, "Send the invitation").click();

  await expect(heading(page)).toHaveText(`${name} is invited`);
  await accessible(page);
  const password = await page.getByLabel("The password").innerText();
  const api = await signedIn(phone, password);
  const { data } = await api.GET("/me");
  expect(data?.role?.code).toBe("fleet_manager");
  await page.getByRole("link", { name: "Done" }).click();
  await expect(row(page, name)).toContainText("Fleet manager");
});

test("an invitation is sent again, or taken back", async ({ page }) => {
  const name = unique("Biruk");
  const phone = newPhone();
  const { credential } = await invited(name, phone);
  await team(page);
  await button(page, `Send again to ${name}`).click();
  await button(page, "Send a new password").last().click();
  const password = await page.getByLabel("The password").innerText();
  expect(password).not.toBe(credential.value);
  await button(page, "Done").click();

  await button(page, `Cancel ${name}’s invitation`).click();
  await button(page, "Cancel the invitation").click();
  await expect(said(page, `${name} can’t sign in any more.`)).toBeVisible();
  await expect(button(page, `Send again to ${name}`)).toHaveCount(0);
  const { error } = await (await signedIn(phone, password)).GET("/me");
  expect(error).toBeDefined();
});

test("a member leaves, comes back, and leaves for good", async ({ page }) => {
  const name = unique("Helen");
  const { phone, password } = await colleague(name);
  await team(page);
  await page.getByLabel("Find someone").fill(name);
  await page.getByLabel("Find someone").press("Enter");
  await expect(page).toHaveURL(/q=Helen/);
  await expect(page.getByRole("table", { name: "Members" }).getByRole("row")).toHaveCount(
    2,
  );

  await choose(page, name, "Give a temporary password");
  await expect(page.getByLabel("The password")).not.toHaveText("");
  await button(page, "Done").click();
  expect((await (await signedIn(phone, password)).GET("/me")).error).toBeDefined();

  await choose(page, name, "Deactivate");
  await expect(said(page, `${name} can’t sign in any more.`)).toBeVisible();
  const former = page.getByRole("table", { name: "Former staff" });
  await expect(former).toContainText(name);
  await choose(page, name, "Reactivate");
  await expect(said(page, `${name} can sign in again.`)).toBeVisible();
  await expect(page.getByRole("table", { name: "Members" })).toContainText(name);

  await choose(page, name, "Deactivate");
  await expect(former).toContainText(name);
  await choose(page, name, "Remove their details");
  await expect(said(page, "Their details are removed.")).toBeVisible();
  await expect(page.getByText(name, { exact: true })).toHaveCount(0);
});

test("two people edit a member, and neither saves over the other unseen", async ({
  page,
}) => {
  const name = unique("Yared");
  const { phone, password } = await colleague(name);
  await team(page);
  await page.getByRole("link", { name }).click();
  await expect(heading(page)).toHaveText(`Edit ${name}`);
  await accessible(page);

  // They change their own number meanwhile.
  const other = newPhone();
  const api = await signedIn(phone, password);
  const { error } = await api.PATCH("/me", { body: { phone: other } });
  expect(error).toBeUndefined();

  await page.getByRole("radio", { name: "Fleet manager" }).check();
  await button(page, "Save").click();
  await expect(page.getByText(`Now it is “${other}”`)).toBeVisible();
  await expect(page.getByRole("radio", { name: "Fleet manager" })).toBeChecked();
  await accessible(page);
  await page.getByLabel("Mobile number").fill(other);
  await button(page, "Save").click();
  await expect(said(page, `${name}’s details are saved.`)).toBeVisible();
  await expect(heading(page)).toHaveText("Team");
  await expect(row(page, name)).toContainText(other);
  await expect(row(page, name)).toContainText("Fleet manager");
});

test("the team is for admins, and their own role isn’t theirs to change", async ({
  page,
}) => {
  await team(page);
  await expect(page.getByText("(you)")).toBeVisible();
  const { data } = await (await signedIn("demo@kiflet.et", "kiflet-demo")).GET("/team");
  const { id } = data!.members.find(({ you }) => you)!;
  await page.goto(`/app/team/${id}/edit`);
  await expect(page.getByLabel("Full name")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);

  await page.context().clearCookies();
  await page.goto("/login?next=/app/team/new");
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(heading(page)).toHaveText("You don’t have access to this page");
});
