"use client";

import type { Schema } from "@kiflet/api";
import { Check } from "lucide-react";
import { useId, useState } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Act } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import { cx } from "@/lib/cx";
import { count, money } from "@/lib/format/numbers";
import { day } from "@/lib/format/time";
import type { BillingActions } from "./billing-page";

type Billing = Schema<"Billing">;
type Offer = Schema<"PlanOffer">;

const CYCLES = [
  ["monthly", "Monthly"],
  ["annual", "Yearly"],
] as const;
type Cycle = (typeof CYCLES)[number][0];

// What the button that chooses a plan says.
function verb({ label, change }: Offer, from: string) {
  switch (change) {
    case "upgrade":
      return `Upgrade to ${label}`;
    case "downgrade":
      return `Move to ${label}${from}`;
    case "switch":
      return `Switch to ${label}`;
    default:
      return `Choose ${label}`;
  }
}

function PlanCard({
  offer,
  cycle,
  billing: { plan, vat_percent },
  choose,
  timeZone,
  base,
}: {
  offer: Offer;
  cycle: Cycle;
  billing: Billing;
  choose: BillingActions["choose"];
  timeZone: string;
  base: string;
}) {
  const { code, label, monthly_santim, annual_santim, current, next, blocked } = offer;
  const price = cycle === "annual" ? annual_santim : monthly_santim;
  const title = useId();
  const from = plan.period_end
    ? ` on ${day(new Date(plan.period_end), { language: "en", timeZone })}`
    : "";
  const mine = current && (!plan.cycle || plan.cycle.code === cycle);
  return (
    <article
      aria-labelledby={title}
      className={cx(
        "flex flex-col gap-3 rounded-panel border-2 p-5",
        current ? "border-green" : "border-rule",
      )}
    >
      <div>
        <h3 id={title} className="text-[1.0625rem]">
          {label}
        </h3>
        {(current || next) && (
          <p className="text-sm text-mute">
            {current ? "Your plan" : `Yours from${from.replace(" on", "")}`}
          </p>
        )}
      </div>
      {price === null ? (
        <p>
          <span className="font-head text-[1.5rem] font-semibold">Priced for you</span>
          <br />
          <span className="text-mute">For large fleets, with terms we agree on.</span>
        </p>
      ) : (
        <p>
          <span className="font-head text-[1.5rem] font-semibold">{money(price)}</span>
          <br />
          <span className="text-mute">
            {cycle === "annual" ? "a year" : "a month"}, plus {vat_percent}% VAT
          </span>
        </p>
      )}
      <ul className="flex flex-col gap-1.5">
        {[
          `Up to ${count(offer.drivers)} drivers`,
          `${count(offer.texts)} texts a month`,
          "Any number of shipments and office staff",
        ].map((what) => (
          <li key={what} className="flex items-start gap-2">
            <Check aria-hidden className="mt-0.5 size-4.5 shrink-0 text-green" />
            {what}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-2 pt-1">
        {price === null ? (
          <div>
            <ButtonLink
              href={`${base}/help/new?${new URLSearchParams({ subject: `${label} plan` })}`}
            >
              Ask for an offer
            </ButtonLink>
          </div>
        ) : blocked ? (
          // Said in place of a button that couldn't be pressed.
          <p className="text-mute">{blocked}</p>
        ) : mine || (next && !current) ? null : (
          <Act
            action={choose.bind(null, code, cycle)}
            doing="One moment…"
            look={
              offer.change === "subscribe" || offer.change === "upgrade"
                ? "primary"
                : undefined
            }
          >
            {current
              ? `Pay ${cycle === "annual" ? "yearly" : "monthly"} from${from.replace(" on", "")}`
              : verb(offer, from)}
          </Act>
        )}
      </div>
    </article>
  );
}

// What the company can move to, by month or by year.
export function Plans({
  billing,
  choose,
  timeZone,
  base,
}: {
  billing: Billing;
  choose: BillingActions["choose"];
  timeZone: string;
  base: string;
}) {
  const { plan, plans, extra_text_santim } = billing;
  const [cycle, show] = useState<Cycle>(
    plan.cycle?.code === "annual" ? "annual" : "monthly",
  );
  const title = useId();
  return (
    <Panel
      title={plan.cycle ? "Change your plan" : "Choose a plan"}
      actions={
        <div role="group" aria-labelledby={title} className="segmented">
          <span id={title} hidden>
            Prices
          </span>
          {CYCLES.map(([each, words]) => (
            <button
              key={each}
              type="button"
              aria-pressed={cycle === each}
              onClick={() => show(each)}
            >
              {words}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(230px,100%),1fr))] gap-4">
        {plans.map((offer) => (
          <PlanCard
            key={offer.code}
            offer={offer}
            cycle={cycle}
            billing={billing}
            choose={choose}
            timeZone={timeZone}
            base={base}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2 text-mute">
        <p>
          {plan.cycle
            ? "A larger plan starts once you pay the difference for the rest of this period. A smaller one, or paying by the month or by the year, starts with your next period."
            : "You pay for a period in advance. If you pay before the trial ends, the plan starts when it does."}
        </p>
        <p>
          Texts are counted by the SMS: a long one, or one in Amharic, can be two or more.
          On a plan none is held back; each beyond the plan’s costs{" "}
          {money(extra_text_santim)} plus VAT, on the next month’s invoice.
        </p>
      </div>
    </Panel>
  );
}
