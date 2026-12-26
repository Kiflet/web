import type { Schema } from "@kiflet/api";

import type { Frame, Notice, Page } from "@/components/shell/frame";
import { day, dayAndTime } from "@/lib/format/time";

type Me = Schema<"Me">;

// The dashboard's pages, by the names the API calls them.
const PAGES: Record<string, Page> = {
  overview: { name: "overview", label: "Overview", href: "/app" },
  shipments: { name: "shipments", label: "Shipments", href: "/app/shipments" },
  drivers: { name: "drivers", label: "Drivers", href: "/app/drivers" },
  vehicles: { name: "vehicles", label: "Vehicles", href: "/app/vehicles" },
  alerts: { name: "alerts", label: "Alerts", href: "/app/alerts" },
  reports: { name: "reports", label: "Reports", href: "/app/reports" },
  team: { name: "team", label: "Team", href: "/app/team" },
  billing: { name: "billing", label: "Billing", href: "/app/billing" },
  settings: { name: "settings", label: "Settings", href: "/app/settings" },
  help: { name: "help", label: "Help", href: "/app/help" },
};
// The operator's are the Go app's addresses until they move to /platform.
const OPERATOR: Record<string, Page> = {
  companies: { name: "companies", label: "Companies", href: "/app/platform" },
  billing: { name: "billing", label: "Billing", href: "/app/platform/billing" },
  support: { name: "support", label: "Support", href: "/app/platform/support" },
  audit: { name: "audit", label: "Audit log", href: "/app/platform/audit" },
  health: {
    name: "health",
    label: "System health",
    short: "Health",
    href: "/app/platform/health",
  },
};

// On a phone, what is one tap away. The rest is behind More.
const TABS = ["overview", "shipments", "alerts", "drivers"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

// What the frame of the dashboard shows this person.
export function frame(me: Me, now: Date): Frame {
  const section = (wanted: string) =>
    me.navigation
      .filter(({ section }) => section === wanted)
      .flatMap(({ pages }) => pages)
      // A page this build doesn't know has no address here.
      .flatMap((name) => (wanted === "operator" ? OPERATOR : PAGES)[name] ?? [])
      .map((page) => {
        const { alerts, support } = me.counts;
        const count = { alerts, support }[page.name];
        return count ? { ...page, count } : page;
      });

  const bar = [...section("dispatch"), ...section("operator")];
  const company = section("company");
  const help = section("help");
  const all = [...bar, ...company, ...help];
  const tabs = all.length > 5 ? all.filter(({ name }) => TABS.includes(name)) : all;
  const order = ({ name }: Page) => TABS.indexOf(name);
  return {
    person: {
      name: me.person.name,
      initials: initials(me.person.name),
      role: me.role.label,
      company: me.company?.name,
    },
    home: me.company ? "/app" : "/app/platform",
    bar,
    company,
    help: help[0],
    tabs: all.length > 5 ? tabs.toSorted((a, b) => order(a) - order(b)) : tabs,
    more: all.filter((page) => !tabs.includes(page)),
    // Someone who must choose a password can do nothing else.
    held: me.must_change_password,
    find: section("dispatch").some(({ name }) => name === "shipments")
      ? "/app/shipments"
      : undefined,
    book: me.actions.includes("book_shipment") ? "/app/shipments/new" : undefined,
    notices: me.must_change_password ? [] : notices(me, now),
  };
}

const BILLING = "/app/billing";
const CARRY_ON =
  "Shipments on the road carry on and nothing is deleted, but booking and adding drivers wait until";

// Where the company is with paying, for the standings that ask something of it.
function standing({ standing, time_zone }: Me, now: Date): Notice | undefined {
  if (!standing) return;
  const { state, action, days_left, trial_ends_at, ends_at, invoice, read_only_at } =
    standing;
  const reader = { language: "en", timeZone: time_zone } as const;
  const when = (at?: string | null) =>
    at ? dayAndTime(new Date(at), now, reader) : "soon";
  // Only someone who can put it right is offered the way to.
  const plan = action ? { label: "Choose a plan", href: BILLING } : undefined;
  const pay = action ? { label: "Pay it", href: BILLING } : undefined;
  const someone = (does: string) => (action ? "" : ` Ask an administrator to ${does}.`);
  const notice = (
    tone: Notice["tone"],
    words: string,
    link?: Notice["link"],
    strong?: string,
  ) => ({ name: "standing", tone, words, link, strong }) as const;

  switch (state) {
    case "trialing":
      if (!days_left || days_left > 5) return;
      return notice(
        "late",
        `Your free trial ends ${when(trial_ends_at)}.${action ? " Choose a plan to keep booking shipments after that." : someone("choose a plan to keep booking shipments after that")}`,
        plan,
      );
    case "trial_ended":
      return notice(
        "bad",
        `${CARRY_ON} ${action ? "you choose a plan" : "an administrator chooses a plan"}.`,
        plan,
        "Your free trial has ended, so the account is read-only.",
      );
    case "due":
      if (!action || !invoice) return;
      return {
        ...notice(
          "info",
          `Invoice ${invoice.number} is due on ${day(new Date(invoice.due_at), reader)}.`,
          pay,
        ),
        only: "overview",
      };
    case "past_due":
      return notice(
        "late",
        `Invoice ${invoice?.number} is overdue. If it isn’t paid by ${when(read_only_at)}, the account becomes read-only.${someone("pay it")}`,
        pay,
      );
    case "read_only":
      return notice(
        "bad",
        `${CARRY_ON} it is paid.${someone("pay it")}`,
        pay,
        `Invoice ${invoice?.number} is unpaid, so the account is read-only.`,
      );
    case "ended":
      return notice(
        "bad",
        `${CARRY_ON} ${action ? "you choose a plan" : "an administrator chooses a plan"}.`,
        plan,
        `Your company’s plan ended ${when(ends_at)} and wasn’t renewed, so the account is read-only.`,
      );
  }
}

const SIMULATED: Record<string, string> = {
  sms: "text messages",
  email: "email",
  payments: "payments",
};

// What everyone has to know before anything else, the most urgent first.
function notices(me: Me, now: Date): Notice[] {
  const { email, email_confirmed } = me.person;
  const simulated = me.simulated.map((what) => SIMULATED[what] ?? what);
  return [
    standing(me, now),
    email && !email_confirmed
      ? ({
          name: "email",
          tone: "info",
          words: `Please confirm your email address: open the link we sent to ${email}.`,
        } as const)
      : undefined,
    simulated.length > 0
      ? ({
          name: "simulated",
          tone: "info",
          only: "overview",
          words: `Only simulated on this server: ${simulated.join(", ")}. Nothing reaches real phones, inboxes or accounts.`,
        } as const)
      : undefined,
  ].filter((notice) => notice !== undefined);
}
