"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Booking, type BookingProps } from "@/components/shipments/booking";
import { fetched } from "@/lib/api/browser";
import { routeOf } from "@/lib/booking";

const FIVE_MINUTES = 5 * 60_000;

// The booking form, with the API's estimate of the route that is in it.
export function LiveBooking(props: Omit<BookingProps, "estimate" | "onRoute">) {
  const { values, options, timeZone } = props;
  const [route, setRoute] = useState(() => routeOf(values, options.towns, timeZone));
  const { data } = useQuery({
    queryKey: ["estimate", route],
    queryFn: () => fetched((api) => api.GET("/estimate", { params: { query: route! } })),
    enabled: route !== undefined,
    staleTime: FIVE_MINUTES,
  });
  return <Booking {...props} estimate={route && data} onRoute={setRoute} />;
}
