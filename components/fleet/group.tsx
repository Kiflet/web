import {
  CalendarClock,
  Check,
  CirclePause,
  Coffee,
  Truck,
  type LucideIcon,
} from "lucide-react";

import type { Coded } from "@/components/ui/status";
import { cx } from "@/lib/cx";

// What a truck or a driver is doing: each with an icon and a shape, as a load's
// status.
const looks: Record<string, [string, LucideIcon]> = {
  road: ["status-in_transit", Truck],
  trip: ["status-in_transit", Truck],
  booked: ["status-assigned", CalendarClock],
  available: ["status-delivered", Check],
  off: ["status-assigned", Coffee],
  out: ["status-pending", CirclePause],
  inactive: ["status-pending", CirclePause],
};

export function Group({ code, label }: Coded) {
  const [look, Icon] = (Object.hasOwn(looks, code) && looks[code]) || [];
  return (
    <span className={cx("status", look)}>
      {Icon && <Icon aria-hidden />}
      {label}
    </span>
  );
}
