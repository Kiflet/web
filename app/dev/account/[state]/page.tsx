import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { EmailConfirmed, EmailLinkGone } from "@/components/account/email-confirmed";
import { ResetByLink } from "@/components/account/new-password";
import { Recover } from "@/components/account/recover";
import { SignIn } from "@/components/account/sign-in";
import { SignUp } from "@/components/account/sign-up";
import { Verify } from "@/components/account/verify";
import type { FormState } from "@/lib/form";
import { signUpChoices } from "../../samples";

// Refuses every form, as the API would.
async function refuse(): Promise<FormState> {
  "use server";
  return { problem: "This page shows sample data: nothing is sent." };
}

const pages: Record<string, () => ReactNode> = {
  login: () => <SignIn action={refuse} />,
  "login-refused": () => (
    <SignIn
      action={refuse}
      start={{ problem: "Incorrect login details.", typed: { identifier: "0911223300" } }}
    />
  ),
  "login-driver": () => (
    <SignIn
      action={refuse}
      start={{ problem: "Drivers sign in through the driver app.", driver: true }}
    />
  ),
  signup: () => <SignUp action={refuse} choices={signUpChoices} />,
  "signup-refused": () => (
    <SignUp
      action={refuse}
      choices={signUpChoices}
      start={{
        fields: {
          company: "Enter your company's name.",
          phone: "Enter an Ethiopian mobile number, for example 0911234567.",
        },
        typed: { full_name: "Hana Bekele", phone: "12", plan: "business:annual" },
      }}
    />
  ),
  verify: () => <Verify action={refuse} company="Abay Freight PLC" phone="0911223300" />,
  forgot: () => <Recover action={refuse} />,
  "forgot-expired": () => <Recover action={refuse} expired />,
  "forgot-email": () => (
    <Recover action={refuse} start={{ sent: { by: "email", to: "hana@abay.et" } }} />
  ),
  "forgot-code": () => (
    <Recover action={refuse} start={{ sent: { by: "sms", to: "0911223300" } }} />
  ),
  reset: () => <ResetByLink action={refuse} name="Hana Bekele" email="hana@abay.et" />,
  "email-confirmed": () => <EmailConfirmed email="hana@abay.et" />,
  "email-expired": () => <EmailLinkGone />,
};

export default async function Page({ params }: PageProps<"/dev/account/[state]">) {
  const { state } = await params;
  const page = Object.hasOwn(pages, state) ? pages[state] : undefined;
  return page ? page() : notFound();
}
