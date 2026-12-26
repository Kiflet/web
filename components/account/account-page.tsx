import type { ReactNode } from "react";

import { Truck } from "@/components/road/truck";
import { Brand } from "@/components/shell/brand";

// The road beside the form, on a screen with room for it.
function Highway() {
  const trucks = [
    { x: 180, y: 20, up: true },
    { x: 60, y: 36 },
    { x: 180, y: 50, up: true },
    { x: 180, y: 80, up: true },
  ];
  return (
    <div
      aria-hidden
      className="relative flex-1 overflow-hidden bg-plate-deep max-desk:hidden"
    >
      <div className="absolute inset-y-0 left-1/2 w-60 -translate-x-1/2 bg-road">
        <div className="absolute inset-y-0 left-1/2 w-[7px] -translate-x-1/2 bg-[repeating-linear-gradient(180deg,var(--line)_0_60px,transparent_60px_120px)]" />
        {trucks.map(({ x, y, up }) => (
          <div
            key={y}
            className="absolute w-43"
            style={{
              left: x,
              top: `${y}%`,
              transform: `translate(-50%, -50%) rotate(${up ? -90 : 90}deg)`,
            }}
          >
            <Truck />
          </div>
        ))}
      </div>
    </div>
  );
}

// Signing in, signing up and getting back in. In English, as the dashboard is.
export function AccountPage({
  title,
  about,
  children,
}: {
  title: string;
  about?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div lang="en" className="flex min-h-dvh">
      <div className="flex min-w-0 flex-1 flex-col px-6 pt-8 pb-12">
        <header className="text-ink">
          <Brand />
        </header>
        <main className="m-auto flex w-full max-w-[420px] flex-col gap-4.5 pt-8">
          <div>
            <h1 className="text-[2.875rem]">{title}</h1>
            {about && <p className="mt-2 text-mute">{about}</p>}
          </div>
          {children}
        </main>
      </div>
      <Highway />
    </div>
  );
}
