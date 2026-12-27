"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { isHere } from "@/lib/here";
import { Button } from "./button";
import { Dialog } from "./dialog";

// Where a click on a link takes this page, unless it leaves the page as it is.
function leads(event: MouseEvent): string | undefined {
  const link = event.target instanceof Element && event.target.closest("a");
  if (!link || !link.href || link.target || link.hasAttribute("download")) return;
  if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
    return;
  const { origin, pathname, search } = new URL(link.href);
  const here = window.location;
  if (origin !== here.origin) return;
  if (pathname === here.pathname && search === here.search) return;
  return pathname + search;
}

// Asks before someone leaves a form with what they filled in.
export function Unsaved({ when }: { when: boolean }) {
  const [to, setTo] = useState<string>();
  const [left, setLeft] = useState(false);
  const router = useRouter();
  const asks = when && !left;
  useEffect(() => {
    if (!asks) return;
    const follow = (event: MouseEvent) => {
      const to = leads(event);
      if (!to) return;
      event.preventDefault();
      event.stopPropagation();
      setTo(to);
    };
    // Closing the tab, or a page the browser loads: it asks in its own words.
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    document.addEventListener("click", follow, true);
    window.addEventListener("beforeunload", unload);
    return () => {
      document.removeEventListener("click", follow, true);
      window.removeEventListener("beforeunload", unload);
    };
  }, [asks]);
  useEffect(() => {
    if (!left || !to) return;
    if (isHere(to)) router.push(to);
    else window.location.assign(to);
  }, [left, to, router]);
  return (
    <Dialog
      open={to !== undefined && !left}
      onClose={() => setTo(undefined)}
      title="Leave this page?"
      about="What you filled in isn’t saved, and will be lost."
      leave="Stay here"
      actions={
        <Button look="danger" onClick={() => setLeft(true)}>
          Leave
        </Button>
      }
    />
  );
}
