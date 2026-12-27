import {
  Check,
  CircleDashed,
  Clock,
  MapPin,
  TriangleAlert,
  Truck,
  UserRoundCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Status as KnownStatus } from "@kiflet/tokens";

import { cx } from "@/lib/cx";

export const statusIcons: Record<KnownStatus, LucideIcon> = {
  pending: CircleDashed,
  assigned: UserRoundCheck,
  in_transit: Truck,
  delayed: Clock,
  issue: TriangleAlert,
  arrived: MapPin,
  delivered: Check,
  cancelled: X,
};

// A code and its words, as the API sends every code.
export interface Coded {
  code: string;
  label: string;
}

// A code this version doesn't know is shown by its words alone.
export function Status({ code, label }: Coded) {
  const Icon = Object.hasOwn(statusIcons, code)
    ? statusIcons[code as KnownStatus]
    : undefined;
  return (
    <span className={cx("status", Icon && `status-${code}`)}>
      {Icon && <Icon aria-hidden />}
      {label}
    </span>
  );
}
