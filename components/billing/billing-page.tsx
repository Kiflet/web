"use client";

import type { Schema } from "@kiflet/api";

import type { PersonAction } from "@/components/people/ask-first";
import { Figures } from "@/components/ui/figures";
import { Meter } from "@/components/ui/meter";
import { Columns, Facts, PageHead, Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import type { FormAction } from "@/lib/form";
import { count, money } from "@/lib/format/numbers";
import { InvoiceTable, ToPay } from "./invoices";
import { Plans } from "./plans";
import { StandingPanel } from "./standing";

export interface BillingActions {
  choose: (
    plan: string,
    cycle: string,
    ...args: Parameters<FormAction>
  ) => ReturnType<FormAction>;
  stop: PersonAction;
  resume: FormAction;
}

// The company's plan, what it uses of it, and what it pays.
export function BillingPage({
  billing,
  actions,
  now,
  timeZone,
  base,
}: {
  billing: Schema<"Billing">;
  actions: BillingActions;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const { this_month, drivers, texts, to_pay, invoices, billed_to, bank_details } =
    billing;
  const providers = billing.ways_to_pay.map(({ label }) => label);
  return (
    <>
      <PageHead title="Billing" />
      <Columns
        side={
          <>
            <Panel title="What you use">
              <div className="flex flex-col gap-5">
                <Meter label="Active drivers" {...drivers} />
                <Meter
                  label="Texts this month"
                  {...texts}
                  hint={
                    billing.plan.cycle
                      ? `More can be sent, for ${money(billing.extra_text_santim)} each plus VAT.`
                      : "In the free trial, texts stop there."
                  }
                />
              </div>
            </Panel>
            <Panel title="How to pay">
              <div className="flex flex-col gap-3">
                {providers.length > 0 && (
                  <p>
                    With <strong>{providers.join(" or ")}</strong>, from the invoice. You
                    approve it on your phone.
                  </p>
                )}
                {bank_details && (
                  <p className="wrap-anywhere">
                    By <strong>bank transfer</strong> to {bank_details}, with the
                    invoice’s number.
                  </p>
                )}
              </div>
            </Panel>
            <Panel
              title="On the invoice"
              actions={<To href={`${base}/settings`}>Change it</To>}
            >
              <Facts
                facts={[
                  ["Company", billed_to.name],
                  ["TIN", billed_to.tin ?? "Not given"],
                  ["Email", billed_to.email ?? "Not given"],
                ]}
              />
            </Panel>
          </>
        }
      >
        <StandingPanel
          billing={billing}
          actions={actions}
          now={now}
          timeZone={timeZone}
        />
        {to_pay.length > 0 && (
          <Panel title="To pay" flush>
            <ToPay invoices={to_pay} timeZone={timeZone} base={base} />
          </Panel>
        )}
        <Figures
          figures={[
            { value: count(this_month.booked), label: "Booked this month" },
            { value: count(this_month.delivered), label: "Delivered this month" },
            { value: count(this_month.vehicles), label: "Vehicles" },
            { value: count(this_month.staff), label: "Office staff" },
          ]}
        />
        <Plans
          billing={billing}
          choose={actions.choose}
          timeZone={timeZone}
          base={base}
        />
        <Panel title="Invoices" flush>
          {invoices.length === 0 ? (
            <p className="px-5.5 pb-5 text-mute">No invoices yet.</p>
          ) : (
            <InvoiceTable invoices={invoices} timeZone={timeZone} base={base} />
          )}
        </Panel>
      </Columns>
    </>
  );
}
