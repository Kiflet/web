import type { Schema } from "@kiflet/api";
import {
  ArrowRightLeft,
  Bell,
  CircleX,
  ClipboardCheck,
  Hourglass,
  MessageSquareText,
  PackagePlus,
  Pencil,
  RotateCcw,
  StickyNote,
  ThumbsDown,
  ThumbsUp,
  UserRoundCheck,
  UserRoundX,
  type LucideIcon,
} from "lucide-react";

import { statusIcons } from "@/components/ui/status";
import { To } from "@/components/ui/to";
import { ago, capitalised, dayAndTime, type Reader } from "@/lib/format/time";

// By what happened, or the status it led to.
const icons: Record<string, LucideIcon> = {
  ...statusIcons,
  created: PackagePlus,
  edited: Pencil,
  assigned: UserRoundCheck,
  unassigned: UserRoundX,
  status_changed: ArrowRightLeft,
  reopened: RotateCcw,
  note: StickyNote,
  message: MessageSquareText,
  customer_update: Bell,
  pod_recorded: ClipboardCheck,
  pod_held: Hourglass,
  pod_accepted: ClipboardCheck,
  pod_dismissed: CircleX,
  customer_confirmed: ThumbsUp,
  customer_issue: ThumbsDown,
};

type Item = Schema<"TimelineItem"> & {
  // Which load it happened to, in a list of several.
  of?: { label: string; href: string };
};

// What happened to a load, newest first.
export function History({
  items,
  now,
  reader,
}: {
  items: Item[];
  now: Date;
  reader: Reader;
}) {
  return (
    <ol className="list">
      {items.map(({ kind, title, detail, note, by, source, at, status, of }, i) => {
        const Icon = icons[status ?? kind] ?? StickyNote;
        const when = new Date(at);
        return (
          <li key={items.length - i} className="flex gap-3.5">
            <Icon aria-hidden className="mt-0.5 size-5 flex-none text-mute" />
            <div className="min-w-0">
              <p className="font-semibold">{title}</p>
              {of && (
                <To href={of.href} className="number">
                  {of.label}
                </To>
              )}
              {detail && <p className="wrap-anywhere">{detail}</p>}
              {note && (
                <p className="wrap-anywhere whitespace-pre-line">
                  {/* Of a delivery it says who received it, which nobody wrote. */}
                  {kind.startsWith("pod_") ? note : `“${note}”`}
                </p>
              )}
              <p className="text-mute">
                <time dateTime={at} title={capitalised(dayAndTime(when, now, reader))}>
                  {capitalised(ago(when, now))}
                </time>
                {[by, source.label]
                  .filter(Boolean)
                  .map((words) => ` · ${words}`)
                  .join("")}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
