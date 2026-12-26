"use client";

import dynamic from "next/dynamic";

// The library is large, so it comes only where a map shows.
export const PointMap = dynamic(() => import("./point-map"), {
  ssr: false,
  loading: () => <p className="map map-words">Loading the map…</p>,
});
