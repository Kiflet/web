"use client";

import type { Schema } from "@kiflet/api";
import { useState } from "react";

import { Booking, type BookingProps } from "@/components/shipments/booking";
import { refuse } from "../../../refuse";
import { base, estimate, now, shipmentOptions } from "../../../samples";

export function SampleBooking({
  estimated,
  ...page
}: { estimated?: Schema<"Estimate"> } & Pick<
  BookingProps,
  "values" | "editing" | "start" | "tiles"
>) {
  const [shown, setShown] = useState(estimated);
  return (
    <Booking
      action={refuse}
      options={shipmentOptions}
      estimate={shown}
      onRoute={(route) => setShown(route && estimate)}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
      {...page}
    />
  );
}
