"use client";

import type { Schema } from "@kiflet/api";

import { AskButton } from "@/components/people/ask-button";
import type { About, PersonState } from "@/components/people/ask-first";
import { Select, TextArea } from "@/components/ui/field";
import { Act } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import type { Coded } from "@/components/ui/status";

// Why, from a list, and in their own words if they like.
export function Why({
  reasons,
  state: { typed, fields },
}: {
  reasons: Coded[];
  state: PersonState;
}) {
  return (
    <>
      {reasons.length > 0 && (
        <Select
          name="reason"
          label="Why"
          defaultValue={typed?.reason}
          error={fields?.reason}
          required
        >
          <option value="">Choose a reason</option>
          {reasons.map(({ code, label }) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </Select>
      )}
      <TextArea
        name="note"
        label="Note (optional)"
        rows={2}
        maxLength={1000}
        defaultValue={typed?.note}
        error={fields?.note}
      />
    </>
  );
}

// What the office can say of a load when its driver can't.
export function Moves({
  id,
  number,
  moves,
  action,
}: {
  id: string;
  number: string;
  moves: Schema<"StatusOption">[];
  action: About<[id: string, status: string]>;
}) {
  return (
    <Panel
      title="Say where it stands"
      about="Normally the driver does this in their app. Do it for them when they call."
    >
      <div className="flex flex-wrap gap-3">
        {moves.map(({ status, label, reasons, without_proof }) => {
          const move = action.bind(null, id, status);
          if (reasons.length === 0 && !without_proof)
            return (
              <Act key={status} action={move} doing="Saving…">
                {label}
              </Act>
            );
          return (
            <AskButton
              key={status}
              name={number}
              question={{
                title: label,
                about: without_proof
                  ? "For when the driver says by phone that they handed it over. It is recorded without a signature or photo, and says so."
                  : "The customer sees it on their page, and gets a text if you send those.",
                verb: without_proof ? label : "Save it",
                doing: "Saving…",
                action: move,
                fields: (state) => <Why reasons={reasons} state={state} />,
              }}
            >
              {label}
            </AskButton>
          );
        })}
      </div>
    </Panel>
  );
}
