import type { Metadata } from "next";

import { Recover } from "@/components/account/recover";
import { recover } from "../../forgot/actions";

export const metadata: Metadata = { title: "Choose a new password" };

// For someone who has the code already.
export default async function Page({ searchParams }: PageProps<"/reset/phone">) {
  const { phone } = await searchParams;
  const typed = typeof phone === "string" ? { phone } : undefined;
  return <Recover action={recover} start={{ sent: { by: "sms" }, typed }} />;
}
