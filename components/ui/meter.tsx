import { useId } from "react";

import { cx } from "@/lib/cx";
import { count } from "@/lib/format/numbers";

// From this share on, someone should know that it is running out.
const NEAR = 0.8;

// How much of an allowance is used.
export function Meter({
  label,
  used,
  allowed,
  hint,
}: {
  label: string;
  used: number;
  allowed: number;
  hint?: string;
}) {
  const id = useId();
  const share = allowed > 0 ? used / allowed : 1;
  const near = share >= NEAR;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span id={id}>{label}</span>
        <strong className="font-semibold">
          {count(used)} of {count(allowed)}
        </strong>
      </div>
      <div
        role="meter"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={allowed}
        aria-valuenow={Math.min(used, allowed)}
        aria-valuetext={`${count(used)} of ${count(allowed)}`}
        className={cx("meter", near && "meter-near")}
      >
        <span style={{ width: `${Math.min(share, 1) * 100}%` }} />
      </div>
      {(near || hint) && (
        <p className="text-sm text-mute">
          {near && (
            <strong className="font-semibold text-ink">
              {share >= 1 ? "All used. " : "Almost all used. "}
            </strong>
          )}
          {hint}
        </p>
      )}
    </div>
  );
}
