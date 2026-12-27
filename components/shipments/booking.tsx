"use client";

import type { Schema } from "@kiflet/api";
import { MapPin, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { PinMap } from "@/components/map";
import { Plate } from "@/components/road/plate";
import { Progress } from "@/components/road/road";
import { RouteSign } from "@/components/road/sign";
import { Button } from "@/components/ui/button";
import { Check, Select, TextArea, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Back, Columns, Facts, PageHead, Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import { Unsaved } from "@/components/ui/unsaved";
import {
  bookingFields,
  roadTime,
  routeOf,
  townNamed,
  type BookingField,
  type BookingValues,
  type Route,
} from "@/lib/booking";
import { cx } from "@/lib/cx";
import type { FormAction, FormState } from "@/lib/form";
import { fromLocal } from "@/lib/format/local";
import { count, kilograms, kilometres } from "@/lib/format/numbers";
import { capitalised, dayAndTime } from "@/lib/format/time";
import type { Tiles } from "@/lib/map/tiles";
import { driverStands } from "./driver-choice";

type Options = Schema<"ShipmentOptions">;
type Point = { lat: number; lng: number };

const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-start gap-x-3 gap-y-4 *:flex-[1_1_200px]">
    {children}
  </div>
);

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <Panel title={title} className="[&>:not(.panel-head)+*]:mt-4">
    {children}
  </Panel>
);

// A place's pin, which goes with the town it was put in: with another town chosen it
// is no longer the place.
interface Pinned extends Point {
  town?: string;
}

function pinned(lat = "", lng = "", town?: string): Pinned | undefined {
  return lat && lng ? { lat: Number(lat), lng: Number(lng), town } : undefined;
}

const still = (pin: Pinned | undefined, town?: string) =>
  pin && (!pin.town || !town || pin.town === town) ? pin : undefined;

const Pin = ({ of, pin }: { of: "origin" | "destination"; pin?: Point }) => (
  <>
    <input type="hidden" name={`${of}_lat`} value={pin?.lat ?? ""} />
    <input type="hidden" name={`${of}_lng`} value={pin?.lng ?? ""} />
  </>
);

export interface BookingProps {
  action: FormAction;
  // What the form starts with.
  values: BookingValues;
  // A shipment that is edited, as it is drawn here.
  editing?: { shipment: Schema<"Shipment">; version: string; estimated: boolean };
  // Keeps a form that is sent twice from booking twice.
  once?: string;
  options: Options;
  // What the API says of the route in the form, which `onRoute` tells.
  estimate?: Schema<"Estimate">;
  onRoute: (route: Route | undefined) => void;
  tiles: Tiles;
  now: Date;
  timeZone: string;
  base: string;
  start?: FormState;
}

