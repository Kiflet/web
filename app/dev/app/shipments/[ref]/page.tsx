import { notFound } from "next/navigation";

import { Activity } from "@/components/shipments/activity";
import { Charges } from "@/components/shipments/charges";
import { Documents } from "@/components/shipments/documents";
import { ShipmentPage } from "@/components/shipments/shipment-page";
import { Trip } from "@/components/shipments/trip";
import { tiles } from "@/lib/map/tiles";
import { TABS } from "@/lib/shipments";
import { refuse } from "../../../refuse";
import { base, now, shipmentOptions } from "../../../samples";
import * as samples from "../../../shipment-samples";

const actions = {
  assign: refuse,
  unassign: refuse,
  move: refuse,
  cancel: refuse,
  reopen: refuse,
  review: refuse,
};
const timeZone = "Africa/Addis_Ababa";
const reader = { language: "en", timeZone } as const;

export default async function Page({
  params,
  searchParams,
}: PageProps<"/dev/app/shipments/[ref]">) {
  const { ref } = await params;
  const { tab: asked } = await searchParams;
  const tab = TABS.find((tab) => tab === asked) ?? "overview";
  const overview = samples.overviews[ref];
  if (!overview) notFound();
  const { driver, trip, actions: can } = overview;
  const none = overview.document_count === 0;
  const shown = {
    overview: (
      <Trip
        overview={overview}
        trail={trip.last_seen || overview.proof ? samples.trail : samples.noTrail}
        timeline={samples.timeline.items}
        actions={actions}
        tiles={tiles()}
        now={now}
        reader={reader}
        activityHref={`${base}/shipments/${ref}?tab=activity`}
      />
    ),
    activity: (
      <Activity
        id={ref}
        driver={driver?.name.split(" ")[0]}
        can={{ message: can.includes("message"), note: can.includes("note") }}
        quick={overview.quick_messages}
        timeline={samples.timeline.items}
        positions={samples.positions}
        write={refuse}
        once="1"
        now={now}
        reader={reader}
      />
    ),
    documents: (
      <Documents
        id={ref}
        kept={none ? { ...samples.documents, documents: [] } : samples.documents}
        canAdd={can.includes("add_document")}
        add={refuse}
        remove={refuse}
        now={now}
      />
    ),
    charges: (
      <Charges
        id={ref}
        charges={none ? { charges: [], total_santim: 0 } : samples.charges}
        canAdd={can.includes("add_charge")}
        add={refuse}
        once="1"
        remove={refuse}
        reader={reader}
      />
    ),
  }[tab];
  return (
    <ShipmentPage
      overview={overview}
      tab={tab}
      options={shipmentOptions}
      actions={actions}
      now={now}
      timeZone={timeZone}
      base={base}
    >
      {shown}
    </ShipmentPage>
  );
}
