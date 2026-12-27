"use client";

import type { Schema } from "@kiflet/api";
import { CircleAlert, Download, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Note } from "@/components/ui/note";
import { Back, PageHead, Panel } from "@/components/ui/panel";
import type { FormAction, FormState } from "@/lib/form";
import { count, kilograms } from "@/lib/format/numbers";
import { capitalised, dayAndTime, type Reader } from "@/lib/format/time";

type Line = Schema<"ImportLine">;

// What checking a file answers: each of its rows, or why it can't be read.
export interface CheckState extends FormState {
  checked?: Schema<"ImportCheck">;
}

const n = (many: number, one: string) => `${count(many)} ${one}${many === 1 ? "" : "s"}`;

function Lines({
  label,
  lines,
  now,
  reader,
}: {
  label: string;
  lines: Line[];
  now: Date;
  reader: Reader;
}) {
  const under = (words: string | false) =>
    words && <span className="under">{words}</span>;
  const wrong = lines.some(({ problems }) => problems.length > 0);
  const columns: Column<Line>[] = [
    {
      title: "Line",
      width: 7,
      cell: ({ line }) => (
        <>
          <span className="min-[37.5rem]:hidden">Line </span>
          {line}
        </>
      ),
    },
    ...(wrong
      ? [
          {
            title: "What is wrong",
            width: 30,
            cell: ({ problems }: Line) => (
              <ul className="flex flex-col gap-1.5 text-bad-ink">
                {problems.map(({ column, message }) => (
                  <li key={`${column} ${message}`}>
                    {column && <strong className="font-semibold">{column}: </strong>}
                    {message}
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
    {
      title: "Route",
      width: 21,
      cell: ({ origin, destination, destination_address }) => (
        <>
          {origin || "–"} to {destination || "–"}
          {under(destination_address)}
        </>
      ),
    },
    {
      title: "Customer",
      width: 18,
      cell: ({ customer, customer_phone }) => (
        <>
          {customer || "–"}
          {under(customer_phone)}
        </>
      ),
    },
    {
      title: "Receiver",
      width: 18,
      wide: true,
      cell: ({ receiver, receiver_phone }) => (
        <>
          {receiver || "–"}
          {under(receiver_phone)}
        </>
      ),
    },
    {
      title: "Cargo",
      width: 16,
      wide: true,
      cell: ({ cargo, weight_kg }) => (
        <>
          {cargo || "–"}
          {under(weight_kg > 0 && kilograms(weight_kg))}
        </>
      ),
    },
    {
      title: "Pickup",
      width: 14,
      wide: true,
      cell: ({ planned_pickup: at }) =>
        at ? capitalised(dayAndTime(new Date(at), now, reader)) : "–",
    },
  ];
  return (
    <DataTable
      cards
      label={label}
      rows={lines}
      rowKey={({ line }) => `${line}`}
      minWidth={wrong ? 1040 : 860}
      columns={columns}
    />
  );
}

// A file whose every row is right: one button books them all.
function Ready({
  many,
  texts,
  action,
  once,
  onLeave,
}: {
  many: number;
  // Whether the customers are told by text.
  texts: boolean;
  action: FormAction;
  once: string;
  // For another file.
  onLeave: () => void;
}) {
  const { state, act, form, busy } = useForm(action, {});
  return (
    <Panel title={`${n(many, "shipment")} ready to book`}>
      <form ref={form} action={act} className="flex flex-col gap-4">
        <Problems {...state} />
        <input type="hidden" name="once" value={once} />
        <p role="status">
          Nothing is booked yet: look through the rows below first.
          {texts && " Once they are booked, each customer and receiver gets a text."}
        </p>
        <div className="flex flex-wrap gap-3">
          <Submit busy={busy} doing="Booking…">
            Book {n(many, "shipment")}
          </Submit>
          <Button look="quiet" onClick={onLeave}>
            Choose another file
          </Button>
        </div>
      </form>
    </Panel>
  );
}

// The shipments of a spreadsheet: chosen, checked row by row, and booked all together
// or not at all.
export function Import({
  guide: { columns, max_rows, texts_customer },
  check,
  book,
  once,
  now,
  timeZone,
  base,
  start = {},
}: {
  guide: Schema<"ImportGuide">;
  check: FormAction<CheckState>;
  // Books the file that was checked last.
  book: FormAction;
  once: string;
  now: Date;
  timeZone: string;
  base: string;
  start?: CheckState;
}) {
  const { state, act, form, busy } = useForm(check, start);
  // The check whose file they chose to leave, for another.
  const [left, leave] = useState<CheckState>();
  const { fields = {}, checked: found } = state;
  const checked = left === state ? undefined : found;
  const reader = { language: "en", timeZone } as const;
  const rows = checked?.rows ?? [];
  const wrong = rows.filter(({ problems }) => problems.length > 0);
  const right = rows.filter(({ problems }) => problems.length === 0);
  const ready = checked !== undefined && checked.bad === 0;
  return (
    <>
      <PageHead
        back={<Back href={`${base}/shipments`}>Shipments</Back>}
        title="Import shipments"
        about={`Up to ${count(max_rows)} at once, from a spreadsheet saved as CSV.`}
        actions={
          <a className="btn" href="/api/v1/shipments/import/template.csv" download>
            <Download aria-hidden />
            Start from the template
          </a>
        }
      />

      {checked && !ready && (
        <div role="status">
          <Note icon={TriangleAlert} tone="bad">
            <p className="font-semibold">
              {n(checked.bad, "row")} of {count(rows.length)} can’t be booked, so nothing
              was.
            </p>
            <p>
              Correct {checked.bad === 1 ? "it" : "them"} in the spreadsheet, save it as
              CSV, and choose it again.
            </p>
          </Note>
        </div>
      )}

      {ready ? (
        <Ready
          many={rows.length}
          texts={texts_customer}
          action={book}
          once={once}
          onLeave={() => leave(state)}
        />
      ) : (
        <Panel title={checked ? "Choose it again" : "Your file"}>
          <form ref={form} action={act} className="flex flex-col gap-4">
            <Problems {...state} />
            <TextField
              name="file"
              type="file"
              label="CSV file"
              className="max-w-140"
              accept=".csv,text/csv"
              hint="You see every row, and what is wrong with it, before anything is booked."
              error={fields.file}
              required
            />
            <div>
              <Submit busy={busy} doing="Checking it…">
                Check the file
              </Submit>
            </div>
          </form>
        </Panel>
      )}

      {checked && checked.ignored_columns.length > 0 && (
        <Note icon={CircleAlert}>
          Columns that aren’t read: {checked.ignored_columns.join(", ")}.
        </Note>
      )}
      {wrong.length > 0 && (
        <Panel flush title="To correct">
          <Lines label="Rows to correct" lines={wrong} now={now} reader={reader} />
        </Panel>
      )}
      {right.length > 0 && (
        <Panel flush title={ready ? "What will be booked" : "These are fine"}>
          <Lines label="Rows that are fine" lines={right} now={now} reader={reader} />
        </Panel>
      )}

      {!ready && (
        <Panel
          flush
          title="What the file holds"
          about="Its first line names the columns, in any order. A file downloaded from the list of shipments works too."
        >
          <DataTable
            label="Columns of the file"
            rows={columns}
            rowKey={({ name }) => name}
            columns={[
              { title: "Column", width: 28, cell: ({ name }) => name },
              {
                title: "Needed",
                width: 18,
                cell: ({ required }) => (required ? "Yes" : "–"),
              },
              { title: "What goes in it", width: 54, cell: ({ help }) => help || "–" },
            ]}
          />
        </Panel>
      )}
    </>
  );
}
