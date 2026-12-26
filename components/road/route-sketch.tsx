import { cx } from "@/lib/cx";
import { along, path, projection, type Box, type LatLng } from "@/lib/sketch";
import type { Going } from "./truck";

export interface SketchTown {
  // Without one, only the road passes through it.
  name?: string;
  at: LatLng;
  // Where a load starts or ends: drawn larger.
  end?: boolean;
  // Which side of the dot the name goes, so that it clears the road.
  nameSide?: "left" | "right" | "above" | "below";
}

export interface SketchTruck {
  route: number;
  // The share of the route it has covered, from 0 to 1.
  at: number;
  going?: Going;
  back?: boolean;
}

const offsets = {
  left: { dx: -13, dy: 5, anchor: "end" },
  right: { dx: 13, dy: 5, anchor: "start" },
  above: { dx: 0, dy: -16, anchor: "middle" },
  below: { dx: 0, dy: 27, anchor: "middle" },
} as const;

const fills = { ok: "fill-truck", late: "fill-truck-late", issue: "fill-truck-issue" };

// Towns where they are, joined by straight lines. It needs no map tiles and no
// JavaScript, so it is what a customer sees before asking for the real map.
export function RouteSketch({
  label,
  routes,
  trucks = [],
  trail,
  box,
  width,
  height,
}: {
  // What the picture shows, in words.
  label: string;
  routes: SketchTown[][];
  trucks?: SketchTruck[];
  // The truck whose way so far is drawn, and the stretches with no signal, by
  // the town each one starts from.
  trail?: { truck: number; silentFrom?: string[] };
  box: Box;
  width: number;
  height: number;
}) {
  const to = projection(box, width, height);
  const lines = routes.map((towns) => towns.map((town) => to(town.at)));
  const towns = [
    ...new Map(
      routes.flat().flatMap((town) => (town.name ? [[town.name, town] as const] : [])),
    ).values(),
  ];
  const placed = trucks.map((truck) => {
    const line = lines[truck.route]!;
    return { ...truck, ...along(truck.back ? line.toReversed() : line, truck.at) };
  });
  const followed = trail && placed[trail.truck];
  const silent = followed
    ? (trail.silentFrom ?? []).flatMap((name) => {
        const towns = routes[followed.route]!;
        const i = towns.findIndex((town) => town.name === name);
        const next = i + (followed.back ? -1 : 1);
        const line = lines[followed.route]!;
        return line[i] && line[next] ? [[line[i], line[next]]] : [];
      })
    : [];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className="block h-auto w-full bg-sunk"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g fill="none">
        {lines.map((line, i) => (
          <g key={i}>
            <path
              d={path(line)}
              className="stroke-edge"
              strokeOpacity=".55"
              strokeWidth="9"
            />
            <path d={path(line)} className="stroke-surface" strokeWidth="6" />
          </g>
        ))}
        {followed && (
          <path d={path(followed.travelled)} className="stroke-road" strokeWidth="7" />
        )}
        {silent.map((line, i) => (
          <g key={i}>
            <path d={path(line)} className="stroke-surface" strokeWidth="7.5" />
            <path
              d={path(line)}
              className="stroke-road"
              strokeWidth="4"
              strokeDasharray="3 11"
            />
          </g>
        ))}
      </g>
      {towns.map(({ name, at, end, nameSide = end ? "above" : "right" }) => {
        const [x, y] = to(at);
        const { dx, dy, anchor } = offsets[nameSide];
        return (
          <g key={name}>
            <circle
              cx={x}
              cy={y}
              r={end ? 6 : 4}
              strokeWidth={end ? 3 : 2}
              className="fill-surface stroke-ink"
            />
            <text
              x={x + dx}
              y={y + dy}
              textAnchor={anchor}
              strokeWidth="5"
              style={{ paintOrder: "stroke" }}
              className={cx(
                "stroke-sunk",
                end ? "fill-ink text-[17px] font-semibold" : "fill-mute text-[15px]",
              )}
            >
              {name}
            </text>
          </g>
        );
      })}
      {placed.map(({ point: [x, y], heading, going = "ok" }, i) => (
        <g
          key={i}
          transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${heading.toFixed(0)})`}
        >
          <rect x="-24" y="-11" width="48" height="22" rx="5" className="fill-road" />
          <g className={fills[going]}>
            <rect x="-19" y="-6" width="24" height="12" rx="1.5" />
            <path d="M7 -5h6a5 5 0 0 1 5 5a5 5 0 0 1 -5 5h-6z" />
          </g>
        </g>
      ))}
    </svg>
  );
}
