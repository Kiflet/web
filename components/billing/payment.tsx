import type { Schema } from "@kiflet/api";
import { CircleCheck, CircleX, Clock, Undo2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { ButtonLink } from "@/components/ui/button";
import { cx } from "@/lib/cx";
import { money } from "@/lib/format/numbers";

type Payment = Schema<"PaymentDetail">;

// What became of it, by its status. One this build doesn't know waits still.
function outcome({
  status,
  provider,
  amount_santim,
  invoice,
  note,
  refund_due,
}: Payment): {
  icon: LucideIcon;
  colour: string;
  title: string;
  words: ReactNode;
  // Whether it can be paid again.
  again?: boolean;
} {
  const what = `${money(amount_santim)} for invoice ${invoice.number}`;
  const why = note ? `: ${note}` : ".";
  switch (status.code) {
    case "paid":
      return {
        icon: CircleCheck,
        colour: "text-green",
        title: "Paid. Thank you",
        words: refund_due
          ? `We received ${what}. ${note ?? ""} We’ll email you when it has been sent back.`
          : `We received ${what}. The receipt is on its way to your email.`,
      };
    case "refunded":
      return {
        icon: Undo2,
        colour: "text-ink",
        title: "This payment was sent back",
        words: `${what} was sent back${why}`,
      };
    case "failed":
      return {
        icon: CircleX,
        colour: "text-bad-ink",
        title: "The payment didn’t go through",
        words: `${provider.label} says that it was declined or couldn’t be completed${why} Nothing was taken.`,
        again: true,
      };
    case "expired":
      return {
        icon: Clock,
        colour: "text-ink",
        title: "The payment wasn’t completed",
        words: `${provider.label} didn’t confirm ${what} in time. If you did pay, it still counts once ${provider.label} confirms it.`,
        again: true,
      };
    default:
      return {
        icon: Clock,
        colour: "text-ink",
        title: `Waiting for ${provider.label} to confirm`,
        words: `${what}. If you paid, the confirmation is on its way, and this page changes when it comes. If you left ${provider.label}’s page without paying, nothing was taken: start again from the invoice.`,
      };
  }
}

// Where the payment provider sends whoever paid back to.
export function PaymentPage({ payment, base }: { payment: Payment; base: string }) {
  const { icon: Icon, colour, title, words, again } = outcome(payment);
  const invoice = `${base}/billing/invoices/${payment.invoice.id}`;
  const paid = payment.status.code === "paid";
  return (
    <section className="panel mx-auto flex w-full max-w-[640px] flex-col gap-4">
      <Icon aria-hidden className={cx("size-10", colour)} />
      <div role="status" className="flex flex-col gap-2">
        <h1>{title}</h1>
        <p>{words}</p>
      </div>
      {payment.simulated && (
        <p className="text-mute">
          Payments are simulated on this server: no money moves.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <ButtonLink look="primary" href={paid ? `${base}/billing` : invoice}>
          {paid ? "Back to billing" : again ? "Try again" : "Back to the invoice"}
        </ButtonLink>
        {paid && <ButtonLink href={invoice}>See the invoice</ButtonLink>}
      </div>
    </section>
  );
}
