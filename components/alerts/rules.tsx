"use client";

import type { Schema } from "@kiflet/api";

import { Check, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import type { FormAction } from "@/lib/form";

type Rules = Schema<"AlertRules">;

// Each with its switch, and the limit it goes by, by the API's names.
const RULES: {
  on: "problems_on" | "late_on" | "offline_on" | "stop_on" | "route_on";
  label: string;
  hint?: string;
  limit?: "late_minutes" | "offline_minutes" | "stop_minutes" | "route_km";
  words?: string;
}[] = [
  {
    on: "problems_on",
    label: "A driver reports a problem or a delay",
    hint: "A breakdown, an accident, a checkpoint, a closed road.",
  },
  {
    on: "late_on",
    label: "A load runs late",
    limit: "late_minutes",
    words: "Minutes past its due time",
  },
  {
    on: "offline_on",
    label: "A phone goes quiet",
    limit: "offline_minutes",
    words: "Minutes without hearing from it, with a load",
  },
  {
    on: "stop_on",
    label: "A long stop",
    limit: "stop_minutes",
    words: "Minutes standing still outside a town",
  },
  {
    on: "route_on",
    label: "Off the route",
    limit: "route_km",
    words: "Kilometres further from the drop-off than an hour before",
  },
];

// When the company is alerted. Everyone sees it; admins change it.
export function RulesPanel({
  rules,
  version,
  save,
}: {
  rules: Rules;
  version?: string;
  save: FormAction;
}) {
  const { state, act, form, busy } = useForm(save, {});
  const { fields = {}, typed, now = {} } = state;
  const canEdit = rules.actions.includes("edit");
  return (
    <Panel title="When to tell you" about="It goes for every shipment.">
      <form ref={form} action={act}>
        <Problems {...state} />
        <input type="hidden" name="version" value={state.version ?? version ?? ""} />
        <fieldset disabled={!canEdit} className="flex flex-col gap-4">
          <legend className="sr-only">When to tell you</legend>
          {RULES.map(({ on, label, hint, limit, words }) => {
            const range = rules.limits.find(({ field }) => field === limit);
            return (
              <div key={on}>
                <Check
                  // Drawn anew when it was changed meanwhile.
                  key={`${typed?.[on] ?? rules[on]}`}
                  name={on}
                  label={label}
                  hint={hint}
                  defaultChecked={typed ? typed[on] === "on" : rules[on]}
                />
                {limit && words && (
                  <TextField
                    key={`${rules[limit]}`}
                    name={limit}
                    label={words}
                    type="number"
                    inputMode="numeric"
                    min={range?.min}
                    max={range?.max}
                    required
                    className="mt-1 ml-8.5"
                    defaultValue={typed?.[limit] ?? rules[limit]}
                    error={fields[limit]}
                    now={now[limit]}
                  />
                )}
              </div>
            );
          })}
          {canEdit && (
            <div>
              <Submit busy={busy} doing="Saving…">
                Save
              </Submit>
            </div>
          )}
        </fieldset>
      </form>
      <p className="mt-4 text-mute">
        {!canEdit && "Only admins can change these. "}
        What a customer reports, deliveries to check and papers running out are always
        shown.
      </p>
    </Panel>
  );
}
