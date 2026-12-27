import { expect, test } from "vitest";

import { isHere } from "./here";

test.each([
  ["/", true],
  ["/?lang=am", true],
  ["/app", true],
  ["/app/billing/invoices/7", true],
  ["/app/platform/support/7", true],
  ["/platform", true],
  ["/dev/landing", true],
  // The Go app's: the live socket of its pages, the driver's app, and the pages that
  // play a payment provider.
  ["/app/live", false],
  ["/driver/", false],
  ["/dev/payments/PAY-1", false],
  ["/dev/cbebirr?ref=7", false],
])("%s is here: %s", (address, here) => {
  expect(isHere(address)).toBe(here);
});
