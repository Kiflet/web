import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const accessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
};

export const heading = (page: Page) => page.getByRole("heading", { level: 1 });
