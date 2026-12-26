import { Sessions } from "@/components/account/sessions";
import { AlertChoices, Details } from "@/components/account/your-account";
import { Columns, PageHead } from "@/components/ui/panel";
import type { FormState } from "@/lib/form";
import { me, now } from "../../samples";

async function refuse(): Promise<FormState> {
  "use server";
  return { problem: "This page shows sample data: nothing is sent." };
}

const alerts = [
  "Issue reported",
  "Delivery needs review",
  "Customer reported a problem",
  "Past ETA",
  "Not collected",
  "Long stop",
  "Driver offline",
].map((label, i) => ({ code: String(i), label, emailed: i < 3 }));

const sessions = [
  "Chrome on Windows",
  "Chrome on Android",
  "Safari on iPhone",
  "Firefox on Linux",
  "",
  "Edge on Windows",
].map((device, i) => {
  const at = new Date(now.getTime() - i ** 4 * 5 * 60_000).toISOString();
  return {
    id: String(i),
    current: i === 1,
    device,
    ip: `196.188.12.${40 + i}`,
    started_at: at,
    last_active_at: at,
  };
});

export default function Page() {
  return (
    <>
      <PageHead title="Your account" about="Admin at Abay Freight PLC" />
      <Columns
        side={
          <Sessions
            sessions={sessions}
            now={now}
            signOut={() => refuse}
            signOutElsewhere={refuse}
          />
        }
      >
        <Details
          person={{ ...me().person, email_confirmed: false }}
          action={refuse}
          start={{
            fields: {
              full_name: "Enter your name.",
              phone: "Enter an Ethiopian mobile number, like 0911 223 344.",
            },
            typed: { full_name: "", phone: "12" },
          }}
        />
        <AlertChoices alerts={alerts} confirmed={false} action={refuse} />
      </Columns>
    </>
  );
}
