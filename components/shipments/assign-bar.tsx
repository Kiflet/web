"use client";

import type { Schema } from "@kiflet/api";

import { Select } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import type { FormAction } from "@/lib/form";
import { count } from "@/lib/format/numbers";

export type AssignOptions = Pick<Schema<"ShipmentOptions">, "drivers" | "vehicles">;

const free = ({ active_loads: n, disabled_reason }: Schema<"DriverChoice">) =>
  disabled_reason?.label ??
  (n === 0 ? "free" : `${count(n)} active ${n === 1 ? "load" : "loads"}`);

// Gives the shipments that are ticked to one driver.
export function AssignBar({
  chosen,
  some,
  options: { drivers, vehicles },
  action,
}: {
  chosen: string[];
  // Whether there are any to tick.
  some: boolean;
  options: AssignOptions;
  action: FormAction;
}) {
  const { state, act, form, busy } = useForm(action, {});
  const n = chosen.length;
  // What went wrong with the last ones stays, also when none is left.
  if (n === 0 && !state.problem)
    return some ? (
      <p className="px-5.5 pb-4 text-mute">
        Tick shipments to give them to one driver together.
      </p>
    ) : null;
  return (
    <form ref={form} action={act} aria-label="Give to a driver" className="assign-bar">
      <Problems {...state} />
      {n > 0 && (
        <div className="flex flex-wrap items-end gap-3">
          {chosen.map((id) => (
            <input key={id} type="hidden" name="shipment" value={id} />
          ))}
          <Select
            name="driver_id"
            label="Driver"
            className="flex-[1_1_240px]"
            defaultValue={state.typed?.driver_id}
            error={state.fields?.driver_id}
            required
          >
            <option value="">Choose a driver</option>
            {drivers.map((driver) => (
              <option
                key={driver.id}
                value={driver.id}
                disabled={driver.disabled_reason !== null}
              >
                {driver.name} ({free(driver)})
              </option>
            ))}
          </Select>
          <Select
            name="vehicle_id"
            label="Vehicle"
            className="flex-[1_1_220px]"
            defaultValue={state.typed?.vehicle_id}
            error={state.fields?.vehicle_id}
          >
            <option value="">The driver’s usual one</option>
            {vehicles.map(({ id, plate }) => (
              <option key={id} value={id}>
                {plate}
              </option>
            ))}
          </Select>
          <Submit busy={busy} doing="Assigning…">
            Assign {count(n)} {n === 1 ? "shipment" : "shipments"}
          </Submit>
        </div>
      )}
    </form>
  );
}
