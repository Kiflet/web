import type { Metadata } from "next";

import { Sessions } from "@/components/account/sessions";
import { AlertChoices, Details } from "@/components/account/your-account";
import { ButtonLink } from "@/components/ui/button";
import { Columns, PageHead } from "@/components/ui/panel";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { saveAlertEmails, saveDetails, signOut, signOutElsewhere } from "./actions";

export const metadata: Metadata = { title: "Your account" };

export default async function Page() {
  const me = await getMe();
  if (me.refusal) return refused(me.refusal);
  const { person, role, company } = me.data;
  const [sessions, emails] = await Promise.all([
    answer(api().GET("/me/sessions")),
    // The operator works for no company, whose alerts these are.
    company ? answer(api().GET("/me/alert-emails")) : undefined,
  ]);
  if (sessions.refusal) return refused(sessions.refusal);
  if (emails?.refusal) return refused(emails.refusal);
  return (
    <>
      <PageHead
        title="Your account"
        about={company ? `${role.label} at ${company.name}` : role.label}
        actions={<ButtonLink href="/app/account/password">Change password</ButtonLink>}
      />
      <Columns
        side={
          <Sessions
            {...sessions.data}
            now={new Date()}
            signOut={(id) => signOut.bind(null, id)}
            signOutElsewhere={signOutElsewhere}
          />
        }
      >
        <Details person={person} action={saveDetails} />
        {emails && (
          <AlertChoices
            {...emails.data}
            confirmed={person.email_confirmed}
            action={saveAlertEmails}
          />
        )}
      </Columns>
    </>
  );
}
