import type { Schema } from "@kiflet/api";
import { KeyRound, Pencil, Phone, UserRoundCheck, UserRoundX } from "lucide-react";
import type { ReactNode } from "react";

import { Group } from "@/components/fleet/group";
import { PaperDate } from "@/components/fleet/paper";
import type { About } from "@/components/people/ask-first";
import { PersonMenu, type Ask } from "@/components/people/person-menu";
import { Plate } from "@/components/road/plate";
import { RecentShipments } from "@/components/shipments/recent";
import { ButtonLink } from "@/components/ui/button";
import { Figures } from "@/components/ui/figures";
import { Act } from "@/components/ui/form";
import { Back, Columns, Facts, PageHead, Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import { address } from "@/lib/address";
import { count, hours, kilobytes, percent } from "@/lib/format/numbers";
import { ago, dayAndTime } from "@/lib/format/time";

export type Driver = Schema<"DriverDetail">;

// What a fleet manager can do to a driver, by their ID.
export interface DriverActions {
  reset: About<[id: string]>;
  setActive: About<[id: string, active: boolean]>;
  anonymise: About<[id: string]>;
  remind: About<[id: string]>;
}

const firstName = (name: string) => name.split(" ")[0]!;

function asks({ id, name, actions }: Driver, on: DriverActions): Ask[] {
  const all: Record<string, Ask> = {
    reset_pin: {
      label: "Give a new PIN",
      icon: <KeyRound aria-hidden />,
      question: {
        title: `Give ${name} a new PIN?`,
        about:
          "The one they have stops working, and their app signs out. We text them the new one, and you see it once. They choose their own when they sign in.",
        verb: "Give a new PIN",
        doing: "Making one…",
        action: on.reset.bind(null, id),
      },
    },
    deactivate: {
      label: "Deactivate",
      icon: <UserRoundX aria-hidden />,
      question: {
        title: `Deactivate ${name}?`,
        about:
          "Their app signs out, and they can’t sign in. Their history stays. Loads still assigned to them have to go to someone else first.",
        verb: "Deactivate",
        doing: "Deactivating…",
        danger: true,
        action: on.setActive.bind(null, id, false),
      },
    },
    reactivate: {
      label: "Reactivate",
      icon: <UserRoundCheck aria-hidden />,
      question: {
        title: `Reactivate ${name}?`,
        about: "They can sign in again. It takes one of your plan’s driver places.",
        verb: "Reactivate",
        doing: "Reactivating…",
        action: on.setActive.bind(null, id, true),
      },
    },
    anonymise: {
      label: "Remove their details",
      icon: <UserRoundX aria-hidden />,
      question: {
        title: `Remove ${name}’s details?`,
        about:
          "Their name, phone and sign-in go for good, and so do the texts sent to their phone. Their shipments and history stay, under “Former driver”.",
        verb: "Remove their details",
        doing: "Removing…",
        danger: true,
        forGood: true,
        action: on.anonymise.bind(null, id),
      },
    },
  };
  return Object.entries(all).flatMap(([action, ask]) =>
    actions.includes(action) ? ask : [],
  );
}

const warned = (words: string) => (
  <strong className="font-semibold text-bad-ink">{words}</strong>
);

const languages: Record<string, string> = { am: "Amharic", en: "English" };

// What the driver's phone last said of itself, so that the office sees why a
// trail has gaps.
function appFacts(app: NonNullable<Driver["app"]>, now: Date): [string, ReactNode][] {
  const { connection, last_sync_at, battery, location_off, power_saving } = app;
  const { waiting, facts, language, storage_kb, clock_off_by_seconds } = app;
  const sharing = power_saving ? "Saving battery: a position every 15 minutes" : "On";
  const lines: ([string, ReactNode] | false)[] = [
    ["Last heard from", `${ago(new Date(last_sync_at), now)} (${connection.label})`],
    battery !== null && ["Battery", `${battery}%`],
    ["Location", location_off ? warned("Turned off on the phone") : sharing],
    waiting > 0 && ["Waiting to send", `${count(waiting)} updates`],
    ...facts.map(({ name, value, warn }): [string, ReactNode] => [
      name,
      warn ? warned(value) : value,
    ]),
    language !== null && ["Language", languages[language] ?? language],
    storage_kb !== null && ["Storage used", kilobytes(storage_kb)],
    clock_off_by_seconds !== null && [
      "Phone’s clock",
      `Off by ${count(Math.abs(clock_off_by_seconds))} s, corrected by us`,
    ],
  ];
  return lines.filter((line) => line !== false);
}

export function DriverPage({
  driver,
  now,
  timeZone,
  appAddress,
  smsNumber,
  actions: on,
  base,
}: {
  driver: Driver;
  now: Date;
  timeZone: string;
  // Where drivers get the app, and where they text updates without data.
  appAddress: string;
  smsNumber: string | null;
  actions: DriverActions;
  base: string;
}) {
  const { id, name, phone, active, group, vehicle, licence, figures, position } = driver;
  const { last_30_days: month, app, reports, recent_shipments, actions } = driver;
  const removed = driver.details_removed_at !== null;
  const reader = { language: "en", timeZone } as const;
  const first = firstName(name);
  const licenceAsks = {
    due: `After that day, ${first} can’t be given trips.`,
    lapsed: `${first} can’t be given trips until the new one is recorded.`,
  }[licence?.state.code ?? ""];
  return (
    <>
      <PageHead
        back={<Back href={`${base}/drivers`}>Drivers</Back>}
        title={name}
        about={
          <>
            <Group {...group} />
            {phone && (
              <a href={`tel:${phone}`} className="inline-flex items-center gap-1.5">
                <Phone aria-hidden className="size-4.5" />
                {phone}
              </a>
            )}
            {vehicle && (
              <To href={`${base}/vehicles/${vehicle.id}`}>
                <Plate number={vehicle.plate} />
              </To>
            )}
          </>
        }
        actions={
          actions.length > 0 && (
            <>
              {actions.includes("edit") && (
                <ButtonLink href={`${base}/drivers/${id}/edit`}>
                  <Pencil aria-hidden />
                  Edit
                </ButtonLink>
              )}
              <PersonMenu name={name} words="More" asks={asks(driver, on)} />
            </>
          )
        }
      />
      <Figures
        figures={[
          { value: count(figures.active_loads), label: "Active loads" },
          { value: count(figures.delivered_today), label: "Delivered today" },
          { value: count(figures.delivered_this_month), label: "Delivered this month" },
          { value: percent(month.on_time_rate), label: "On time, last 30 days" },
        ]}
      />
      <Columns
        side={
          <>
            {!removed && (
              <Panel title="Papers">
                <Facts
                  facts={[
                    [
                      "Driving licence until",
                      <PaperDate key="licence" paper={licence} />,
                    ],
                  ]}
                />
                {licenceAsks && <p className="mt-3">{licenceAsks}</p>}
                {actions.includes("remind_licence") && (
                  <div className="mt-3">
                    <Act action={on.remind.bind(null, id)} doing="Sending…">
                      Send {first} a reminder
                    </Act>
                  </div>
                )}
              </Panel>
            )}
            <Panel title="The driver app">
              {app && !removed && <Facts facts={appFacts(app, now)} />}
              {removed && (
                <p className="text-mute">
                  Their details are removed. Nobody can sign in with this account again.
                </p>
              )}
              {!app && !removed && (
                <p className="text-mute">
                  {active ? (
                    <>
                      {first} hasn’t signed in yet. They open{" "}
                      <strong className="wrap-anywhere">{appAddress}</strong> on their
                      phone, and sign in with their number and PIN.
                    </>
                  ) : (
                    `${first} never used the app.`
                  )}
                </p>
              )}
              {driver.last_sign_in_at && !removed && (
                <p className="mt-3 text-mute">
                  Last signed in{" "}
                  {dayAndTime(new Date(driver.last_sign_in_at), now, reader)}.
                </p>
              )}
              {smsNumber && active && (
                <p className="mt-3 text-mute">
                  Without data, drivers can text updates to {smsNumber}.
                </p>
              )}
              {reports.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer font-semibold">
                    Reports sent to Kiflet’s support ({reports.length})
                  </summary>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {reports.map(({ id: report, at, app_version }) => (
                      <li key={report}>
                        <a
                          href={`/api/v1/drivers/${id}/reports/${report}`}
                          target="_blank"
                          rel="noopener"
                        >
                          {dayAndTime(new Date(at), now, reader)}
                        </a>{" "}
                        {app_version}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </Panel>
            <Panel title="The last 30 days">
              <Facts
                facts={[
                  ["Delivered", count(month.delivered)],
                  [
                    "On time",
                    month.with_due_time > 0
                      ? `${count(month.on_time)} of ${count(month.with_due_time)}`
                      : "–",
                  ],
                  ["Average transit", hours(month.average_transit_hours)],
                  ["With a problem", count(month.issues)],
                  ["Delivered in all", count(figures.delivered_in_all)],
                ]}
              />
            </Panel>
          </>
        }
      >
        <Panel title="Last known position">
          {position ? (
            <p>
              {ago(new Date(position.at), now)}
              {position.speed_kph !== null && `, at ${count(position.speed_kph)} km/h`}
            </p>
          ) : (
            <p className="text-mute">
              None yet. It appears once their app has a position and is online.
            </p>
          )}
        </Panel>
        <RecentShipments
          shipments={recent_shipments}
          who="customer"
          all={address(`${base}/shipments`, { driver: id })}
          none="No shipments yet."
          base={base}
          timeZone={timeZone}
        />
      </Columns>
    </>
  );
}
