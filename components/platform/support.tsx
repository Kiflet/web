import type { Schema } from "@kiflet/api";
import Link from "next/link";

import { DataTable, type Column } from "@/components/ui/data-table";
import { Pages } from "@/components/ui/pages";
import { PageHead } from "@/components/ui/panel";
import { Status } from "@/components/ui/status";
import { Tabs } from "@/components/ui/tabs";
import { address } from "@/lib/address";
import { count } from "@/lib/format/numbers";
import { ago, capitalised } from "@/lib/format/time";
import { CompanyLink } from "./billing";

type Row = Schema<"PlatformTicket">;

const columns = (now: Date, base: string): Column<Row>[] => [
  {
    title: "Question",
    width: 42,
    cell: ({ ticket: { id, number, subject, opened_by, messages } }) => (
      <>
        <Link href={`${base}/support/${id}`} className="wrap-anywhere">
          {subject}
        </Link>
        <span className="under">
          {[
            `#${number}`,
            opened_by,
            `${count(messages)} ${messages === 1 ? "message" : "messages"}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </>
    ),
  },
  {
    title: "Company",
    width: 24,
    cell: ({ company }) => <CompanyLink company={company} base={base} />,
  },
  { title: "Status", width: 18, cell: ({ ticket }) => <Status {...ticket.status} /> },
  {
    title: "Last message",
    width: 16,
    cell: ({ ticket }) => capitalised(ago(new Date(ticket.updated_at), now)),
  },
];

// What companies ask, those waiting for an answer first.
export function SupportPage({
  inbox: { tabs, tickets, page, per_page, total },
  tab,
  now,
  base,
}: {
  inbox: Schema<"PlatformTickets">;
  // The tab that is open: the first without one.
  tab?: string;
  now: Date;
  base: string;
}) {
  const here = `${base}/support`;
  const first = tabs[0]?.code;
  const open = tab ?? first;
  const at = (code: string | undefined) => (code === first ? undefined : code);
  return (
    <>
      <PageHead
        title="Support"
        about="What companies ask. Each answer is also emailed to whoever asked."
      />
      <section className="panel panel-flush">
        <Tabs
          label="Questions by how they stand"
          className="px-3 pt-1.5"
          views={tabs.map(({ code, label, count }) => ({
            label,
            count,
            href: address(here, { tab: at(code) }),
            current: code === open,
          }))}
        />
        {tickets.length === 0 ? (
          <p className="px-5.5 py-5 text-mute">
            {page > 1
              ? "Nothing is on this page any more."
              : open === first
                ? "Nobody waits for an answer."
                : "No questions here."}
          </p>
        ) : (
          <DataTable
            cards
            label="Questions"
            columns={columns(now, base)}
            rows={tickets}
            rowKey={({ ticket }) => ticket.id}
            minWidth={860}
          />
        )}
        <Pages
          page={page}
          perPage={per_page}
          total={total}
          href={(page) =>
            address(here, { tab: at(open), page: page > 1 ? page : undefined })
          }
        />
      </section>
    </>
  );
}
