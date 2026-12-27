"use client";

import type { Schema } from "@kiflet/api";
import { Clock } from "lucide-react";

import { SendAgain, type Resend } from "@/components/shell/notices";
import { Mark } from "@/components/shell/brand";
import { Act } from "@/components/ui/form";
import { Note } from "@/components/ui/note";
import { Back, Columns, Facts, PageHead, Panel } from "@/components/ui/panel";
import { Print } from "@/components/ui/print";
import { To } from "@/components/ui/to";
import type { FormAction } from "@/lib/form";
import { count, money } from "@/lib/format/numbers";
import { calendarDay, day, dayAndTime } from "@/lib/format/time";
import { State } from "./invoices";

type Invoice = Schema<"Invoice">;

export type Pay = (
  provider: string,
  ...args: Parameters<FormAction>
) => ReturnType<FormAction>;

// "October 2026", of the API's "2026-10".
const month = (of: string) => calendarDay(`${of}-01`, { month: "long", year: "numeric" });

// The invoice as it is printed: a sheet of A4.
function Sheet({ invoice, timeZone }: { invoice: Invoice; timeZone: string }) {
  const { number, status, billed_to, texts, period_start, period_end, plan } = invoice;
  const on = (at: string) => day(new Date(at), { language: "en", timeZone });
  const [ending, at] = invoice.paid_at
    ? ["Paid", invoice.paid_at]
    : invoice.cancelled_at
      ? ["Cancelled", invoice.cancelled_at]
      : ["Due", invoice.due_at];
  return (
    <article className="sheet" aria-label={`Invoice ${number}`}>
      <header>
        <div className="flex items-center gap-3">
          <Mark />
          <div>
            <h2>Kiflet</h2>
            <p>Shipment tracking and proof of delivery</p>
          </div>
        </div>
        <div>
          <p className="font-head text-xl font-semibold">Invoice {number}</p>
          <State status={status} />
        </div>
      </header>
      <Facts
        facts={[
          [
            "Billed to",
            <>
              {billed_to.name}
              {billed_to.city && `, ${billed_to.city}`}
              {billed_to.tin && <span className="block">TIN {billed_to.tin}</span>}
            </>,
          ],
          ["Issued", on(invoice.issued_at)],
          [ending!, on(at!)],
          texts
            ? ["Month", month(texts.month)]
            : period_start && period_end
              ? ["Period", `${on(period_start)} to ${on(period_end)}`]
              : ["Period", invoice.kind.label],
          [
            "Plan",
            `${plan.label}, paid by the ${invoice.cycle.code === "annual" ? "year" : "month"}`,
          ],
        ]}
      />
      <table className="invoice-lines" aria-label="What it is for">
        <thead>
          <tr>
            <th scope="col">What</th>
            <th scope="col" className="wide">
              Number
            </th>
            <th scope="col" className="wide">
              Each
            </th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map(({ description, quantity, unit_santim, amount_santim }) => (
            <tr key={description}>
              <th scope="row">
                {description}
                {quantity !== 1 && (
                  <span className="narrow">
                    {count(quantity)} × {money(unit_santim)}
                  </span>
                )}
              </th>
              <td className="wide">{count(quantity)}</td>
              <td className="wide">{money(unit_santim)}</td>
              <td>{money(amount_santim)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="invoice-sum">
        <div>
          <dt>Subtotal</dt>
          <dd>{money(invoice.subtotal_santim)}</dd>
        </div>
        <div>
          <dt>VAT {invoice.vat_percent}%</dt>
          <dd>{money(invoice.vat_santim)}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>{money(invoice.total_santim)}</dd>
        </div>
      </dl>
      <footer>
        {texts && (
          <p>
            Texts sent in {month(texts.month)}: {count(texts.sent)}. In the plan:{" "}
            {count(texts.included)}. Charged: {count(texts.charged)}.
          </p>
        )}
        {invoice.lapses && !invoice.paid_at && !invoice.cancelled_at && (
          <p>
            {invoice.kind.code === "upgrade"
              ? "The larger plan starts as soon as this is paid."
              : "The period starts when this is paid, or when the free trial ends if that is later."}{" "}
            If it isn’t paid by {on(invoice.due_at)}, it lapses and nothing is owed.
          </p>
        )}
        {invoice.pay?.bank_details && (
          <p>
            Bank transfer: {invoice.pay.bank_details}. Give {number} as the reference.
          </p>
        )}
      </footer>
    </article>
  );
}

// The ways to pay it, the quickest first.
function Ways({
  invoice: { number, total_santim, payments },
  ways,
  pay,
  resend,
  base,
}: {
  invoice: Invoice;
  ways: Schema<"InvoiceWays">;
  pay: Pay;
  resend: Resend;
  base: string;
}) {
  const waiting = payments.find(({ status }) => status.code === "pending");
  return (
    <Panel title={`Pay ${money(total_santim)}`}>
      <div className="flex flex-col gap-5">
        {waiting && (
          <Note icon={Clock}>
            {waiting.provider.label} hasn’t confirmed a payment that was started.{" "}
            <To href={`${base}/billing/payments/${waiting.id}`}>See how it stands</To>
          </Note>
        )}
        {ways.confirm_email ? (
          <div className="flex flex-col items-start gap-3">
            <p>
              Confirm your email address first, since the receipt goes there: open the
              link we sent you.
            </p>
            <SendAgain action={resend} className="btn" />
          </div>
        ) : (
          <>
            {ways.checkouts.map(({ code, label }) => (
              <div key={code}>
                <Act action={pay.bind(null, code)} doing="Opening…" look="primary">
                  Pay with {label}
                </Act>
                <p className="mt-2 text-mute">
                  On {label}’s own page, which brings you back here.
                </p>
              </div>
            ))}
            {ways.by_phone.map(({ provider, merchant_id, reference, simulator_url }) => (
              <div key={provider.code}>
                <h3 className="text-[1.0625rem]">With {provider.label}, on your phone</h3>
                <p className="mb-2">Choose to pay a merchant, and enter:</p>
                <Facts
                  facts={[
                    ["Merchant", merchant_id],
                    ["Reference", reference],
                    ["Amount", money(total_santim)],
                  ]}
                />
                <p className="mt-2 text-mute">
                  This page changes as soon as the payment arrives.
                </p>
                {simulator_url && (
                  <p className="mt-2">
                    <a href={simulator_url}>Play the payer’s phone</a>
                  </p>
                )}
              </div>
            ))}
          </>
        )}
        {ways.bank_details && (
          <div>
            <h3 className="text-[1.0625rem]">By bank transfer</h3>
            <p className="wrap-anywhere">
              {ways.bank_details}. Give <strong>{number}</strong> as the reference. We
              mark the invoice as paid when it arrives, usually within a working day.
            </p>
          </div>
        )}
        {ways.simulated && (
          <p className="text-mute">
            Payments are simulated on this server: no money moves.
          </p>
        )}
      </div>
    </Panel>
  );
}

// An invoice: the sheet itself, how to pay it, and what was paid.
export function InvoicePage({
  invoice,
  pay,
  resend,
  now,
  timeZone,
  base,
}: {
  invoice: Invoice;
  pay: Pay;
  resend: Resend;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const { payments } = invoice;
  const when = (at: string) =>
    dayAndTime(new Date(at), now, { language: "en", timeZone });
  return (
    <>
      <div className="print:hidden">
        <PageHead
          back={<Back href={`${base}/billing`}>Billing</Back>}
          title={`Invoice ${invoice.number}`}
          actions={<Print />}
        />
      </div>
      <Columns
        side={
          <div className="contents print:hidden">
            {invoice.pay && (
              <Ways
                invoice={invoice}
                ways={invoice.pay}
                pay={pay}
                resend={resend}
                base={base}
              />
            )}
            {payments.length > 0 && (
              <Panel title="Payments" flush>
                <ul className="list">
                  {payments.map((payment) => (
                    <li key={payment.id}>
                      <p>
                        <strong className="font-semibold">
                          {money(payment.amount_santim)}
                        </strong>{" "}
                        · {payment.provider.label} · <State status={payment.status} />
                      </p>
                      <p className="wrap-anywhere text-mute">
                        {[when(payment.at), payment.reference, payment.payer_phone]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {payment.note && (
                        <p className={payment.refund_due ? "text-late-ink" : "text-mute"}>
                          {payment.note}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        }
      >
        <Sheet invoice={invoice} timeZone={timeZone} />
      </Columns>
    </>
  );
}
