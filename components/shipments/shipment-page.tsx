"use client";

import type { Schema } from "@kiflet/api";
import {
  Copy as CopyIcon,
  ExternalLink,
  Info,
  MessageSquareText,
  Pencil,
  Phone,
  Printer,
  RotateCcw,
  X,
} from "lucide-react";
import type { ReactNode } from "react";

import { AskButton } from "@/components/people/ask-button";
import type { About } from "@/components/people/ask-first";
import { PersonMenu, type Ask } from "@/components/people/person-menu";
import { Plate } from "@/components/road/plate";
import { RouteSign } from "@/components/road/sign";
import type { Going } from "@/components/road/truck";
import { ButtonLink } from "@/components/ui/button";
import { Copy } from "@/components/ui/copy";
import { Note } from "@/components/ui/note";
import { Back, Columns, Facts, Panel } from "@/components/ui/panel";
import { Status } from "@/components/ui/status";
import { Tabs } from "@/components/ui/tabs";
import { To } from "@/components/ui/to";
import type { Tab } from "@/lib/shipments";
import { count, kilograms, kilometres, money } from "@/lib/format/numbers";
import { ago, capitalised, day, dayAndTime, lateBy } from "@/lib/format/time";
import { Assign } from "./assign";
import type { AssignOptions } from "./assign-bar";
import { Why } from "./moves";
import { Priority } from "./priority";
import { Stages } from "./stages";

export type Overview = Schema<"ShipmentOverview">;

// What the office can do to a load, by its ID.
export interface ShipmentActions {
  assign: About<[id: string]>;
  unassign: About<[id: string]>;
  move: About<[id: string, status: string]>;
  cancel: About<[id: string]>;
  reopen: About<[id: string]>;
  review: About<[id: string, pod: string, answer: "accept" | "dismiss"]>;
}

export const goingOf = ({ shipment, late }: Overview): Going =>
  shipment.status.code === "issue" ? "issue" : late ? "late" : "ok";

const NEAR = 15;

function lastSeen({ near, near_km, at }: Schema<"LastSeen">, now: Date): string {
  const place = near_km < NEAR ? `near ${near}` : `${kilometres(near_km)} from ${near}`;
  return `Last seen ${place}, ${ago(new Date(at), now)}.`;
}

// What the dispatcher reads first: when it comes, how it is doing and where it is.
function headline(
  { shipment, late, on_time, due_by_office, trip }: Overview,
  now: Date,
  timeZone: string,
): { when: string; late?: string; words: string } {
  const at = (time: string) =>
    dayAndTime(new Date(time), now, { language: "en", timeZone });
  const {
    estimated_delivery: due,
    delivered_at,
    planned_pickup,
    picked_up_at,
  } = shipment;
  if (delivered_at)
    return {
      when: `Delivered ${at(delivered_at)}`,
      late:
        on_time === false
          ? capitalised(lateBy(new Date(due!), new Date(delivered_at)))
          : undefined,
      words: on_time ? "On time." : "",
    };
  if (shipment.status.code === "cancelled")
    return { when: "Cancelled", words: due ? `It was due ${at(due)}.` : "" };
  const { last_seen, left_km, total_km } = trip;
  const speed = last_seen?.speed_kph ? `, at ${count(last_seen.speed_kph)} km/h` : "";
  const of = left_km !== total_km && total_km ? ` of ${kilometres(total_km)}` : "";
  const words = [
    // One that is held up may still make it, but nobody would call it on time.
    !late && ["in_transit", "arrived"].includes(shipment.status.code) && "On time.",
    !picked_up_at && planned_pickup && `Pickup ${at(planned_pickup)}.`,
    left_km && `${kilometres(left_km)}${of} to go${speed}.`,
    last_seen && lastSeen(last_seen, now),
  ];
  return {
    when: due ? `${due_by_office ? "Due" : "Expected"} ${at(due)}` : "No due time",
    late: late && due ? capitalised(lateBy(new Date(due), now)) : undefined,
    words: words.filter(Boolean).join(" "),
  };
}

