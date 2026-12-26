"use client";

import { Clock } from "lucide-react";
import Link from "next/link";

import { Select, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Note } from "@/components/ui/note";
import type { FormAction, FormState } from "@/lib/form";
import { count, money } from "@/lib/format/numbers";
import { AccountPage } from "./account-page";

export interface SignUpChoices {
  towns: string[];
  trialDays: number;
  trialDrivers: number;
  // What a company can pay for by itself, without VAT.
  plans: { code: string; name: string; monthlySantim: number; annualSantim: number }[];
}

const price = (santim: number) => money(santim).replace(".00", "");

// A company, its first admin and its plan. `expired` is when they come back too
// late for the code they were texted.
export function SignUp({
  action,
  choices,
  start = {},
  expired,
}: {
  action: FormAction;
  choices: SignUpChoices;
  start?: FormState;
  expired?: boolean;
}) {
  const { state, act, form, busy } = useForm(action, start);
  const { fields = {}, typed = {} } = state;
  const { towns, trialDays, trialDrivers, plans } = choices;
  const plan = typed.plan ?? "trial:monthly";
  const city = typed.city ?? "Addis Ababa";
  return (
    <AccountPage
      title="Start your free trial"
      about={`Free for ${trialDays} days, with up to ${count(trialDrivers)} drivers. No payment needed.`}
    >
      {expired && state === start && (
        <Note icon={Clock} tone="late">
          That sign-up has expired. Fill it in again to get a new code.
        </Note>
      )}
      <Problems {...state} />
      <form ref={form} action={act} className="contents">
        <TextField
          name="company"
          label="Company name"
          autoComplete="organization"
          defaultValue={typed.company}
          error={fields.company}
          required
        />
        <Select
          // A form that is sent back resets a list to the choice it began with.
          key={`city ${city}`}
          name="city"
          label="Main town"
          defaultValue={city}
          error={fields.city}
        >
          {towns.map((town) => (
            <option key={town}>{town}</option>
          ))}
        </Select>
        <TextField
          name="full_name"
          label="Your name"
          autoComplete="name"
          defaultValue={typed.full_name}
          error={fields.full_name}
          required
        />
        <TextField
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          defaultValue={typed.email}
          error={fields.email}
          required
        />
        <TextField
          name="phone"
          type="tel"
          label="Mobile number"
          autoComplete="tel"
          placeholder="09… or +251…"
          hint="We’ll text a code to this number to confirm it."
          defaultValue={typed.phone}
          error={fields.phone}
          required
        />
        <TextField
          name="password"
          type="password"
          label="Password"
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters."
          error={fields.password}
          required
        />
        <Select
          key={`plan ${plan}`}
          name="plan"
          label="Plan"
          defaultValue={plan}
          hint="Every company starts with the free trial. Choose a plan now to get its invoice straight away: it starts when the trial ends. Prices are before VAT."
          error={fields.plan}
        >
          <option value="trial:monthly">Free trial: decide later</option>
          {plans.map(({ code, name, monthlySantim, annualSantim }) => [
            <option key={`${code}:monthly`} value={`${code}:monthly`}>
              {name}: {price(monthlySantim)} a month
            </option>,
            <option key={`${code}:annual`} value={`${code}:annual`}>
              {name}: {price(annualSantim)} a year
            </option>,
          ])}
        </Select>
        <Submit large busy={busy} doing="Sending your code…">
          Continue
        </Submit>
      </form>
      <p>
        Already have an account?{" "}
        <Link href="/login" prefetch={false}>
          Sign in
        </Link>
      </p>
    </AccountPage>
  );
}
