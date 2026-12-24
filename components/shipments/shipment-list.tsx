import { Calendar, ChevronDown, Download, Upload } from "lucide-react";

import { Button, ButtonLink } from "@/components/ui/button";
import { PageHead } from "@/components/ui/panel";
import { Tabs, type View } from "@/components/ui/tabs";
import { count } from "@/lib/format/numbers";
import { ShipmentTable } from "./shipment-table";
import type { ShipmentSummary } from "./types";

export function ShipmentList({
  views,
  shipments,
  total,
  now,
  base,
}: {
  views: View[];
  shipments: ShipmentSummary[];
  total: number;
  now: Date;
  base: string;
}) {
  return (
    <>
      <PageHead
        title="Shipments"
        actions={
          <ButtonLink href={`${base}/shipments/import`}>
            <Upload aria-hidden />
            Import a list
          </ButtonLink>
        }
      />
      <section className="panel panel-flush">
        <Tabs views={views} className="px-3 pt-1.5" />
        <form role="search" className="flex flex-wrap items-center gap-3 px-5.5 py-4">
          <input
            type="search"
            name="q"
            className="input max-w-[420px] flex-[1_1_280px]"
            aria-label="Find a load"
            placeholder="Number, customer, phone or town"
          />
          <Button>
            Any driver
            <ChevronDown aria-hidden />
          </Button>
          <Button>
            <Calendar aria-hidden />
            Due any day
          </Button>
          <Button className="desk:ml-auto">
            <Download aria-hidden />
            Download
          </Button>
        </form>
        <ShipmentTable label="Shipments" shipments={shipments} now={now} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-rule px-5.5 py-3">
          <span className="text-mute">
            1 to {shipments.length} of {count(total)}
          </span>
          <span className="flex gap-3">
            <Button disabled>Earlier</Button>
            <Button disabled={shipments.length >= total}>Later</Button>
          </span>
        </div>
      </section>
    </>
  );
}
