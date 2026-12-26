"use client";

import type { Schema } from "@kiflet/api";

import { paperDay } from "@/components/fleet/paper";
import type { PersonAction, PersonState } from "@/components/people/ask-first";
import { Credential } from "@/components/people/credential";
import { Button, ButtonLink } from "@/components/ui/button";
import { Select, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Back, PageHead } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import { count } from "@/lib/format/numbers";
import type { Driver } from "./driver-page";

type Options = Schema<"DriverOptions">;

const box = "panel flex w-full max-w-[640px] flex-col gap-4";

function Fields({
  state: { fields = {}, typed = {}, now = {} },
  driver,
  options: { vehicles },
}: {
  state: PersonState;
  driver?: Driver;
  options: Options;
}) {
  const field = (name: string, was?: string | null) => ({
    name,
    defaultValue: typed[name] ?? was ?? undefined,
    error: fields[name],
    now: now[name],
  });
  const theirs = driver?.vehicle;
  // One that is out of service isn't among the choices.
  const missing = theirs && !vehicles.some(({ id }) => id === theirs.id);
  const plate = (id: string) =>
    vehicles.find((vehicle) => vehicle.id === id)?.plate ?? id;
  return (
    <>
      <TextField
        {...field("full_name", driver?.name)}
        label="Full name"
        autoComplete="off"
        required
      />
      <TextField
        {...field("phone", driver?.phone)}
        type="tel"
        label="Mobile number"
        placeholder="09… or +251…"
        autoComplete="off"
        hint={`They sign in to the app with it${driver ? "" : ", and we text them their PIN"}. A number has one account, in one company.`}
        required
      />
      <Select
        {...field("vehicle_id", theirs?.id)}
        now={now.vehicle_id && plate(now.vehicle_id)}
        label="Usual vehicle (optional)"
      >
        <option value="">None</option>
        {missing && <option value={theirs.id}>{theirs.plate}</option>}
        {vehicles.map(({ id, plate, type }) => (
          <option key={id} value={id}>
            {[plate, type?.label].filter(Boolean).join(" · ")}
          </option>
        ))}
      </Select>
      <TextField
        {...field("licence_expires_on", driver?.licence?.until)}
        now={now.licence_expires_on && paperDay(now.licence_expires_on)}
        type="date"
        label="Driving licence until (optional)"
        hint="You’re reminded 30 days before. Once it has run out, they can’t be given trips."
      />
    </>
  );
}

// Adding a driver. Once they are added, their PIN takes the form's place.
export function AddDriver({
  action,
  once,
  options,
  base,
  start = {},
}: {
  action: PersonAction;
  // Keeps a form that is sent twice from adding them twice.
  once: string;
  options: Options;
  base: string;
  start?: PersonState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  const back = <Back href={`${base}/drivers`}>Drivers</Back>;
  const name = state.typed?.full_name ?? "";
  if (state.credential)
    return (
      <>
        <PageHead back={back} title={`${name} is added`} />
        <section className={box}>
          <Credential name={name} credential={state.credential} />
          <div className="flex flex-wrap gap-3">
            <ButtonLink look="primary" href={`${base}/drivers`}>
              Done
            </ButtonLink>
            <Button onClick={() => window.location.reload()}>Add another driver</Button>
          </div>
        </section>
      </>
    );
  const { used, allowed, plan } = options.places;
  return (
    <>
      <PageHead
        back={back}
        title="Add a driver"
        about={`${count(used)} of ${count(allowed)} places on your ${plan} plan are taken`}
      />
      <form ref={form} action={act} className={box}>
        <Problems {...state} />
        <input type="hidden" name="once" value={once} />
        <Fields state={state} options={options} />
        <div className="flex flex-wrap items-center gap-4">
          <Submit busy={busy} doing="Adding…">
            Add the driver
          </Submit>
          <To href={`${base}/drivers`}>Cancel</To>
        </div>
      </form>
    </>
  );
}

export function EditDriver({
  action,
  driver,
  version,
  options,
  base,
  start = {},
}: {
  action: PersonAction;
  driver: Driver;
  // Of the driver as they are drawn here.
  version: string;
  options: Options;
  base: string;
  start?: PersonState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  const back = `${base}/drivers/${driver.id}`;
  return (
    <>
      <PageHead
        back={<Back href={back}>{driver.name}</Back>}
        title={`Edit ${driver.name}`}
      />
      <form ref={form} action={act} className={box}>
        <Problems {...state} />
        <input type="hidden" name="version" value={state.version ?? version} />
        <Fields state={state} driver={driver} options={options} />
        <div className="flex flex-wrap items-center gap-4">
          <Submit busy={busy} doing="Saving…">
            Save
          </Submit>
          <To href={back}>Cancel</To>
        </div>
      </form>
    </>
  );
}
