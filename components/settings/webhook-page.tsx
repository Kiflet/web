"use client";

import type { Schema } from "@kiflet/api";
import Link from "next/link";
import { useState, useTransition } from "react";

import { AskButton } from "@/components/people/ask-button";
import type { PersonAction } from "@/components/people/ask-first";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { Act, Problems, Submit, useForm } from "@/components/ui/form";
import { Back, Columns, PageHead, Panel } from "@/components/ui/panel";
import { address } from "@/lib/address";
import { cx } from "@/lib/cx";
import type { FormAction } from "@/lib/form";
import { count } from "@/lib/format/numbers";
import { capitalised, day, dayAndTime } from "@/lib/format/time";
import { ShownSecret } from "./shown-once";
import { WebhookFields } from "./webhooks";

type Webhook = Schema<"Webhook">;
type Delivery = Schema<"WebhookDelivery">;

export interface WebhookActions {
  save: FormAction;
  test: FormAction;
  pause: FormAction;
  resume: FormAction;
  newSecret: PersonAction;
  // Asks for the secret; nothing when it can't be had.
  secret: () => Promise<string | undefined>;
  remove: PersonAction;
  resend: (delivery: string, ...args: Parameters<FormAction>) => ReturnType<FormAction>;
}

const colours: Record<string, string> = {
  delivered: "text-good-ink",
  failed: "text-bad-ink",
};

const code = "max-h-80 overflow-auto rounded-panel bg-sunk px-4 py-3 font-mono text-sm";

// What was sent, and how it was answered.
function Details({
  delivery,
  resend,
}: {
  delivery: Delivery;
  resend: WebhookActions["resend"];
}) {
  const { id, event, error, message_id, payload, response_status, response_body } =
    delivery;
  return (
    <Dialog
      trigger={<Button look="quiet">Details</Button>}
      title={event.label}
      leave="Close"
    >
      <div className="mt-3 flex flex-col gap-3">
        {error && <p className="text-bad-ink">{error}</p>}
        <div>
          <h3>Sent</h3>
          <p className="wrap-anywhere text-mute">webhook-id: {message_id}</p>
          <pre tabIndex={0} aria-label="What was sent" className={cx(code, "mt-1.5")}>
            {JSON.stringify(payload, null, 2)}
          </pre>
        </div>
        {response_status !== null && (
          <div>
            <h3>Answered {response_status}</h3>
            {response_body && (
              <pre tabIndex={0} aria-label="The answer" className={cx(code, "mt-1.5")}>
                {response_body}
              </pre>
            )}
          </div>
        )}
        {delivery.actions.includes("resend") && (
          <Act action={resend.bind(null, id)} doing="Sending…">
            Send it again
          </Act>
        )}
      </div>
    </Dialog>
  );
}

function Result({
  delivery,
  when,
}: {
  delivery: Delivery;
  when: (at: string) => string;
}) {
  const { status, attempts, next_attempt_at, response_status, took_ms } = delivery;
  const about = [
    response_status,
    took_ms !== null && `${count(took_ms)} ms`,
    attempts > 1 && `${attempts} tries`,
    status.code === "retrying" && next_attempt_at && `next ${when(next_attempt_at)}`,
  ].filter(Boolean);
  return (
    <>
      <span className={cx("font-semibold", colours[status.code])}>{status.label}</span>
      {about.length > 0 && <span className="under">{about.join(" · ")}</span>}
    </>
  );
}

const columns = (
  when: (at: string) => string,
  base: string,
  resend: WebhookActions["resend"],
): Column<Delivery>[] => [
  { title: "When", width: 20, cell: ({ at }) => capitalised(when(at)) },
  {
    title: "What",
    width: 40,
    cell: ({ event, shipment }) => (
      <>
        {event.label}
        {shipment && (
          <span className="under">
            <Link href={`${base}/shipments/${shipment.id}`} className="number">
              {shipment.tracking_number}
            </Link>
          </span>
        )}
      </>
    ),
  },
  {
    title: "Result",
    width: 26,
    cell: (delivery) => <Result delivery={delivery} when={when} />,
  },
  {
    title: "",
    width: 14,
    right: true,
    cell: (delivery) => <Details delivery={delivery} resend={resend} />,
  },
];

