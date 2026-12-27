import { randomInt } from "node:crypto";

import { expect, test } from "@playwright/test";

import { accessible, button, heading, session, signIn } from "./page";
import { emailTo, invited, newPhone, textTo } from "./world";

// Each test is someone else, at an address of their own: the limits on signing
// in and up are counted for each.
let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.1.${test.info().retry}.${++people}`,
  }),
);

test("someone signs in here, and out on a page of the Go app", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, "dispatch@kiflet.et", "not-this");
  await expect(
    page.getByRole("alert").getByText("Incorrect login details."),
  ).toBeVisible();
  await expect(page.getByLabel("Mobile number or email")).toHaveValue(
    "dispatch@kiflet.et",
  );
  await expect(page.getByLabel("Password")).toHaveValue("");
  await accessible(page);

  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(page).toHaveURL("/app");
  await expect(heading(page)).toHaveText(/ on the road/);
  // As the API set it: gone when the browser closes, and out of scripts' reach.
  expect(await session(page)).toMatchObject({
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    expires: -1,
  });

  // Someone who is signed in isn't asked again.
  await page.goto("/login?next=/app/alerts");
  await expect(page).toHaveURL("/app/alerts");
  await expect(page.getByText("Abay Freight PLC").first()).toBeVisible();

  await page.evaluate(() =>
    document.querySelector<HTMLFormElement>("form[action='/logout']")!.submit(),
  );
  await expect(page).toHaveURL("/login?signed-out");
  await expect(page.getByText("You’re signed out.")).toBeVisible();
  expect(await session(page)).toBeUndefined();
});

test("signing in goes on to the page they came for, never to another site", async ({
  page,
}) => {
  await page.goto("/login?next=/app/shipments%3Ftab%3Dactive");
  await page.getByLabel("Stay signed in for 30 days").check();
  await signIn(page, "demo@kiflet.et", "kiflet-demo");
  await expect(page).toHaveURL("/app/shipments?tab=active");
  const month = Date.now() / 1000 + 29 * 24 * 60 * 60;
  expect((await session(page))?.expires).toBeGreaterThan(month);

  await page.context().clearCookies();
  await page.goto("/login?next=//elsewhere.example/app");
  await signIn(page, "admin@kiflet.et", "kiflet-admin");
  await expect(page).toHaveURL("/app/platform");
});

test("a driver is sent to the driver app", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, "0912345601", "2580");
  const said = page.getByRole("alert").filter({ hasText: "driver app" });
  await expect(said.getByRole("link")).toHaveAttribute("href", "/driver/");
  await accessible(page);
});

test("five wrong passwords lock the account", async ({ page }) => {
  const phone = newPhone();
  const { credential } = await invited("Dawit Alemu", phone);
  await page.goto("/login");
  for (let tries = 0; tries < 5; tries++) {
    await signIn(page, phone, `wrong-${tries}`);
    await expect(page.getByLabel("Password")).toHaveValue("");
    await expect(button(page, "Sign in")).toBeEnabled();
  }
  await signIn(page, phone, credential.value!);
  await expect(page.getByText(/locked for 15 minutes/)).toBeVisible();
});

test("one person's tries don't keep another out", async ({ page, request }) => {
  // Nobody's yet, also when this runs again: what is left of a minute's tries would
  // fade, and let one more in.
  const address = () => `10.2.${1 + randomInt(255)}.${randomInt(256)}`;
  const from = { "x-test-address": address() };
  const tries = (n: number) =>
    request.post("/api/v1/session", {
      headers: from,
      data: { identifier: `nobody${n}@kiflet.et`, password: "not-this-one" },
    });
  // The tries are counted by the minute, which mustn't turn before the browser's.
  const turns = Number((await tries(0)).headers()["x-ratelimit-reset"]) * 1000;
  const left = turns - Date.now();
  if (left < 15_000) await page.waitForTimeout(left);
  const statuses = await Promise.all(
    Array.from({ length: 31 }, async (_, n) => (await tries(n)).status()),
  );
  expect(statuses).toContain(429);

  await page.context().setExtraHTTPHeaders(from);
  await page.goto("/login");
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(page.getByRole("alert").getByText(/too many/i)).toBeVisible();

  await page.context().setExtraHTTPHeaders({ "x-test-address": address() });
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(page).toHaveURL("/app");
});

test("a change asked for by another site is refused", async ({ page, request }) => {
  await page.goto("/login");
  await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
  await expect(page).toHaveURL("/app");
  const cookie = `session=${(await session(page))!.value}`;
  const signOut = (headers: Record<string, string>) =>
    request.delete("/api/v1/session", { headers: { cookie, ...headers } });

  const elsewhere = {
    origin: "https://elsewhere.example",
    "sec-fetch-site": "cross-site",
  };
  expect((await signOut(elsewhere)).status()).toBe(403);
  await page.reload();
  await expect(page).toHaveURL("/app");

  // Next.js checks the forms this app answers.
  const form = await request.get("/forgot");
  const hidden = [
    ...(await form.text()).matchAll(/name="(\$ACTION[^"]*)"(?: value="([^"]*)")?/g),
  ];
  expect(hidden.length).toBeGreaterThan(0);
  const multipart = {
    ...Object.fromEntries(
      hidden.map(([, name, value = ""]) => [name!, value.replaceAll("&quot;", '"')]),
    ),
    identifier: "",
  };
  const here = { origin: new URL(form.url()).origin };
  const accepted = await request.post("/forgot", { headers: here, multipart });
  expect(accepted.status()).toBe(200);
  const refused = await request.post("/forgot", { headers: elsewhere, multipart });
  expect(refused.status()).toBeGreaterThanOrEqual(400);

  expect((await signOut({ "sec-fetch-site": "same-origin" })).status()).toBe(200);
  await page.reload();
  await expect(page).toHaveURL(/^[^?]+\/login/);
});

test.describe.serial("a company", () => {
  const phone = newPhone();
  const email = `meron.${phone}@awash.example`;
  const code = /\b(\d{6})\b/;

  test("signs up", async ({ page }) => {
    await page.goto("/signup?plan=starter");
    await expect(page.getByLabel("Plan")).toHaveValue("starter:monthly");
    await page.getByLabel("Company name").fill("Awash Haulage");
    await page.getByLabel("Main town").selectOption("Adama");
    await page.getByLabel("Plan").selectOption("starter:annual");
    await page.getByLabel("Your name").fill("Meron Haile");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Mobile number").fill("12");
    await page.getByLabel("Password").fill("a-long-one");
    await button(page, "Continue").click();

    const number = page.getByLabel("Mobile number");
    await expect(number).toHaveAccessibleDescription(/an Ethiopian mobile number/);
    await expect(number).toBeFocused();
    await expect(page.getByLabel("Company name")).toHaveValue("Awash Haulage");
    await expect(page.getByLabel("Main town")).toHaveValue("Adama");
    await expect(page.getByLabel("Plan")).toHaveValue("starter:annual");
    await accessible(page);
    await number.fill(phone);
    await page.getByLabel("Password").fill("a-long-one");
    await button(page, "Continue").click();

    await expect(heading(page)).toHaveText("Confirm your phone");
    await expect(page.getByText("Enter it to create Awash Haulage.")).toBeVisible();
    const first = await textTo(phone, code);
    // What was typed can still be corrected.
    await page.getByRole("link", { name: "Change your details" }).click();
    await expect(page.getByLabel("Your name")).toHaveValue("Meron Haile");
    await expect(page.getByLabel("Plan")).toHaveValue("starter:annual");
    await page.goto("/signup/verify");

    await button(page, "Send a new code").click();
    await expect(page.getByText("A new code is on its way.")).toBeVisible();
    const second = await textTo(phone, code, first);
    await page.getByLabel("Code").fill(first);
    await button(page, "Create account").click();
    await expect(page.getByLabel("Code")).toHaveAccessibleDescription(/code/i);
    await accessible(page);
    await page.getByLabel("Code").fill(second);
    await button(page, "Create account").click();

    // They chose a plan, so its invoice comes first.
    await expect(page).toHaveURL(/\/app\/billing\/invoices\/[0-9a-f-]{36}$/);
    await expect(page.getByText("Awash Haulage").first()).toBeVisible();
  });

  test("confirms its email address", async ({ page }) => {
    const link = new URL(await emailTo(email, /http\S+\/verify-email\/\S+/)).pathname;
    for (let times = 0; times < 2; times++) {
      await page.goto(link);
      await expect(heading(page)).toHaveText("Your email is confirmed");
      await expect(page.getByText(email)).toBeVisible();
    }
    await accessible(page);
    await page.goto("/verify-email/not-a-link");
    await expect(heading(page)).toHaveText("This link has expired");
  });

  test("gets back in with a link by email", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Forgot your password?" }).click();
    await page.getByLabel("Email or mobile number").fill(email);
    await button(page, "Continue").click();
    await expect(heading(page)).toHaveText("Check your email");
    await expect(page.getByText(email)).toBeVisible();

    const link = new URL(await emailTo(email, /http\S+\/reset\/\S+/)).pathname;
    await page.goto(link);
    await expect(page.getByText("For Meron Haile.")).toBeVisible();
    await page.getByLabel("New password").fill("another-one");
    await page.getByLabel("Repeat it").fill("another-two");
    await button(page, "Save and sign in").click();
    await expect(page.getByLabel("Repeat it")).toHaveAccessibleDescription(/don’t match/);
    await accessible(page);
    await page.getByLabel("New password").fill("another-one");
    await page.getByLabel("Repeat it").fill("another-one");
    await button(page, "Save and sign in").click();
    await expect(page).toHaveURL("/app");
    // A new company, which has everything still to do.
    await expect(heading(page)).toHaveText("Nothing on the road");
    await expect(page.getByRole("heading", { name: "Getting started" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Add a driver" })).toBeVisible();
    await accessible(page);

    await page.goto(link);
    await expect(page.getByText("This link has expired")).toBeVisible();
    await expect(heading(page)).toHaveText("Reset your password");
    await accessible(page);
  });

  test("gets back in with a code by text", async ({ page }) => {
    const before = await textTo(phone, code);
    await page.goto("/forgot");
    await page.getByLabel("Email or mobile number").fill(phone);
    await button(page, "Continue").click();
    await expect(heading(page)).toHaveText("Choose a new password");
    await expect(page.getByLabel("Mobile number")).toHaveValue(phone);
    await accessible(page);
    const sent = await textTo(phone, code, before);
    await page.getByLabel("Code").fill(sent === "000000" ? "111111" : "000000");
    await page.getByLabel("New password").fill("a-third-one");
    await page.getByLabel("Repeat it").fill("a-third-one");
    await button(page, "Save and sign in").click();
    await expect(page.getByLabel("Code")).toHaveAccessibleDescription(/code/i);
    await page.getByLabel("Code").fill(sent);
    await page.getByLabel("New password").fill("a-third-one");
    await page.getByLabel("Repeat it").fill("a-third-one");
    await button(page, "Save and sign in").click();
    await expect(page).toHaveURL("/app");
  });
});

test("a sign-up that has expired starts over", async ({ page }) => {
  await page.goto("/signup/verify");
  await expect(page).toHaveURL("/signup?expired");
  await expect(page.getByText("That sign-up has expired.")).toBeVisible();
  await expect(page.getByLabel("Main town")).toHaveValue("Addis Ababa");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("signing in works", async ({ page }) => {
    await page.goto("/login?next=/app/alerts");
    await signIn(page, "dispatch@kiflet.et", "not-this");
    await expect(page.getByText("Incorrect login details.")).toBeVisible();
    await expect(page.getByLabel("Mobile number or email")).toHaveValue(
      "dispatch@kiflet.et",
    );
    await signIn(page, "dispatch@kiflet.et", "kiflet-demo");
    await expect(page).toHaveURL("/app/alerts");
  });

  test("a code by text and the new password are one form", async ({ page }) => {
    const phone = newPhone();
    await page.goto("/forgot");
    await page.getByLabel("Email or mobile number").fill(phone);
    await button(page, "Continue").click();
    await page.getByLabel("Code").fill("123456");
    await page.getByLabel("New password").fill("a-long-one");
    await page.getByLabel("Repeat it").fill("a-long-two");
    await button(page, "Save and sign in").click();
    await expect(page.getByText("The passwords don’t match.")).toBeVisible();
    await expect(page.getByLabel("Mobile number")).toHaveValue(phone);
  });
});
