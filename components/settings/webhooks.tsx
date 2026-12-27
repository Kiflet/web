"use client";

import type { Schema } from "@kiflet/api";
import Link from "next/link";

import { DataTable, type Column } from "@/components/ui/data-table";
import { Check, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Columns, Panel } from "@/components/ui/panel";
import type { FormAction, FormState } from "@/lib/form";
import { ago } from "@/lib/format/time";
import { SettingsHead } from "./head";

type Webhook = Schema<"Webhook">;

export const eventField = (code: string) => `event-${code}`;

// Where it is, and what it is told of.
export function WebhookFields({
  state: { fields = {}, typed, now = {} },
  webhook,
  events,
}: {
  state: FormState;
  webhook?: Webhook;
  events: Schema<"CodeLabel">[];
}) {
  // A new one is told of everything, unless they say otherwise.
  const was = (event: string) =>
    webhook ? webhook.events.some(({ code }) => code === event) : true;
  return (
    <>
      <TextField
        name="url"
        type="url"
        label="Address"
        placeholder="https://"
        hint="It begins with https:// and can be reached from the internet."
        required
        autoComplete="off"
        defaultValue={typed?.url ?? webhook?.url}
        error={fields.url}
        now={now.url}
      />
      <fieldset aria-describedby={fields.events ? "events-error" : undefined}>
        <legend className="font-semibold">Tell it when</legend>
        {events.map(({ code, label }) => {
          const on = typed ? typed[eventField(code)] === "on" : was(code);
          return (
            <Check
              key={`${code} ${on}`}
              name={eventField(code)}
              label={label}
              hint={code}
              defaultChecked={on}
            />
          );
        })}
        {fields.events && (
          <p id="events-error" className="field-error">
            {fields.events}
          </p>
        )}
      </fieldset>
    </>
  );
}

const columns = (now: Date, base: string): Column<Webhook>[] => [
  {
    title: "Address",
    width: 46,
    cell: ({ id, url, active, failed_this_week }) => (
      <>
        <Link href={`${base}/settings/webhooks/${id}`} className="wrap-anywhere">
          {url}
        </Link>
        {(!active || failed_this_week > 0) && (
          <span className="under">
            {!active && "Paused"}
            {!active && failed_this_week > 0 && " · "}
            {failed_this_week > 0 && (
              <span className="text-bad-ink">
                {failed_this_week} {failed_this_week === 1 ? "message" : "messages"}{" "}
                failed this week
              </span>
            )}
          </span>
        )}
      </>
    ),
  },
  {
    title: "Told of",
    width: 36,
    cell: ({ events }) => (
      <ul>
        {events.map(({ code, label }) => (
          <li key={code}>{label}</li>
        ))}
      </ul>
    ),
  },
  {
    title: "Last delivered",
    width: 18,
    cell: ({ last_delivered_at }) =>
      last_delivered_at ? ago(new Date(last_delivered_at), now) : "Never",
  },
];

// The company's own systems that are told when its shipments change.
export function WebhooksPage({
  webhooks: { webhooks, events, most },
  add,
  once,
  now,
  base,
  start = {},
}: {
  webhooks: Schema<"Webhooks">;
  add: FormAction;
  // Keeps a form that is sent twice from adding two.
  once: string;
  now: Date;
  base: string;
  start?: FormState;
}) {
  const { state, act, form, busy } = useForm(add, start);
  return (
    <>
      <SettingsHead
        part="settings/webhooks"
        title="Webhooks"
        about="Your own systems are told at these addresses when a shipment changes, as it happens."
        base={base}
      />
      <Columns
        side={
          <Panel title="How they work">
            <div className="flex flex-col gap-3">
              <p>
                Each message is a POST of JSON: its <code>type</code>, a{" "}
                <code>timestamp</code>, and in <code>data</code> the shipment, as the API
                sends it, with what happened to it.
              </p>
              <p>
                Answer with a 2xx status within 10 seconds. Otherwise it is sent again,
                several times over about a day. What was sent, and how it was answered, is
                on each webhook’s page for 30 days.
              </p>
              <p>
                Messages are signed as{" "}
                <a href="https://www.standardwebhooks.com" rel="noopener">
                  Standard Webhooks
                </a>{" "}
                describes, so its libraries can check them with the webhook’s secret.
              </p>
            </div>
          </Panel>
        }
      >
        <section className="panel panel-flush">
          {webhooks.length === 0 ? (
            <p className="px-5.5 py-5 text-mute">No webhooks yet.</p>
          ) : (
            <DataTable
              cards
              label="Webhooks"
              columns={columns(now, base)}
              rows={webhooks}
              rowKey={({ id }) => id}
              minWidth={640}
            />
          )}
        </section>
        <Panel title="Add a webhook">
          {webhooks.length >= most ? (
            <p className="text-mute">
              You have {most}, the most a company can. Remove one to add another.
            </p>
          ) : (
            <form ref={form} action={act} className="flex max-w-[640px] flex-col gap-4">
              <Problems {...state} />
              <input type="hidden" name="once" value={once} />
              <WebhookFields state={state} events={events} />
              <div>
                <Submit busy={busy} doing="Adding…">
                  Add the webhook
                </Submit>
              </div>
            </form>
          )}
        </Panel>
      </Columns>
    </>
  );
}
