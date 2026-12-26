"use server";

import type { PersonState } from "@/components/people/ask-first";
import { password } from "../../samples";

// Every member has the same new password here, and nothing else happens.
export async function reset(): Promise<PersonState> {
  return { credential: password };
}
