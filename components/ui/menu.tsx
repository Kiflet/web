"use client";

import { DropdownMenu } from "radix-ui";
import type { ReactNode } from "react";

import { cx } from "@/lib/cx";
import { To } from "./to";

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  href?: string;
  count?: number;
  // The page that is open.
  current?: boolean;
  // Opens beside this page, not in its place.
  aside?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface MenuChoice {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChoose: (value: string) => void;
}

function Item({ item }: { item: MenuItem }) {
  const { label, icon, href, count, current, aside, danger, disabled, onSelect } = item;
  const inside = (
    <>
      {icon}
      {label}
      {count ? <span className="count ml-auto">{count}</span> : null}
    </>
  );
  return (
    <DropdownMenu.Item
      asChild={Boolean(href)}
      disabled={disabled}
      onSelect={onSelect}
      className={cx(danger && "danger")}
    >
      {href ? (
        <To
          href={href}
          aria-current={current ? "page" : undefined}
          target={aside ? "_blank" : undefined}
          rel={aside ? "noopener" : undefined}
        >
          {inside}
        </To>
      ) : (
        inside
      )}
    </DropdownMenu.Item>
  );
}

export function Menu({
  trigger,
  about,
  items,
  choice,
  last,
}: {
  trigger: ReactNode;
  // Whose or what the menu is.
  about?: ReactNode;
  items: MenuItem[];
  // One of a few settings, chosen in the menu itself.
  choice?: MenuChoice;
  last?: MenuItem;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="menu"
          align="end"
          sideOffset={6}
          collisionPadding={8}
        >
          {about && (
            <DropdownMenu.Label className="menu-about">{about}</DropdownMenu.Label>
          )}
          {items.map((item) => (
            <Item key={item.label} item={item} />
          ))}
          {choice && (
            <DropdownMenu.RadioGroup
              className="menu-choice"
              aria-label={choice.label}
              value={choice.value}
              onValueChange={choice.onChoose}
            >
              <span aria-hidden>{choice.label}</span>
              {choice.options.map(({ value, label }) => (
                <DropdownMenu.RadioItem
                  key={value}
                  value={value}
                  // The menu stays, to see what was chosen.
                  onSelect={(event) => event.preventDefault()}
                >
                  {label}
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          )}
          {last && <Item item={last} />}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
