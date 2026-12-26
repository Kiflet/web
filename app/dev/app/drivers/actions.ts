"use server";

import type { PersonState } from "@/components/people/ask-first";
import { pin } from "../../samples";

// Every driver has the same new PIN here, and nothing else happens.
export async function reset(): Promise<PersonState> {
  return { credential: pin };
}
