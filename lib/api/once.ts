import { typed } from "@/lib/form";

// Has the API do what a form asks once, however often it is sent: `once` is a
// hidden field, made as the form is drawn (docs/architecture.md, section 5).
export const once = (form: FormData) => ({
  header: { "Idempotency-Key": typed(form, "once") },
});
