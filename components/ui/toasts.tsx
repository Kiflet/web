"use client";

import { X } from "lucide-react";
import { Toast as Radix } from "radix-ui";
import { useCallback, useState, type ReactNode } from "react";

import { cx } from "@/lib/cx";
import { Say, type Toast } from "./say";
import { To } from "./to";

export function Toasts({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<(Toast & { id: number })[]>([]);
  const say = useCallback(
    (toast: Toast) =>
      setToasts((shown) => [
        // What someone just did takes the place of what they did before it, so
        // these never pile up over the page. Warnings and refusals stay.
        ...shown.filter(({ tone }) => toast.tone || tone).slice(-3),
        { ...toast, id: (shown.at(-1)?.id ?? 0) + 1 },
      ]),
    [],
  );
  return (
    <Say value={say}>
      <Radix.Provider label="Message" swipeDirection="right">
        {children}
        {toasts.map(({ id, title, words, tone, link }) => (
          <Radix.Root
            key={id}
            type="background"
            duration={tone === "bad" ? 12_000 : tone === "late" ? 7000 : 5000}
            className={cx("toast", tone && `toast-${tone}`)}
            onOpenChange={(open) => {
              if (!open) setToasts((shown) => shown.filter((toast) => toast.id !== id));
            }}
          >
            <div className="min-w-0 flex-1">
              <Radix.Title className="font-semibold">{title}</Radix.Title>
              {words && <Radix.Description>{words}</Radix.Description>}
              {link && (
                <Radix.Action asChild altText={`${link.label}: ${title}`}>
                  <To href={link.href}>{link.label}</To>
                </Radix.Action>
              )}
            </div>
            <Radix.Close className="icon-btn" aria-label="Close">
              <X aria-hidden />
            </Radix.Close>
          </Radix.Root>
        ))}
        <Radix.Viewport className="toasts" label="Messages ({hotkey})" />
      </Radix.Provider>
    </Say>
  );
}
