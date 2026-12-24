"use client";

import { X } from "lucide-react";
import { Dialog as Radix } from "radix-ui";
import type { ReactNode } from "react";

// A question over the page. Escape, the scrim and Close all leave it unanswered.
export function Dialog({
  trigger,
  title,
  about,
  actions,
  children,
  defaultOpen,
}: {
  trigger: ReactNode;
  title: string;
  about?: string;
  actions: ReactNode;
  children?: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <Radix.Root defaultOpen={defaultOpen}>
      <Radix.Trigger asChild>{trigger}</Radix.Trigger>
      <Radix.Portal>
        <Radix.Overlay className="scrim" />
        <Radix.Content
          className="dialog"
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
            <Radix.Close className="btn btn-quiet">Not now</Radix.Close>
            {actions}
          </div>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
