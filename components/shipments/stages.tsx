import type { Schema } from "@kiflet/api";

import { Road } from "@/components/road/road";
import type { Going } from "@/components/road/truck";
import { cx } from "@/lib/cx";
import { capitalised, dayAndTime, type Reader } from "@/lib/format/time";
import { truckAt } from "@/lib/shipments";

export function Stages({
  trip,
  going,
  cancelled,
  due,
  now,
  reader,
}: {
  trip: Schema<"Trip">;
  going: Going;
  cancelled: boolean;
  due: string | null;
  now: Date;
  reader: Reader;
}) {
  const at = (time: string) => dayAndTime(new Date(time), now, reader);
  const { stages, progress } = trip;
  const current = stages.find((stage) => stage.current) ?? stages.findLast((s) => s.done);
  return (
    <div className="panel flex flex-1 flex-col justify-center px-0! pt-4.5 pb-3.5">
      <div
        role="img"
        aria-label={[
          cancelled ? "Cancelled" : current?.label,
          current?.code === "in_transit" &&
            progress !== null &&
            `${progress}% of the way`,
        ]
          .filter(Boolean)
          .join(", ")}
        className="px-5.5"
      >
        <Road trucks={cancelled ? [] : [{ at: truckAt(trip), going }]} />
      </div>
      <ol className="mt-2 flex px-1.5 desk:px-5.5">
        {stages.map(({ code, label, at: reached, done, current }) => (
          <li
            key={code}
            aria-current={current ? "step" : undefined}
            className="min-w-0 flex-1 px-0.5 text-center text-sm max-desk:text-xs"
          >
            <span
              className={cx("block text-base max-desk:text-sm", done && "font-semibold")}
            >
              {label}
            </span>
            <span className="block text-mute">
              {done && reached
                ? capitalised(at(reached))
                : code === "arrived" && due && !cancelled && `About ${at(due)}`}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
