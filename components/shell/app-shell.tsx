import { Bell, Ellipsis, IdCard, Package, Plus, Route, Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cx } from "@/lib/cx";
import { Brand } from "./brand";
import { NavLinks, type NavItem } from "./nav-links";

export interface Person {
  name: string;
  initials: string;
}

// The frame of every page of the dashboard: the bar with its sections on a
// computer, and the tabs along the bottom on a phone. `base` is where the
// dashboard lives.
export function AppShell({
  person,
  alerts = 0,
  stripe,
  base = "/app",
  children,
}: {
  person: Person;
  alerts?: number;
  stripe?: ReactNode;
  base?: string;
  children: ReactNode;
}) {
  const sections: NavItem[] = [
    { label: "Overview", href: base },
    { label: "Shipments", href: `${base}/shipments` },
    { label: "Drivers", href: `${base}/drivers` },
    { label: "Vehicles", href: `${base}/vehicles` },
    { label: "Alerts", href: `${base}/alerts`, count: alerts },
    { label: "Reports", href: `${base}/reports` },
    { label: "Company", href: `${base}/company` },
  ];
  const tabs: NavItem[] = [
    { label: "Overview", href: base, icon: <Route aria-hidden /> },
    { label: "Shipments", href: `${base}/shipments`, icon: <Package aria-hidden /> },
    {
      label: "Alerts",
      href: `${base}/alerts`,
      icon: <Bell aria-hidden />,
      count: alerts,
    },
    { label: "Drivers", href: `${base}/drivers`, icon: <IdCard aria-hidden /> },
    { label: "More", href: `${base}/more`, icon: <Ellipsis aria-hidden /> },
  ];
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="btn sr-only focus:not-sr-only focus:fixed focus:top-2.5 focus:left-2.5 focus:z-50"
      >
        Go to the page
      </a>
      {stripe}
      <header className="bar">
        <Brand href={base} />
        <nav className="bar-nav" aria-label="Main">
          <NavLinks items={sections} />
        </nav>
        <button type="button" className="bar-find">
          <Search aria-hidden />
          Find
          <kbd className="ml-auto opacity-80">/</kbd>
        </button>
        <Link href={`${base}/shipments/new`} className="bar-new">
          <Plus aria-hidden />
          New shipment
        </Link>
        <Link href={`${base}/account`} className="avatar">
          <span aria-hidden>{person.initials}</span>
          <span className="sr-only">Your account, {person.name}</span>
        </Link>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col gap-6 px-6 pt-7 pb-14 outline-none max-desk:gap-4.5 max-desk:px-3.5 max-desk:pt-5 max-desk:pb-10"
      >
        {children}
      </main>
      <nav className="tab-bar" aria-label="Main">
        <NavLinks items={tabs} />
      </nav>
    </div>
  );
}

// What everyone in the company has to know before anything else on the page.
export function Stripe({ bad, children }: { bad?: boolean; children: ReactNode }) {
  return (
    <div role="status" className={cx("stripe", bad && "stripe-bad")}>
      {children}
    </div>
  );
}
