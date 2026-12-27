"use client";

import type { Schema } from "@kiflet/api";
import { useState } from "react";

import { TripMap } from "@/components/map";
import { ButtonLink } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import type { Reader } from "@/lib/format/time";
import { usePosition, type Position } from "@/lib/live/positions";
import type { Tiles } from "@/lib/map/tiles";
import { History } from "./history";
import { Moves } from "./moves";
import { DeliveryRecord, Held } from "./proof";
import type { Overview, ShipmentActions } from "./shipment-page";

type Trail = Schema<"Trail">;

// The road driven, and on as the driver moves: from the last of it that was fetched.
function useDriven(trail: Trail, position: Position | null): Trail {
  const [since, setSince] = useState<{ trail: Trail; points: Position[] }>({
    trail,
    points: [],
  });
  if (since.trail !== trail) setSince({ trail, points: [] });
  else if (position && position.at !== since.points.at(-1)?.at)
    setSince({ trail, points: [...since.points, position] });
  const { points } = since;
  return points.length > 1
    ? { ...trail, points: [...trail.points, ...points.map(({ lat, lng }) => [lat, lng])] }
    : trail;
}

const point = ({ lat, lng }: Schema<"Shipment">["origin"]) =>
  lat != null && lng != null ? { lat, lng } : undefined;

function OnTheMap({
  overview: { shipment, trip, driver, proof, ...overview },
  trail,
  tiles,
}: {
  overview: Overview;
  trail: Trail;
  tiles: Tiles;
}) {
  const { origin, destination } = shipment;
  const seen = trip.last_seen;
  const live = usePosition(driver?.id ?? "", seen);
  // Once it is over, where its driver goes is another load's.
  const truck = seen && live;
  const driven = useDriven(trail, truck);
  const pickup = point(origin);
  const dropOff = point(destination);
  const delivered = proof?.lat != null && proof.lng != null;
  const from = origin.city || "the pickup";
  const to = destination.city || "the drop-off";
  if (!pickup && !dropOff && !truck && trail.points.length === 0)
    return (
      <Panel title="On the map">
        <p className="text-mute">
          We don’t know where {from} and {to} are. The road shows here once the driver is
          on it.
        </p>
      </Panel>
    );
  const over = ["delivered", "cancelled"].includes(shipment.status.code);
  const none = over
    ? "No positions came from the driver’s phone."
    : shipment.picked_up_at
      ? "No positions have come from the driver’s phone yet."
      : "The road driven shows here once the driver leaves.";
  const about =
    trail.points.length > 0
      ? "From the driver’s phone. Dotted where it had no signal."
      : none;
  return (
    <Panel
      title="On the map"
      flush
      about={[
        about,
        trail.capped && "Only the newest part of the road is drawn.",
        overview.destination_pinned && "The drop-off is pinned.",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <TripMap
        label={`The way from ${from} to ${to}`}
        pickup={pickup}
        dropOff={dropOff && { ...dropOff, within: trip.tolerance_m }}
        trail={driven}
        truck={
          truck
            ? { lat: truck.lat, lng: truck.lng, label: `${driver?.name ?? "The truck"}` }
            : undefined
        }
        delivered={delivered ? { lat: proof.lat!, lng: proof.lng! } : undefined}
        tiles={tiles}
      />
    </Panel>
  );
}

const LATEST = 5;

// How the load is getting on: what the office can say of it, where it has been, and
// how it was handed over.
export function Trip({
  overview,
  trail,
  timeline,
  actions: on,
  tiles,
  now,
  reader,
  activityHref,
}: {
  overview: Overview;
  trail: Trail;
  timeline: Schema<"TimelineItem">[];
  actions: ShipmentActions;
  tiles: Tiles;
  now: Date;
  reader: Reader;
  activityHref: string;
}) {
  const { shipment, moves, to_review, proof, confirmation, driver, actions } = overview;
  const { id, tracking_number: number, status } = shipment;
  const delivered = status.code === "delivered";
  // One to decide on comes first; one that was dismissed is only kept.
  const held = to_review.filter(({ state }) => state === "held");
  const dismissed = to_review.filter(({ state }) => state !== "held");
  const record = (proof: Schema<"DeliveryProof">) => (
    <Held
      key={proof.id}
      shipment={{ id, delivered }}
      proof={proof}
      action={on.review}
      now={now}
      reader={reader}
    />
  );
  return (
    <>
      {held.map(record)}
      {moves.length > 0 && (
        <Moves id={id} number={number} moves={moves} action={on.move} />
      )}
      <OnTheMap overview={overview} trail={trail} tiles={tiles} />
      {proof && (
        <DeliveryRecord
          proof={proof}
          confirmation={confirmation}
          asked={delivered}
          who={shipment.receiver ? "receiver" : "customer"}
          now={now}
          reader={reader}
        />
      )}
      {!proof && status.code !== "cancelled" && (
        <Panel title="Proof of delivery">
          <p className="text-mute">
            {delivered
              ? "None: the office recorded this delivery."
              : `${driver?.name.split(" ")[0] ?? "The driver"} records who received it, a signature and up to three photos at the drop-off.`}
          </p>
        </Panel>
      )}
      {dismissed.map(record)}
      <Panel
        title="Lately"
        actions={
          <ButtonLink href={activityHref}>
            {actions.includes("note") ? "All of it, and notes" : "All of it"}
          </ButtonLink>
        }
      >
        <History items={timeline.slice(0, LATEST)} now={now} reader={reader} />
      </Panel>
    </>
  );
}
