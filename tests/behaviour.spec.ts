import { expect, test } from "@playwright/test";

const production = "http://127.0.0.1:3101";

test("every page has the security headers, with a nonce of its own", async ({
  request,
}) => {
  const [one, two] = await Promise.all([request.get("/"), request.get("/")]);
  const headers = one.headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["strict-transport-security"]).toContain("max-age=31536000");
  expect(headers["x-powered-by"]).toBeUndefined();

  const nonce = (policy = "") => /'nonce-([^']+)'/.exec(policy)?.[1];
  const first = nonce(headers["content-security-policy"]);
  expect(first).toBeTruthy();
  expect(nonce(two.headers()["content-security-policy"])).not.toBe(first);
  expect(await one.text()).toContain(`nonce="${first}"`);
});

test("production has no sample pages", async ({ request }) => {
  for (const path of ["/dev", "/dev/app", "/dev/track/late"]) {
    expect((await request.get(production + path)).status(), path).toBe(404);
  }
  expect((await request.get(`${production}/healthz`)).status()).toBe(200);
});

test("the language is asked for once, then remembered", async ({ page }) => {
  await page.goto("/dev/track/on-the-way");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("link", { name: "አማርኛ" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "am");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("በጉዞ ላይ");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "am");
});

test("a page that fails says so, in the reader's language", async ({ page }) => {
  await page.goto("/dev/broken");
  await expect(page.getByRole("heading", { name: "Something went wrong" })).toBeVisible();
  await expect(page.getByText(/tell us this number: \d+/)).toBeVisible();
  await page.goto("/dev/broken?lang=am");
  await expect(page.getByRole("heading", { name: "ችግር ተፈጥሯል" })).toBeVisible();
});

test("a customer's page stays small", async ({ page }) => {
  for (const path of ["/dev/track/on-the-way", "/track/phone"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    const bytes = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter(({ name }) => name.endsWith(".js"))
        .reduce(
          (sum, entry) => sum + (entry as PerformanceResourceTiming).encodedBodySize,
          0,
        ),
    );
    // docs/architecture.md, section 13.
    expect(bytes / 1000, `KB of JavaScript on ${path}`).toBeLessThan(150);
    expect(bytes).toBeGreaterThan(0);
  }
});

test("while the backend is away, a page says so and a form keeps what was typed", async ({
  page,
}) => {
  const answer = await page.goto(`${production}/track/ET-20261223-4F2K`);
  expect(answer?.status()).toBe(500);
  await expect(page.getByRole("heading", { name: "Something went wrong" })).toBeVisible();

  await page.goto(`${production}/track/phone`);
  await page.getByLabel("Mobile number").fill("0911223344");
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(
    page.getByText("We couldn't complete that. Please try again."),
  ).toBeVisible();
  await expect(page.getByLabel("Mobile number")).toHaveValue("0911223344");
});

test("signing in while the backend is away keeps who it was, not the password", async ({
  page,
}) => {
  await page.goto(`${production}/login`);
  await page.getByLabel("Mobile number or email").fill("0911223300");
  await page.getByLabel("Password").fill("a-long-one");
  await page.getByLabel("Stay signed in for 30 days").check();
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("We couldn't complete that.")).toBeVisible();
  await expect(page.getByLabel("Mobile number or email")).toHaveValue("0911223300");
  await expect(page.getByLabel("Password")).toHaveValue("");
  await expect(page.getByLabel("Stay signed in for 30 days")).toBeChecked();
});

test("a dialog takes the keyboard, and Escape gives it back", async ({ page }) => {
  await page.goto("/dev/components");
  const open = page.getByRole("button", { name: "Cancel the load" }).first();
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Cancel 4F2K?" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(dialog.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});

test("the section a page is in is marked", async ({ page, isMobile }) => {
  await page.goto("/dev/app/shipments/4F2K");
  const main = page.getByRole("navigation", { name: "Main" });
  await expect(main.locator("[aria-current=page]").filter({ visible: true })).toHaveText(
    "Shipments",
  );
  expect(await main.filter({ visible: true }).count()).toBe(1);
  await expect(page.getByRole("link", { name: "New shipment" })).toBeVisible({
    visible: !isMobile,
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("a customer can follow a load, see the map and change the language", async ({
    page,
  }) => {
    await page.goto("/dev/track/on-the-way");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "On the way to Addis Ababa",
    );
    await page.getByText("Show the map").click();
    await expect(page.getByRole("img", { name: /sketch of the route/ })).toBeVisible();
    await page.getByRole("link", { name: "አማርኛ" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("በጉዞ ላይ");
  });

  test("a receiver can say what is wrong", async ({ page }) => {
    await page.goto("/dev/confirm/open");
    await expect(page.getByRole("button", { name: /good order/ })).toBeVisible();
    await page.getByText("There is a problem").click();
    await expect(page.getByLabel("What's wrong?")).toBeVisible();
  });
});
