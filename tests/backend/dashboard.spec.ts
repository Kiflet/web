// The frame of the dashboard, beside the Go app's pages (docs/migration.md,
// section 6: the session gate).
import { expect, test, type Page, type WebSocketRoute } from "@playwright/test";

import { accessible, button, heading, session, signIn } from "./page";
import { DriversPhone, invited, newPhone, settle } from "./world";

let people = 0;
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({
    "x-test-address": `10.3.${test.info().retry}.${++people}`,
  }),
);

const PASSWORD = "/app/account/password";
// A page the Go app still has.
const HEALTH = "/app/platform/health";

async function openAs(page: Page, identifier: string, password: string) {
  await page.goto(`/login?next=${PASSWORD}`);
  await signIn(page, identifier, password);
  await expect(page).toHaveURL(PASSWORD);
}

// What a menu offers, by its button.
async function menu(page: Page, name: string | RegExp) {
  await page.getByRole("button", { name }).click();
  const items = await page.getByRole("menuitem").allInnerTexts();
  await page.keyboard.press("Escape");
  return items.map((item) => item.replace(/\s*\d+\+?$/, ""));
}

const sections = async (page: Page) =>
  (
    await page
      .getByRole("navigation", { name: "Main" })
      .locator("a, button")
      .allInnerTexts()
  ).map((label) => label.replace(/\s*\d+\+?\s*$/, "").trim());

test("one session serves this app's pages and the Go app's, and ends on both", async ({
  page,
}) => {
  await openAs(page, "admin@kiflet.et", "kiflet-admin");
  await expect(heading(page)).toHaveText("Change password");
  await page.getByRole("link", { name: /health$/i }).click();
  await expect(page).toHaveURL(HEALTH);
  await expect(heading(page)).toHaveText("System health");
  await page.goBack();
  await expect(heading(page)).toHaveText("Change password");

  // Out here: neither app lets them in, nor shows what it had.
  await button(page, "your menu").click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login?signed-out");
  await expect(page.getByText("You’re signed out.")).toBeVisible();
  await accessible(page);
  expect(await session(page)).toBeUndefined();
  await page.goBack();
  await expect(page).toHaveURL(/\/login/);
  await page.goto(HEALTH);
  await expect(page).toHaveURL(/\/login/);

  // Out on a page of the Go app.
  await openAs(page, "admin@kiflet.et", "kiflet-admin");
  await page.goto(HEALTH);
  await page.evaluate(() =>
    document.querySelector<HTMLFormElement>("form[action='/logout']")!.submit(),
  );
  await expect(page).toHaveURL("/login?signed-out");
  await page.goto(`${PASSWORD}?from=menu`);
  await expect(page).toHaveURL(
    `/login?next=${encodeURIComponent(`${PASSWORD}?from=menu`)}`,
  );
});

test("another site can't sign someone out", async ({ page }) => {
  await openAs(page, "dispatch@kiflet.et", "kiflet-demo");
  const cookie = `session=${(await session(page))!.value}`;
  const signOut = (site: string) =>
    page.request.post("/logout", {
      headers: { cookie, "sec-fetch-site": site },
      maxRedirects: 0,
    });
  expect((await signOut("cross-site")).status()).toBe(403);
  await page.reload();
  await expect(heading(page)).toHaveText("Change password");
  expect((await signOut("same-origin")).headers()["location"]).toBe("/login?signed-out");
  // Another page: this one may be on its way there by itself.
  const next = await page.context().newPage();
  await next.goto(PASSWORD);
  await expect(next).toHaveURL(/\/login/);
});

test("a session that ends while a page is open leads to signing in, and back", async ({
  page,
}) => {
  await openAs(page, "dispatch@kiflet.et", "kiflet-demo");
  const cookie = `session=${(await session(page))!.value}`;
  await page.request.delete("/api/v1/session", {
    headers: { cookie, "sec-fetch-site": "same-origin" },
  });
  // The cookie is still there, so it is the API that says so. Another page: this
  // one may be on its way there by itself.
  const next = await page.context().newPage();
  await next.goto(PASSWORD);
  await expect(next).toHaveURL(`/login?next=${encodeURIComponent(PASSWORD)}`);
});

