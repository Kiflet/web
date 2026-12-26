import type { Schema } from "@kiflet/api";

import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Back, PageHead } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import { capitalised, dayAndTime } from "@/lib/format/time";

type Entry = Schema<"AuditEntry">;

// What has a page of its own.
const pages: Record<string, string> = {
  driver: "drivers",
  vehicle: "vehicles",
  shipment: "shipments",
};

function Subject({
  subject,
  who,
  base,
}: Pick<Entry, "subject" | "who"> & { base: string }) {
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

const columns = (now: Date, timeZone: string, base: string): Column<Entry>[] => [
  {
    title: "When",
    width: 15,
    cell: ({ at }) =>
      capitalised(dayAndTime(new Date(at), now, { language: "en", timeZone })),
  },
  {
    title: "Who",
    width: 17,
    // A job of the system has no address; a wrong password for nobody has one.
    cell: ({ who, ip }) => who ?? (ip ? "Someone unknown" : "Kiflet"),
  },
  {
    title: "What",
    width: 24,
    cell: ({ action, ...entry }) => (
      <>
        {action.label}
        <Subject {...entry} base={base} />
      </>
    ),
  },
  {
    title: "Details",
    width: 30,
    cell: ({ changes }) =>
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
  { title: "From", width: 14, cell: ({ ip }) => <span className="text-mute">{ip}</span> },
];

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
  return (
    <>
      <PageHead
        back={<Back href={`${base}/settings`}>Settings</Back>}
        title="Audit log"
        about="Sign-ins and changes to people, vehicles and settings. Shipment changes are in each shipment’s history."
      />
      <section className="panel panel-flush">
        {entries.length === 0 ? (
          <p className="px-5.5 py-5 text-mute">Nothing recorded yet.</p>
        ) : (
          <DataTable
            cards
            label="Audit log"
            columns={columns(now, timeZone, base)}
            rows={entries}
            rowKey={({ id }) => id}
            minWidth={980}
          />
        )}
      </section>
      {(older || next) && (
        <nav aria-label="Older and newer" className="flex justify-between gap-3">
          {older && <ButtonLink href={`${base}/audit`}>Newest</ButtonLink>}
          {next && (
            <ButtonLink
              className="ml-auto"
              href={`${base}/audit?${new URLSearchParams({ after: next })}`}
            >
              Older
            </ButtonLink>
          )}
        </nav>
      )}
    </>
  );
}
