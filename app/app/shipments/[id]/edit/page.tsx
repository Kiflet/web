import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { bookingValues } from "@/lib/booking";
import { tiles } from "@/lib/map/tiles";
import { part } from "@/lib/path";
import { edit } from "../../actions";
import { LiveBooking } from "../../live-booking";

export const metadata: Metadata = { title: "Edit a shipment" };

export default async function Page({ params }: PageProps<"/app/shipments/[id]/edit">) {
  const ref = part((await params).id);
  const [overview, options, me] = await Promise.all([
    answer(api().GET("/shipments/{ref}/overview", { params: { path: { ref } } })),
    answer(api().GET("/shipments/options")),
    getMe(),
  ]);
  if (overview.refusal) return refused(overview.refusal);
  if (options.refusal) return refused(options.refusal);
  if (me.refusal) return refused(me.refusal);
  const { shipment, due_by_office } = overview.data;
  // A delivered or cancelled one is a record: its page says so.
  if (!overview.data.actions.includes("update"))
    redirect(`/app/shipments/${shipment.id}`);
  const { time_zone: timeZone } = me.data;
  return (
    <LiveBooking
      action={edit.bind(null, shipment.id)}
      values={bookingValues(overview.data, timeZone)}
      editing={{ shipment, version: overview.version ?? "", estimated: !due_by_office }}
      options={options.data}
      tiles={tiles()}
      now={new Date()}
      timeZone={timeZone}
      base="/app"
    />
  );
}
