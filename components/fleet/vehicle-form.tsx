"use client";

import type { Schema } from "@kiflet/api";

import { Check, Select, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { To } from "@/components/ui/to";
import type { FormAction, FormState } from "@/lib/form";
import { paperDay } from "./paper";

// Adding a vehicle, or editing one.
export function VehicleForm({
  action,
  once,
  vehicle,
  version,
  types,
  back,
  start = {},
}: {
  action: FormAction;
  // For a new one: keeps a form that is sent twice from adding two.
  once?: string;
  // For one there is, as it is drawn here, and its version.
  vehicle?: Schema<"VehicleDetail">;
  version?: string;
  types: Schema<"CodeLabel">[];
  back: string;
  start?: FormState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  const { fields = {}, typed, now = {} } = state;
  const field = (name: string, was?: string | number | null) => ({
    name,
    defaultValue: typed?.[name] ?? was ?? undefined,
    error: fields[name],
    now: now[name],
  });
  const day = (date?: string) => date && paperDay(date);
  return (
    <form
      ref={form}
      action={act}
      className="panel flex w-full max-w-[640px] flex-col gap-4"
    >
      <Problems {...state} />
      {once && <input type="hidden" name="once" value={once} />}
      {vehicle && <input type="hidden" name="version" value={state.version ?? version} />}
      <TextField
        {...field("plate", vehicle?.plate)}
        label="Plate number"
        placeholder="3-A12345 AA"
        autoComplete="off"
        required
      />
      <Select
        {...field("type", vehicle?.type?.code)}
        now={now.type && (types.find(({ code }) => code === now.type)?.label ?? now.type)}
        label="Type (optional)"
      >
        <option value="">Not recorded</option>
        {types.map(({ code, label }) => (
          <option key={code} value={code}>
            {label}
          </option>
        ))}
      </Select>
      <TextField
        {...field("capacity_kg", vehicle?.capacity_kg)}
        type="number"
        min={0}
        step="any"
        inputMode="decimal"
        label="Carries, in kg (optional)"
        autoComplete="off"
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
        <TextField
          {...field("insurance_expires_on", vehicle?.insurance?.until)}
          now={day(now.insurance_expires_on)}
          type="date"
          label="Insured until (optional)"
        />
        <TextField
          {...field("inspection_due_on", vehicle?.inspection?.until)}
          now={day(now.inspection_due_on)}
          type="date"
          label="Inspection (ቦሎ) due (optional)"
        />
      </div>
      <p className="text-mute">You’re reminded 30 days before each date.</p>
      {vehicle && (
        <Check
          name="in_service"
          label="In service"
          hint="Out of service, it can’t be chosen for a shipment, and it is nobody’s usual vehicle any more."
          defaultChecked={typed ? typed.in_service === "on" : vehicle.in_service}
        />
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Submit busy={busy} doing={vehicle ? "Saving…" : "Adding…"}>
          {vehicle ? "Save" : "Add the vehicle"}
        </Submit>
        <To href={back}>Cancel</To>
      </div>
    </form>
  );
}
