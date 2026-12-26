"use client";

import { PointMap } from "@/components/map";
import { Panel } from "@/components/ui/panel";
import { count } from "@/lib/format/numbers";
import { ago } from "@/lib/format/time";
import { usePosition, type Position } from "@/lib/live/positions";
import type { Tiles } from "@/lib/map/tiles";

// Where a driver was last heard to be, moving as they do.
export function LastPosition({
  driver: { id, name, position: drawn },
  now,
  tiles,
}: {
  driver: { id: string; name: string; position: Position | null };
  now: Date;
  tiles: Tiles;
}) {
  const position = usePosition(id, drawn);
  if (!position)
    return (
      <Panel title="Last known position">
        <p className="text-mute">
          None yet. It appears once their app has a position and is online.
        </p>
      </Panel>
    );
  const { lat, lng, at, speed_kph } = position;
  const speed = speed_kph != null && `at ${count(speed_kph)} km/h`;
  return (
    <Panel
      flush
      title="Last known position"
      about={[ago(new Date(at), now), speed].filter(Boolean).join(", ")}
    >
      <PointMap label={name} lat={lat} lng={lng} tiles={tiles} />
    </Panel>
  );
}
