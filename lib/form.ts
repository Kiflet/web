import type { Refusal } from "@/lib/api/answer";
import failed from "@/messages/failed.json";

// What a form's action answers when it isn't done, or hasn't started.
export interface FormState {
  // What is wrong with each field, by its name, and what is wrong otherwise.
  fields?: Record<string, string>;
  problem?: string;
  // What was typed, to be corrected.
  typed?: Record<string, string>;
  // What a field says now, where someone else changed it meanwhile, and the
  // version that is (lib/api/edit.ts).
  now?: Record<string, string>;
  version?: string;
  // What a message says, once it is done, and the page of this app that shows it,
  // when it isn't this one.
  said?: string;
  to?: string;
  // Where the browser goes, once it is done (lib/leave.ts).
  go?: string;
}

export type FormAction<S extends FormState = FormState> = (
  before: S,
  form: FormData,
) => Promise<S>;

// What was typed in a field of a form that was sent.
export function typed(form: FormData, name: string): string {
  return secret(form, name).trim();
}

// The same for a password, where a space counts.
export function secret(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

// What goes back to the form: everything but passwords, files and what Next.js
// adds.
export function kept(form: FormData): Record<string, string> {
  return Object.fromEntries(
    [...form].filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && !/password|^\$ACTION/.test(entry[0]),
    ),
  );
}

// A form the API refused, as it was sent. What is wrong with something the form
// doesn't ask for is said above it.
export function sentBack(refusal: Refusal, form: FormData): FormState {
  const wrong = Object.entries(refusal.fields);
  const elsewhere = wrong.filter(([name]) => !form.has(name)).map(([, what]) => what);
  return {
    fields: Object.fromEntries(wrong.filter(([name]) => form.has(name))),
    problem:
      elsewhere.join(" ") ||
      (wrong.length ? undefined : refusal.message || failed.en.detail),
    typed: kept(form),
  };
}
