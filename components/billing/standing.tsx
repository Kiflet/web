import type { Schema } from "@kiflet/api";
import { TriangleAlert } from "lucide-react";

import { AskButton } from "@/components/people/ask-button";
import { Act } from "@/components/ui/form";
import { Note } from "@/components/ui/note";
import { Facts, Panel } from "@/components/ui/panel";
import { count, money } from "@/lib/format/numbers";
import { day, dayAndTime } from "@/lib/format/time";
import type { BillingActions } from "./billing-page";

type Billing = Schema<"Billing">;

const CARRY_ON =
  "Shipments on the road carry on and nothing is deleted, but booking, assigning and adding people or vehicles wait";

// What the plan is and until when, or what has to be done to have one.
function about(
  { standing, plan, to_pay }: Billing,
  when: (at: string | null) => string,
): { title: string; words?: string; bad?: string; late?: string } {
  const { state, invoice, ends_at, trial_ends_at, read_only_at, days_left } = standing;
  switch (state) {
    case "trialing":
      return {
        title: `Free trial, ${days_left} ${days_left === 1 ? "day" : "days"} left`,
        words: `It ends ${when(trial_ends_at)}, and everything works until then. To book shipments after that, ${to_pay.length > 0 ? "pay the invoice that waits for you" : "choose a plan"}.`,
      };
    case "trial_ended":
      return {
        title: "Your free trial has ended",
        bad: `It ended ${when(trial_ends_at)}. ${CARRY_ON} until you choose a plan.`,
      };
    case "ended":
      return {
        title: `Your ${plan.label} plan has ended`,
        bad: `It ended ${when(ends_at)}, since it wasn’t renewed. ${CARRY_ON} until you choose a plan.`,
      };
    case "read_only":
      return {
        title: `${plan.label} plan`,
        bad: `Invoice ${invoice?.number} is unpaid. ${CARRY_ON} until it is paid.`,
      };
    case "past_due":
      return {
        title: `${plan.label} plan`,
        late: `Invoice ${invoice?.number} is late. If it isn’t paid by ${when(read_only_at)}, nothing can be booked until it is.`,
      };
    default:
      return { title: `${plan.label} plan` };
  }
}

export function StandingPanel({
  billing,
  actions,
  now,
  timeZone,
}: {
  billing: Billing;
  actions: Pick<BillingActions, "choose" | "stop" | "resume">;
  now: Date;
  timeZone: string;
}) {
  const { plan, next_period, to_pay, vat_percent, renews } = billing;
  const words = { language: "en", timeZone } as const;
  const on = (at: string) => day(new Date(at), words);
  const when = (at: string | null) =>
    at ? dayAndTime(new Date(at), now, words) : "soon";
  const { title, words: said, bad, late } = about(billing, when);
  const { cycle, price_santim, period_start, period_end } = plan;
  const running = cycle && price_santim !== null && period_start && period_end;
  const ended = billing.standing.state === "ended";
  const later = period_start !== null && new Date(period_start) > now;
  const yearly = cycle?.code === "annual";
  const renewal = to_pay.find(({ kind }) => kind.code === "renewal");
  return (
    <Panel
      title={title}
      actions={
        running && billing.actions.includes("stop_renewal") ? (
          <AskButton
            look="quiet"
            name={plan.label}
            question={{
              title: "Stop renewing the plan?",
              about: renewal
                ? `Invoice ${renewal.number}, for the period that has started, is cancelled, and the plan ends now. ${CARRY_ON} until you choose a plan again.`
                : `It runs until ${on(period_end)}, and no invoice comes for after that. From then on nothing can be booked until you choose a plan again. Shipments on the road carry on, and nothing is deleted.`,
              verb: "Stop renewing",
              doing: "Saving…",
              danger: true,
              action: actions.stop,
            }}
          >
            Stop renewing
          </AskButton>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        {said && <p>{said}</p>}
        {(bad || late) && (
          <Note icon={TriangleAlert} tone={bad ? "bad" : "late"}>
            {bad ?? late}
          </Note>
        )}
        {running && !ended && (
          <>
            <p>
              <span className="font-head text-[1.75rem] font-semibold">
                {money(price_santim)}
              </span>{" "}
              {yearly ? "a year" : "a month"}, plus {vat_percent}% VAT
            </p>
            <Facts
              facts={[
                later && ["Starts", `${on(period_start)}, when the trial ends`],
                [
                  later ? "First period" : "This period",
                  `${on(period_start)} to ${on(period_end)}, then it ${renews ? `renews for a ${yearly ? "year" : "month"}` : "ends"}`,
                ],
                [
                  "Includes",
                  `Up to ${count(plan.drivers)} drivers and ${count(plan.texts)} texts a month`,
                ],
              ]}
            />
            {next_period && (
              <div className="flex flex-wrap items-center gap-3">
                <p>
                  From <strong>{on(next_period.from)}</strong>:{" "}
                  {[
                    next_period.plan && `the ${next_period.plan.label} plan`,
                    next_period.cycle &&
                      `paid by the ${next_period.cycle.code === "annual" ? "year" : "month"}`,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  .
                </p>
                <Act
                  action={actions.choose.bind(null, plan.code, cycle.code)}
                  doing="Saving…"
                >
                  Keep it as it is
                </Act>
              </div>
            )}
            {billing.actions.includes("resume_renewal") && (
              <div className="flex flex-wrap items-center gap-3">
                <p>
                  From <strong>{on(period_end)}</strong> nothing can be booked until you
                  choose a plan again.
                </p>
                <Act action={actions.resume} doing="Saving…">
                  Renew it after all
                </Act>
              </div>
            )}
          </>
        )}
      </div>
    </Panel>
  );
}
