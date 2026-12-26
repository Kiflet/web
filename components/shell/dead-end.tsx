import type { ReactNode } from "react";

import { Road } from "@/components/road/road";
import { cx } from "@/lib/cx";
import { Brand } from "./brand";

// A page that isn't there, or that failed: a road with an end to it, or a truck
// stopped on one.
export function DeadEnd({
  title,
  stopped,
  actions,
  children,
}: {
  title: string;
  stopped?: boolean;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <header className="bar">
        <Brand />
      </header>
      <main className="mx-auto flex w-full max-w-[900px] flex-col gap-5 px-6 pt-18 pb-14 max-desk:px-3.5 max-desk:pt-10">
        <div aria-hidden className={cx(!stopped && "w-[62%]")}>
          <Road trucks={[{ at: stopped ? 38 : 60, going: stopped ? "late" : "ok" }]} />
        </div>
        <h1 className="text-[3.25rem] max-desk:text-[2.5rem]">{title}</h1>
        <div className="max-w-[40em] text-[1.1875rem]">{children}</div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </main>
    </>
  );
}
