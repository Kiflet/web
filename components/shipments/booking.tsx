import { MapPin } from "lucide-react";
import type { ReactNode } from "react";

import { Plate } from "@/components/road/plate";
import { Progress } from "@/components/road/road";
import { RouteSign, type Town } from "@/components/road/sign";
import { Button, ButtonLink } from "@/components/ui/button";
import { Check, Select, TextArea, TextField } from "@/components/ui/field";
import { Columns, Facts, PageHead, Panel } from "@/components/ui/panel";
import { cx } from "@/lib/cx";
import { kilograms } from "@/lib/format/numbers";

export type BookingField =
  | "customer"
  | "customer_phone"
  | "receiver"
  | "receiver_phone"
  | "origin"
  | "pickup"
  | "destination"
  | "dropoff"
  | "pickup_at"
  | "due_at"
  | "cargo"
  | "weight"
  | "pieces"
  | "value"
  | "reference"
  | "priority"
  | "note";

export interface DriverChoice {
  id: string;
  name: string;
  about: string;
  plate?: string;
  // The server's reason the driver can't take the load.
  disabledReason?: string;
}

const Row = ({ children }: { children: ReactNode }) => (
  <div className="mt-3.5 flex flex-wrap items-start gap-3 *:flex-[1_1_200px] first:mt-0">
    {children}
  </div>
);

function Drivers({ drivers, chosen }: { drivers: DriverChoice[]; chosen?: string }) {
  return (
    <fieldset className="overflow-clip rounded-[8px] border-[1.5px] border-rule">
      <legend className="sr-only">Driver</legend>
      {drivers.map(({ id, name, about, plate, disabledReason }) => (
        <label
          key={id}
          className={cx(
            "flex items-center gap-3.5 border-t-[1.5px] border-rule px-4 py-3 first-of-type:border-t-0",
            "has-checked:bg-green-soft",
            disabledReason && "cursor-not-allowed text-mute",
          )}
        >
          <input
            type="radio"
            name="driver"
            value={id}
            className="tick"
            defaultChecked={id === chosen}
            disabled={Boolean(disabledReason)}
          />
          <span className="flex-1">
            <span className="font-semibold">{name}</span>
            <span className={cx("block", !disabledReason && "text-mute")}>
              {disabledReason ?? about}
            </span>
          </span>
          {plate && <Plate number={plate} />}
        </label>
      ))}
    </fieldset>
  );
}

