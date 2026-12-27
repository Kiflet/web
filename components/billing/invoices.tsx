import type { Schema } from "@kiflet/api";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { cx } from "@/lib/cx";
import { money } from "@/lib/format/numbers";
import { day } from "@/lib/format/time";

type Summary = Schema<"InvoiceSummary">;

const colours: Record<string, string> = {
  overdue: "text-late-ink",
  paid: "text-green",
  failed: "text-bad-ink",
};

export function State({ status }: { status: Schema<"CodeLabel"> }) {
  return (
    <span className={cx("font-semibold", colours[status.code])}>{status.label}</span>
  );
}

const on = (at: string, timeZone: string) =>
  day(new Date(at), { language: "en", timeZone });

// Those that wait to be paid, the oldest first.
export function ToPay({
  invoices,
  timeZone,
  base,
}: {
  invoices: Summary[];
  timeZone: string;
  base: string;
}) {
  return (
    <ul className="list">
      {invoices.map(({ id, number, kind, status, due_at, total_santim, lapses }) => (
        <li key={id} className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-[1_1_220px]">
            <p className="font-semibold">
              {number} · {kind.label}
            </p>
            <p className={status.code === "overdue" ? "text-late-ink" : "text-mute"}>
              {status.code === "overdue" ? "Was due" : "Due"} {on(due_at, timeZone)}
              {lapses && ", and lapses if it isn’t paid"}
            </p>
          </div>
          <strong className="font-head text-xl font-semibold">
            {money(total_santim)}
          </strong>
          <ButtonLink
            look="primary"
            href={`${base}/billing/invoices/${id}`}
            aria-label={`Pay ${number}`}
          >
            Pay
          </ButtonLink>
        </li>
      ))}
    </ul>
  );
}

const columns = (timeZone: string, base: string): Column<Summary>[] => [
  {
    title: "Invoice",
    width: 28,
    cell: ({ id, number }) => (
      <Link href={`${base}/billing/invoices/${id}`} className="number">
        {number}
      </Link>
    ),
  },
  {
    title: "For",
    width: 34,
    cell: ({ kind, issued_at }) => (
      <>
        {kind.label}
        <span className="under">{on(issued_at, timeZone)}</span>
      </>
    ),
  },
  { title: "Status", width: 18, cell: ({ status }) => <State status={status} /> },
  {
    title: "Amount",
    width: 20,
    right: true,
    cell: ({ total_santim }) => money(total_santim),
  },
];

export function InvoiceTable({
  invoices,
  timeZone,
  base,
}: {
  invoices: Summary[];
  timeZone: string;
  base: string;
}) {
  return (
    <DataTable
      cards
      label="Invoices"
      columns={columns(timeZone, base)}
      rows={invoices}
      rowKey={({ id }) => id}
      minWidth={560}
    />
  );
}
