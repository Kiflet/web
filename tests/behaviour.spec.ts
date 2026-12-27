import { expect, test } from "@playwright/test";

import { noTiles, ownTiles } from "./tiles";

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

test("the front page opens without the API, and says no prices", async ({ page }) => {
  await page.goto(production);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Follow every load. Prove every delivery.",
  );
  await expect(page.getByRole("link", { name: "Start a free trial" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What it costs" })).toHaveCount(0);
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

test("the colours chosen stay chosen, and the system's are one of them", async ({
  page,
}) => {
  await page.goto("/dev/frame/password");
  const root = page.locator("html");
  const ink = () => page.evaluate(() => getComputedStyle(document.body).color);
  const choose = async (theme: string) => {
    await page.getByRole("button", { name: /your menu/ }).click();
    await page.getByRole("menuitemradio", { name: theme }).click();
    // The menu stays, to see what was chosen.
    await expect(page.getByRole("menuitemradio", { name: theme })).toBeChecked();
    await page.keyboard.press("Escape");
  };
  await page.emulateMedia({ colorScheme: "light" });
  const day = await ink();
  await choose("Night");
  await expect(root).toHaveAttribute("data-theme", "night");
  expect(await ink()).not.toBe(day);
  // On every page, from its first drawing.
  const drawn = await page.goto("/dev/app");
  expect(await drawn!.text()).toContain('data-theme="night"');
  await choose("System");
  await expect(root).not.toHaveAttribute("data-theme");
  expect(await ink()).toBe(day);
  await page.reload();
  await expect(root).not.toHaveAttribute("data-theme");
});

test("the pages behind a button are marked on it", async ({ page, isMobile }) => {
  await page.goto("/dev/app/billing");
  const behind = page.getByRole("button", { name: isMobile ? "More" : "Company" });
  await expect(behind).toHaveAttribute("aria-current", "true");
  await behind.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Billing" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.keyboard.press("Escape");
  await expect(behind).toBeFocused();
});

test("a slash leads to the search, but not while something is typed", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "a phone has no slash, nor the search in the bar");
  await page.goto("/dev/frame/password");
  const find = page.getByRole("searchbox", { name: "Find a shipment" });
  const current = page.getByLabel("Current password");
  await current.focus();
  await page.keyboard.type("a/b");
  await expect(current).toHaveValue("a/b");
  await page.getByRole("heading", { level: 1 }).click();
  await page.keyboard.press("/");
  await expect(find).toBeFocused();
  await expect(find).toHaveValue("");
});

test("a message can be closed, and says itself to a screen reader", async ({ page }) => {
  await page.goto("/dev/frame/messages");
  const message = page.getByRole("listitem").filter({ hasText: "Driver needs help" });
  await expect(message.getByRole("link", { name: "See the shipment" })).toBeVisible();
  await message.getByRole("button", { name: "Close" }).click();
  await expect(message).toHaveCount(0);
  await expect(
    page.getByRole("listitem").filter({ hasText: "Late to arrive" }),
  ).toBeVisible();
});

test("the answers can be searched", async ({ page }) => {
  await page.goto("/dev/app/help");
  const forgot = page.getByText("They can reset it from the app’s sign-in screen");
  await expect(forgot).toBeHidden();
  await page.getByText("A driver forgot their PIN").click();
  await expect(forgot).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Search the answers" });
  await search.fill("pin code");
  await expect(page.getByRole("status").getByText("1 answer")).toBeVisible();
  await expect(forgot).toBeVisible();
  await expect(page.getByRole("heading", { name: "Billing" })).toHaveCount(0);
  await search.fill("teleport");
  await expect(page.getByText("Nothing matches. Ask us below.")).toBeVisible();
  await search.fill("");
  await expect(page.getByRole("heading", { name: "Billing" })).toBeVisible();
  await expect(forgot).toBeHidden();
});

test("what is done to someone is asked first, and the keyboard comes back", async ({
  page,
}) => {
  await page.goto("/dev/app/team");
  const more = page.getByRole("button", { name: "More for Hirut Alemu" });
  await more.click();
  await page.getByRole("menuitem", { name: "Deactivate" }).click();
  const asked = page.getByRole("dialog", { name: "Deactivate Hirut Alemu?" });
  await expect(asked).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(asked).toHaveCount(0);
  await expect(more).toBeFocused();

  // What went wrong is said where it was asked.
  await more.click();
  await page.getByRole("menuitem", { name: "Deactivate" }).click();
  await asked.getByRole("button", { name: "Deactivate" }).click();
  await expect(asked.getByRole("alert")).toContainText("nothing is sent");
  await asked.getByRole("button", { name: "Not now" }).click();

  // A new password stays until it is written down.
  await more.click();
  await page.getByRole("menuitem", { name: "Give a temporary password" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Give a temporary password" })
    .click();
  const given = page.getByRole("dialog", { name: "A new password" });
  await expect(given.getByLabel("The password")).toHaveText("mofa-7K3M-dire");
  await given.getByRole("button", { name: "Done" }).click();
  await expect(given).toHaveCount(0);
  await expect(more).toBeFocused();

  const cancel = page.getByRole("button", { name: "Cancel Rahel Girma’s invitation" });
  await cancel.click();
  await page.getByRole("dialog").getByRole("button", { name: "Not now" }).click();
  await expect(cancel).toBeFocused();
});

test("a map draws a truck, and lets the page scroll past it", async ({
  page,
  isMobile,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  const asked = await noTiles(page.context());
  await page.goto("/dev/app/drivers/3");
  const truck = page.getByRole("img", { name: "Yonas Tadesse" });
  await expect(truck).toBeVisible();
  await expect(page.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();
  await expect.poll(() => asked.length).toBeGreaterThan(0);
  expect(problems, "errors in the browser, a blocked worker included").toEqual([]);

  if (isMobile) return;
  // Beside the truck.
  await page
    .getByRole("region", { name: "Map: Yonas Tadesse" })
    .hover({ position: { x: 60, y: 60 } });
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
});

test.describe("with the platform's own map", () => {
  test.use({ baseURL: "http://127.0.0.1:3102" });

  test("a map comes from this address, and turns to night with the page", async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      // Photographing a map is slow, and the graphics driver says so.
      if (message.text().includes("GPU stall due to ReadPixels")) return;
      if (["error", "warning"].includes(message.type())) problems.push(message.text());
    });
    const pictures = await noTiles(page.context());
    const asked = await ownTiles(page.context());
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/dev/app/shipments/4F2K");
    const map = page.locator(".map-trip");
    await expect(map.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();
    await expect.poll(() => asked.length).toBeGreaterThan(0);
    expect(asked[0]).toMatch(/^http:\/\/127\.0\.0\.1:3102\/tiles\/\d+\/\d+\/\d+\.mvt$/);

    // How light it is in all, from 0 to 255.
    const light = async () => {
      const picture = (await map.locator("canvas").screenshot()).toString("base64");
      return page.evaluate(async (picture) => {
        const image = new Image();
        image.src = `data:image/png;base64,${picture}`;
        await image.decode();
        const { width, height } = image;
        const canvas = new OffscreenCanvas(width, height).getContext("2d")!;
        canvas.drawImage(image, 0, 0);
        const { data } = canvas.getImageData(0, 0, width, height);
        return data.reduce((sum, value) => sum + value, 0) / data.length;
      }, picture);
    };
    await expect.poll(light).toBeGreaterThan(200);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(light).toBeLessThan(120);
    // By its own colours, not by turning the day's round.
    await expect(map.locator("canvas")).toHaveCSS("filter", "none");
    await expect(map.getByRole("img", { name: "Abel Tadesse" })).toBeVisible();

    expect(pictures, "asked of OpenStreetMap").toEqual([]);
    expect(problems, "errors and warnings in the browser").toEqual([]);
  });
});

test("the link that confirms an email can be asked for again", async ({ page }) => {
  await page.goto("/dev/frame/trial");
  await expect(page.getByText(/Your free trial ends/)).toBeVisible();
  await page.getByRole("button", { name: "Send the link again" }).click();
  await expect(page.getByText("Sent. It can take a few minutes.")).toBeVisible();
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

test("what was filled in isn't lost by a click on a link", async ({ page }) => {
  await page.goto("/dev/app/shipments/new");
  await page.getByLabel("Customer").fill("Selam");
  await page.getByRole("link", { name: "Cancel" }).click();
  const dialog = page.getByRole("dialog", { name: "Leave this page?" });
  await dialog.getByRole("button", { name: "Stay here" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByLabel("Customer")).toHaveValue("Selam");
  await page.getByRole("link", { name: "Cancel" }).click();
  await dialog.getByRole("button", { name: "Leave" }).click();
  await expect(page).toHaveURL("/dev/app/shipments");

  // With nothing filled in there is nothing to ask.
  await page.goto("/dev/app/shipments/new");
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page).toHaveURL("/dev/app/shipments");
});

test("a pin is put on the map, and goes when another town is chosen", async ({
  page,
}) => {
  await noTiles(page.context());
  await page.goto("/dev/app/shipments/new");
  await page.getByLabel("To town").fill("Mekelle");
  await page.getByRole("button", { name: "Put a pin on the drop-off" }).click();
  await page.locator(".map canvas").click({ position: { x: 100, y: 120 } });
  const remove = page.getByRole("button", { name: "Remove the pin" });
  await expect(remove).toBeVisible();
  const lat = page.locator("input[name=destination_lat]");
  await expect(lat).toHaveValue(/^13\.\d+$/);
  await page.getByLabel("To town").fill("Nazret");
  await expect(remove).toHaveCount(0);
  await expect(lat).toHaveValue("");
  await page.getByLabel("To town").fill("Mekelle");
  await expect(lat).toHaveValue(/^13\.\d+$/);
  await remove.click();
  await expect(lat).toHaveValue("");
});

test("a trip's map says where the phone had no signal, and where the truck is", async ({
  page,
}) => {
  await noTiles(page.context());
  await page.goto("/dev/app/shipments/4F2K");
  const map = page.locator(".map-trip");
  await expect(map.getByText("1 h 35 min without signal")).toBeVisible();
  for (const name of ["The pickup", "The drop-off", "Abel Tadesse"])
    await expect(map.getByRole("img", { name })).toBeVisible();
});

test("cancelling a shipment asks why, and gives the keyboard back", async ({ page }) => {
  await noTiles(page.context());
  await page.goto("/dev/app/shipments/4F2K");
  const more = page.getByRole("button", { name: /^More for ET-/ });
  await more.click();
  await page.getByRole("menuitem", { name: "Cancel the shipment" }).click();
  const dialog = page.getByRole("dialog", { name: /^Cancel ET-/ });
  await dialog.getByRole("button", { name: "Cancel the shipment" }).click();
  // A reason is needed.
  await expect(dialog.getByLabel("Why")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(more).toBeFocused();
});

test("a note for the office can't be taken for a message to the driver", async ({
  page,
}) => {
  await page.goto("/dev/app/shipments/4F2K?tab=activity");
  await page.getByRole("button", { name: "Call the office as soon as you can." }).click();
  await expect(page.getByLabel("Your message")).toHaveValue(
    "Call the office as soon as you can.",
  );
  await page.getByLabel("A note for the office").check();
  await expect(page.getByLabel("Your note")).toBeVisible();
  await expect(page.getByLabel("By SMS in any case")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Save the note" })).toBeVisible();
});

test("a waybill prints on one sheet, dark on white", async ({ page, isMobile }) => {
  test.skip(isMobile, "paper is as wide whatever prints it");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/dev/app/shipments/4F2K/waybill");
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  await expect(page.getByRole("article")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeHidden();
  await expect(page.getByRole("banner").first()).toBeHidden();
  const ink = await page
    .getByRole("article")
    .evaluate((sheet) => getComputedStyle(sheet).color);
  expect(
    Math.max(
      ...ink
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number),
    ),
  ).toBeLessThan(80);
  const pdf = (await page.pdf({ format: "A4" })).toString("latin1");
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
});

test("a truck chosen on the map says what it carries, and gives the keyboard back", async ({
  page,
}) => {
  await noTiles(page.context());
  await page.goto("/dev/app?show=map");
  const truck = page.getByRole("button", { name: /^Samuel Worku: .*with a problem$/ });
  await truck.focus();
  await page.keyboard.press("Enter");
  const card = page.getByRole("region", { name: "Samuel Worku" });
  await expect(card.getByText("Issue")).toBeVisible();
  await card.getByRole("button", { name: "Close Samuel Worku" }).press("Enter");
  await expect(card).toHaveCount(0);
  await expect(truck).toBeFocused();

  await page.getByLabel("Which loads").selectOption("trouble");
  await expect(page.getByText("2 drivers and 2 loads")).toBeVisible();
  await expect(page.locator(".map-driver[aria-pressed]")).toHaveCount(2);
});

test("roads that don't fit are a button away", async ({ page }) => {
  await page.goto("/dev/app");
  const lanes = page.locator(".lane");
  await expect(lanes).toHaveCount(6);
  await page.getByRole("button", { name: "Show 1 more road" }).click();
  await expect(lanes).toHaveCount(7);
});

test("a message keeps nobody from what is beneath it", async ({ page }) => {
  await page.goto("/dev/frame/messages");
  const message = page.locator(".toast", { hasText: "Driver assigned" });
  await expect(message).toBeVisible();
  const { around, room, taken } = await message.evaluate((toast) => {
    const list = toast.closest(".toasts")!;
    const box = list.getBoundingClientRect();
    const main = document.querySelector("main")!;
    window.scrollTo(0, document.documentElement.scrollHeight);
    const beneath = parseFloat(getComputedStyle(main).paddingBottom);
    return {
      // Its edge, where there is no message.
      around: list.contains(document.elementFromPoint(box.left + 4, box.top + 4)),
      room: main.getBoundingClientRect().bottom - beneath,
      taken:
        box.bottom -
        parseFloat(getComputedStyle(list).paddingBottom) -
        toast.getBoundingClientRect().height,
    };
  });
  expect(around, "the space around it takes the click").toBe(false);
  expect(room, "the end of the page scrolls clear of it").toBeLessThanOrEqual(taken);
});

test("what was just done takes the place of what was done before", async ({ page }) => {
  await page.goto("/dev/frame/messages");
  const messages = page.locator(".toast");
  await expect(messages).toHaveCount(3);
  await page.getByRole("button", { name: "Say them again" }).click();
  await expect(messages.filter({ hasText: "Driver needs help" })).toHaveCount(2);
  await expect(messages.filter({ hasText: "Driver assigned" })).toHaveCount(1);
});
