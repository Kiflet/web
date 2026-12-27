import Link from "next/link";

import { cx } from "@/lib/cx";

export interface View {
  label: string;
  href: string;
  count?: number;
  current?: boolean;
  lang?: string;
}

// Views of a page, each with its own address.
export function Tabs({
  views,
  label = "Views",
  stay,
  className,
}: {
  views: View[];
  label?: string;
  // They are in the middle of a page, which doesn't go back to its top.
  stay?: boolean;
  className?: string;
}) {
  return (
    <nav className={cx("tabs", className)} aria-label={label}>
      {views.map(({ label, href, count, current }) => (
        <Link
          key={label}
          href={href}
          scroll={!stay}
          aria-current={current ? "page" : undefined}
        >
          {label}
          {count !== undefined && <b>{count}</b>}
        </Link>
      ))}
    </nav>
  );
}

// Two to five short choices that change what is shown.
export function Segmented({
  views,
  label,
  onBar,
  reload,
}: {
  views: View[];
  label: string;
  onBar?: boolean;
  // Loads the page anew: what is chosen changes all of it, like its language.
  reload?: boolean;
}) {
  const Item = reload ? "a" : Link;
  return (
    <nav className={cx("segmented", onBar && "segmented-on-bar")} aria-label={label}>
      {views.map(({ label, href, current, lang }) => (
        <Item
          key={href}
          href={href}
          lang={lang}
          aria-current={current ? "true" : undefined}
        >
          {label}
        </Item>
      ))}
    </nav>
  );
}
