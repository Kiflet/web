"use client";

import type { Schema } from "@kiflet/api";
import Link from "next/link";

import { State } from "@/components/billing/invoices";
import { AskButton } from "@/components/people/ask-button";
import type { About } from "@/components/people/ask-first";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { TextField } from "@/components/ui/field";
import { Figures } from "@/components/ui/figures";
import { PageHead, Panel } from "@/components/ui/panel";
import { count, money } from "@/lib/format/numbers";
import { capitalised, day, dayAndTime } from "@/lib/format/time";

type Payment = Schema<"PlatformPayment">;
type Unpaid = Schema<"PlatformInvoiceRow">;

export function CompanyLink({
  company: { id, name },
  base,
}: {
  company: Schema<"CompanyRef">;
  base: string;
}) {
  // One that was deleted has only its name left.
  return id ? <Link href={`${base}/tenants/${id}`}>{name}</Link> : name;
}

const number = ({ id, number }: { id: string; number: string }, base: string) => (
  <Link href={`${base}/invoices/${id}`} className="number">
    {number}
  </Link>
);

const paymentColumns = (now: Date, timeZone: string, base: string): Column<Payment>[] => [
  {
    title: "Invoice",
    width: 18,
    cell: ({ invoice, at }) => (
      <>
        {number(invoice, base)}
        <span className="under">
          {capitalised(dayAndTime(new Date(at), now, { language: "en", timeZone }))}
        </span>
      </>
    ),
  },
  {
    title: "Company",
    width: 24,
    cell: ({ company }) => <CompanyLink company={company} base={base} />,
  },
  {
    title: "Paid with",
    width: 22,
    cell: ({ provider, reference, payer_phone }) => (
      <>
        {provider.label}
        <span className="under wrap-anywhere">
          {[reference, payer_phone && `from ${payer_phone}`].filter(Boolean).join(" · ")}
        </span>
      </>
    ),
  },
  {
    title: "Amount",
    width: 16,
    right: true,
    cell: ({ amount_santim }) => money(amount_santim),
  },
];

const unpaidColumns = (timeZone: string, base: string): Column<Unpaid>[] => {
  const on = (at: string) => day(new Date(at), { language: "en", timeZone });
  return [
    {
      title: "Invoice",
      width: 18,
      cell: ({ invoice }) => (
        <>
          {number(invoice, base)}
          <span className="under">Issued {on(invoice.issued_at)}</span>
        </>
      ),
    },
    {
      title: "Company",
      width: 24,
      cell: ({ company }) => <CompanyLink company={company} base={base} />,
    },
    {
      title: "For",
      width: 16,
      cell: ({ invoice, plan }) => (
        <>
          {invoice.kind.label}
          <span className="under">{plan.label}</span>
        </>
      ),
    },
    {
      title: "Due",
      width: 14,
      cell: ({ invoice: { due_at, status } }) => (
        <span className={status.code === "overdue" ? "text-late-ink" : undefined}>
          {on(due_at)}
        </span>
      ),
    },
    {
      title: "Amount",
      width: 14,
      right: true,
      cell: ({ invoice }) => money(invoice.total_santim),
    },
    {
      title: "",
      width: 14,
      right: true,
      cell: ({ invoice }) => (
        <ButtonLink
          href={`${base}/invoices/${invoice.id}`}
          aria-label={`Record a transfer for ${invoice.number}`}
        >
          Record a transfer
        </ButtonLink>
      ),
    },
  ];
};

// The money: what comes in, what is owed, and what has to be sent back.
export function PlatformBillingPage({
  billing: {
    recurring_santim,
    paying,
    collected_santim,
    unpaid_santim,
    overdue,
    refunds,
    unpaid,
    payments,
  },
  refunded,
  now,
  timeZone,
  base,
}: {
  billing: Schema<"PlatformBilling">;
  refunded: About<[payment: string]>;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const columns = paymentColumns(now, timeZone, base);
  return (
    <>
      <PageHead title="Billing" about="Every company’s invoices and payments" />
      <Figures
        figures={[
          {
            value: money(recurring_santim),
            label: "Comes in each month",
            about: `From ${count(paying)} ${paying === 1 ? "company" : "companies"}, before VAT`,
          },
          {
            value: money(collected_santim),
            label: "Collected this month",
            about: "With VAT",
          },
          {
            value: money(unpaid_santim),
            label: "Still to be paid",
            about: `On ${count(unpaid.length)} ${unpaid.length === 1 ? "invoice" : "invoices"}`,
          },
          {
            value: count(overdue),
            label: overdue === 1 ? "Invoice late" : "Invoices late",
            needsYou: overdue > 0,
          },
        ]}
      />
      {refunds.length > 0 && (
        <Panel
          title="Refunds to send"
          about="Money that came for an invoice already paid or cancelled. Send it back, then record it here: the company is told by email."
          flush
        >
          <DataTable
            cards
            label="Refunds to send"
            columns={[
              ...columns,
              {
                title: "",
                width: 20,
                right: true,
                cell: ({ id, invoice, company, amount_santim, payer_phone }) => (
                  <AskButton
                    name={invoice.number}
                    label={`Record the refund for ${invoice.number}`}
                    question={{
                      title: `Was ${money(amount_santim)} sent back?`,
                      about: `To ${company.name}${payer_phone ? `, on ${payer_phone}` : ""}. It is told by email.`,
                      verb: "Record the refund",
                      doing: "Recording…",
                      fields: ({ fields, typed }) => (
                        <TextField
                          name="reference"
                          label="Reference of the transfer"
                          maxLength={60}
                          autoComplete="off"
                          required
                          defaultValue={typed?.reference}
                          error={fields?.reference}
                        />
                      ),
                      action: refunded.bind(null, id),
                    }}
                  >
                    Record the refund
                  </AskButton>
                ),
              },
            ]}
            rows={refunds}
            rowKey={({ id }) => id}
            minWidth={980}
          />
        </Panel>
      )}
      <Panel title="Unpaid invoices" flush>
        {unpaid.length === 0 ? (
          <p className="px-5.5 pb-5 text-mute">Nothing waits to be paid.</p>
        ) : (
          <DataTable
            cards
            label="Unpaid invoices"
            columns={unpaidColumns(timeZone, base)}
            rows={unpaid}
            rowKey={({ invoice }) => invoice.id}
            minWidth={1000}
          />
        )}
      </Panel>
      <Panel title="Latest payments" flush>
        {payments.length === 0 ? (
          <p className="px-5.5 pb-5 text-mute">No payments yet.</p>
        ) : (
          <DataTable
            cards
            label="Latest payments"
            columns={[
              ...columns,
              {
                title: "Status",
                width: 20,
                cell: ({ status, note, refund_due }) => (
                  <>
                    <State status={status} />
                    {note && (
                      <span className={refund_due ? "under text-late-ink!" : "under"}>
                        {note}
                      </span>
                    )}
                  </>
                ),
              },
            ]}
            rows={payments}
            rowKey={({ id }) => id}
            minWidth={980}
          />
        )}
      </Panel>
    </>
  );
}
