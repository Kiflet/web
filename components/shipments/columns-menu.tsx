"use client";

import { Check, Columns3 } from "lucide-react";
import { DropdownMenu } from "radix-ui";

import { Button } from "@/components/ui/button";
import { remember } from "@/lib/remember";
import { COLUMNS_COOKIE } from "@/lib/shipments";

// Which columns a table shows.
export function ColumnsMenu({
  columns,
  hidden,
  onChange,
}: {
  columns: { key: string; title: string }[];
  hidden: string[];
  onChange: (hidden: string[]) => void;
}) {
  const show = (key: string, shown: boolean) => {
    const next = shown ? hidden.filter((other) => other !== key) : [...hidden, key];
    remember(COLUMNS_COOKIE, next.join("."));
    onChange(next);
  };
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button className="max-desk:hidden">
          <Columns3 aria-hidden />
          Columns
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="menu"
          align="end"
          sideOffset={6}
          collisionPadding={8}
        >
          {columns.map(({ key, title }) => (
            <DropdownMenu.CheckboxItem
              key={key}
              checked={!hidden.includes(key)}
              onCheckedChange={(shown) => show(key, shown)}
              // The menu stays, for the next one.
              onSelect={(event) => event.preventDefault()}
            >
              <span className="grid size-5 place-items-center">
                <DropdownMenu.ItemIndicator>
                  <Check aria-hidden />
                </DropdownMenu.ItemIndicator>
              </span>
              {title}
            </DropdownMenu.CheckboxItem>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