// Booking a load: what is asked on the left, what it comes to on the right.
export function Booking({
  values = {},
  hints = {},
  leaves,
  due,
  drivers,
  chosen,
  route,
  distance,
  weight,
  text,
  base,
}: {
  values?: Partial<Record<BookingField, string>>;
  // What the server suggests about a field.
  hints?: Partial<Record<BookingField, string>>;
  leaves: string;
  due: string;
  drivers: DriverChoice[];
  chosen?: string;
  route: { from: Town; to: Town };
  distance: string;
  weight: { kg: number; capacityKg: number };
  // The text the customer gets, as the server would send it.
  text: string;
  base: string;
}) {
  const driver = drivers.find(({ id }) => id === chosen);
  return (
    <form className="contents">
      <PageHead title="Book a load" />
      <Columns
        side={
          <>
            <RouteSign from={route.from} to={route.to} as="p">
              {distance}
            </RouteSign>
            <Panel>
              <Facts
                facts={[
                  ["Leaves", leaves],
                  ["Due", due],
                  ...(driver?.plate
                    ? [
                        ["Truck", <Plate key="p" number={driver.plate} />] as [
                          string,
                          ReactNode,
                        ],
                      ]
                    : []),
                  ["Driver", driver?.name ?? "Chosen later"],
                ]}
              />
              <div className="mt-4 flex justify-between">
                <span>{kilograms(weight.kg)}</span>
                <span className="text-mute">of {kilograms(weight.capacityKg)}</span>
              </div>
              <div className="mt-1.5">
                <Progress
                  percent={Math.round((weight.kg / weight.capacityKg) * 100)}
                  label={`${Math.round((weight.kg / weight.capacityKg) * 100)}% full`}
                />
              </div>
              <h3 className="mt-5">Text to the customer</h3>
              <p className="mt-2 rounded-[10px_10px_10px_2px] bg-sunk px-3.5 py-3">
                {text}
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <Button type="submit" look="primary">
                  {driver
                    ? `Book and send to ${driver.name.split(" ")[0]}`
                    : "Book the load"}
                </Button>
                <ButtonLink look="quiet" href={`${base}/shipments`}>
                  Cancel
                </ButtonLink>
              </div>
            </Panel>
          </>
        }
      >
        <Panel title="Who it’s for">
          <Row>
            <TextField
              name="customer"
              label="Customer"
              defaultValue={values.customer}
              hint={hints.customer}
            />
            <TextField
              name="customer_phone"
              label="Customer’s mobile"
              type="tel"
              defaultValue={values.customer_phone}
            />
          </Row>
          <Check
            name="has_receiver"
            label="Someone else receives it"
            hint="They get the texts about arrival and delivery."
            defaultChecked
          />
          <Row>
            <TextField name="receiver" label="Receiver" defaultValue={values.receiver} />
            <TextField
              name="receiver_phone"
              label="Receiver’s mobile"
              type="tel"
              defaultValue={values.receiver_phone}
            />
          </Row>
        </Panel>
        <Panel title="From and to">
          <Row>
            <TextField name="origin" label="From" defaultValue={values.origin} />
            <TextField
              name="pickup"
              label="Pickup place"
              className="grow-[2]!"
              defaultValue={values.pickup}
            />
          </Row>
          <Row>
            <TextField name="destination" label="To" defaultValue={values.destination} />
            <TextField
              name="dropoff"
              label="Drop-off place"
              className="grow-[2]!"
              defaultValue={values.dropoff}
            />
          </Row>
          <Row>
            <TextField
              name="pickup_at"
              label="Pickup"
              type="datetime-local"
              defaultValue={values.pickup_at}
            />
            <TextField
              name="due_at"
              label="Due"
              type="datetime-local"
              defaultValue={values.due_at}
              hint={hints.due_at}
            />
          </Row>
          <div className="mt-3.5 flex flex-wrap items-center gap-3">
            <Button>
              <MapPin aria-hidden />
              Put a pin on the drop-off
            </Button>
            <span className="text-mute">The driver’s proof is checked against it.</span>
          </div>
        </Panel>
        <Panel title="The load">
          <Row>
            <TextField
              name="cargo"
              label="What it is"
              className="grow-[2]!"
              defaultValue={values.cargo}
            />
            <TextField
              name="weight"
              label="Weight, kg"
              inputMode="numeric"
              defaultValue={values.weight}
            />
            <TextField
              name="pieces"
              label="Pieces"
              defaultValue={values.pieces}
              inputMode="numeric"
            />
          </Row>
          <Row>
            <TextField
              name="value"
              label="Value, ETB"
              inputMode="decimal"
              defaultValue={values.value}
            />
            <TextField
              name="reference"
              label="Your reference"
              defaultValue={values.reference}
            />
            <Select name="priority" label="Priority" defaultValue={values.priority}>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
          </Row>
          <Row>
            <TextArea
              name="note"
              label="Note for the driver"
              placeholder="What the driver should know"
            />
          </Row>
        </Panel>
        <Panel title="Driver">
          <Drivers drivers={drivers} chosen={chosen} />
          <Check
            type="radio"
            name="driver"
            value=""
            id="driver-later"
            label="Choose later"
            hint="The load waits on the Overview until someone takes it."
            defaultChecked={!chosen}
          />
        </Panel>
      </Columns>
    </form>
  );
}
