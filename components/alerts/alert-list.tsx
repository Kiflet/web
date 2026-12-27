import type { Schema } from "@kiflet/api";
import {
  CircleAlert,
  Clock,
  Info,
  Phone,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { Button, ButtonLink } from "@/components/ui/button";
import { cx } from "@/lib/cx";
import { ago, capitalised } from "@/lib/format/time";

type Alert = Schema<"Alert">;

// About a time that has passed, or soon will.
const DUE = [
  "eta_exceeded",
  "delay_reported",
  "pickup_overdue",
  "licence_due",
  "insurance_due",
  "inspection_due",
];

function look({ type, severity }: Alert): [LucideIcon, string] {
  if (severity.code === "critical") return [TriangleAlert, "text-bad-ink"];
  if (DUE.includes(type.code)) return [Clock, "text-late-ink"];
  return severity.code === "warning" ? [CircleAlert, ""] : [Info, "text-mute"];
}

// Where to do something about it.
function open({ shipment, driver, vehicle }: Alert, base: string) {
  if (shipment)
    return {
      href: `${base}/shipments/${shipment.id}`,
      words: "Open the shipment",
      about: shipment.tracking_number,
    };
  if (vehicle)
    return {
      href: `${base}/vehicles/${vehicle.id}`,
      words: "Open the vehicle",
      about: vehicle.plate,
    };
  if (driver)
    return {
      href: `${base}/drivers/${driver.id}`,
      words: "Open the driver",
      about: driver.name,
    };
}

function Item({
  alert,
  now,
  base,
  brief,
}: {
  alert: Alert;
  now: Date;
  base: string;
  brief?: boolean;
}) {
  const { type, message, at, driver, actions } = alert;
  const [Icon, colour] = look(alert);
  const to = open(alert, base);
  return (
    <li className="flex items-start gap-3">
      <Icon aria-hidden className={cx("size-6 shrink-0", colour)} />
      <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3">
        <div className="flex-[1_1_260px]">
          <h3 className="text-[1.0625rem]">{type.label}</h3>
          <p className="wrap-anywhere">{message}</p>
          <p className="text-mute">{capitalised(ago(new Date(at), now))}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {driver?.phone && (
            <a
              className="btn"
              href={`tel:${driver.phone}`}
              aria-label={`Call ${driver.name}`}
            >
              <Phone aria-hidden />
              Call {driver.name.split(" ")[0]}
            </a>
          )}
          {to && (
            <ButtonLink href={to.href} aria-label={`${to.words} ${to.about}`}>
              {brief ? "Open" : to.words}
            </ButtonLink>
          )}
          {!brief && actions.includes("resolve") && (
            <Button look="quiet">Mark as handled</Button>
          )}
        </div>
      </div>
    </li>
  );
}

// What needs someone, each with the next thing to do about it. A brief list leaves
// marking them as handled to the alerts page.
export function AlertList({
  alerts,
  ...rest
}: {
  alerts: Alert[];
  now: Date;
  base: string;
  brief?: boolean;
}) {
  return (
    <ul className="list">
      {alerts.map((alert) => (
        <Item key={alert.id} alert={alert} {...rest} />
      ))}
    </ul>
  );
}
