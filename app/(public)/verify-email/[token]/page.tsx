import type { Metadata } from "next";

import { EmailConfirmed, EmailLinkGone } from "@/components/account/email-confirmed";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { part } from "@/lib/path";

export const metadata: Metadata = {
  title: "Confirming your email",
  robots: { index: false },
};

// The link in an email. Opening it is what confirms the address; opened again,
// it says the same.
export default async function Page({ params }: PageProps<"/verify-email/[token]">) {
  const token = part((await params).token);
  const { data, refusal } = await answer(
    api().POST("/email/verify/{token}", { params: { path: { token } } }),
  );
  if (refusal) return refused(refusal, <EmailLinkGone />);
  return <EmailConfirmed email={data.email} />;
}
