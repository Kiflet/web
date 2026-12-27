import type { ReactNode } from "react";

import { AppShell } from "@/components/shell/app-shell";
import type { Frame, Page } from "@/components/shell/frame";
import { Toasts } from "@/components/ui/toasts";
import { frame } from "@/lib/frame";
import { me, now } from "./samples";

// The frame with sample data, leading to the sample pages.
export function SampleFrame({
  of,
  children,
}: {
  of?: Parameters<typeof me>[0];
  children: ReactNode;
}) {
  const here = <T extends string | undefined>(href: T) =>
    href?.replace(/^\/(?=app|platform)/, "/dev/") as T;
  const pages = (list: Page[]) =>
    list.map((page) => ({ ...page, href: here(page.href), also: here(page.also) }));
  const real = frame(me(of), now);
  const sample: Frame = {
    ...real,
    home: here(real.home),
    bar: pages(real.bar),
    company: pages(real.company),
    help: real.help && { ...real.help, href: here(real.help.href) },
    tabs: pages(real.tabs),
    more: pages(real.more),
    find: here(real.find),
    book: here(real.book),
  };
  async function resend() {
    "use server";
    return { sent: true };
  }
  return (
    <Toasts>
      <AppShell frame={sample} resend={resend}>
        {children}
      </AppShell>
    </Toasts>
  );
}
