"use client";

import dynamic from "next/dynamic";

const loading = () => <p className="map map-words">Loading the map…</p>;

// The library is large, so it comes only where a map shows. Next.js reads the options
// as it builds, so each call has its own.
export const PointMap = dynamic(() => import("./point-map"), { ssr: false, loading });
export const TripMap = dynamic(() => import("./trip-map"), { ssr: false, loading });
export const FleetMap = dynamic(() => import("./fleet-map"), { ssr: false, loading });
export const PinMap = dynamic(() => import("./pin-map"), { ssr: false, loading });
