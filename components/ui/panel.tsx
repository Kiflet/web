import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { cx } from "@/lib/cx";
import { To } from "./to";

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

export function Back({ href, children }: { href: string; children: ReactNode }) {
  return (
    <To href={href} className="mb-1.5 inline-flex items-center gap-1.5 font-medium">
      <ArrowLeft aria-hidden className="size-4.5" />
      {children}
    </To>
  );
}

// What a page is, and what can be done from it.
export function PageHead({
  back,
  title,
  about,
  actions,
}: {
  // To the section it is in.
  back?: ReactNode;
  title: ReactNode;
  about?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        {back}
        <h1 className="wrap-anywhere">{title}</h1>
        {about && <div className="mt-1.5 flex flex-wrap gap-3 text-mute">{about}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

// The page's main column and the one beside it, which goes under it when there
// is no room.
export function Columns({
  children,
  side,
  follows,
}: {
  children: ReactNode;
  side: ReactNode;
  // The side stays in view while a long main column scrolls.
  follows?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-start gap-6 max-desk:gap-4.5">
      <div className="flex min-w-0 flex-[999_1_min(620px,100%)] flex-col gap-6 self-stretch max-desk:gap-4.5">
        {children}
      </div>
      <div
        className={cx(
          "flex min-w-0 flex-[1_1_min(340px,100%)] flex-col gap-6 max-desk:gap-4.5",
          follows && "desk:sticky desk:top-6",
        )}
      >
        {side}
      </div>
    </div>
  );
}

// What is known, by name. One that doesn't hold is left out: `late && ["Late", by]`.
export function Facts({ facts }: { facts: ([string, ReactNode] | false)[] }) {
  return (
    <dl className="facts">
      {facts.map(
        (fact) =>
          fact && (
            <div key={fact[0]} className="contents">
              <dt>{fact[0]}</dt>
              <dd>{fact[1]}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
