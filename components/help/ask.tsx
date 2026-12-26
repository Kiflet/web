"use client";

import { TextArea, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { To } from "@/components/ui/to";
import type { FormAction, FormState } from "@/lib/form";

// Asking Kiflet a question. `once` keeps a form that is sent twice from asking
// twice.
export function Ask({
  action,
  once,
  subject,
  back,
  start = {},
}: {
  action: FormAction;
  once: string;
  // What it is about, when a link here says so.
  subject?: string;
  back: string;
  start?: FormState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  const { fields = {}, typed = {} } = state;
  return (
    <form
      ref={form}
      action={act}
      className="panel flex w-full max-w-[640px] flex-col gap-4"
    >
      <Problems {...state} />
      <input type="hidden" name="once" value={once} />
      <TextField
        name="subject"
        label="Subject"
        maxLength={200}
        placeholder="A driver can’t sign in"
        defaultValue={typed.subject ?? subject}
        error={fields.subject}
        required
      />
      <TextArea
        name="body"
        label="Your message"
        rows={8}
        maxLength={5000}
        defaultValue={typed.body}
        error={fields.body}
        hint="What happened, and what you expected. Give the tracking number or the driver’s name if it’s about one."
        required
      />
      <div className="flex flex-wrap items-center gap-4">
        <Submit busy={busy} doing="Sending…">
          Send
        </Submit>
        <To href={back}>Cancel</To>
      </div>
    </form>
  );
}

// Writing to a question again.
export function Reply({
  action,
  once,
  hint,
}: {
  action: FormAction;
  once: string;
  hint: string;
}) {
  const { state, act, form, busy } = useForm(action, {});
  const { fields = {}, typed = {} } = state;
  return (
    <form ref={form} action={act} className="panel flex flex-col gap-4">
      <Problems {...state} />
      <input type="hidden" name="once" value={once} />
      <TextArea
        name="body"
        label="Reply"
        rows={5}
        maxLength={5000}
        defaultValue={typed.body}
        error={fields.body}
        hint={hint}
        required
      />
      <div>
        <Submit busy={busy} doing="Sending…">
          Send
        </Submit>
      </div>
    </form>
  );
}
