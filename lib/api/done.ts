import "server-only";

import { refresh } from "next/cache";

import { sentBack, type FormState } from "@/lib/form";
import type { Refusal } from "./answer";

// How a change went: its form sent back, or a message, and the page drawn again
// or `to` another.
export function done(
  refusal: Refusal | undefined,
  form: FormData,
  said: string,
  to?: string,
): FormState {
  if (refusal) return sentBack(refusal, form);
  if (!to) refresh();
  return { said, to };
}
