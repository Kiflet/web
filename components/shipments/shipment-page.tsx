import {
  ChevronLeft,
  Ellipsis,
  ExternalLink,
  Pencil,
  Phone,
  Printer,
  X,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Plate } from "@/components/road/plate";
import { Road } from "@/components/road/road";
import { RouteSign, type Town } from "@/components/road/sign";
import { ButtonLink, IconButton } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { Columns, Facts, Panel } from "@/components/ui/panel";
import { Status } from "@/components/ui/status";
import { Tabs, type View } from "@/components/ui/tabs";
import { kilograms, money } from "@/lib/format/numbers";
import { ago, capitalised, dayAndTime } from "@/lib/format/time";
import type { ShipmentSummary } from "./types";

export interface Stop {
  town: string;
  // How far along the road it is, in percent.
  at: number;
  about: string;
}

export interface ShipmentDetail extends ShipmentSummary {
  towns: { from: Town; to: Town };
  // What the dispatcher reads first: "On time. 290 km to go."
  headline: string;
  seen?: { place: string; at: string };
  stops: Stop[];
  people: { role: string; name: string; about: ReactNode; phone: string }[];
  cargo: {
    what: string;
    weightKg: number;
    capacityKg?: number;
    pieces?: string;
    valueSantim?: number;
    reference?: string;
    note?: string;
  };
  trackingHref: string;
}

// The stops under a road: all of them where there is room, the two ends on a
// phone.
function Stops({ stops }: { stops: Stop[] }) {
  return (
    <ol className="relative mt-2 h-12 max-desk:flex max-desk:justify-between">
      {stops.map(({ town, at, about }, i) => {
        const [first, last] = [i === 0, i === stops.length - 1];
        return (
          <li
            key={town}
            style={{ left: `${at}%` }}
            className={
              first
                ? "desk:absolute"
                : last
                  ? "text-right desk:absolute desk:-translate-x-full"
                  : "absolute -translate-x-1/2 text-center max-desk:hidden"
            }
          >
            <span className="block font-semibold whitespace-nowrap">{town}</span>
            <span className="block text-sm whitespace-nowrap text-mute">{about}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function ShipmentPage({
  shipment: s,
  views,
  map,
  now,
  base,
}: {
  shipment: ShipmentDetail;
  views: View[];
  map: ReactNode;
  now: Date;
  base: string;
}) {
  const driver = s.driver?.name.split(" ")[0];
  const phone = s.people.find((person) => person.role === "Driver")?.phone;
  return (
    <>
      <Link
        href={`${base}/shipments`}
        className="-mb-3 inline-flex w-max items-center gap-1 font-medium text-mute no-underline"
      >
        <ChevronLeft aria-hidden className="size-4.5" />
        Shipments
      </Link>

      <div className="flex flex-wrap gap-5 max-desk:gap-4.5">
        <div className="flex min-w-0 flex-[999_1_min(560px,100%)] flex-col gap-4">
          <RouteSign from={s.towns.from} to={s.towns.to}>
            {s.number}, {s.cargo.what}, {kilograms(s.cargo.weightKg)}, for {s.customer}
          </RouteSign>
          <div className="panel flex-1 pt-4.5 pb-3.5">
            <div
              role="img"
              aria-label={`${s.progress ?? 0}% of the way${s.seen ? `, ${s.seen.place}` : ""}`}
            >
              <Road trucks={[{ at: s.progress ?? 0, going: s.going }]} />
            </div>
            <Stops stops={s.stops} />
          </div>
        </div>
        <div className="panel flex flex-[1_1_min(360px,100%)] flex-col justify-center gap-2.5">
          <div className="flex items-center justify-between">
            <Status {...s.status} />
            <Menu
              trigger={
                <IconButton label="More actions">
                  <Ellipsis aria-hidden />
                </IconButton>
              }
              items={[
                {
                  label: "Change it",
                  icon: <Pencil aria-hidden />,
                  href: `${s.href}/edit`,
                },
                { label: "Cancel the load", icon: <X aria-hidden />, danger: true },
              ]}
            />
          </div>
          <p className="font-head text-4xl leading-tight font-semibold">
            Expected {dayAndTime(new Date(s.due), now, { language: "en" })}
          </p>
          <p className="text-mute">
            {s.headline}
            {s.seen && ` Last seen ${s.seen.place}, ${ago(new Date(s.seen.at), now)}.`}
          </p>
          <div className="flex flex-wrap gap-2">
            {driver && phone && (
              <a className="btn btn-primary" href={`tel:${phone.replaceAll(" ", "")}`}>
                <Phone aria-hidden />
                Call {driver}
              </a>
            )}
            <ButtonLink href={s.trackingHref}>
              <ExternalLink aria-hidden />
              Customer’s page
            </ButtonLink>
            <ButtonLink href={`${s.href}/waybill`}>
              <Printer aria-hidden />
              Waybill
            </ButtonLink>
          </div>
        </div>
      </div>

      <Tabs views={views} label="About this load" />

      <Columns
        side={
          <>
            <Panel title="People" flush>
              <ul className="list">
                {s.people.map(({ role, name, about, phone }) => (
                  <li key={role} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-mute">{role}</p>
                      <p className="font-semibold">{name}</p>
                      <div className="text-mute">
                        {role === "Driver" && s.plate ? (
                          <span className="flex flex-wrap items-center gap-2">
                            <Plate number={s.plate} />
                            {about}
                          </span>
                        ) : (
                          about
                        )}
                      </div>
                    </div>
                    <a
                      className="icon-btn edged"
                      href={`tel:${phone.replaceAll(" ", "")}`}
                      aria-label={`Call ${name}`}
                    >
                      <Phone aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="What’s on the truck">
              <Facts
                facts={[
                  ["Cargo", s.cargo.what],
                  [
                    "Weight",
                    kilograms(s.cargo.weightKg) +
                      (s.cargo.capacityKg ? ` of ${kilograms(s.cargo.capacityKg)}` : ""),
                  ],
                  ...optional("Pieces", s.cargo.pieces),
                  ...optional(
                    "Value",
                    s.cargo.valueSantim === undefined
                      ? undefined
                      : money(s.cargo.valueSantim),
                  ),
                  ...optional("Reference", s.cargo.reference),
                  ...optional("Note", s.cargo.note),
                ]}
              />
            </Panel>
          </>
        }
      >
        <Panel title="Where it’s been" about="Dotted where the phone had no signal" flush>
          {map}
        </Panel>
        <Panel title="Proof of delivery">
          <p className="text-mute">
            {capitalised(driver ?? "the driver")} records who received it, a signature and
            up to three photos at the drop-off.
          </p>
        </Panel>
      </Columns>
    </>
  );
}

function optional(name: string, value: string | undefined): [string, string][] {
  return value ? [[name, value]] : [];
}
