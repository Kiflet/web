"use client";

import { AskButton } from "@/components/people/ask-button";
import type { About } from "@/components/people/ask-first";
import { Select } from "@/components/ui/field";
import type { AssignOptions } from "./assign-bar";
import { driverStands } from "./driver-choice";

// Gives a shipment to a driver, or to another one.
export function Assign({
  shipment: { id, number, version },
  driver,
  options: { drivers, vehicles },
  action,
}: {
  shipment: { id: string; number: string; version: number };
  // Who has it now.
  driver: { id: string; name: string } | null;
  options: AssignOptions;
  action: About<[id: string]>;
}) {
  return (
    <AskButton
      name={number}
      look={driver ? undefined : "primary"}
      question={{
        title: driver ? "Give it to someone else?" : "Who takes it?",
        about: driver
          ? `${driver.name} is told it isn’t theirs any more, and the new driver gets it on their phone.`
          : "They get it on their phone at once, and by text.",
        verb: driver ? "Reassign" : "Assign",
        doing: "Assigning…",
        action: action.bind(null, id),
        fields: ({ typed, fields, version: now }) => (
          <>
            <input type="hidden" name="version" value={now ?? `"${version}"`} />
            <Select
              name="driver_id"
              label="Driver"
              defaultValue={typed?.driver_id ?? driver?.id}
              error={fields?.driver_id}
              required
            >
              <option value="">Choose a driver</option>
              {drivers.map((choice) => (
                <option
                  key={choice.id}
                  value={choice.id}
                  disabled={choice.disabled_reason !== null && choice.id !== driver?.id}
                >
                  {choice.name} (
                  {choice.id === driver?.id ? "has it now" : driverStands(choice)})
                </option>
              ))}
            </Select>
            <Select
              name="vehicle_id"
              label="Vehicle"
              defaultValue={typed?.vehicle_id}
              error={fields?.vehicle_id}
            >
              <option value="">The driver’s usual one</option>
              {vehicles.map(({ id, plate }) => (
                <option key={id} value={id}>
                  {plate}
                </option>
              ))}
            </Select>
          </>
        ),
      }}
    >
      {driver ? "Reassign" : "Assign a driver"}
    </AskButton>
  );
}
