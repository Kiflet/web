import type { ReactNode } from "react";

import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { resendEmailLink } from "./actions";
import { Dashboard } from "./dashboard";

export default async function Layout({ children }: { children: ReactNode }) {
  const { data, refusal } = await getMe();
  if (refusal) return refused(refusal);
  return (
    <Dashboard me={data} asOf={new Date().getTime()} resend={resendEmailLink}>
      {children}
    </Dashboard>
  );
}