// Booking a shipment, or editing one: what is asked, and beside it what it comes to.
export function Booking({
  action,
  values,
  editing,
  once,
  options,
  estimate,
  onRoute,
  tiles,
  now,
  timeZone,
  base,
  start = {},
}: BookingProps) {
  const { towns, drivers, vehicles, priorities, texts_customer } = options;
  const { state, act, form, busy } = useForm(action, start);
  // The form as it is filled in now, for the summary.
  const [filled, setFilled] = useState(values);
  const [changed, setChanged] = useState(false);
  const from = townNamed(towns, filled.origin_city);
  const to = townNamed(towns, filled.destination_city);
  const [pin, setPin] = useState(() =>
    pinned(values.destination_lat, values.destination_lng, to?.name),
  );
  const [originPin] = useState(() =>
    pinned(values.origin_lat, values.origin_lng, from?.name),
  );
  const dropOff = still(pin, to?.name);
  const [mapOpen, setMapOpen] = useState(dropOff !== undefined);

  const change = (event: FormEvent<HTMLFormElement>) => {
    const next = bookingFields(new FormData(event.currentTarget));
    setFilled(next);
    setChanged(true);
    onRoute(routeOf(next, towns, timeZone));
  };
  const place = (pin?: Point) => {
    setPin(pin && { ...pin, town: to?.name });
    setChanged(true);
  };

  const { fields = {}, typed, now: theirs = {} } = state;
  const field = (name: BookingField) => ({
    name,
    defaultValue: typed ? typed[name] : values[name],
    error: fields[name],
    now: theirs[name],
  });
  const time = (name: "planned_pickup" | "estimated_delivery") => ({
    ...field(name),
    now:
      theirs[name] &&
      capitalised(dayAndTime(fromLocal(theirs[name], timeZone), now, reader)),
    type: "datetime-local",
  });
  const reader = { language: "en", timeZone } as const;
  const back = editing ? `${base}/shipments/${editing.shipment.id}` : `${base}/shipments`;
  const driver = drivers.find(({ id }) => id === filled.driver_id);
  return (
    <>
      <PageHead
        back={
          <Back href={back}>
            {editing ? editing.shipment.tracking_number : "Shipments"}
          </Back>
        }
        title={editing ? "Edit the shipment" : "Book a shipment"}
        about={
          editing?.shipment.driver_id
            ? "The driver is told when the route, the customer or the instructions change."
            : undefined
        }
      />
      <Unsaved when={changed && !busy} />
      <form ref={form} action={act} onChange={change} className="contents">
        {editing ? (
          <input type="hidden" name="version" value={state.version ?? editing.version} />
        ) : (
          <input type="hidden" name="once" value={once} />
        )}
        <Columns
          follows
          side={
            <Summary
              {...{ filled, estimate, options, editing, now, timeZone }}
              from={from?.name ?? filled.origin_city}
              to={to?.name ?? filled.destination_city}
            >
              {!editing && texts_customer && (
                <p className="mt-4 text-mute">
                  Once it is booked, the customer gets a text with a link to follow it
                  {filled.has_receiver && ", and so does the receiver"}.
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Submit busy={busy} doing={editing ? "Saving…" : "Booking…"}>
                  {editing
                    ? "Save"
                    : driver
                      ? `Book and give to ${driver.name.split(" ")[0]}`
                      : "Book the shipment"}
                </Submit>
                <To href={back}>Cancel</To>
              </div>
            </Summary>
          }
        >
          <Problems {...state} />
          <Part title="Who it’s for">
            <Row>
              <TextField
                {...field("customer_name")}
                label="Customer"
                placeholder="Company or person"
                autoComplete="off"
                required
              />
              <TextField
                {...field("customer_phone")}
                type="tel"
                label="Their mobile number"
                placeholder="09… or +251…"
                autoComplete="off"
                hint="For the texts about the shipment."
                required
              />
            </Row>
            <div className="receiver">
              <Check
                name="has_receiver"
                label="Someone else receives it"
                hint="They get the texts too, the driver calls them, and they confirm the delivery."
                defaultChecked={Boolean(typed ? typed.has_receiver : values.has_receiver)}
              />
              <div className="receiver-fields">
                <Row>
                  <TextField
                    {...field("consignee_name")}
                    label="Receiver"
                    autoComplete="off"
                  />
                  <TextField
                    {...field("consignee_phone")}
                    type="tel"
                    label="Receiver’s mobile number"
                    placeholder="09… or +251…"
                    autoComplete="off"
                  />
                </Row>
              </div>
            </div>
            {theirs.consignee_name && !typed?.has_receiver && (
              <p className="field-now">Now {theirs.consignee_name} receives it</p>
            )}
          </Part>
          <Part title="Where and when">
            <Row>
              <TextField
                {...field("origin_city")}
                label="From town"
                list="booking-towns"
                autoComplete="off"
                required
              />
              <TextField
                {...field("origin_address")}
                className="grow-[2]!"
                label="Pickup place"
                placeholder="Kality warehouse, gate 2"
                autoComplete="off"
                required
              />
            </Row>
            <Pin of="origin" pin={still(originPin, from?.name)} />
            <Row>
              <TextField
                {...field("destination_city")}
                label="To town"
                list="booking-towns"
                autoComplete="off"
                required
              />
              <TextField
                {...field("destination_address")}
                className="grow-[2]!"
                label="Drop-off place"
                placeholder="Merkato, Anwar mosque area, shop 14"
                autoComplete="off"
                required
              />
            </Row>
            <Pin of="destination" pin={dropOff} />
            {theirs.destination_lat !== undefined && (
              <p className="field-now">
                {theirs.destination_lat
                  ? "Now the pin is somewhere else"
                  : "Now there is no pin"}
              </p>
            )}
            <div className="flex flex-col gap-3">
              {mapOpen && (
                <PinMap
                  label="The drop-off"
                  pin={dropOff}
                  around={to}
                  onPin={place}
                  tiles={tiles}
                />
              )}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {!mapOpen && (
                  <Button onClick={() => setMapOpen(true)}>
                    <MapPin aria-hidden />
                    Put a pin on the drop-off
                  </Button>
                )}
                {dropOff && (
                  <Button onClick={() => place()}>
                    <X aria-hidden />
                    Remove the pin
                  </Button>
                )}
                <p className="flex-[1_1_280px] text-mute">
                  {dropOff
                    ? "A delivery recorded more than 500 m from the pin is flagged."
                    : "Without a pin, a delivery anywhere within 15 km of the town counts."}
                </p>
              </div>
            </div>
            <Row>
              <TextField
                {...time("planned_pickup")}
                label="Pickup (optional)"
                hint="When the load is ready. Two hours after it, you’re told if it still waits."
              />
              <TextField
                {...time("estimated_delivery")}
                label="Due (optional)"
                hint={
                  editing?.estimated && editing.shipment.estimated_delivery
                    ? `Now estimated for ${dayAndTime(new Date(editing.shipment.estimated_delivery), now, reader)}. Left empty, it stays an estimate.`
                    : "Left empty, it is estimated from the route and your past trips."
                }
              />
            </Row>
            <datalist id="booking-towns">
              {towns.map(({ name, other_names }) => (
                <option key={name} value={name}>
                  {other_names.join(", ")}
                </option>
              ))}
            </datalist>
          </Part>
          <Part title="The load">
            <TextField
              {...field("cargo_description")}
              label="What it is (optional)"
              placeholder="Cement, in 50 kg bags"
              autoComplete="off"
              maxLength={500}
            />
            <Row>
              <TextField
                {...field("cargo_weight")}
                type="number"
                min={0}
                step="any"
                label="Weight, kg (optional)"
              />
              <TextField
                {...field("cargo_pieces")}
                label="Pieces (optional)"
                placeholder="152 bales"
                autoComplete="off"
              />
              <TextField
                {...field("cargo_value")}
                type="number"
                min={0}
                step={0.01}
                label="Value, ETB (optional)"
              />
            </Row>
            <TextArea
              {...field("special_instructions")}
              label="Instructions for the driver (optional)"
              placeholder="Gate times, who to ask for, handling"
              rows={3}
              maxLength={1000}
            />
          </Part>
          <Part title={editing ? "Priority" : "Driver and priority"}>
            {!editing &&
              (drivers.length > 0 ? (
                <Row>
                  <Select
                    {...field("driver_id")}
                    label="Driver"
                    hint="They get it on their phone at once."
                  >
                    <option value="">Choose later</option>
                    {drivers.map((driver) => (
                      <option
                        key={driver.id}
                        value={driver.id}
                        disabled={driver.disabled_reason !== null}
                      >
                        {driver.name} ({driverStands(driver)})
                      </option>
                    ))}
                  </Select>
                  <Select {...field("vehicle_id")} label="Vehicle">
                    <option value="">The driver’s usual one</option>
                    {vehicles.map(({ id, plate, type }) => (
                      <option key={id} value={id}>
                        {[plate, type?.label].filter(Boolean).join(" · ")}
                      </option>
                    ))}
                  </Select>
                </Row>
              ) : (
                <p className="text-mute">
                  No drivers yet. <To href={`${base}/drivers/new`}>Add a driver</To>, or
                  book now and give it to one later.
                </p>
              ))}
            <fieldset>
              <legend className={cx("mb-2 font-semibold", editing && "sr-only")}>
                Priority
              </legend>
              <div className="choices">
                {priorities.map(({ code, label }) => (
                  <label key={code}>
                    <input
                      type="radio"
                      name="priority"
                      value={code}
                      className="tick"
                      defaultChecked={
                        code === ((typed ?? values).priority || priorities[0]?.code)
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
              {theirs.priority && (
                <p className="field-now mt-2">
                  Now it is “
                  {priorities.find(({ code }) => code === theirs.priority)?.label}”
                </p>
              )}
            </fieldset>
          </Part>
        </Columns>
      </form>
    </>
  );
}

// What the form comes to, as it is filled in.
function Summary({
  filled,
  from,
  to,
  estimate,
  options: { drivers, vehicles },
  editing,
  now,
  timeZone,
  children,
}: Pick<BookingProps, "estimate" | "options" | "editing" | "now" | "timeZone"> & {
  filled: BookingValues;
  from?: string;
  to?: string;
  children: ReactNode;
}) {
  const when = (at: Date | string) =>
    capitalised(dayAndTime(new Date(at), now, { language: "en", timeZone }));
  const typed = (at?: string) => at && when(fromLocal(at, timeZone));
  const driver = drivers.find(({ id }) => id === filled.driver_id);
  const vehicle = vehicles.find(
    ({ id }) => id === (filled.vehicle_id || driver?.vehicle_id),
  );
  const weight = Number(filled.cargo_weight ?? 0);
  const load = [filled.cargo_pieces, weight > 0 && kilograms(weight)].filter(Boolean);
  const leftAt = editing?.shipment.picked_up_at;
  const due = typed(filled.estimated_delivery);
  const facts: [string, ReactNode][] = [
    leftAt
      ? ["Picked up", when(leftAt)]
      : ["Leaves", typed(filled.planned_pickup) ?? "As soon as it’s ready"],
  ];
  if (due) facts.push(["Due", due]);
  // Once it is on its way, its own estimate is the better one.
  else if (estimate && !leftAt) facts.push(["Arrives about", when(estimate.arrives_at)]);
  if (load.length > 0) facts.push(["Load", load.join(" · ")]);
  if (!editing) facts.push(["Driver", driver?.name ?? "Chosen later"]);
  if (vehicle) facts.push(["Vehicle", <Plate key="plate" number={vehicle.plate} />]);
  return (
    <>
      {from && to && (
        <RouteSign from={{ name: from }} to={{ name: to }} as="p">
          {estimate &&
            `About ${kilometres(estimate.road_km)}, ${roadTime(estimate.hours)} on the road${estimate.from_history ? ", going by your past trips" : ""}`}
        </RouteSign>
      )}
      <Panel title="Summary">
        <Facts facts={facts} />
        {vehicle?.capacity_kg && weight > 0 ? (
          <Room weight={weight} capacity={vehicle.capacity_kg} plate={vehicle.plate} />
        ) : null}
        {children}
      </Panel>
    </>
  );
}

function Room({
  weight,
  capacity,
  plate,
}: {
  weight: number;
  capacity: number;
  plate: string;
}) {
  const percent = Math.round((100 * weight) / capacity);
  const over = weight > capacity;
  return (
    <div className="mt-4 flex flex-col gap-1.5">
      <Progress percent={Math.min(percent, 100)} label={`${count(percent)}% full`} />
      <p className={cx(over ? "font-semibold text-bad-ink" : "text-mute")}>
        {over
          ? `${kilograms(weight - capacity)} more than ${plate} carries.`
          : `${count(percent)}% of the ${kilograms(capacity)} it carries.`}
      </p>
    </div>
  );
}
