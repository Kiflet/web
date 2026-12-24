import type { ReactNode } from "react";

import { cx } from "@/lib/cx";

export interface Town {
  name: string;
  amharic?: string;
}

function Arrow() {
  return (
    <svg viewBox="0 0 44 30" role="img" aria-label="to">
      <path
        d="M2 15h36M26 3l13 12-13 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
      />
    </svg>
  );
}

// A route, on a road sign.
export function RouteSign({
  from,
  to,
  as: Heading = "h1",
  children,
}: {
  from: Town;
  to: Town;
  as?: "h1" | "h2" | "p";
  children?: ReactNode;
}) {
  return (
    <div className="sign">
      {from.amharic && to.amharic && (
        <p lang="am" className="text-[1.1875rem] font-medium">
          {from.amharic} – {to.amharic}
        </p>
      )}
      <Heading className="sign-towns">
        {from.name} <Arrow /> {to.name}
      </Heading>
      {children && <div className="mt-2 text-[1.0625rem]">{children}</div>}
    </div>
  );
}

// Where a customer's load is, on the same sign; yellow when it is late.
export function StatusSign({
  title,
  when,
  late,
  children,
}: {
  title: string;
  when?: string;
  late?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={cx("sign", late && "sign-late")}>
      <h1 className="text-[2.5rem]">{title}</h1>
      {when && <p className="mt-3.5 text-[1.3125rem] font-semibold">{when}</p>}
      {children && <div className="mt-0.5 text-[1.0625rem]">{children}</div>}
    </div>
  );
}
