import { randomUUID } from "node:crypto";

import type { Metadata } from "next";

import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { again, bookingValues } from "@/lib/booking";
import { tiles } from "@/lib/map/tiles";
import { book } from "../actions";
import { LiveBooking } from "../live-booking";

export const metadata: Metadata = { title: "Book a shipment" };

export default async function Page({ searchParams }: PageProps<"/app/shipments/new">) {
  // An earlier shipment to book again.
  const { copy } = await searchParams;
  const [options, me, earlier] = await Promise.all([
    answer(api().GET("/shipments/options")),
    getMe(),
    typeof copy === "string" && copy
      ? answer(
          api().GET("/shipments/{ref}/overview", { params: { path: { ref: copy } } }),
        )
      : undefined,
  ]);
  if (options.refusal) return refused(options.refusal);
  if (me.refusal) return refused(me.refusal);
  const { time_zone: timeZone } = me.data;
  return (
    <LiveBooking
      action={book}
      once={randomUUID()}
      values={
        earlier?.data
          ? again(bookingValues(earlier.data, timeZone))
          : { origin_city: options.data.office_town }
      }
      options={options.data}
      tiles={tiles()}
      now={new Date()}
      timeZone={timeZone}
      base="/app"
    />
  );
}
