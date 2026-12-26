import { getTranslations } from "next-intl/server";

import { RouteSketch, type SketchTown } from "@/components/road/route-sketch";
import type { Going } from "@/components/road/truck";
import { around, shareAt, type LatLng } from "@/lib/sketch";

export interface Journey {
  from: { town: string; at: LatLng };
  to: { town: string; at: LatLng };
  // Roughly where the truck was last seen.
  truck: LatLng;
}

const WIDTH = 390;
const HEIGHT = 340;

// The two towns and roughly where the truck is between them.
export async function JourneySketch({
  journey: { from, to, truck },
  going,
}: {
  journey: Journey;
  going?: Going;
}) {
  const t = await getTranslations("track");
  // Each name goes on the outer side, clear of the road.
  const northward = to.at[0] >= from.at[0];
  const road: SketchTown[] = [
    { name: from.town, at: from.at, end: true, nameSide: northward ? "below" : "above" },
    { at: truck },
    { name: to.town, at: to.at, end: true, nameSide: northward ? "above" : "below" },
  ];
  const points = road.map(({ at }) => at);
  return (
    <RouteSketch
      label={t("mapLabel", { from: from.town, to: to.town })}
      routes={[road]}
      trucks={[{ route: 0, at: shareAt(points, 1), going }]}
      trail={{ truck: 0 }}
      box={around(points, WIDTH, HEIGHT, 64)}
      width={WIDTH}
      height={HEIGHT}
    />
  );
}