const telephone = (phone: string) => `tel:${phone.replaceAll(" ", "")}`;

function Party({
  role,
  name,
  phone,
}: {
  role: string;
  name: string;
  phone: string | null;
}) {
  return (
    <li className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-mute">{role}</p>
        <p className="font-semibold wrap-anywhere">{name}</p>
        {phone && <p className="text-mute">{phone}</p>}
      </div>
      {phone && (
        <div className="flex gap-2">
          <a
            className="icon-btn edged"
            href={telephone(phone)}
            aria-label={`Call ${name}`}
          >
            <Phone aria-hidden />
          </a>
          <a
            className="icon-btn edged"
            href={telephone(phone).replace("tel:", "sms:")}
            aria-label={`Text ${name}`}
          >
            <MessageSquareText aria-hidden />
          </a>
        </div>
      )}
    </li>
  );
}

function DriverAndTruck({
  overview: { shipment, driver, vehicle, trip, actions },
  options,
  on,
  now,
  base,
  messageHref,
}: {
  overview: Overview;
  options: AssignOptions;
  on: ShipmentActions;
  now: Date;
  base: string;
  messageHref: string;
}) {
  const { id, tracking_number: number, version } = shipment;
  const battery = trip.last_seen?.battery;
  // Then how lately the driver was heard from says nothing of it.
  const over = ["delivered", "cancelled"].includes(shipment.status.code);
  const heard = driver?.last_sync_at && ago(new Date(driver.last_sync_at), now);
  const [assign, unassign] = [actions.includes("assign"), actions.includes("unassign")];
  return (
    <Panel title="Driver and truck">
      {driver ? (
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="font-semibold">
              <To href={`${base}/drivers/${driver.id}`}>{driver.name}</To>
            </p>
            {vehicle && (
              <p className="flex flex-wrap items-center gap-2">
                <To href={`${base}/vehicles/${vehicle.id}`}>
                  <Plate number={vehicle.plate} />
                </To>
                <span className="text-mute">{vehicle.type?.label}</span>
              </p>
            )}
            {!over && (
              <p className="text-mute">
                {[
                  driver.connection.label,
                  heard && `heard from ${heard}`,
                  battery != null && `battery ${battery}%`,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {driver.phone && (
              <a
                className="icon-btn edged"
                href={telephone(driver.phone)}
                aria-label={`Call ${driver.name}`}
              >
                <Phone aria-hidden />
              </a>
            )}
            {actions.includes("message") && (
              <To
                className="icon-btn edged"
                href={messageHref}
                aria-label={`Message ${driver.name}`}
              >
                <MessageSquareText aria-hidden />
              </To>
            )}
          </div>
        </div>
      ) : (
        <p className="text-mute">Nobody has it yet.</p>
      )}
      {(assign || unassign) && (
        <div className="mt-4 flex flex-wrap gap-3">
          {assign && (
            <Assign
              shipment={{ id, number, version }}
              driver={driver}
              options={options}
              action={on.assign}
            />
          )}
          {unassign && driver && (
            <AskButton
              name={number}
              look="quiet"
              question={{
                title: `Take ${driver.name} off it?`,
                about:
                  "The shipment waits for a driver again, and they are told it isn’t theirs any more.",
                verb: "Take them off",
                doing: "Taking them off…",
                action: on.unassign.bind(null, id),
              }}
            >
              Take them off
            </AskButton>
          )}
        </div>
      )}
    </Panel>
  );
}

const where = ({ city, address }: Schema<"Shipment">["origin"]) =>
  [address, city].filter(Boolean).join(", ") || "–";

function TheLoad({ cargo, instructions }: Schema<"Shipment">) {
  const { description, weight_kg = 0, pieces = 0, unit, value_santim = 0 } = cargo;
  const facts: ([string, ReactNode] | false)[] = [
    ["Cargo", description || "–"],
    weight_kg > 0 && ["Weight", kilograms(weight_kg)],
    pieces > 0 && ["Pieces", `${count(pieces)} ${unit}`],
    value_santim > 0 && ["Value", money(value_santim)],
    Boolean(instructions) && [
      "For the driver",
      <span key="for" className="whitespace-pre-line">
        {instructions}
      </span>,
    ],
  ];
  return (
    <Panel title="The load">
      <Facts facts={facts.filter((fact) => fact !== false)} />
    </Panel>
  );
}

function More({
  overview: { shipment, driver, details_removed_at, actions, cancel_reasons },
  on,
  base,
}: {
  overview: Overview;
  on: ShipmentActions;
  base: string;
}) {
  const { id, tracking_number: number, tracking_url } = shipment;
  const asks: Ask[] = [];
  if (actions.includes("reopen"))
    asks.push({
      label: "Reopen",
      icon: <RotateCcw aria-hidden />,
      question: {
        title: `Reopen ${number}?`,
        about: "It goes back to its driver if they can take it, or waits for one.",
        verb: "Reopen",
        doing: "Reopening…",
        action: on.reopen.bind(null, id),
      },
    });
  if (actions.includes("cancel"))
    asks.push({
      label: "Cancel the shipment",
      icon: <X aria-hidden />,
      question: {
        title: `Cancel ${number}?`,
        about: driver
          ? `${driver.name} is told when their app is next online. You can reopen it later.`
          : "You can reopen it later.",
        verb: "Cancel the shipment",
        doing: "Cancelling…",
        danger: true,
        action: on.cancel.bind(null, id),
        fields: (state) => <Why reasons={cancel_reasons} state={state} />,
      },
    });
  return (
    <PersonMenu
      name={number}
      links={[
        {
          label: "What the customer sees",
          icon: <ExternalLink aria-hidden />,
          href: tracking_url,
          aside: true,
        },
        {
          label: "Print the waybill",
          icon: <Printer aria-hidden />,
          href: `${base}/shipments/${id}/waybill`,
          aside: true,
        },
        ...(details_removed_at
          ? []
          : [
              {
                label: "Book it again",
                icon: <CopyIcon aria-hidden />,
                href: `${base}/shipments/new?copy=${id}`,
              },
            ]),
      ]}
      asks={asks}
    />
  );
}

export function ShipmentPage({
  overview,
  tab,
  options,
  actions: on,
  now,
  timeZone,
  base,
  children,
}: {
  overview: Overview;
  tab: Tab;
  options: AssignOptions;
  actions: ShipmentActions;
  now: Date;
  timeZone: string;
  base: string;
  // What the tab shows.
  children: ReactNode;
}) {
  const { shipment, driver, actions, details_removed_at, charges_santim } = overview;
  const { origin, destination, customer, receiver, cargo, status } = shipment;
  const reader = { language: "en", timeZone } as const;
  const href = `${base}/shipments/${shipment.id}`;
  const messageHref = `${href}?tab=activity#message`;
  const { when, late, words } = headline(overview, now, timeZone);
  const waiting = !driver && actions.includes("assign");
  const views = [
    { label: "The trip", href, tab: "overview" },
    { label: "Activity", tab: "activity", count: overview.event_count },
    { label: "Documents", tab: "documents", count: overview.document_count || undefined },
    { label: "Charges", tab: "charges" },
  ].map((view) => ({
    href: `${href}?tab=${view.tab}`,
    ...view,
    current: view.tab === tab,
  }));
  return (
    <>
      <div className="-mb-3">
        <Back href={`${base}/shipments`}>Shipments</Back>
      </div>
      <div className="flex flex-wrap gap-5 max-desk:gap-4.5">
        <div className="flex min-w-0 flex-[999_1_min(560px,100%)] flex-col gap-4">
          <RouteSign
            from={{ name: origin.city || "Pickup" }}
            to={{ name: destination.city || "Drop-off" }}
          >
            {capitalised(
              [
                cargo.description,
                cargo.weight_kg ? kilograms(cargo.weight_kg) : "",
                `for ${customer.name}`,
              ]
                .filter(Boolean)
                .join(", "),
            )}
          </RouteSign>
          <Stages
            trip={overview.trip}
            going={goingOf(overview)}
            cancelled={status.code === "cancelled"}
            due={shipment.estimated_delivery ?? null}
            now={now}
            reader={reader}
          />
        </div>
        <div className="panel flex min-w-0 flex-[1_1_min(360px,100%)] flex-col justify-center gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <p className="flex flex-wrap items-center gap-x-1 font-semibold">
              <span className="mono wrap-anywhere">{shipment.tracking_number}</span>
              <Copy bare text={shipment.tracking_number} label="Copy the number" />
            </p>
            <More overview={overview} on={on} base={base} />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Status {...status} />
            {shipment.status_reason && <span>{shipment.status_reason.label}</span>}
            <Priority {...shipment.priority} />
          </div>
          <p className="font-head text-4xl leading-tight font-semibold">{when}</p>
          {(late || words) && (
            <p className="text-mute">
              {late && (
                <>
                  <strong className="font-semibold text-late-ink">{late}.</strong>{" "}
                </>
              )}
              {words}
            </p>
          )}
          <div className="mt-1 flex flex-wrap gap-2">
            {waiting && (
              <Assign
                shipment={{
                  id: shipment.id,
                  number: shipment.tracking_number,
                  version: shipment.version,
                }}
                driver={null}
                options={options}
                action={on.assign}
              />
            )}
            {actions.includes("message") && driver && (
              <ButtonLink href={messageHref} look="primary">
                <MessageSquareText aria-hidden />
                Message {driver.name.split(" ")[0]}
              </ButtonLink>
            )}
            {actions.includes("update") && (
              <ButtonLink href={`${href}/edit`}>
                <Pencil aria-hidden />
                Edit
              </ButtonLink>
            )}
          </div>
        </div>
      </div>

      {details_removed_at && (
        <Note icon={Info}>
          The customer’s and receiver’s details, the signatures, photos and documents were
          removed on {day(new Date(details_removed_at), reader)}, at the end of the time
          you keep them. The dates, route, driver and cargo stay for the reports.
        </Note>
      )}

      <Tabs views={views} label="About this shipment" />

      <Columns
        side={
          <>
            <DriverAndTruck
              {...{ overview, options, on, now, base, messageHref }}
              // Above it when nobody has it.
              overview={
                waiting
                  ? { ...overview, actions: actions.filter((a) => a !== "assign") }
                  : overview
              }
            />
            <Panel title="Who it’s for">
              <ul className="list">
                <Party role="Customer" {...customer} />
                {receiver && <Party role="Receiver" {...receiver} />}
              </ul>
              <div className="mt-3 border-t-[1.5px] border-rule pt-4">
                <Facts
                  facts={[
                    ["Pickup", where(origin)],
                    ["Drop-off", where(destination)],
                    [
                      "Booked",
                      `${capitalised(dayAndTime(new Date(shipment.created_at), now, reader))}${overview.booked_by ? ` by ${overview.booked_by}` : ""}`,
                    ],
                  ]}
                />
              </div>
              <div className="mt-4">
                <Copy text={shipment.tracking_url} label="Copy the tracking link" />
              </div>
            </Panel>
            <TheLoad {...shipment} />
            {charges_santim !== null && tab !== "charges" && (
              <Panel title="Charged">
                <p className="font-head text-2xl font-semibold">
                  {money(charges_santim)}
                </p>
              </Panel>
            )}
          </>
        }
      >
        {children}
      </Columns>
    </>
  );
}
