import type { Schema } from "@kiflet/api";
import { CalendarClock, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { Note } from "@/components/ui/note";
import { cx } from "@/lib/cx";
import { calendarDay } from "@/lib/format/time";

type Paper = Schema<"Paper">;

export const paperDay = (date: string) =>
  calendarDay(date, { day: "numeric", month: "short", year: "numeric" });

// The last day a paper is valid, and whether that is soon or past.
export function PaperDate({ paper }: { paper: Paper | null }) {
  if (!paper) return <span className="text-mute">Not recorded</span>;
  const { until, state } = paper;
  if (state.code === "valid") return paperDay(until);
  return (
    <span className="font-semibold">
      {paperDay(until)}
      <span
        className={cx(
          "block text-[0.875rem]",
          state.code === "lapsed" ? "text-bad-ink" : "text-late-ink",
        )}
      >
        {state.label}
      </span>
    </span>
  );
}

export interface PaperDue {
  key: string;
  // Whose, and what it is.
  subject: ReactNode;
  until: string;
  state: Paper["state"];
  about?: string;
  action?: ReactNode;
}

const FEW = 3;

// Papers that ran out, or will within a month, the first to run out first.
export function PapersDue({
  title,
  papers,
  more,
}: {
  title: string;
  papers: PaperDue[];
  // To the rest of them.
  more?: ReactNode;
}) {
  if (papers.length === 0) return null;
  const lapsed = papers.some(({ state }) => state.code === "lapsed");
  return (
    <Note icon={lapsed ? TriangleAlert : CalendarClock} tone={lapsed ? "bad" : "late"}>
      <h2 className="text-[1.25rem]">{title}</h2>
      <ul className="mt-1.5 flex flex-col gap-2">
        {papers.slice(0, FEW).map(({ key, subject, until, state, about, action }) => (
          <li key={key} className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              {subject}{" "}
              <strong>
                {state.code === "lapsed" ? "ran out on" : "runs out on"} {paperDay(until)}
              </strong>
              {about && `. ${about}`}
            </span>
            {action}
          </li>
        ))}
      </ul>
      {papers.length > FEW && more && <p className="mt-2">{more}</p>}
    </Note>
  );
}
