"use client";

import type { Schema } from "@kiflet/api";
import { useQueryClient } from "@tanstack/react-query";
import type { ComponentProps } from "react";

import { Activity } from "@/components/shipments/activity";
import { Charges } from "@/components/shipments/charges";
import { Documents } from "@/components/shipments/documents";
import { ShipmentPage } from "@/components/shipments/shipment-page";
import { Trip } from "@/components/shipments/trip";
import { asked } from "@/lib/api/browser";
import { sentBack, typed, type FormState } from "@/lib/form";
import { useLive } from "@/lib/live/use-live";
import type { Tiles } from "@/lib/map/tiles";
import * as actions from "../actions";

// What a tab shows beside the overview, as the server fetched it.
export type Shown =
  | { tab: "overview"; trail: Schema<"Trail">; timeline: Schema<"ShipmentTimeline"> }
  | {
      tab: "activity";
      timeline: Schema<"ShipmentTimeline">;
      positions: Schema<"TripPositions">;
    }
  | { tab: "documents"; kept: Schema<"ShipmentDocuments"> }
  | { tab: "charges"; charges: Schema<"ShipmentCharges"> };

type Props = Pick<ComponentProps<typeof ShipmentPage>, "options" | "timeZone"> & {
  overview: Schema<"ShipmentOverview">;
  asOf: number;
  tiles: Tiles;
  // Made by the server for each form it draws (lib/api/once.ts).
  once: string;
};

type Of<T extends Shown["tab"]> = Props & { shown: Extract<Shown, { tab: T }> };

const base = "/app";

// Everything of a shipment that a tab shows is asked for again when it changes; the
// overview also while its driver moves (lib/live/messages.ts).
const useOverview = ({ overview, asOf }: Props) =>
  useLive(
    ["shipment", overview.shipment.id],
    (api) =>
      api.GET("/shipments/{ref}/overview", {
        params: { path: { ref: overview.shipment.id } },
      }),
    overview,
    asOf,
  );

function useTimeline({ overview, asOf }: Props, drawn: Schema<"ShipmentTimeline">) {
  const ref = overview.shipment.id;
  return useLive(
    ["of-shipment", ref, "timeline"],
    (api) => api.GET("/shipments/{ref}/timeline", { params: { path: { ref } } }),
    drawn,
    asOf,
  ).data.items;
}

function LiveTrip({ shown, ...props }: Of<"overview">) {
  const { data: overview, now } = useOverview(props);
  const timeline = useTimeline(props, shown.timeline);
  const ref = overview.shipment.id;
  const { data: trail } = useLive(
    ["of-shipment", ref, "trail"],
    (api) => api.GET("/shipments/{ref}/trail", { params: { path: { ref } } }),
    shown.trail,
    props.asOf,
  );
  return (
    <ShipmentPage {...props} {...{ overview, now, actions, base }} tab="overview">
      <Trip
        {...{ overview, trail, timeline, actions, now }}
        tiles={props.tiles}
        reader={{ language: "en", timeZone: props.timeZone }}
        activityHref={`${base}/shipments/${ref}?tab=activity`}
      />
    </ShipmentPage>
  );
}

function LiveActivity({ shown, ...props }: Of<"activity">) {
  const { data: overview, now } = useOverview(props);
  const timeline = useTimeline(props, shown.timeline);
  const ref = overview.shipment.id;
  const { data: positions } = useLive(
    ["of-shipment", ref, "positions"],
    (api) => api.GET("/shipments/{ref}/positions", { params: { path: { ref } } }),
    shown.positions,
    props.asOf,
  );
  const { driver, actions: can } = overview;
  return (
    <ShipmentPage {...props} {...{ overview, now, actions, base }} tab="activity">
      <Activity
        id={ref}
        driver={driver?.name.split(" ")[0]}
        can={{ message: can.includes("message"), note: can.includes("note") }}
        quick={overview.quick_messages}
        write={actions.write.bind(null, ref)}
        once={props.once}
        reader={{ language: "en", timeZone: props.timeZone }}
        {...{ timeline, positions, now }}
      />
    </ShipmentPage>
  );
}

function LiveDocuments({ shown, ...props }: Of<"documents">) {
  const { data: overview, now } = useOverview(props);
  const queries = useQueryClient();
  const ref = overview.shipment.id;
  const { data: kept } = useLive(
    ["of-shipment", ref, "documents"],
    (api) => api.GET("/shipments/{ref}/documents", { params: { path: { ref } } }),
    shown.kept,
    props.asOf,
  );
  // From the browser to the API itself: through this app's server a file would go
  // twice.
  const add = async (_: FormState, form: FormData): Promise<FormState> => {
    const file = form.get("file") as File;
    if (file.size > kept.max_bytes)
      return {
        fields: {
          file: `It is larger than ${kept.max_bytes / 1024 / 1024} MB. Scan it at a lower resolution, or split it.`,
        },
      };
    const { refusal } = await asked((api) =>
      api.POST("/shipments/{ref}/documents", {
        params: { path: { ref }, query: { kind: typed(form, "kind"), name: file.name } },
        headers: { "Content-Type": file.type },
        body: file as unknown as string,
        bodySerializer: (body) => body,
      }),
    );
    if (refusal) return sentBack(refusal, form);
    await Promise.all([
      queries.invalidateQueries({ queryKey: ["shipment", ref] }),
      queries.invalidateQueries({ queryKey: ["of-shipment", ref] }),
    ]);
    return { said: `${file.name} is added.` };
  };
  return (
    <ShipmentPage {...props} {...{ overview, now, actions, base }} tab="documents">
      <Documents
        id={ref}
        kept={kept}
        canAdd={overview.actions.includes("add_document")}
        add={add}
        remove={actions.removeDocument}
        now={now}
      />
    </ShipmentPage>
  );
}

function LiveCharges({ shown, ...props }: Of<"charges">) {
  const { data: overview, now } = useOverview(props);
  const ref = overview.shipment.id;
  const { data: charges } = useLive(
    ["of-shipment", ref, "charges"],
    (api) => api.GET("/shipments/{ref}/charges", { params: { path: { ref } } }),
    shown.charges,
    props.asOf,
  );
  return (
    <ShipmentPage {...props} {...{ overview, now, actions, base }} tab="charges">
      <Charges
        id={ref}
        charges={charges}
        canAdd={overview.actions.includes("add_charge")}
        add={actions.addCharge.bind(null, ref)}
        once={props.once}
        remove={actions.removeCharge}
        reader={{ language: "en", timeZone: props.timeZone }}
      />
    </ShipmentPage>
  );
}

// A shipment, kept up to date.
export function LiveShipment({ shown, ...props }: Props & { shown: Shown }) {
  switch (shown.tab) {
    case "overview":
      return <LiveTrip {...props} shown={shown} />;
    case "activity":
      return <LiveActivity {...props} shown={shown} />;
    case "documents":
      return <LiveDocuments {...props} shown={shown} />;
    case "charges":
      return <LiveCharges {...props} shown={shown} />;
  }
}