// What each message is signed with. It is asked for only when someone wants to see it.
function Secret({ ask, roll }: { ask: WebhookActions["secret"]; roll: PersonAction }) {
  const [shown, show] = useState<{ secret?: string }>();
  const [asking, start] = useTransition();
  const reveal = () =>
    start(async () => {
      const secret = await ask();
      show({ secret });
    });
  return (
    <Panel title="Secret" about="Every message is signed with it.">
      <div className="flex flex-col gap-3.5">
        {shown?.secret && <ShownSecret label="The secret" value={shown.secret} />}
        {shown && !shown.secret && (
          <p role="alert" className="text-bad-ink">
            It couldn’t be fetched. Try again.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          {shown?.secret ? (
            <Button onClick={() => show(undefined)}>Hide the secret</Button>
          ) : (
            <Button onClick={reveal} disabled={asking}>
              Show the secret
            </Button>
          )}
          <AskButton
            look="quiet"
            name="the secret"
            question={{
              title: "Make a new secret?",
              about:
                "Every message is signed with the new one from then on, those sent again included. Change it on the system that receives them straight after.",
              verb: "Make a new secret",
              doing: "Making…",
              action: async (before, form) => {
                const state = await roll(before, form);
                if (state.said) reveal();
                return state;
              },
            }}
          >
            Make a new one
          </AskButton>
        </div>
        <p className="text-mute">
          To check a message, compute the HMAC-SHA256 of its <code>webhook-id</code>, its{" "}
          <code>webhook-timestamp</code> and its body, joined by dots, with the part of
          the secret after <code>whsec_</code> decoded from base64. In base64 it is what{" "}
          <code>webhook-signature</code> has after <code>v1,</code>. Refuse a message more
          than five minutes old, and one whose <code>webhook-id</code> you had before.
        </p>
      </div>
    </Panel>
  );
}

// One webhook: what it was sent, its address and events, and its secret.
export function WebhookPage({
  webhook,
  version,
  events,
  deliveries: { deliveries, page, more },
  actions,
  now,
  timeZone,
  base,
}: {
  webhook: Webhook;
  version?: string;
  events: Schema<"CodeLabel">[];
  deliveries: Schema<"WebhookDeliveries">;
  actions: WebhookActions;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const { id, url, active, created_at } = webhook;
  const { state, act, form, busy } = useForm(actions.save, {});
  const list = `${base}/settings/webhooks`;
  const can = (action: string) => webhook.actions.includes(action);
  const words = { language: "en" as const, timeZone };
  const older = (page: number) =>
    address(`${list}/${id}`, { page: page > 1 ? page : undefined });
  return (
    <>
      <PageHead
        back={<Back href={list}>Webhooks</Back>}
        title={url}
        about={`${active ? "It is told as it happens" : "Paused: its messages wait until it is resumed"} · added ${day(new Date(created_at), words)}`}
        actions={
          <>
            {can("test") && (
              <Act action={actions.test} doing="Sending…">
                Send a test
              </Act>
            )}
            {can("pause") && (
              <Act action={actions.pause} doing="Pausing…">
                Pause
              </Act>
            )}
            {can("resume") && (
              <Act action={actions.resume} doing="Resuming…">
                Resume
              </Act>
            )}
          </>
        }
      />
      <Columns
        side={
          <>
            <Secret ask={actions.secret} roll={actions.newSecret} />
            {can("delete") && (
              <Panel title="Remove">
                <p className="mb-3.5 text-mute">
                  Nothing more is sent to it, and what it was sent goes too.
                </p>
                <AskButton
                  look="danger"
                  name={url}
                  question={{
                    title: "Remove this webhook?",
                    about: `${url} isn’t told of anything more. Its messages go too, those that wait included.`,
                    verb: "Remove the webhook",
                    doing: "Removing…",
                    danger: true,
                    forGood: true,
                    action: actions.remove,
                  }}
                >
                  Remove the webhook
                </AskButton>
              </Panel>
            )}
          </>
        }
      >
        <Panel title="Messages" about="Those of the last 30 days, newest first." flush>
          {deliveries.length === 0 ? (
            <p className="px-5.5 pb-5 text-mute">
              Nothing was sent yet. Send a test to try the address.
            </p>
          ) : (
            <DataTable
              cards
              label="Messages"
              columns={columns(
                (at) => dayAndTime(new Date(at), now, words),
                base,
                actions.resend,
              )}
              rows={deliveries}
              rowKey={({ id }) => id}
              minWidth={620}
            />
          )}
          {(page > 1 || more) && (
            <nav
              aria-label="Older and newer"
              className="flex justify-between gap-3 px-5.5 py-4"
            >
              {page > 1 && (
                <Link href={older(page - 1)} className="btn">
                  Newer
                </Link>
              )}
              {more && (
                <Link href={older(page + 1)} className="btn ml-auto">
                  Older
                </Link>
              )}
            </nav>
          )}
        </Panel>
        {can("edit") && (
          <Panel title="Address and events">
            <form ref={form} action={act} className="flex max-w-[640px] flex-col gap-4">
              <Problems {...state} />
              <input
                type="hidden"
                name="version"
                value={state.version ?? version ?? ""}
              />
              <WebhookFields state={state} webhook={webhook} events={events} />
              <div>
                <Submit busy={busy} doing="Saving…">
                  Save
                </Submit>
              </div>
            </form>
          </Panel>
        )}
      </Columns>
    </>
  );
}
