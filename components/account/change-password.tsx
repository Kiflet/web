"use client";

import { CircleCheck } from "lucide-react";

import { TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Note } from "@/components/ui/note";
import { PageHead } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import type { FormAction, FormState } from "@/lib/form";
import { NewPassword } from "./new-password";

export interface PasswordState extends FormState {
  saved?: boolean;
}

// `given` is when they signed in with a password someone gave them: they choose
// their own before anything else.
export function ChangePassword({
  action,
  given,
  start = {},
}: {
  action: FormAction<PasswordState>;
  given?: boolean;
  start?: PasswordState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  return (
    <>
      <PageHead
        title={given ? "Choose your own password" : "Change password"}
        about={
          given &&
          "You signed in with a temporary password. Choose a new one to continue."
        }
      />
      <form
        ref={form}
        action={act}
        className="panel flex w-full max-w-[460px] flex-col gap-4"
      >
        <Problems {...state} />
        {state.saved && (
          <div role="status">
            <Note icon={CircleCheck} tone="good">
              Your password is changed. Every other browser is signed out.
            </Note>
          </div>
        )}
        {!given && (
          <TextField
            name="current_password"
            type="password"
            label="Current password"
            autoComplete="current-password"
            error={state.fields?.current_password}
            required
          />
        )}
        <NewPassword fields={state.fields} />
        <div className="flex flex-wrap items-center gap-4">
          <Submit busy={busy} doing="Saving…">
            Save password
          </Submit>
          {!given && <To href="/app/account">Back to your account</To>}
        </div>
      </form>
    </>
  );
}