test.describe("on a computer", () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false });

  const dispatch = ["Overview", "Shipments", "Drivers", "Vehicles", "Alerts", "Reports"];

  test("a dispatcher has the work, and no company pages", async ({ page }) => {
    await openAs(page, "dispatch@kiflet.et", "kiflet-demo");
    await expect(page.getByRole("link", { name: "New shipment" })).toBeVisible();
    expect((await sections(page)).filter(Boolean)).toEqual(dispatch);
    await page.keyboard.press("/");
    await page.keyboard.type("Mekelle");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/app/shipments?q=Mekelle");
  });

  test("an admin also has the company's", async ({ page }) => {
    await openAs(page, "demo@kiflet.et", "kiflet-demo");
    expect((await sections(page)).filter(Boolean)).toEqual([...dispatch, "Company"]);
    expect(await menu(page, "Company")).toEqual(["Team", "Billing", "Settings"]);
    await accessible(page);
  });

  test("the operator has their own", async ({ page }) => {
    await openAs(page, "admin@kiflet.et", "kiflet-admin");
    expect((await sections(page)).filter(Boolean)).toEqual([
      "Companies",
      "Billing",
      "Support",
      "Audit log",
      "System health",
    ]);
    await expect(page.getByRole("link", { name: "New shipment" })).toHaveCount(0);
    await expect(page.getByRole("search")).toHaveCount(0);
    await page.getByRole("link", { name: "System health" }).click();
    await expect(page).toHaveURL("/app/platform/health");
  });

  test("a password someone was given is changed before anything else", async ({
    page,
  }) => {
    const phone = newPhone();
    const { credential } = await invited("Selam Tesfaye", phone, "fleet_manager");
    await page.goto("/login?next=/app/shipments");
    await signIn(page, phone, credential.value!);
    await expect(page).toHaveURL(PASSWORD);
    await expect(heading(page)).toHaveText("Choose your own password");
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
    expect(await menu(page, /your menu/)).toEqual(["Sign out"]);
    await accessible(page);
    // The Go app's pages lead here too.
    await page.goto("/app/shipments");
    await expect(page).toHaveURL(PASSWORD);

    await page.getByLabel("New password").fill("short");
    await page.getByLabel("Repeat it").fill("short");
    await button(page, "Save password").click();
    await expect(page.getByLabel("New password")).toHaveAccessibleDescription(
      /8 characters/,
    );
    await page.getByLabel("New password").fill("one-of-my-own");
    await page.getByLabel("Repeat it").fill("one-of-my-own");
    await button(page, "Save password").click();
    await expect(page).toHaveURL("/app");

    // A fleet manager has the work, as a dispatcher does.
    await page.goto(PASSWORD);
    expect((await sections(page)).filter(Boolean)).toEqual(dispatch);

    // The next one takes the one they have.
    const change = async (current: string) => {
      await page.getByLabel("Current password").fill(current);
      await page.getByLabel("New password").fill("another-of-mine");
      await page.getByLabel("Repeat it").fill("another-of-mine");
      await button(page, "Save password").click();
    };
    await change("not-this-one");
    await expect(page.getByLabel("Current password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await change("one-of-my-own");
    await expect(page.getByText(/^Your password is changed/)).toBeVisible();
    await page.reload();
    await expect(heading(page)).toHaveText("Change password");
  });
});

test.describe.serial("live updates", () => {
  // A driver on the road, who has a problem and moves on. That resolves its
  // alert.
  const onTheRoad = async () => {
    const phone = await DriversPhone.of("0912345603");
    const [load] = await phone.loads("in_transit", "delayed", "issue");
    if (!load) throw new Error("The driver has no load on the road");
    if (load.status === "issue") await phone.report(load.id, "in_transit");
    await settle(load.id);
    return {
      load,
      problem: () => phone.report(load.id, "issue", "breakdown", "Near Woldiya"),
      movesOn: () => phone.report(load.id, "in_transit"),
    };
  };
  const alerts = async (page: Page) =>
    Number(
      (await page.getByRole("link", { name: /^Alerts/ }).innerText()).match(/\d+/) ?? 0,
    );

  test("a driver's problem is said on whatever page is open", async ({ page }) => {
    const { load, problem, movesOn } = await onTheRoad();
    await openAs(page, "dispatch@kiflet.et", "kiflet-demo");
    const before = await alerts(page);
    const said = page.getByText(/reported a problem on/).first();
    // Again if the page wasn't listening yet.
    await expect(async () => {
      await problem();
      await expect(said)
        .toBeVisible({ timeout: 2000 })
        .catch(async (error: unknown) => {
          await movesOn();
          throw error;
        });
    }).toPass({ timeout: 15_000 });
    await expect.poll(() => alerts(page)).toBe(before + 1);
    await accessible(page);
    await movesOn();
    await expect.poll(() => alerts(page)).toBe(before);
    await page.getByRole("link", { name: "See the shipment" }).first().click();
    await expect(page).toHaveURL(`/app/shipments/${load.id}`);
  });

  test("a dropped connection is said, and what was missed is fetched", async ({
    page,
  }) => {
    const { problem, movesOn } = await onTheRoad();
    let away = false;
    let live: WebSocketRoute | undefined;
    await page.routeWebSocket("/ws", (route) => {
      if (away) return route.close();
      route.connectToServer();
      live = route;
    });
    await openAs(page, "dispatch@kiflet.et", "kiflet-demo");
    await expect.poll(() => live).toBeDefined();
    const before = await alerts(page);

    away = true;
    await live!.close();
    await expect(page.getByText("Reconnecting…")).toBeVisible();
    await problem();
    await expect(page.getByText(/Not live: checking every 30 seconds/)).toBeVisible();
    await accessible(page);

    away = false;
    await expect.poll(() => alerts(page), { timeout: 15_000 }).toBe(before + 1);
    await expect(page.getByText(/Not live/)).toBeHidden();
    await movesOn();
    await expect.poll(() => alerts(page)).toBe(before);
  });
});
