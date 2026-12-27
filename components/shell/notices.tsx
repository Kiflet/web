"use client";

import { usePathname } from "next/navigation";
import { useActionState } from "react";

import { To } from "@/components/ui/to";
import { cx } from "@/lib/cx";
import type { Notice } from "./frame";

export interface Resent {
  sent?: boolean;
  problem?: string;
}
export type Resend = (before: Resent) => Promise<Resent>;

// Sends the link that confirms an email address once more.
export function SendAgain({ action, className }: { action: Resend; className?: string }) {
  const [{ sent, problem }, act, busy] = useActionState(action, {});
  if (sent) return <span role="status">Sent. It can take a few minutes.</span>;
  return (
    <form action={act} className="contents">
      {problem && <span role="alert">{problem}</span>}
      <button type="submit" disabled={busy} className={className}>
        {busy ? "Sending…" : "Send the link again"}
      </button>
    </form>
  );
}

// What everyone in the company has to know before anything else on the page: two
// things at most.
export function Notices({
  notices,
  home,
  resend,
}: {
  notices: Notice[];
  home: string;
  resend: Resend;
}) {
  const pathname = usePathname();
  const said = notices
    .filter(({ only }) => only !== "overview" || pathname === home)
    // Billing's own page says where the company is with paying.
    .filter(({ name, link }) => name !== "standing" || pathname !== link?.href)
    .slice(0, 2);
  return said.map(({ name, tone, strong, words, link }) => (
    <div
      key={name}
      role="status"
      className={cx("stripe", tone !== "late" && `stripe-${tone}`)}
    >
      <p>
        {strong && <strong>{strong} </strong>}
        {words}
      </p>
      {link && <To href={link.href}>{link.label}</To>}
      {name === "email" && <SendAgain action={resend} />}
    </div>
  ));
}
