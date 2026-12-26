import type { Metadata } from "next";

import { ResetByLink } from "@/components/account/new-password";
import { Recover } from "@/components/account/recover";
import { Keep } from "@/components/shell/keep";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { answering } from "@/lib/leave";
import { part } from "@/lib/path";
import { recover } from "../../forgot/actions";
import { choosePassword } from "./actions";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false },
};

// The link in an email. Opening it doesn't use it up.
export default async function Page({ params }: PageProps<"/reset/[token]">) {
  if (await answering()) return <Keep />;
  const token = part((await params).token);
  const { data, refusal } = await answer(
    api().GET("/password/reset/{token}", { params: { path: { token } } }),
  );
  return (
    <Keep>
      {refusal ? (
        refused(refusal, <Recover action={recover} expired />)
      ) : (
        <ResetByLink action={choosePassword.bind(null, token)} {...data} />
      )}
    </Keep>
  );
}
