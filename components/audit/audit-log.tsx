import type { Schema } from "@kiflet/api";

import { SettingsHead } from "@/components/settings/head";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { To } from "@/components/ui/to";
import { address } from "@/lib/address";
import { capitalised, dayAndTime } from "@/lib/format/time";

type Entry = Schema<"AuditEntry">;

export interface AuditRow {
  entry: Entry;
  // Whose person did it, where it is asked.
  company?: Schema<"CompanyRef"> | null;
}

// What has a page of its own, by the part of the address it is under.
export type Subjects = Record<string, string>;
const OFFICE: Subjects = {
  driver: "drivers",
  vehicle: "vehicles",
  shipment: "shipments",
};

function Subject({
  entry: { subject, who },
  pages,
  base,
}: {
  entry: Entry;
  pages: Subjects;
  base: string;
}) {
  // Someone who signed in did it to nobody else.
  if (!subject || (subject.name && subject.name === who)) return null;
  const { type, id, name } = subject;
  const words = name ?? type.replaceAll("_", " ");
  return (
    <span className="under">
      {Object.hasOwn(pages, type) ? (
        <To href={`${base}/${pages[type]}/${id}`}>{words}</To>
      ) : (
        words
      )}
    </span>
  );
}

const short = (value: string) => (value.length > 80 ? `${value.slice(0, 79)}…` : value);

const who: Column<AuditRow> = {
  title: "Who",
  width: 17,
  // A job of the system has no address; a wrong password for nobody has one.
  cell: ({ entry: { who, ip } }) => who ?? (ip ? "Someone unknown" : "Kiflet"),
};

export function AuditTable({
  rows,
  pages = OFFICE,
  companies,
  from,
  now,
  timeZone,
  base,
}: {
  rows: AuditRow[];
  pages?: Subjects;
  // Says whose person did it.
  companies?: boolean;
  // Where everything else from the same address is.
  from?: (ip: string) => string;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const columns: Column<AuditRow>[] = [
    {
      title: "When",
      width: 15,
      cell: ({ entry: { at } }) =>
        capitalised(dayAndTime(new Date(at), now, { language: "en", timeZone })),
    },
    companies
      ? {
          ...who,
          cell: (row) => (
            <>
              {who.cell(row)}
              {row.company && (
                <span className="under">
                  {row.company.id ? (
                    <To href={`${base}/${pages.company}/${row.company.id}`}>
                      {row.company.name}
                    </To>
                  ) : (
                    row.company.name
                  )}
                </span>
              )}
            </>
          ),
        }
      : who,
    {
      title: "What",
      width: 24,
      cell: ({ entry }) => (
        <>
          {entry.action.label}
          <Subject entry={entry} pages={pages} base={base} />
        </>
      ),
    },
    {
      title: "Details",
      width: 30,
      cell: ({ entry: { changes } }) =>
        changes.map(({ field, from, to }) => (
          <div key={field} className="wrap-anywhere">
            <span className="text-mute">{field}:</span>{" "}
            {from && (
              <>
                <s>{short(from)}</s> →{" "}
              </>
            )}
            {short(to)}
          </div>
        )),
    },
    {
      title: "From",
      width: 14,
      cell: ({ entry: { ip } }) =>
        from && ip ? (
          <To href={from(ip)} aria-label={`Everything from ${ip}`}>
            {ip}
          </To>
        ) : (
          <span className="text-mute">{ip}</span>
        ),
    },
  ];
  return (
    <DataTable
      cards
      label="Audit log"
      columns={columns}
      rows={rows}
      rowKey={({ entry }) => entry.id}
      minWidth={980}
    />
  );
}

// The way through a log that has no page numbers.
export function Older({
  older,
  newest,
  next,
}: {
  // Whether these are older ones, with newer before them.
  older: boolean;
  newest: string;
  next?: string;
}) {
  if (!older && !next) return null;
  return (
    <nav aria-label="Older and newer" className="flex justify-between gap-3">
      {older && <ButtonLink href={newest}>Newest</ButtonLink>}
      {next && (
        <ButtonLink className="ml-auto" href={next}>
          Older
        </ButtonLink>
      )}
    </nav>
  );
}

export function AuditLog({
  entries,
  next,
  older,
  now,
  timeZone,
  base,
}: {
  entries: Entry[];
  next: string | null;
  // Whether these are older ones, with newer before them.
  older: boolean;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const here = `${base}/audit`;
  return (
    <>
      <SettingsHead
        part="audit"
        base={base}
        title="Audit log"
        about="Sign-ins and changes to people, vehicles and settings. Shipment changes are in each shipment’s history."
      />
      <section className="panel panel-flush">
        {entries.length === 0 ? (
          <p className="px-5.5 py-5 text-mute">Nothing recorded yet.</p>
        ) : (
          <AuditTable
            rows={entries.map((entry) => ({ entry }))}
            now={now}
            timeZone={timeZone}
            base={base}
          />
        )}
      </section>
      <Older
        older={older}
        newest={here}
        next={next ? address(here, { after: next }) : undefined}
      />
    </>
  );
}
