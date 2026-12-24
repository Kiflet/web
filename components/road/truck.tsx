import type { CSSProperties } from "react";

import { cx } from "@/lib/cx";

// How a load is doing: on time, late, or stopped by a problem.
export type Going = "ok" | "late" | "issue";

// A truck from above, facing right: the trailer, then the cab.
export function Truck({
  going = "ok",
  className,
  style,
}: {
  going?: Going;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 46 16"
      aria-hidden
      style={style}
      className={cx("truck", going !== "ok" && `truck-${going}`, className)}
    >
      <rect x="1" y="2" width="31" height="12" rx="1.5" />
      <path
        d="M7 2v12M13 2v12M19 2v12M25 2v12"
        stroke="currentColor"
        strokeOpacity=".28"
        strokeWidth="1.2"
      />
      <path d="M34 3h6.5a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4H34z" />
      <path d="M40 4.5v7" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
