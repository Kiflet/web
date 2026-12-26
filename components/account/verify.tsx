"use client";

import { MessageSquare } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Note } from "@/components/ui/note";
import type { FormAction, FormState } from "@/lib/form";
import { AccountPage } from "./account-page";

export interface VerifyState extends FormState {
  // A new code has been asked for.
  resent?: boolean;
}

// The code texted to someone signing up, which creates their company. Another
// is asked for with the same form, sent with `resend`.
export function Verify({
  action,
  company,
  phone,
  start = {},
}: {
  action: FormAction<VerifyState>;
  company: string;
  phone: string;
  start?: VerifyState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  return (
    <AccountPage
      title="Confirm your phone"
      about={
        <>
          We’ve texted a 6-digit code to <strong>{phone}</strong>. Enter it to create{" "}
          {company}.
        </>
      }
    >
      <Problems {...state} />
      {state.resent && (
        <div role="status">
          <Note icon={MessageSquare} tone="good">
            A new code is on its way. Use the latest one you receive.
          </Note>
        </div>
      )}
      <form ref={form} action={act} className="contents">
        <TextField
          code
          name="code"
          label="Code"
          maxLength={6}
          error={state.fields?.code}
          autoFocus
          required
        />
        <Submit large busy={busy} doing="One moment…">
          Create account
        </Submit>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="submit"
            look="quiet"
            name="resend"
            value="1"
            formNoValidate
            disabled={busy}
          >
            Send a new code
          </Button>
          <Link href="/signup" prefetch={false}>
            Change your details
          </Link>
        </div>
      </form>
    </AccountPage>
  );
}
