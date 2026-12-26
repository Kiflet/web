"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";

export interface Report {
  // What was typed, and what is wrong with it.
  note?: string;
  error?: string;
}

export interface ReportWords {
  open: string;
  label: string;
  placeholder: string;
  send: string;
}

// What is wrong with a delivery. It opens and sends without JavaScript.
export function ReportForm({
  action,
  words,
}: {
  action?: (before: Report, form: FormData) => Promise<Report>;
  words: ReportWords;
}) {
  const [{ note, error }, act, busy] = useActionState(
    action ?? (async (before: Report) => before),
    {},
  );
  return (
    <details className="group" open={error ? true : undefined}>
      <summary className="btn btn-large list-none">{words.open}</summary>
      <form action={act} className="panel mt-4 flex flex-col gap-4">
        <TextArea
          name="note"
          label={words.label}
          placeholder={words.placeholder}
          defaultValue={note}
          error={error}
          rows={3}
          maxLength={500}
          required
        />
        <Button type="submit" look="primary" disabled={busy}>
          {words.send}
        </Button>
      </form>
    </details>
  );
}
