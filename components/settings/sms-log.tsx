"use client";

import type { Schema } from "@kiflet/api";
import { MessageSquareText } from "lucide-react";

import { DataTable, type Column } from "@/components/ui/data-table";
import { TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Note } from "@/components/ui/note";
import { Pages } from "@/components/ui/pages";
import { Columns, Facts, Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import { address } from "@/lib/address";
import { cx } from "@/lib/cx";
import type { FormAction, FormState } from "@/lib/form";
import { count } from "@/lib/format/numbers";
import { capitalised, dayAndTime } from "@/lib/format/time";
import { SettingsHead } from "./head";

type Text = Schema<"SmsMessage">;

// What came of a text that was received as if from a driver.
export interface SimulatedState extends FormState {
  came?: Schema<"SmsSimulated">;
}

const colours: Record<string, string> = {
  delivered: "text-good-ink",
  failed: "text-bad-ink",
  undelivered: "text-bad-ink",
};

const columns = (now: Date, timeZone: string, base: string): Column<Text>[] => [
  {
    title: "When",
    width: 18,
    cell: ({ at }) =>
      capitalised(dayAndTime(new Date(at), now, { language: "en", timeZone })),
  },
  {
    title: "Phone",
    width: 18,
    cell: ({ incoming, phone }) => `${incoming ? "From" : "To"} ${phone}`,
  },
  {
    title: "Text",
    width: 44,
    cell: ({ body, shipment }) => (
      <>
        {body === null ? (
          <span className="text-mute">A code or a password, which isn’t shown</span>
        ) : (
          <span className="wrap-anywhere">{body}</span>
        )}
        {shipment && (
          <span className="under">
            <To href={`${base}/shipments/${shipment.id}`} className="number">
              {shipment.tracking_number}
            </To>
          </span>
        )}
      </>
    ),
  },
  {
    title: "Status",
    width: 20,
    cell: ({ incoming, status, error, attempts, parts }) => (
      <>
        <span className={cx("font-semibold", colours[status.code])}>{status.label}</span>
        <span className="under">
          {[error, attempts > 1 && `${attempts} tries`, !incoming && `${parts} SMS`]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </>
    ),
  },
];

// Where texts only pretend to go out: a driver's, to see what comes of it.
function Simulate({ simulate }: { simulate: FormAction<SimulatedState> }) {
  const { state, act, form, busy } = useForm(simulate, {});
  const { typed, fields = {}, came } = state;
  return (
    <Panel
      title="Try a driver’s text"
      about="On this server texts aren’t really sent. This one is received as if from a phone."
    >
      <form ref={form} action={act} className="flex flex-col gap-4">
        <Problems {...state} />
        <div className="flex flex-wrap gap-4">
          <TextField
            name="from"
            type="tel"
            label="From"
            placeholder="0912…"
            required
            className="flex-[1_1_180px]"
            defaultValue={typed?.from}
            error={fields.from}
          />
          <TextField
            name="body"
            label="Text"
            placeholder="ET 1234 3"
            maxLength={160}
            required
            className="flex-[2_1_220px]"
            defaultValue={typed?.body}
            error={fields.body}
          />
        </div>
        <div>
          <Submit busy={busy} doing="Receiving…">
            Receive it
          </Submit>
        </div>
      </form>
      {came && (
        <div role="status" className="mt-4">
          <Note icon={MessageSquareText}>
            {came.detail}
            {came.reply && <> They are answered: “{came.reply}”</>}
          </Note>
        </div>
      )}
    </Panel>
  );
}

// Every text that was sent and received, and what a driver can text.
export function SmsLogPage({
  log: { messages, page, per_page, total, number, report_codes, can_simulate },
  simulate,
  now,
  timeZone,
  base,
}: {
  log: Schema<"SmsLog">;
  simulate: FormAction<SimulatedState>;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const here = `${base}/settings/sms`;
  return (
    <>
      <SettingsHead
        part="settings/sms"
        title="SMS log"
        about={
          total === 1
            ? "One text sent or received"
            : `${count(total)} texts sent and received`
        }
        base={base}
      />
      <Columns
        side={
          <Panel title="Reports by SMS">
            <p className="mb-3.5">
              A driver without data texts <code>ET&nbsp;1234&nbsp;3</code> to{" "}
              {number ? <strong>{number}</strong> : "your SMS number"}: the last four of
              the tracking number, a code, and a note if they like. With one load, the
              code alone is enough.
            </p>
            <Facts
              facts={[
                ...report_codes.map(({ code, label }): [string, string] => [code, label]),
                ["HELP", "The list of codes"],
              ]}
            />
            {!number && (
              <p className="mt-3.5 text-mute">
                There is no number yet for them to text. Ask Kiflet for one.
              </p>
            )}
          </Panel>
        }
      >
        {can_simulate && <Simulate simulate={simulate} />}
        <section className="panel panel-flush">
          {messages.length === 0 ? (
            <p className="px-5.5 py-5 text-mute">
              {page > 1 ? "Nothing is on this page any more." : "No texts yet."}
            </p>
          ) : (
            <DataTable
              cards
              label="Texts"
              columns={columns(now, timeZone, base)}
              rows={messages}
              rowKey={({ id }) => id}
              minWidth={760}
            />
          )}
          <Pages
            page={page}
            perPage={per_page}
            total={total}
            href={(page) => address(here, { page: page > 1 ? page : undefined })}
          />
        </section>
      </Columns>
    </>
  );
}
