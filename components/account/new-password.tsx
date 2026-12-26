"use client";

import { TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import type { FormAction, FormState } from "@/lib/form";
import { AccountPage } from "./account-page";

// A new password, typed twice.
export function NewPassword({ fields = {} }: Pick<FormState, "fields">) {
  return (
    <>
      <TextField
        name="new_password"
        type="password"
        label="New password"
        autoComplete="new-password"
        minLength={8}
        hint="At least 8 characters."
        error={fields.new_password}
        required
      />
      <TextField
        name="confirm_password"
        type="password"
        label="Repeat it"
        autoComplete="new-password"
        error={fields.confirm_password}
        required
      />
    </>
  );
}

export interface ResetState extends FormState {
  // The link was used, or ran out, while the page was open.
  gone?: boolean;
}

// Choosing a new password, from the link in an email.
export function ResetByLink({
  action,
  name,
  email,
  start = {},
}: {
  action: FormAction<ResetState>;
  name: string;
  email: string;
  start?: ResetState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  return (
    <AccountPage
      title="Choose a new password"
      about={`For ${name}. You’ll be signed in here, and signed out everywhere else.`}
    >
      <Problems {...state}>
        {state.gone && (
          <>
            {" "}
            <a href="/forgot">Ask for a new one</a>.
          </>
        )}
      </Problems>
      <form ref={form} action={act} className="contents">
        {/* For the browser's own list of passwords. */}
        <input
          type="email"
          name="username"
          value={email}
          autoComplete="username"
          readOnly
          hidden
        />
        <NewPassword fields={state.fields} />
        <Submit large busy={busy} doing="Saving…">
          Save and sign in
        </Submit>
      </form>
    </AccountPage>
  );
}
