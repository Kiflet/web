"use client";

import Link from "next/link";

import { Check, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import type { FormAction, FormState } from "@/lib/form";
import { AccountPage } from "./account-page";

export interface SignInState extends FormState {
  // A driver, who has an app of their own.
  driver?: boolean;
}

// `next` is the page they were on their way to.
export function SignIn({
  action,
  next,
  signedOut,
  start = {},
}: {
  action: FormAction<SignInState>;
  next?: string;
  // They have just signed out.
  signedOut?: boolean;
  start?: SignInState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  const { fields = {}, typed = {}, driver } = state;
  return (
    <AccountPage title="Sign in" about="For dispatchers and company owners">
      {signedOut && state === start && (
        <p role="status" className="font-semibold">
          You’re signed out.
        </p>
      )}
      <Problems {...state}>
        {driver && (
          <>
            {" "}
            <a href="/driver/">Open it on your phone</a>.
          </>
        )}
      </Problems>
      <form ref={form} action={act} className="contents">
        {next && <input type="hidden" name="next" value={next} />}
        <TextField
          name="identifier"
          label="Mobile number or email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={typed.identifier}
          error={fields.identifier}
          autoFocus
          required
        />
        <TextField
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={fields.password}
          required
        />
        <Check
          name="remember"
          label="Stay signed in for 30 days"
          hint="On a computer only you use"
          defaultChecked={typed.remember !== undefined}
        />
        <Submit large busy={busy} doing="Signing in…">
          Sign in
        </Submit>
      </form>
      <div className="flex flex-wrap justify-between gap-3">
        <Link href="/forgot" prefetch={false}>
          Forgot your password?
        </Link>
        <Link href="/signup" prefetch={false}>
          Start a free trial
        </Link>
      </div>
      <p className="border-t-[1.5px] border-rule pt-4 text-mute">
        Driver? Open <a href="/driver/">the driver app</a> on your phone. Waiting for a
        load?{" "}
        <Link href="/track" prefetch={false}>
          Track it
        </Link>
        .
      </p>
    </AccountPage>
  );
}
