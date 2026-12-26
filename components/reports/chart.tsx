import type { Schema } from "@kiflet/api";

import { cx } from "@/lib/cx";
import { count } from "@/lib/format/numbers";
import { calendarDay } from "@/lib/format/time";

type Period = Schema<"ReportPeriod">;

// Round steps from nothing to at least the most: four or five of them.
export function ticks(most: number): number[] {
  const top = Math.max(most, 1);
  const rough = top / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(
    1,
    [1, 2, 5, 10].map((n) => n * power).find((size) => size >= rough)!,
  );
  return Array.from({ length: Math.ceil(top / step) + 1 }, (_, i) => i * step);
}

// What a bar covers, in full: "Sat 28 Nov 2026", "Week of 23 Nov 2026".
export function periodName(start: string, group: string): string {
  if (group === "month") return calendarDay(start, { month: "long", year: "numeric" });
  const date = { day: "numeric", month: "short", year: "numeric" } as const;
  if (group === "week") return `Week of ${calendarDay(start, date)}`;
  return calendarDay(start, { weekday: "short", ...date });
}

// Deliveries in each period, those on time in green at the foot of each bar. The
// table beside it says the same to those who don't see it.
export function DeliveriesChart({
  periods,
  group,
  label,
}: {
  periods: Period[];
  group: string;
  label: string;
}) {
  const most = Math.max(...periods.map(({ delivered }) => delivered));
  const steps = ticks(most);
  const top = steps.at(-1)!;
  const high = (n: number) => `${(n / top) * 100}%`;
  const peak = periods.findIndex(({ delivered }) => delivered === most);
  // Five dates fit a phone.
  const every = Math.ceil(periods.length / 5);
  return (
    <div role="img" aria-label={label} className="chart">
      {steps.map((step) => (
        <div key={step} className="chart-line" style={{ bottom: high(step) }}>
          <span>{count(step)}</span>
        </div>
      ))}
      <div className="chart-slots">
        {periods.map(({ start, delivered, on_time }, i) => (
          <div key={start} className="chart-slot">
            <div className="chart-bar" style={{ height: high(delivered) }}>
              {delivered > on_time && <div style={{ flexGrow: delivered - on_time }} />}
              {on_time > 0 && <div className="on-time" style={{ flexGrow: on_time }} />}
            </div>
            {i === peak && <b style={{ bottom: high(delivered) }}>{count(delivered)}</b>}
            {i % every === 0 && (
              <span className="chart-label">
                {calendarDay(
                  start,
                  group === "month"
                    ? { month: "short" }
                    : { day: "numeric", month: "short" },
                )}
              </span>
            )}
            <div
              className={cx(
                "chart-tip",
                i < periods.length / 2 ? "from-left" : "from-right",
              )}
              style={{ bottom: `calc(${high(delivered)} + 26px)` }}
            >
              <strong>{periodName(start, group)}</strong>
              <br />
              {count(delivered)} delivered, {count(on_time)} on time
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
