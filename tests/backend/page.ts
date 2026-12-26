import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const accessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
};

export const button = (page: Page, name: string) => page.getByRole("button", { name });

export async function signIn(page: Page, identifier: string, password: string) {
  await page.getByLabel("Mobile number or email").fill(identifier);
  await page.getByLabel("Password").fill(password);
  await button(page, "Sign in").click();
}

export const session = async (page: Page) =>
  (await page.context().cookies()).find(({ name }) => name === "session");

// What a message says. A screen reader's copy of it starts with "Message".
export const said = (page: Page, words: string) => page.getByText(words, { exact: true });

export const heading = (page: Page) => page.getByRole("heading", { level: 1 });
