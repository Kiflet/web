"use client";

import type { Schema } from "@kiflet/api";
import Link from "next/link";
import { useRef } from "react";

import { TextArea } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Back, Columns, PageHead, Panel } from "@/components/ui/panel";
import type { FormAction } from "@/lib/form";
import { count } from "@/lib/format/numbers";
import { ago, dayAndTime } from "@/lib/format/time";

const MOST = 500;

const drivers = (n: number) => `${count(n)} ${n === 1 ? "driver" : "drivers"}`;

function Write({
  action,
  once,
  to,
  quick,
}: {
  action: FormAction;
  once: string;
  // How many it goes to.
  to: number;
  quick: string[];
}) {
  const { state, act, form, busy } = useForm(action, {});
  const text = useRef<HTMLTextAreaElement>(null);
  return (
    <form ref={form} action={act} className="panel flex flex-col gap-4">
      <Problems {...state} />
      <input type="hidden" name="once" value={once} />
      <TextArea
        ref={text}
        name="body"
        label="Your message"
        rows={3}
        maxLength={MOST}
        defaultValue={state.typed?.body}
        error={state.fields?.body}
        hint={`Up to ${MOST} characters. It shows in their app when it is next online. One whose app has been quiet for 15 minutes gets it by SMS too.`}
        required
      />
      <div role="group" aria-label="Messages sent most" className="flex flex-wrap gap-2">
        {quick.map((words) => (
          <button
            key={words}
            type="button"
            className="btn py-2 text-left whitespace-normal"
            onClick={() => {
              if (!text.current) return;
              text.current.value = words;
              text.current.focus();
            }}
          >
            {words}
          </button>
        ))}
      </div>
      <div>
        <Submit busy={busy} doing="Sending…">
          Send to {drivers(to)}
        </Submit>
      </div>
    </form>
  );
}

// A message to every driver with a load, and what was sent before.
export function MessagePage({
  broadcasts: { recipients, quick_messages, sent },
  action,
  once,
  now,
  timeZone,
  base,
}: {
  broadcasts: Schema<"Broadcasts">;
  action: FormAction;
  // Keeps a message that is sent twice from going twice.
  once: string;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const reader = { language: "en", timeZone } as const;
  return (
    <>
      <PageHead
        back={<Back href={`${base}/drivers`}>Drivers</Back>}
        title="Message drivers"
        about="It goes to every driver with a load assigned or under way."
      />
      <Columns
        side={
          <Panel title="Who gets it">
            {recipients.length === 0 ? (
              <p className="text-mute">Nobody right now.</p>
            ) : (
              <ul className="list">
                {recipients.map(({ id, name, last_sync_at, loads, by_sms }) => (
                  <li key={id}>
                    <Link href={`${base}/drivers/${id}`}>{name}</Link>
                    <p className="text-mute">
                      {[
                        `${count(loads)} ${loads === 1 ? "load" : "loads"}`,
                        last_sync_at
                          ? `heard from ${ago(new Date(last_sync_at), now)}`
                          : "never used the app",
                        by_sms && "by SMS too",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        }
      >
        {recipients.length === 0 ? (
          <Panel title="No driver is on the road">
            <p className="text-mute">
              To write to one driver, open their shipment and message them from there.
            </p>
          </Panel>
        ) : (
          <Write
            action={action}
            once={once}
            to={recipients.length}
            quick={quick_messages}
          />
        )}
        <Panel title="Sent before">
          {sent.length === 0 ? (
            <p className="text-mute">Nothing yet.</p>
          ) : (
            <ul className="list">
              {sent.map(({ id, body, sender, at, drivers: reached, by_sms }) => (
                <li key={id}>
                  <p className="wrap-anywhere">{body}</p>
                  <p className="text-mute">
                    {sender} · {dayAndTime(new Date(at), now, reader)} ·{" "}
                    {drivers(reached)}
                    {by_sms > 0 && `, ${count(by_sms)} by SMS too`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </Columns>
    </>
  );
}
