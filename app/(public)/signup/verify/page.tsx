import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Verify } from "@/components/account/verify";
import { Keep } from "@/components/shell/keep";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { answering } from "@/lib/leave";
import { verify } from "./actions";

export const metadata: Metadata = {
  title: "Confirm your phone",
  robots: { index: false },
};

export default async function Page() {
  if (await answering()) return <Keep />;
  const { data, refusal } = await answer(api().GET("/signup"));
  if (refusal?.status === 404) redirect("/signup?expired");
  if (refusal) return refused(refusal);
  return (
    <Keep>
      <Verify action={verify} company={data.company} phone={data.phone} />
    </Keep>
  );
}
