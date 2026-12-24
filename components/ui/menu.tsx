"use client";

import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import type { ReactNode } from "react";

import { cx } from "@/lib/cx";

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  href?: string;
  danger?: boolean;
  disabled?: boolean;
}

export function Menu({ trigger, items }: { trigger: ReactNode; items: MenuItem[] }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu" align="end" sideOffset={6}>
          {items.map(({ label, icon, href, danger, disabled }) => (
            <DropdownMenu.Item
              key={label}
              asChild={Boolean(href)}
              disabled={disabled}
              className={cx(danger && "danger")}
            >
              {href ? (
                <Link href={href}>
                  {icon}
                  {label}
                </Link>
              ) : (
                <>
                  {icon}
                  {label}
                </>
              )}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
