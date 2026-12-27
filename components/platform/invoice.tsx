"use client";

import type { Schema } from "@kiflet/api";

import { Payments, Sheet } from "@/components/billing/invoice";
import { AskButton } from "@/components/people/ask-button";
import type { PersonAction } from "@/components/people/ask-first";
import { TextField } from "@/components/ui/field";
import { Back, Columns, PageHead, Panel } from "@/components/ui/panel";
import { Print } from "@/components/ui/print";
import { money } from "@/lib/format/numbers";
import { CompanyLink } from "./billing";

// A company's invoice, with what Kiflet can do about it.
export function PlatformInvoicePage({
  invoice: { company, invoice, actions },
  paid,
  cancel,
  once,
  now,
  timeZone,
  base,
}: {
  invoice: Schema<"PlatformInvoice">;
  paid: PersonAction;
  cancel: PersonAction;
  once: string;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const { number, total_santim, payments } = invoice;
  return (
    <>
      <div className="print:hidden">
        <PageHead
          back={<Back href={`${base}/billing`}>Billing</Back>}
          title={`Invoice ${number}`}
          about={<CompanyLink company={company} base={base} />}
          actions={<Print />}
        />
      </div>
      <Columns
        side={
          <div className="contents print:hidden">
            {actions.length > 0 && (
              <Panel title="Not paid yet">
                <p>
                  Record a transfer once it is in the bank. Cancel an invoice made by
                  mistake, or for a period given for free.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {actions.includes("mark_paid") && (
                    <AskButton
                      look="primary"
                      name={number}
                      question={{
                        title: `Did ${money(total_santim)} arrive?`,
                        about: `By bank transfer from ${company.name}, which is sent its receipt.`,
                        verb: "Mark it paid",
                        doing: "Recording…",
                        fields: ({ fields, typed }) => (
                          <>
                            <input type="hidden" name="once" value={once} />
                            <TextField
                              name="reference"
                              label="The bank’s reference"
                              maxLength={60}
                              autoComplete="off"
                              required
                              defaultValue={typed?.reference}
                              error={fields?.reference}
                            />
                            <TextField
                              name="note"
                              label="Note for the company (optional)"
                              maxLength={200}
                              defaultValue={typed?.note}
                              error={fields?.note}
                            />
                          </>
                        ),
                        action: paid,
                      }}
                    >
                      Record a transfer
                    </AskButton>
                  )}
                  {actions.includes("cancel") && (
                    <AskButton
                      name={number}
                      question={{
                        title: `Cancel invoice ${number}?`,
                        about: `Nothing is owed then. ${company.name} is told by email, with the reason. It can’t be opened again.`,
                        verb: "Cancel the invoice",
                        doing: "Cancelling…",
                        danger: true,
                        fields: ({ fields, typed }) => (
                          <TextField
                            name="reason"
                            label="Reason, for the company (optional)"
                            maxLength={200}
                            defaultValue={typed?.reason}
                            error={fields?.reason}
                          />
                        ),
                        action: cancel,
                      }}
                    >
                      Cancel the invoice
                    </AskButton>
                  )}
                </div>
              </Panel>
            )}
            <Payments payments={payments} now={now} timeZone={timeZone} />
          </div>
        }
      >
        <Sheet invoice={invoice} timeZone={timeZone} />
      </Columns>
    </>
  );
}
