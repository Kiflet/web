"use client";

import { Clock } from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Note } from "@/components/ui/note";
import type { FormAction, FormState } from "@/lib/form";
import { AccountPage } from "./account-page";
import { NewPassword } from "./new-password";

export interface RecoverState extends FormState {
  // Where a link or a code has been sent. Without `to`, they have a code and
  // came for the form.
  sent?: { by: "email" | "sms"; to?: string };
}

const SignInInstead = () => (
  <Link href="/login" prefetch={false}>
    Back to sign in
  </Link>
);

// Getting back in without the password: a link by email, or a code by text and
// the new password in the same form. `expired` is when an emailed link led here.
export function Recover({
  action,
  start = {},
  expired,
}: {
  action: FormAction<RecoverState>;
  start?: RecoverState;
  expired?: boolean;
}) {
  const { state, act, form, busy } = useForm(action, start);
  const { fields = {}, typed = {}, sent } = state;

  if (sent?.by === "email")
    return (
      <AccountPage title="Check your email">
        <p role="status">
          If <strong>{sent.to}</strong> belongs to a Kiflet account and has been
          confirmed, we’ve sent it a link to choose a new password. The link works once,
          within the hour.
        </p>
        <p className="text-mute">
          Nothing arrived? Check your spam folder, and that this is the address you sign
          in with. If you never confirmed it, <a href="/forgot">use your phone number</a>{" "}
          instead. Your company’s administrator can also give you a temporary password.
        </p>
        <SignInInstead />
      </AccountPage>
    );

  if (sent)
    return (
      <AccountPage
        title="Choose a new password"
        about={
          sent.to ? (
            <>
              If <strong>{sent.to}</strong> belongs to an office account, we’ve texted it
              a 6-digit code. It works once, within 10 minutes.
            </>
          ) : (
            "Enter the code we texted to your phone, and a new password. You’ll be signed in here, and signed out everywhere else."
          )
        }
      >
        <Problems {...state} />
        <form key="code" ref={form} action={act} className="contents">
          <TextField
            name="phone"
            type="tel"
            label="Mobile number"
            autoComplete="username"
            defaultValue={typed.phone ?? sent.to}
            error={fields.phone}
            required
          />
          <TextField
            code
            name="code"
            label="Code"
            maxLength={6}
            defaultValue={typed.code}
            error={fields.code}
            autoFocus
            required
          />
          <NewPassword fields={fields} />
          <Submit large busy={busy} doing="Saving…">
            Save and sign in
          </Submit>
        </form>
        <div className="flex flex-wrap justify-between gap-3">
          {/* Not a Link: it loads the page anew, which starts over. */}
          <a href="/forgot">Ask for a new code</a>
          <SignInInstead />
        </div>
      </AccountPage>
    );

  return (
    <AccountPage
      title="Reset your password"
      about="Enter the email address or phone number you sign in with. We’ll email a link to a confirmed address, or text a code to your phone."
    >
      {expired && state === start && (
        <Note icon={Clock} tone="late">
          This link has expired or has already been used. A link works once, within the
          hour. Ask for a new one here.
        </Note>
      )}
      <Problems {...state} />
      <form key="who" ref={form} action={act} className="contents">
        <TextField
          name="identifier"
          label="Email or mobile number"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={typed.identifier}
          error={fields.identifier}
          autoFocus
          required
        />
        <Submit large busy={busy} doing="One moment…">
          Continue
        </Submit>
      </form>
      <p className="text-mute">
        Neither works? Ask your company’s administrator for a temporary password.
      </p>
      <SignInInstead />
    </AccountPage>
  );
}
