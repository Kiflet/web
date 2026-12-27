"use client";

import type { Schema } from "@kiflet/api";
import { X } from "lucide-react";

import type { About } from "@/components/people/ask-first";
import { TextField } from "@/components/ui/field";
import { Act, Problems, Submit, useForm } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import type { FormAction } from "@/lib/form";
import { money } from "@/lib/format/numbers";
import { day, type Reader } from "@/lib/format/time";

// What is charged most, offered as it is typed.
const ITEMS = [
  "Freight",
  "Loading",
  "Unloading",
  "Waiting time",
  "Fuel surcharge",
  "Border and customs fees",
  "Discount",
];

function Add({ action, once }: { action: FormAction; once: string }) {
  const { state, act, form, busy } = useForm(action, {});
  const { fields = {}, typed } = state;
  return (
    <Panel title="Add a charge" about="In birr. A discount is an amount below zero.">
      <form ref={form} action={act} className="flex flex-col gap-4">
        <Problems {...state} />
        <input type="hidden" name="once" value={once} />
        <div className="flex flex-wrap items-start gap-4">
          <TextField
            name="description"
            label="What for"
            list="charge-items"
            className="flex-[2_1_260px]"
            maxLength={120}
            autoComplete="off"
            defaultValue={typed?.description}
            error={fields.description}
            required
          />
          <TextField
            name="amount"
            label="Amount, ETB"
            className="flex-[1_1_160px]"
            inputMode="decimal"
            placeholder="0.00"
            autoComplete="off"
            defaultValue={typed?.amount}
            error={fields.amount}
            required
          />
        </div>
        <datalist id="charge-items">
          {ITEMS.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
        <div>
          <Submit busy={busy} doing="Adding it…">
            Add it
          </Submit>
        </div>
      </form>
    </Panel>
  );
}

export function Charges({
  id,
  charges: { charges, total_santim },
  canAdd,
  add,
  once,
  remove,
  reader,
}: {
  id: string;
  charges: Schema<"ShipmentCharges">;
  canAdd: boolean;
  add: FormAction;
  once: string;
  remove: About<[id: string, charge: string, description: string]>;
  reader: Reader;
}) {
  return (
    <>
      {canAdd && <Add action={add} once={once} />}
      <Panel title="What the customer pays" flush={charges.length > 0}>
        {charges.length === 0 ? (
          <p className="text-mute">
            No charges yet. They stay with the shipment for the reports.
          </p>
        ) : (
          <>
            <ul className="list">
              {charges.map(({ id: charge, description, amount_santim, added_at }) => (
                <li key={charge} className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold wrap-anywhere">{description}</p>
                    <p className="text-mute">Added {day(new Date(added_at), reader)}</p>
                  </div>
                  <p className="text-right">{money(amount_santim)}</p>
                  <Act
                    action={remove.bind(null, id, charge, description)}
                    doing="…"
                    look="quiet"
                    label={`Remove ${description}`}
                  >
                    <X aria-hidden />
                  </Act>
                </li>
              ))}
            </ul>
            <p className="flex justify-between gap-4 border-t-[1.5px] border-rule px-5.5 py-4 font-semibold">
              <span>Total</span>
              <span className="font-head text-2xl">{money(total_santim)}</span>
            </p>
          </>
        )}
      </Panel>
    </>
  );
}
