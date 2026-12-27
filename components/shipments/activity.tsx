"use client";

import type { Schema } from "@kiflet/api";
import { Download, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Check, TextArea } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import type { FormAction } from "@/lib/form";
import { count } from "@/lib/format/numbers";
import { capitalised, dayAndTime, type Reader } from "@/lib/format/time";
import { History } from "./history";

const MOST = 1000;

// A message to the driver, or a note that only the office sees.
function Write({
  driver,
  quick,
  action,
  once,
}: {
  // Whom a message can go to.
  driver?: string;
  quick: string[];
  action: FormAction;
  once: string;
}) {
  const { state, act, form, busy } = useForm(action, {});
  const text = useRef<HTMLTextAreaElement>(null);
  const start = state.typed?.to ?? "driver";
  const [to, setTo] = useState(start);
  // A form that was answered goes back to what it starts with, and so does this.
  const [answered, setAnswered] = useState(state);
  if (answered !== state) {
    setAnswered(state);
    setTo(start);
  }
  // Someone who came to write starts at once.
  useEffect(() => {
    if (window.location.hash === "#message") text.current?.focus();
  }, []);
  const toDriver = driver !== undefined && to === "driver";
  return (
    <form ref={form} action={act} className="flex flex-col gap-4">
      <Problems {...state} />
      <input type="hidden" name="once" value={once} />
      {driver ? (
        <fieldset className="flex flex-wrap gap-x-7 gap-y-3">
          <legend className="sr-only">Whom it is for</legend>
          {[
            { value: "driver", label: `To ${driver}` },
            { value: "office", label: "A note for the office" },
          ].map(({ value, label }) => (
            <Check
              key={value}
              type="radio"
              name="to"
              value={value}
              label={label}
              defaultChecked={start === value}
              onChange={() => setTo(value)}
            />
          ))}
        </fieldset>
      ) : (
        <input type="hidden" name="to" value="office" />
      )}
      <TextArea
        ref={text}
        id="message"
        name="text"
        label={toDriver ? "Your message" : "Your note"}
        rows={3}
        maxLength={MOST}
        defaultValue={state.typed?.text}
        error={state.fields?.text}
        hint={
          toDriver
            ? "It shows in their app. When the app has been quiet for 15 minutes, it goes by SMS too."
            : "Only your office sees it."
        }
        required
      />
      {toDriver && (
        <>
          <div
            role="group"
            aria-label="Messages sent most"
            className="flex flex-wrap gap-2"
          >
            {quick.map((words) => (
              <Button
                key={words}
                className="py-2 text-left whitespace-normal"
                onClick={() => {
                  if (!text.current) return;
                  text.current.value = words;
                  text.current.focus();
                }}
              >
                {words}
              </Button>
            ))}
          </div>
          <Check name="sms" value="1" label="By SMS in any case" />
        </>
      )}
      <div>
        <Submit busy={busy} doing={toDriver ? "Sending…" : "Saving…"}>
          {toDriver ? (
            <>
              <Send aria-hidden />
              Send it
            </>
          ) : (
            "Save the note"
          )}
        </Submit>
      </div>
    </form>
  );
}

function Positions({
  id,
  positions: { positions, total, capped },
  now,
  reader,
}: {
  id: string;
  positions: Schema<"TripPositions">;
  now: Date;
  reader: Reader;
}) {
  if (positions.length === 0)
    return (
      <Panel title="Where the phone was">
        <p className="text-mute">
          No positions yet. They come from the driver’s phone once the trip starts.
        </p>
      </Panel>
    );
  const words = `${count(total)} ${total === 1 ? "position" : "positions"}`;
  return (
    <Panel
      flush
      title="Where the phone was"
      about={[
        capped ? `The newest ${words}` : words,
        total > positions.length && `. The newest ${count(positions.length)} are listed`,
      ]
        .filter(Boolean)
        .join("")}
      actions={
        <a className="btn" href={`/api/v1/shipments/${id}/positions.csv`} download>
          <Download aria-hidden />
          Every one, as a spreadsheet
        </a>
      }
    >
      <details>
        <summary className="cursor-pointer border-t-[1.5px] border-rule px-5.5 py-3.5 font-semibold">
          Show the list
        </summary>
        <DataTable
          label="Positions"
          rows={positions}
          rowKey={({ at, lat, lng }) => `${at} ${lat} ${lng}`}
          minWidth={620}
          columns={[
            {
              title: "Recorded",
              width: 26,
              cell: ({ at }) => capitalised(dayAndTime(new Date(at), now, reader)),
            },
            {
              title: "Latitude, longitude",
              width: 32,
              cell: ({ lat, lng }) => (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=14/${lat}/${lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mono"
                >
                  {lat.toFixed(5)}, {lng.toFixed(5)}
                </a>
              ),
            },
            {
              title: "Accuracy",
              width: 14,
              right: true,
              cell: ({ accuracy_m: m }) => (m === null ? "–" : `${count(m)} m`),
            },
            {
              title: "Speed",
              width: 14,
              right: true,
              cell: ({ speed_kph: kph }) => (kph === null ? "–" : `${count(kph)} km/h`),
            },
            {
              title: "Battery",
              width: 14,
              right: true,
              cell: ({ battery }) => (battery === null ? "–" : `${battery}%`),
            },
          ]}
        />
      </details>
    </Panel>
  );
}

export function Activity({
  id,
  driver,
  can,
  quick,
  timeline,
  positions,
  write,
  once,
  now,
  reader,
}: {
  id: string;
  driver?: string;
  // Whether something can still be written: not once it is over.
  can: { message: boolean; note: boolean };
  quick: string[];
  timeline: Schema<"TimelineItem">[];
  positions: Schema<"TripPositions">;
  write: FormAction;
  once: string;
  now: Date;
  reader: Reader;
}) {
  return (
    <>
      {can.note && (
        <Panel title={can.message ? "Write to the driver, or a note" : "Write a note"}>
          <Write
            driver={can.message ? driver : undefined}
            quick={quick}
            action={write}
            once={once}
          />
        </Panel>
      )}
      <Panel title="Everything that happened" about="Newest first">
        <History items={timeline} now={now} reader={reader} />
      </Panel>
      <Positions id={id} positions={positions} now={now} reader={reader} />
    </>
  );
}
