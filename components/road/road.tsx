import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { cx } from "@/lib/cx";
import { Truck, type Going } from "./truck";

export interface RoadTruck {
  // Where it is on the road, in percent from the first town, whichever way it
  // is heading.
  at: number;
  going?: Going;
  // Heading back to the first town.
  back?: boolean;
  href?: string;
  // What it is, for someone who can't see the road.
  label?: string;
}

// A custom property that a style can carry.
const at = (percent: number) =>
  ({ "--at": `${Math.min(100, Math.max(0, percent))}%` }) as CSSProperties;

// Keeps a truck's drawing on the road at either end.
const onRoad = (percent: number) => Math.min(96, Math.max(4, percent));

export function Road({ trucks, className }: { trucks: RoadTruck[]; className?: string }) {
  return (
    <div className={cx("road", className)}>
      {trucks.map(({ at: percent, going, back, href, label }, i) => {
        const place = {
          className: cx("road-truck", back ? "back" : "there"),
          style: at(onRoad(percent)),
        };
        return href ? (
          <Link key={href + i} href={href} aria-label={label} {...place}>
            <Truck going={going} />
          </Link>
        ) : (
          <span key={i} {...place}>
            <Truck going={going} />
          </span>
        );
      })}
    </div>
  );
}

// A road between two towns, with the trucks on it now.
export function Lane({
  from,
  to,
  trucks,
}: {
  from: string;
  to: string;
  trucks: RoadTruck[];
}) {
  return (
    <div className="lane">
      <b>{from}</b>
      <Road trucks={trucks} />
      <b>{to}</b>
    </div>
  );
}

export function Progress({ percent, label }: { percent: number; label?: string }) {
  return (
    <div
      className="progress"
      role="img"
      aria-label={label ?? `${percent}% of the way`}
      style={at(percent)}
    />
  );
}

export interface Step {
  title: string;
  about?: string;
  state: "done" | "now" | "next";
}

// The road down the page: what has happened to a load, and what comes next.
export function Steps({ steps, going }: { steps: Step[]; going?: Going }) {
  return (
    <ol className="steps">
      {steps.map(({ title, about, state }) => (
        <li key={title} aria-current={state === "now" ? "step" : undefined}>
          {state === "now" && <Truck going={going} />}
          <p
            className={cx(
              state === "now" ? "text-[1.375rem]" : "text-lg",
              state === "next" ? "text-mute" : "font-semibold",
            )}
          >
            {title}
          </p>
          {about && <p className="text-mute">{about}</p>}
        </li>
      ))}
    </ol>
  );
}

export function RoadKey({ children }: { children?: ReactNode }) {
  const keys: [Going, string][] = [
    ["ok", "On time"],
    ["late", "Late"],
    ["issue", "Has a problem"],
  ];
  return (
    <ul className="mt-4.5 flex flex-wrap gap-x-5.5 gap-y-2 text-sm text-mute desk:pl-[118px]">
      {keys.map(([going, words]) => (
        <li key={going} className="flex items-center gap-2">
          <span className="rounded-[4px] bg-road px-1.5 py-1">
            <Truck going={going} className="h-3 w-8.5" />
          </span>
          {words}
        </li>
      ))}
      {children && <li>{children}</li>}
    </ul>
  );
}
