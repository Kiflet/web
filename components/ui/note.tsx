import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cx } from "@/lib/cx";

export function Note({
  icon: Icon,
  tone,
  actions,
  children,
}: {
  icon: LucideIcon;
  tone?: "late" | "bad" | "good";
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={cx("note", tone && `note-${tone}`)}>
      <Icon aria-hidden />
      <div>{children}</div>
      {actions}
    </div>
  );
}
