"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export interface NavItem {
  label: string;
  href: string;
  icon?: ReactNode;
  // How many things there need someone.
  count?: number;
}

// The item whose address is the longest one the page's address starts with.
export function currentItem(items: NavItem[], pathname: string): string | undefined {
  return items
    .map(({ href }) => href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}

export function NavLinks({ items }: { items: NavItem[] }) {
  const current = currentItem(items, usePathname());
  return items.map(({ label, href, icon, count }) => (
    <Link key={href} href={href} aria-current={href === current ? "page" : undefined}>
      {icon}
      {label}
      {count ? <span className="count">{count}</span> : null}
    </Link>
  ));
}
