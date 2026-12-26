import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignIn } from "@/components/account/sign-in";
import { Keep } from "@/components/shell/keep";
import { signedIn } from "@/lib/api/session";
import { answering } from "@/lib/leave";
import { safeNext } from "@/lib/path";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  if (await answering()) return <Keep />;
  const { next: wanted, "signed-out": signedOut } = await searchParams;
  const next = safeNext(wanted);
  if (await signedIn()) redirect(next ?? "/app");
  return (
    <Keep>
      <SignIn action={signIn} next={next} signedOut={signedOut !== undefined} />
    </Keep>
  );
}
