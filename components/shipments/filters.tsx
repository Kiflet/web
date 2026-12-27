"use client";

import type { Schema } from "@kiflet/api";
import { SlidersHorizontal, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select, TextField } from "@/components/ui/field";
import { day } from "@/lib/format/time";
import { shipmentsAt, type ShipmentQuery } from "@/lib/shipments";

type Choices = Schema<"ShipmentFilters">;

const ORDERS = {
  "": "Newest first",
  created_asc: "Oldest first",
  updated_desc: "Lately changed first",
  eta_asc: "Due soonest first",
  priority: "Most urgent first",
};

// "24 Dec 2026", of a day without a time.
const written = (date: string) =>
  day(new Date(`${date}T00:00Z`), { language: "en", timeZone: "UTC" });

// Every filter in one form, which leads to the list it asks for.
export function Filters({
  choices: { drivers, statuses, priorities, towns },
  query,
  here,
}: {
  choices: Choices;
  query: ShipmentQuery;
  here: string;
}) {
  const form = useId();
  const [open, setOpen] = useState(false);
  const { tab, q, vehicle, driver, status, priority, sort = "" } = query;
  const kept = { tab, q, vehicle };
  // One the columns' headings gave, which this list hasn't.
  const other = sort && !Object.hasOwn(ORDERS, sort);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <SlidersHorizontal aria-hidden />
        Filters
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        leave="Close"
        actions={
          <Button type="submit" look="primary" form={form}>
            Show the shipments
          </Button>
        }
      >
        <Form
          id={form}
          action={here}
          onSubmit={() => setOpen(false)}
          className="mt-2 grid gap-4 min-[600px]:grid-cols-2"
        >
          {Object.entries(kept).map(
            ([name, value]) =>
              value && <input key={name} type="hidden" name={name} value={value} />,
          )}
          <Select name="driver" label="Driver" defaultValue={driver}>
            <option value="">Any driver</option>
            {drivers.map(({ id, name, active }) => (
              <option key={id} value={id}>
                {active ? name : `${name} (deactivated)`}
              </option>
            ))}
          </Select>
          <Select name="status" label="Status" defaultValue={status?.[0]}>
            <option value="">Any status</option>
            {statuses.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </Select>
          <TextField
            name="origin"
            label="From town"
            list="filter-towns"
            placeholder="Any"
            autoComplete="off"
            defaultValue={query.origin}
          />
          <TextField
            name="destination"
            label="To town"
            list="filter-towns"
            placeholder="Any"
            autoComplete="off"
            defaultValue={query.destination}
          />
          <TextField
            name="from"
            type="date"
            label="Booked from"
            defaultValue={query.from}
          />
          <TextField name="to" type="date" label="Booked until" defaultValue={query.to} />
          <Select name="priority" label="Priority" defaultValue={priority}>
            <option value="">Any priority</option>
            {priorities.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </Select>
          <Select name="sort" label="Order" defaultValue={sort}>
            {other && <option value={sort}>By a column</option>}
            {Object.entries(ORDERS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </Select>
          <datalist id="filter-towns">
            {towns.map(({ name, other_names }) => (
              <option key={name} value={name}>
                {other_names.join(", ")}
              </option>
            ))}
          </datalist>
        </Form>
      </Dialog>
    </>
  );
}

// What narrows the list now, each with a way to stop it.
export function Narrowed({
  choices: { drivers, vehicles, statuses, priorities },
  query,
  here,
}: {
  choices: Choices;
  query: ShipmentQuery;
  here: string;
}) {
  const { q, status, driver, vehicle, priority, origin, destination, from, to } = query;
  const labelled = (codes: Schema<"CodeLabel">[], code: string) =>
    codes.find((one) => one.code === code)?.label ?? code;
  const all: [name: string, words: string | undefined | false, without: ShipmentQuery][] =
    [
      ["Search", q && `“${q}”`, { q: undefined }],
      [
        "Status",
        status && status.map((code) => labelled(statuses, code)).join(", "),
        { status: undefined },
      ],
      [
        "Driver",
        driver && (drivers.find(({ id }) => id === driver)?.name ?? "one who is gone"),
        { driver: undefined },
      ],
      [
        "Vehicle",
        vehicle && (vehicles.find(({ id }) => id === vehicle)?.plate ?? "one"),
        { vehicle: undefined },
      ],
      ["Priority", priority && labelled(priorities, priority), { priority: undefined }],
      ["From", origin, { origin: undefined }],
      ["To", destination, { destination: undefined }],
      ["Booked from", from && written(from), { from: undefined }],
      ["Booked until", to && written(to), { to: undefined }],
    ];
  const on = all.filter(([, words]) => words);
  if (on.length === 0) return null;
  const { tab, sort } = query;
  return (
    <ul aria-label="Filters that are on" className="chips px-5.5 pb-4">
      {on.map(([name, words, without]) => (
        <li key={name}>
          <Link
            href={shipmentsAt(here, query, without)}
            className="chip"
            aria-label={`Remove ${name}: ${words}`}
          >
            <span>
              {name}: <b>{words}</b>
            </span>
            <X aria-hidden />
          </Link>
        </li>
      ))}
      {on.length > 1 && (
        <li>
          <Link href={shipmentsAt(here, { tab, sort })}>Clear them all</Link>
        </li>
      )}
    </ul>
  );
}
