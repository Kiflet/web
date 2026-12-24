import { Upload } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { AlertList, type Alert } from "@/components/alerts/alert-list";
import { Plate } from "@/components/road/plate";
import { Lane, RoadKey, type RoadTruck } from "@/components/road/road";
import { ShipmentTable } from "@/components/shipments/shipment-table";
import type { ShipmentSummary } from "@/components/shipments/types";
import { ButtonLink } from "@/components/ui/button";
import { Figures, type Figure } from "@/components/ui/figures";
import { Columns, PageHead, Panel } from "@/components/ui/panel";
import { Tabs, type View } from "@/components/ui/tabs";

export interface OverviewData {
  title: string;
  about: ReactNode;
  figures: Figure[];
  lanes: { from: string; to: string; trucks: RoadTruck[] }[];
  alerts: Alert[];
  views: View[];
  shipments: ShipmentSummary[];
  activity: { at: string; who: string; what: string }[];
  free: { name: string; href: string; plate?: string; place: string }[];
}

export function Overview({
  data,
  now,
  base,
}: {
  data: OverviewData;
  now: Date;
  base: string;
}) {
  return (
    <>
      <PageHead
        title={data.title}
        about={data.about}
        actions={
          <ButtonLink href={`${base}/shipments/import`}>
            <Upload aria-hidden />
            Import a list
          </ButtonLink>
        }
      />
      <Figures figures={data.figures} />
      <Columns
        side={
          <Panel
            title="Needs you"
            flush
            actions={<Link href={`${base}/alerts`}>All alerts</Link>}
          >
            <AlertList alerts={data.alerts} brief />
          </Panel>
        }
      >
        <Panel title="The road" className="flex flex-1 flex-col">
          <div className="flex flex-1 flex-col justify-between gap-4.5">
            {data.lanes.map((lane) => (
              <Lane key={`${lane.from}-${lane.to}`} {...lane} />
            ))}
          </div>
          <RoadKey>Trucks sit where they were last heard from.</RoadKey>
        </Panel>
      </Columns>
      <Panel
        title="Loads"
        flush
        actions={<Link href={`${base}/shipments`}>All shipments</Link>}
      >
        <Tabs views={data.views} className="px-3" />
        <ShipmentTable label="Loads" shipments={data.shipments} now={now} />
      </Panel>
      <Columns
        side={
          <Panel
            title="Free for a load"
            actions={<Link href={`${base}/drivers`}>All drivers</Link>}
          >
            <ul className="list">
              {data.free.map(({ name, href, plate, place }) => (
                <li key={name} className="flex items-center justify-between gap-3">
                  <div>
                    <Link href={href} className="font-semibold text-ink no-underline">
                      {name}
                    </Link>
                    <p className="text-mute">{place}</p>
                  </div>
                  {plate && <Plate number={plate} />}
                </li>
              ))}
            </ul>
          </Panel>
        }
      >
        <Panel title="Just now">
          <ul className="list">
            {data.activity.map(({ at, who, what }) => (
              <li key={at + who} className="flex items-baseline gap-3.5">
                <time className="number w-11 shrink-0 text-mute">{at}</time>
                <p>
                  <span className="font-semibold">{who}</span> {what}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </Columns>
    </>
  );
}
