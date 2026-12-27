"use client";

import type { Schema } from "@kiflet/api";
import { KeyRound } from "lucide-react";
import { useEffect, useRef } from "react";

import { AskButton } from "@/components/people/ask-button";
import type { About } from "@/components/people/ask-first";
import { DataTable, type Column } from "@/components/ui/data-table";
import { TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Columns, Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import type { FormAction, FormState } from "@/lib/form";
import { ago, day } from "@/lib/format/time";
import { SettingsHead } from "./head";
import { ShownSecret } from "./shown-once";

type Key = Schema<"ApiKey">;

// What making a key answers: the key itself, this once.
export interface KeyState extends FormState {
  made?: Schema<"ApiKeyMade">;
}

function Made({ made: { api_key, secret } }: { made: Schema<"ApiKeyMade"> }) {
  const box = useRef<HTMLDivElement>(null);
  // It appears above the form that was sent.
  useEffect(() => box.current?.focus(), [api_key.id]);
  return (
    <div ref={box} tabIndex={-1} role="group" aria-label={`The key ${api_key.name}`}>
      <Panel title={api_key.name}>
        {secret ? (
          <>
            <p className="mb-3.5">
              Copy this key now, to where only the system that uses it can read it. It
              won’t be shown again.
            </p>
            <ShownSecret label="The key" value={secret} />
            <p className="mt-3.5">
              Send it with every request: <code>Authorization: Bearer …</code>
            </p>
          </>
        ) : (
          <p>
            This key was shown when it was made. If nobody wrote it down, revoke it and
            make another.
          </p>
        )}
      </Panel>
    </div>
  );
}

const columns = (
  now: Date,
  timeZone: string,
  revoke: About<[id: string]>,
): Column<Key>[] => {
  const on = (at: string) => day(new Date(at), { language: "en", timeZone });
  return [
    {
      title: "Name",
      width: 34,
      cell: ({ name, revoked_at }) => (
        <>
          <span className="font-semibold wrap-anywhere">{name}</span>
          {revoked_at && <span className="under">Revoked {on(revoked_at)}</span>}
        </>
      ),
    },
    {
      title: "Begins with",
      width: 22,
      cell: ({ prefix }) => <code>{prefix}…</code>,
    },
    { title: "Made", width: 16, cell: ({ created_at }) => on(created_at) },
    {
      title: "Last used",
      width: 16,
      cell: ({ last_used_at }) =>
        last_used_at ? ago(new Date(last_used_at), now) : "Never",
    },
    {
      title: "",
      width: 12,
      right: true,
      cell: ({ id, name, actions }) =>
        actions.includes("revoke") && (
          <AskButton
            look="quiet"
            name={name}
            label={`Revoke ${name}`}
            question={{
              title: `Revoke ${name}?`,
              about: "What sends this key is refused at once.",
              verb: "Revoke the key",
              doing: "Revoking…",
              danger: true,
              forGood: true,
              action: revoke.bind(null, id),
            }}
          >
            Revoke
          </AskButton>
        ),
    },
  ];
};

// The keys with which the company's own systems use the API.
export function ApiKeysPage({
  keys: { keys, most, base_url, specification_url },
  make,
  revoke,
  once,
  now,
  timeZone,
  base,
  start = {},
}: {
  keys: Schema<"ApiKeys">;
  make: FormAction<KeyState>;
  revoke: About<[id: string]>;
  // Keeps a form that is sent twice from making two.
  once: string;
  now: Date;
  timeZone: string;
  base: string;
  start?: KeyState;
}) {
  const { state, act, form, busy } = useForm(make, start);
  const working = keys.filter(({ revoked_at }) => !revoked_at).length;
  return (
    <>
      <SettingsHead
        part="settings/api"
        title="API keys"
        about="With one, your own systems book shipments and follow them."
        base={base}
      />
      <Columns
        side={
          <Panel title="Using the API">
            <div className="flex flex-col gap-3">
              <p>
                Requests go to <code className="wrap-anywhere">{base_url}</code>, in JSON.{" "}
                <a href={specification_url}>Its description</a> has every operation and
                field.
              </p>
              <p>
                To be told when a shipment changes, instead of asking, add a{" "}
                <To href={`${base}/settings/webhooks`}>webhook</To>.
              </p>
              <p className="text-mute">
                A key acts for the whole company, by the same rules as this dashboard.
                Keep it out of web pages and phone apps, where anyone could read it.
              </p>
            </div>
          </Panel>
        }
      >
        {state.made && <Made made={state.made} />}
        <section className="panel panel-flush">
          {keys.length === 0 ? (
            <p className="px-5.5 py-5 text-mute">No keys yet.</p>
          ) : (
            <DataTable
              cards
              label="API keys"
              columns={columns(now, timeZone, revoke)}
              rows={keys}
              rowKey={({ id }) => id}
              minWidth={680}
            />
          )}
        </section>
        <Panel title="Make a key">
          {working >= most ? (
            <p className="text-mute">
              You have {most} keys that work, the most a company can. Revoke one to make
              another.
            </p>
          ) : (
            <form ref={form} action={act} className="flex max-w-[560px] flex-col gap-4">
              <Problems {...state} />
              <input type="hidden" name="once" value={once} />
              <TextField
                name="name"
                label="What will use it"
                placeholder="Warehouse system"
                hint="What it does is recorded under this name, in each shipment’s history."
                maxLength={60}
                required
                autoComplete="off"
                defaultValue={state.typed?.name}
                error={state.fields?.name}
              />
              <div>
                <Submit busy={busy} doing="Making…">
                  <KeyRound aria-hidden />
                  Make the key
                </Submit>
              </div>
            </form>
          )}
        </Panel>
      </Columns>
    </>
  );
}
