import "server-only";

import { kept, secret, type FormState } from "@/lib/form";

// The API gets a new password once: that it was typed the same twice is checked
// here.
export function typedTwice(form: FormData): FormState | undefined {
  if (secret(form, "new_password") === secret(form, "confirm_password")) return;
  return {
    fields: { confirm_password: "The passwords don’t match." },
    typed: kept(form),
  };
}
