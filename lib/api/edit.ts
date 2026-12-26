import { sentBack, typed, type FormState } from "@/lib/form";
import type { Refusal } from "./answer";

// Has the API change a record only if it is still as the form was drawn from it:
// `version` is a hidden field (docs/architecture.md, section 5).
export const ifUnchanged = (form: FormData) => ({
  header: { "If-Match": typed(form, "version") },
});

// An edit the API refused. Of a record that someone else changed meanwhile, the
// fields that differ from what was typed say what they are now, and sending the
// form again saves over them. `fields` reads the record as its form's fields.
export function editSentBack<Record_>(
  refusal: Refusal,
  form: FormData,
  fields: (current: Record_) => Record<string, string>,
): FormState {
  const state = sentBack(refusal, form);
  if (refusal.code !== "version_mismatch" || !refusal.current) return state;
  const now = Object.entries(fields(refusal.current as Record_)).filter(
    ([name, value]) => form.has(name) && typed(form, name) !== value,
  );
  return { ...state, now: Object.fromEntries(now), version: refusal.version };
}
