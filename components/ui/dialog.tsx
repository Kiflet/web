"use client";

import { X } from "lucide-react";
import { Dialog as Radix } from "radix-ui";
import type { ReactNode, RefObject } from "react";

// A question over the page. Escape, the scrim and Close all leave it unanswered.
export function Dialog({
  trigger,
  title,
  about,
  actions,
  children,
  defaultOpen,
  open,
  onClose,
  opener,
  leave = "Not now",
}: {
  trigger?: ReactNode;
  title: string;
  about?: string;
  actions?: ReactNode;
  children?: ReactNode;
  defaultOpen?: boolean;
  // For one that something else opens, like a menu.
  open?: boolean;
  onClose?: () => void;
  // Where the keyboard goes back to then.
  opener?: RefObject<HTMLElement | null>;
  leave?: string;
}) {
  return (
    <Radix.Root
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={(open) => {
        if (!open) onClose?.();
      }}
    >
      {trigger && <Radix.Trigger asChild>{trigger}</Radix.Trigger>}
      <Radix.Portal>
        <Radix.Overlay className="scrim" />
        <Radix.Content
          className="dialog"
          onCloseAutoFocus={(event) => {
            if (!opener) return;
            event.preventDefault();
            opener.current?.focus();
          }}
          {...(!about && { "aria-describedby": undefined })}
        >
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <Radix.Title className="text-[1.625rem]">{title}</Radix.Title>
            <Radix.Close className="icon-btn" aria-label="Close">
              <X aria-hidden />
            </Radix.Close>
          </div>
          {about && <Radix.Description>{about}</Radix.Description>}
          {children}
          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <Radix.Close className={actions ? "btn btn-quiet" : "btn"}>
              {leave}
            </Radix.Close>
            {actions}
          </div>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
