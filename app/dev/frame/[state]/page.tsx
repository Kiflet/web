import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { ChangePassword } from "@/components/account/change-password";
import { LiveIndicator } from "@/components/live/live-updates";
import { NoAccess } from "@/components/shell/no-access";
import type { FormState } from "@/lib/form";
import { SampleFrame } from "../../frame";
import { me, now, standing } from "../../samples";
import { SayToast } from "./say-toast";

async function refuse(): Promise<FormState> {
  "use server";
  return { problem: "This page shows sample data: nothing is sent." };
}

const inDays = (days: number) =>
  new Date(now.getTime() + days * 86_400_000).toISOString();
const invoice = { number: "INV-2027-0004", due_at: inDays(-3) };
const { person } = me();
const password = <ChangePassword action={refuse} />;

const states: Record<string, () => ReactNode> = {
  password: () => <SampleFrame>{password}</SampleFrame>,
  "password-given": () => (
    <SampleFrame of={{ must_change_password: true, navigation: [] }}>
      <ChangePassword given action={refuse} />
    </SampleFrame>
  ),
  dispatcher: () => (
    <SampleFrame
      of={{
        role: { code: "dispatcher", label: "Dispatcher" },
        navigation: me().navigation.filter(({ section }) => section !== "company"),
        standing: standing({ state: "past_due", invoice, read_only_at: inDays(4) }),
      }}
    >
      <NoAccess />
    </SampleFrame>
  ),
  operator: () => (
    <SampleFrame
      of={{
        role: { code: "platform_admin", label: "Platform admin" },
        company: null,
        standing: null,
        actions: [],
        counts: { alerts: 0, support: 2 },
        navigation: [
          {
            section: "operator",
            pages: ["companies", "billing", "support", "audit", "health"],
          },
        ],
      }}
    >
      {password}
    </SampleFrame>
  ),
  trial: () => (
    <SampleFrame
      of={{
        person: { ...person, email_confirmed: false },
        standing: standing({
          state: "trialing",
          days_left: 3,
          trial_ends_at: inDays(3),
          action: "choose_plan",
        }),
      }}
    >
      {password}
    </SampleFrame>
  ),
  "read-only": () => (
    <SampleFrame
      of={{
        actions: [],
        standing: standing({
          state: "read_only",
          read_only: true,
          invoice,
          action: "pay",
        }),
      }}
    >
      {password}
      <LiveIndicator state="reconnecting" />
    </SampleFrame>
  ),
  messages: () => (
    <SampleFrame>
      <SayToast />
      <LiveIndicator state="polling" />
    </SampleFrame>
  ),
};

export default async function Page({ params }: PageProps<"/dev/frame/[state]">) {
  const { state } = await params;
  const page = Object.hasOwn(states, state) ? states[state] : undefined;
  return page ? page() : notFound();
}
