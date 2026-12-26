import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { DriversPhone, textTo } from "./world";

const accessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
};
const heading = (page: Page) => page.getByRole("heading", { level: 1 });

test("a customer finds their loads by phone, and follows one", async ({ page }) => {
  await page.goto("/track");
  await page.getByRole("link", { name: /Lost the number/ }).click();
  await page.getByLabel("Mobile number").fill("12");
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByLabel("Mobile number")).toHaveAccessibleDescription(
    /Enter an Ethiopian mobile number/,
  );
  await expect(page.getByLabel("Mobile number")).toHaveValue("12");

  await page.getByLabel("Mobile number").fill("+251 918 665 544");
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByText("If 0918665544 has shipments with us")).toBeVisible();
  const code = await textTo("0918665544", /\b(\d{6})\b/);
  await page.getByLabel("Code").fill(code === "000000" ? "111111" : "000000");
  await page.getByRole("button", { name: "Show my shipments" }).click();
  await expect(page.getByLabel("Code")).toHaveAccessibleDescription(
    /wrong or has expired/,
  );
  await accessible(page);
  await page.getByLabel("Code").fill(code);
  await page.getByRole("button", { name: "Show my shipments" }).click();

  await expect(heading(page)).toHaveText("Your shipments");
  await accessible(page);
  await page.reload();
  await page
    .getByRole("listitem")
    .filter({ hasText: "In transit" })
    .getByRole("link")
    .first()
    .click();

  await expect(heading(page)).toHaveText(/^On the way to /);
  await expect(page.getByRole("link", { name: "Call Abay Freight PLC" })).toHaveAttribute(
    "href",
    /^tel:0/,
  );
  await expect(page.getByText(/^Last seen .+ ago$/)).toBeVisible();
  await page.getByText("Show the map").click();
  await expect(page.getByRole("img", { name: /sketch of the route/ })).toBeVisible();
  await page.getByText("Updates").click();
  await expect(page.getByText("Driver assigned")).toBeVisible();
  await accessible(page);
});

test("someone without a code is asked for their phone", async ({ page }) => {
  await page.goto("/track/mine");
  await expect(page).toHaveURL(/\/track\/phone/);
  await expect(page.getByText("Ask for a new code")).toBeVisible();
});

test("a number nobody knows can be corrected", async ({ page }) => {
  const [load] = await (await DriversPhone.of("0912345601")).loads("in_transit");
  await page.goto("/track");
  await page.getByLabel("Tracking number").fill(" et-nope 1 ");
  await page.getByRole("button", { name: "Track" }).click();
  const field = page.getByLabel("Tracking number");
  await expect(field).toHaveValue("ET-NOPE1");
  await expect(field).toHaveAccessibleDescription(/couldn't find that tracking number/);
  await expect(page).toHaveTitle(/^Track a shipment/);

  await field.fill(load!.tracking_number.toLowerCase());
  await page.getByRole("button", { name: "Track" }).click();
  await expect(page).toHaveURL(`/track/${load!.tracking_number}`);
  await expect(heading(page)).toHaveText(`On the way to ${load!.destination_city}`);
});

test("a link that is no longer good says so", async ({ page }) => {
  await page.goto("/c/not-a-link");
  await expect(heading(page)).toHaveText("This link has expired or is not valid");
});

test.describe("a phone in Amharic", () => {
  test.use({ locale: "am-ET" });

  test("reads the company's language, until another is chosen", async ({ page }) => {
    const [load] = await (await DriversPhone.of("0912345601")).loads("in_transit");
    await page.goto("/track");
    await expect(page.locator("html")).toHaveAttribute("lang", "am");

    await page.goto(`/track/${load!.tracking_number}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.getByRole("link", { name: "አማርኛ" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "am");
    await expect(page.getByText("ተመዝግቧል").first()).toBeVisible();
    await page.goto(`/track/${load!.tracking_number}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "am");
  });
});

// Has a driver deliver a load, and gives the address the receiver is texted.
async function delivered(driver: string, receiver: string) {
  const phone = await DriversPhone.of(driver);
  const [load] = await phone.loads("arrived", "in_transit");
  await phone.deliver(load!.id, receiver);
  return textTo(load!.consignee_phone || load!.customer_phone, /(\/c\/[\w-]+)/);
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("a receiver sees the proof and confirms the delivery", async ({ page }) => {
    await page.goto(await delivered("0912345604", "Girma Wolde"));
    await expect(heading(page)).toHaveText("Your delivery");
    await expect(page.getByText("Girma Wolde")).toBeVisible();
    for (const picture of ["Signature", "Delivery photo 1"]) {
      const image = page.getByRole("figure", { name: picture }).locator("img");
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }

    await page.getByRole("button", { name: /good order/ }).click();
    await expect(page.getByText(/You confirmed receipt/)).toBeVisible();
    await expect(page.getByRole("button", { name: /good order/ })).toHaveCount(0);

    await page.getByRole("link", { name: "See the full tracking page" }).click();
    await expect(page.getByText("Receipt confirmed", { exact: true })).toBeVisible();
  });

  test("a wrong number or link still gets an answer", async ({ page }) => {
    await page.goto("/track/ET-NOPE");
    const field = page.getByLabel("Tracking number");
    await expect(field).toHaveValue("ET-NOPE");
    await expect(field).toHaveAccessibleDescription(/couldn't find that tracking number/);
    await page.goto("/c/not-a-link");
    await expect(heading(page)).toHaveText("This link has expired or is not valid");
  });

  test("a receiver finds their loads", async ({ page }) => {
    await page.goto("/track/phone");
    await page.getByLabel("Mobile number").fill("0915667788");
    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByLabel("Code").fill(await textTo("0915667788", /\b(\d{6})\b/));
    await page.getByRole("button", { name: "Show my shipments" }).click();
    await expect(heading(page)).toHaveText("Your shipments");
  });
});

test("a receiver says what is wrong", async ({ page }) => {
  await page.goto(await delivered("0912345602", "Hana Tesfaye"));
  await page.getByText("There is a problem").click();
  await page.getByLabel("What's wrong?").fill("3 bags missing");
  await page.getByRole("button", { name: "Report the problem" }).click();
  await expect(page.getByText(/has been told about the problem/)).toBeVisible();
  await expect(page.getByText("“3 bags missing”")).toBeVisible();
  await accessible(page);
});
