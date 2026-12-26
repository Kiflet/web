import type { Metadata } from "next";

import { Recover } from "@/components/account/recover";
import { recover } from "./actions";

export const metadata: Metadata = { title: "Reset your password" };

export default function Page() {
  return <Recover action={recover} />;
}
