"use client";

import type { Schema } from "@kiflet/api";

import { Check, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import type { FormAction, FormState } from "@/lib/form";
import { Notifications } from "./notifications";

type Person = Schema<"Me">["person"];

export function Details({
  person,
  action,
  start = {},
}: {
  person: Person;
  action: FormAction;
  start?: FormState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  const { fields = {}, typed = {} } = state;
  const { name, email, email_confirmed, phone } = person;
  const about = email_confirmed
    ? "Confirmed. Password resets, invoices and receipts are sent here."
    : `Not confirmed yet: open the link we sent to ${email}.`;
  return (
    <Panel title="Your details">
      <form ref={form} action={act} className="flex max-w-[460px] flex-col gap-4">
        <Problems {...state} />
        <TextField
          name="full_name"
          label="Full name"
          autoComplete="name"
          defaultValue={typed.full_name ?? name}
          error={fields.full_name}
          required
        />
        <TextField
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          defaultValue={typed.email ?? email}
          error={fields.email}
          hint={email ? `${about} A new address has to be confirmed again.` : undefined}
        />
        <TextField
          name="phone"
          type="tel"
          label="Mobile number"
          autoComplete="tel"
          defaultValue={typed.phone ?? phone}
          error={fields.phone}
          hint="You can sign in with your email or this number."
        />
        <div>
          <Submit busy={busy} doing="Saving…">
            Save
          </Submit>
        </div>
      </form>
    </Panel>
  );
}

// How alerts reach someone when they aren't looking at the page.
export function AlertChoices({
  alerts,
  confirmed,
  action,
}: {
  alerts: Schema<"AlertEmail">[];
  // Whether their email address is.
  confirmed: boolean;
  action: FormAction;
}) {
  const { state, act, form, busy } = useForm(action, {});
  return (
    <Panel title="Alerts">
      <Notifications />
      <form ref={form} action={act}>
        <Problems {...state} />
        <fieldset>
          <legend className="font-semibold">Email me these alerts</legend>
          {!confirmed && (
            <p className="text-mute">They start once your email address is confirmed.</p>
          )}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-x-6">
            {alerts.map(({ code, label, emailed }) => (
              <Check
                key={code}
                name="alert"
                value={code}
                label={label}
                defaultChecked={emailed}
              />
            ))}
          </div>
        </fieldset>
        <div className="mt-3">
          <Submit busy={busy} doing="Saving…">
            Save alert emails
          </Submit>
        </div>
      </form>
    </Panel>
  );
}
