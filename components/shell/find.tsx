"use client";

import { Search } from "lucide-react";
import { useEffect, useRef } from "react";

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName));

// Searches the shipments from any page. "/" leads to it.
export function Find({ action }: { action: string }) {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      // Not while something is typed, nor under a dialog or a menu.
      if (typing(event.target) || document.querySelector("[role=dialog],[role=menu]"))
        return;
      event.preventDefault();
      field.current?.focus();
    };
    document.addEventListener("keydown", press);
    return () => document.removeEventListener("keydown", press);
  }, []);
  return (
    <form role="search" aria-label="From any page" action={action} className="bar-find">
      <Search aria-hidden />
      <input
        ref={field}
        type="search"
        name="q"
        placeholder="Find"
        aria-label="Find a shipment"
        aria-keyshortcuts="/"
        autoComplete="off"
      />
      <kbd aria-hidden>/</kbd>
    </form>
  );
}
