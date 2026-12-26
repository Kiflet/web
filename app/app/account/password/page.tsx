import type { Metadata } from "next";

import { ChangePassword } from "@/components/account/change-password";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { changePassword } from "./actions";

export const metadata: Metadata = { title: "Change password" };

export default async function Page() {
  const { data, refusal } = await getMe();
  if (refusal) return refused(refusal);
  const given = data.must_change_password;
  return <ChangePassword action={changePassword.bind(null, given)} given={given} />;
}
