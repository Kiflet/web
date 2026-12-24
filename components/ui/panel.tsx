import type { ReactNode } from "react";

import { cx } from "@/lib/cx";

export function Panel({
  title,
  about,
  actions,
  flush,
  className,
  children,
}: {
  title?: string;
  about?: ReactNode;
  actions?: ReactNode;
  // Its content reaches the edges: a table, a map or a list.
  flush?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx("panel", flush && "panel-flush", className)}>
      {title && (
        <div className="panel-head">
          <div>
            <h2>{title}</h2>
            {about && <p className="text-mute">{about}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

// What a page is, and what can be done from it.
export function PageHead({
  title,
  about,
  actions,
}: {
  title: string;
  about?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1>{title}</h1>
        {about && <div className="mt-1.5 flex flex-wrap gap-3 text-mute">{about}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

// The page's main column and the one beside it, which goes under it when there
// is no room.
export function Columns({ children, side }: { children: ReactNode; side: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start gap-6 max-desk:gap-4.5">
      <div className="flex min-w-0 flex-[999_1_min(620px,100%)] flex-col gap-6 self-stretch max-desk:gap-4.5">
        {children}
      </div>
      <div className="flex min-w-0 flex-[1_1_min(340px,100%)] flex-col gap-6 max-desk:gap-4.5">
        {side}
      </div>
    </div>
  );
}

export function Facts({ facts }: { facts: [string, ReactNode][] }) {
  return (
    <dl className="facts">
      {facts.map(([name, value]) => (
        <div key={name} className="contents">
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
