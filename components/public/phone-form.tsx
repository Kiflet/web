"use client";

import { TriangleAlert } from "lucide-react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Note } from "@/components/ui/note";

export interface PhoneStep {
  // The number a code has been asked for.
  sentTo?: string;
  // What was typed, to be corrected.
  phone?: string;
  // What is wrong with the field, and what is wrong otherwise.
  error?: string;
  problem?: string;
}

export interface PhoneWords {
  help: string;
  number: string;
  send: string;
  sent: string;
  code: string;
  show: string;
  other: string;
}

// The phone's number, then the code it was texted. Both steps are one form
// whose answer comes back with the page, so it works without JavaScript too.
export function PhoneForm({
  action,
  words,
  start = {},
}: {
  action: (before: PhoneStep, form: FormData) => Promise<PhoneStep>;
  words: PhoneWords;
  start?: PhoneStep;
}) {
  const [{ sentTo, phone, error, problem }, act, busy] = useActionState(action, start);
  return (
    <>
      <p className="text-lg">
        {sentTo ? words.sent.replace("{phone}", sentTo) : words.help}
      </p>
      {problem && (
        <div role="alert">
          <Note icon={TriangleAlert} tone="bad">
            {problem}
          </Note>
        </div>
      )}
      <form
        key={sentTo ? "code" : "phone"}
        action={act}
        className="panel flex flex-col gap-4"
      >
        {sentTo ? (
          <>
            <input type="hidden" name="phone" value={sentTo} />
            <TextField
              code
              name="code"
              label={words.code}
              error={error}
              maxLength={6}
              required
              autoFocus
            />
          </>
        ) : (
          <TextField
            name="phone"
            type="tel"
            label={words.number}
            error={error}
            defaultValue={phone}
            placeholder="09…"
            autoComplete="tel"
            required
          />
        )}
        <Button type="submit" look="primary" large disabled={busy}>
          {sentTo ? words.show : words.send}
        </Button>
      </form>
      {sentTo && (
        // A form, not a link: it loads the page anew, which starts over.
        <form action="/track/phone" className="text-center">
          <Button type="submit" look="quiet">
            {words.other}
          </Button>
        </form>
      )}
    </>
  );
}
