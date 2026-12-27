import type { Schema } from "@kiflet/api";

import { cx } from "@/lib/cx";
import { day } from "@/lib/format/time";

type Company = Pick<Schema<"CompanyRow">, "standing" | "period_end" | "next_plan">;

// Where a company is with its plan and with paying: "Renews 8 Jan 2027".
export function standingOf(
  { standing, period_end, next_plan }: Company,
  timeZone: string,
): { words: string; tone?: "late" | "bad" } {
  const on = (at: string | null | undefined) =>
    at ? ` ${day(new Date(at), { language: "en", timeZone })}` : "";
  const { state, trial_ends_at, ends_at, invoice } = standing;
  switch (state) {
    case "trialing":
      return { words: `Ends${on(trial_ends_at)}` };
    case "trial_ended":
      return { words: `Ended${on(trial_ends_at)}`, tone: "bad" };
    case "ended":
      return { words: `Ended${on(ends_at)}`, tone: "bad" };
    case "due":
      return { words: `Invoice due${on(invoice?.due_at)}` };
    case "past_due":
      return { words: `Invoice late since${on(invoice?.due_at)}`, tone: "late" };
    case "read_only":
      return {
        words: `Read-only, its invoice unpaid since${on(invoice?.due_at)}`,
        tone: "bad",
      };
    default:
      if (ends_at) return { words: `Ends${on(ends_at)}, not renewed` };
      return {
        words: `Renews${on(period_end)}${next_plan ? ` as ${next_plan.label}` : ""}`,
      };
  }
}

export function CompanyStanding({
  company,
  timeZone,
  className,
}: {
  company: Company;
  timeZone: string;
  className?: string;
}) {
  const { words, tone } = standingOf(company, timeZone);
  return (
    <span
      className={cx(
        className,
        tone === "late" && "text-late-ink!",
        tone === "bad" && "text-bad-ink!",
      )}
    >
      {words}
    </span>
  );
}
