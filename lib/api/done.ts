import "server-only";

import { refresh } from "next/cache";

import { sentBack, type FormState } from "@/lib/form";
import type { Refusal } from "./answer";

// How a change went that leaves people on the page: its form sent back, or the
// page drawn again with a message.
export function done(
  refusal: Refusal | undefined,
  form: FormData,
  said: string,
): FormState {
  if (refusal) return sentBack(refusal, form);
  refresh();
  return { said };
}
