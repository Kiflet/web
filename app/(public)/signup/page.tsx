import type { Metadata } from "next";

import { SignUp } from "@/components/account/sign-up";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { signUp } from "./actions";
import { choices, filledIn } from "./view";

export const metadata: Metadata = { title: "Start your free trial" };

// Filled in from a sign-up still waiting for its code, when someone comes back
// to correct it. ?plan= is the plan chosen on the landing page.
export default async function Page({ searchParams }: PageProps<"/signup">) {
  const [{ plan, expired }, options, pending] = await Promise.all([
    searchParams,
    answer(api().GET("/signup/options")),
    answer(api().GET("/signup")),
  ]);
  if (options.refusal) return refused(options.refusal);
  return (
    <SignUp
      action={signUp}
      choices={choices(options.data)}
      start={{ typed: filledIn(options.data, pending.data, plan) }}
      expired={expired !== undefined}
    />
  );
}
