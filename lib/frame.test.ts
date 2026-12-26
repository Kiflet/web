import type { Schema } from "@kiflet/api";
import { expect, it } from "vitest";

import { me, now, standing } from "@/app/dev/samples";
import { frame } from "./frame";

const names = (pages: { name: string }[]) => pages.map(({ name }) => name).join(" ");
const dispatcher = me().navigation.filter(({ section }) => section !== "company");
const inDays = (days: number) =>
  new Date(now.getTime() + days * 86_400_000).toISOString();

it("gives an admin every page, with the company's behind one button", () => {
  const { bar, company, help, tabs, more, home, find, book } = frame(me(), now);
  expect(names(bar)).toBe("overview shipments drivers vehicles alerts reports");
  expect(names(company)).toBe("team billing settings");
  expect(help?.href).toBe("/app/help");
  expect(names(tabs)).toBe("overview shipments alerts drivers");
  expect(names(more)).toBe("vehicles reports team billing settings help");
  expect(bar.find(({ name }) => name === "alerts")?.count).toBe(3);
  expect({ home, find, book }).toEqual({
    home: "/app",
    find: "/app/shipments",
    book: "/app/shipments/new",
  });
});

it("gives a dispatcher no company pages, and nobody a page the API leaves out", () => {
  expect(frame(me({ navigation: dispatcher }), now).company).toEqual([]);
  const odd = [{ section: "dispatch", pages: ["overview", "teleport"] }];
  expect(names(frame(me({ navigation: odd }), now).bar)).toBe("overview");
  expect(frame(me({ actions: [] }), now).book).toBeUndefined();
});

it("gives the operator their own pages, all within a tap", () => {
  const { bar, tabs, more, home, find } = frame(
    me({
      company: null,
      standing: null,
      actions: [],
      counts: { alerts: 0, support: 2 },
      navigation: [
        {
          section: "operator",
          pages: ["companies", "billing", "support", "audit", "health"],
        },
      ],
    }),
    now,
  );
  expect(bar.map(({ href }) => href)).toEqual([
    "/app/platform",
    "/app/platform/billing",
    "/app/platform/support",
    "/app/platform/audit",
    "/app/platform/health",
  ]);
  expect(tabs[2]).toMatchObject({ label: "Support", count: 2 });
  expect({ home, more, find }).toEqual({
    home: "/app/platform",
    more: [],
    find: undefined,
  });
});

it("holds someone with a password they were given", () => {
  const held = frame(
    me({
      must_change_password: true,
      navigation: [],
      actions: [],
      standing: standing({ state: "trial_ended", action: "choose_plan" }),
    }),
    now,
  );
  expect(held).toMatchObject({ held: true, bar: [], tabs: [], more: [], notices: [] });
});

const invoice = { number: "INV-7", due_at: inDays(-3) };
const told = (of: Partial<Schema<"Standing">>, action: string | null = null) =>
  frame(me({ standing: standing({ ...of, action }) }), now).notices[0];

it("says where the company is with paying, and offers the way to put it right", () => {
  expect(told({ state: "active" })).toBeUndefined();
  expect(told({ state: "trialing", days_left: 6 }, "choose_plan")).toBeUndefined();
  expect(
    told({ state: "trialing", days_left: 1, trial_ends_at: inDays(1) }, "choose_plan"),
  ).toMatchObject({
    tone: "late",
    words:
      "Your free trial ends tomorrow 14:20. Choose a plan to keep booking shipments after that.",
    link: { label: "Choose a plan", href: "/app/billing" },
  });
  expect(told({ state: "past_due", invoice, read_only_at: inDays(4) })).toMatchObject({
    tone: "late",
    link: undefined,
    words:
      "Invoice INV-7 is overdue. If it isn’t paid by Mon 28 Dec 14:20, the account becomes read-only. Ask an administrator to pay it.",
  });
  expect(told({ state: "read_only", invoice }, "pay")).toMatchObject({
    tone: "bad",
    strong: "Invoice INV-7 is unpaid, so the account is read-only.",
    link: { label: "Pay it" },
  });
  expect(told({ state: "trial_ended" })?.words).toMatch(
    /an administrator chooses a plan\.$/,
  );
  expect(told({ state: "ended", ends_at: inDays(-1) }, "choose_plan")?.strong).toMatch(
    /ended yesterday 14:20/,
  );
  // Only for those who pay, on the overview.
  expect(told({ state: "due", invoice })).toBeUndefined();
  expect(told({ state: "due", invoice }, "pay")).toMatchObject({
    only: "overview",
    words: "Invoice INV-7 is due on 21 Dec 2026.",
  });
  expect(told({ state: "something_new" }, "pay")).toBeUndefined();
});

it("says what is most urgent first", () => {
  const { notices } = frame(
    me({
      person: { ...me().person, email_confirmed: false },
      simulated: ["sms", "email"],
      standing: standing({ state: "trial_ended", action: "choose_plan" }),
    }),
    now,
  );
  expect(names(notices)).toBe("standing email simulated");
  expect(notices[2]?.words).toMatch(
    /^Only simulated on this server: text messages, email\./,
  );
  expect(
    frame(me({ person: { ...me().person, email: "", email_confirmed: false } }), now)
      .notices,
  ).toEqual([]);
});
