"use client";

import {
  Activity,
  Bell,
  Building2,
  ChevronDown,
  Ellipsis,
  IdCard,
  LifeBuoy,
  type LucideIcon,
  Package,
  ReceiptText,
  Route,
  ScrollText,
} from "lucide-react";
import { usePathname } from "next/navigation";

import { Menu } from "@/components/ui/menu";
import { To } from "@/components/ui/to";
import type { Page } from "./frame";

const icons: Record<string, LucideIcon> = {
  overview: Route,
  shipments: Package,
  alerts: Bell,
  drivers: IdCard,
  companies: Building2,
  billing: ReceiptText,
  support: LifeBuoy,
  audit: ScrollText,
  health: Activity,
};

// The page whose address is the longest one the open page's starts with, or that says
// it is among its own. Every address starts with the overview's.
export function currentPage(pages: Page[], pathname: string): Page | undefined {
  const inside = (href: string) => pathname.startsWith(`${href}/`);
  return (
    pages.find(({ also }) => also && inside(also)) ??
    pages
      .filter(
        ({ name, href }) => pathname === href || (name !== "overview" && inside(href)),
      )
      .sort((a, b) => b.href.length - a.href.length)[0]
  );
}

const Count = ({ of }: { of?: number }) =>
  of ? <span className="count">{of > 99 ? "99+" : of}</span> : null;

// Pages behind one button, which is marked while one of them is open.
function Behind({ label, pages, open }: { label: string; pages: Page[]; open?: Page }) {
  const inside = pages.includes(open as Page);
  const tabs = label === "More";
  return (
    <Menu
      trigger={
        <button type="button" aria-current={inside ? "true" : undefined}>
          {tabs && <Ellipsis aria-hidden />}
          {label}
          {tabs ? (
            <Count of={pages.reduce((sum, { count = 0 }) => sum + count, 0)} />
          ) : (
            <ChevronDown aria-hidden />
          )}
        </button>
      }
      items={pages.map((page) => ({ ...page, current: page === open }))}
    />
  );
}

function Links({ pages, open, tabs }: { pages: Page[]; open?: Page; tabs?: boolean }) {
  return pages.map((page) => {
    const { name, label, short, href, count } = page;
    const Icon = tabs ? icons[name] : undefined;
    return (
      <To key={href} href={href} aria-current={page === open ? "page" : undefined}>
        {Icon && <Icon aria-hidden />}
        {tabs ? (short ?? label) : label}
        <Count of={count} />
      </To>
    );
  });
}

export function Sections({ bar, company }: { bar: Page[]; company: Page[] }) {
  const open = currentPage([...bar, ...company], usePathname());
  return (
    <>
      <Links pages={bar} open={open} />
      {company.length > 0 && <Behind label="Company" pages={company} open={open} />}
    </>
  );
}

export function PhoneTabs({ tabs, more }: { tabs: Page[]; more: Page[] }) {
  const open = currentPage([...tabs, ...more], usePathname());
  return (
    <>
      <Links tabs pages={tabs} open={open} />
      {more.length > 0 && <Behind label="More" pages={more} open={open} />}
    </>
  );
}
