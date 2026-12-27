import type { Schema } from "@kiflet/api";
import { CircleCheckBig, CircleHelp, MapPinCheck, MapPinOff } from "lucide-react";
import type { ReactNode } from "react";

import type { About } from "@/components/people/ask-first";
import { Act } from "@/components/ui/form";
import { Note } from "@/components/ui/note";
import { Facts, Panel } from "@/components/ui/panel";
import { distance } from "@/lib/format/numbers";
import { ago, capitalised, dayAndTime, type Reader } from "@/lib/format/time";

type Proof = Schema<"DeliveryProof">;

const TEN_MINUTES = 10 * 60_000;

function Verified({ location_verified, distance_m }: Proof) {
  if (location_verified === null) return null;
  const Icon = location_verified ? MapPinCheck : MapPinOff;
  return (
    <p className="flex items-center gap-1.5 font-semibold">
      <Icon aria-hidden className="size-5" />
      {location_verified
        ? "Recorded at the drop-off"
        : distance_m === null
          ? "The phone had no position"
          : `Recorded ${distance(distance_m)} from the drop-off`}
    </p>
  );
}

function Pictures({ media }: Proof) {
  if (media.length === 0)
    return (
      <p className="mt-4 text-mute">
        No signature or photos: it was recorded by SMS or by the office.
      </p>
    );
  const photos = media.filter(({ kind }) => kind === "photo");
  return (
    <ul className="mt-4.5 flex flex-wrap gap-4">
      {media.map((picture) => {
        const signature = picture.kind === "signature";
        const name = signature
          ? "Signature"
          : photos.length > 1
            ? `Photo ${photos.indexOf(picture) + 1}`
            : "Photo";
        return (
          <li key={picture.url}>
            <a href={picture.url} target="_blank" rel="noopener" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized by the API */}
              <img
                src={picture.url}
                alt=""
                loading="lazy"
                className="h-32 max-w-60 rounded-control border-[1.5px] border-rule bg-white object-contain"
              />
              <span className="mt-1 block text-sm">{name}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function Recorded({
  proof,
  now,
  reader,
  more = [],
}: {
  proof: Proof;
  now: Date;
  reader: Reader;
  more?: [string, ReactNode][];
}) {
  const { received_by, received_by_phone: phone, recorded_at, synced_at } = proof;
  const { driver, notes, location_reason } = proof;
  const at = (time: string) => dayAndTime(new Date(time), now, reader);
  const waited =
    synced_at !== null && Date.parse(synced_at) - Date.parse(recorded_at) > TEN_MINUTES;
  const facts: ([string, ReactNode] | false)[] = [
    [
      "Received by",
      <>
        {received_by}
        {phone && (
          <>
            {" "}
            <a href={`tel:${phone}`}>{phone}</a>
          </>
        )}
      </>,
    ],
    ["Recorded", `${capitalised(at(recorded_at))} by ${driver ?? "the office"}`],
    waited && ["Reached us", capitalised(at(synced_at))],
    notes !== "" && ["Driver’s note", notes],
    location_reason !== null && ["Why elsewhere", location_reason.label],
    ...more,
  ];
  return (
    <>
      <Facts facts={facts.filter((fact) => fact !== false)} />
      <Pictures {...proof} />
    </>
  );
}

// How a load was handed over, and what its receiver said of it.
export function DeliveryRecord({
  proof,
  confirmation,
  asked,
  who,
  now,
  reader,
}: {
  proof: Proof;
  confirmation: Schema<"ReceiptAnswer"> | null;
  // Whether they have a link to answer with.
  asked: boolean;
  // The receiver, or the customer when nobody else receives it.
  who: string;
  now: Date;
  reader: Reader;
}) {
  return (
    <Panel title="Proof of delivery" actions={<Verified {...proof} />}>
      <Recorded proof={proof} now={now} reader={reader} />
      <div className="mt-4.5">
        {confirmation ? (
          <Note
            icon={confirmation.problem ? CircleHelp : CircleCheckBig}
            tone={confirmation.problem ? "bad" : "good"}
          >
            <p className="font-semibold">
              The {who} {confirmation.problem ? "reported a problem" : "confirmed it"},{" "}
              {ago(new Date(confirmation.at), now)}
            </p>
            {confirmation.problem && <p>“{confirmation.problem}”</p>}
          </Note>
        ) : (
          asked && (
            <p className="text-mute">
              The {who} has a link to say it arrived. They haven’t answered yet.
            </p>
          )
        )}
      </div>
    </Panel>
  );
}

// A delivery that came in after the load had changed: someone decides whether it
// counts.
export function Held({
  shipment,
  proof,
  action,
  now,
  reader,
}: {
  shipment: { id: string; delivered: boolean };
  proof: Proof;
  action: About<[id: string, pod: string, answer: "accept" | "dismiss"]>;
  now: Date;
  reader: Reader;
}) {
  const { id, state, held_reason, actions, reviewed_at, reviewed_by } = proof;
  const held = state === "held";
  const driver = proof.driver ?? "The driver";
  return (
    <Panel
      title={held ? "A delivery to look at" : "A delivery that was dismissed"}
      actions={<Verified {...proof} />}
    >
      {held && (
        <div className="mb-4.5">
          <Note icon={CircleHelp} tone="late">
            <p className="font-semibold">
              {driver} recorded this after the shipment had changed.
            </p>
            <p>
              {held_reason?.label}{" "}
              {actions.includes("accept")
                ? "Accept it if the load was handed over: the shipment becomes delivered. Dismiss it to leave the shipment as it is."
                : "The shipment already has a proof of delivery, so this one can only be dismissed."}
            </p>
          </Note>
        </div>
      )}
      <Recorded
        proof={proof}
        now={now}
        reader={reader}
        more={
          reviewed_at && !held
            ? [
                [
                  "Dismissed",
                  `${capitalised(dayAndTime(new Date(reviewed_at), now, reader))}${reviewed_by ? ` by ${reviewed_by}` : ""}`,
                ],
              ]
            : []
        }
      />
      {actions.length > 0 && (
        <div className="mt-4.5 flex flex-wrap gap-3">
          {actions.includes("accept") && (
            <Act action={action.bind(null, shipment.id, id, "accept")} doing="Accepting…">
              Accept the delivery
            </Act>
          )}
          {actions.includes("dismiss") && (
            <Act
              action={action.bind(null, shipment.id, id, "dismiss")}
              doing="Dismissing…"
              look="quiet"
            >
              Dismiss it
            </Act>
          )}
        </div>
      )}
    </Panel>
  );
}
