import type { Schema } from "@kiflet/api";
import {
  CircleAlert,
  Clock,
  Info,
  MessageSquareText,
  Phone,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { AskButton } from "@/components/people/ask-button";
import type { About } from "@/components/people/ask-first";
import { ButtonLink } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";
import { cx } from "@/lib/cx";
import { ago, capitalised } from "@/lib/format/time";

type Alert = Schema<"Alert">;

export type Resolve = About<[id: string]>;

interface Shown {
  now: Date;
  base: string;
  // Only the next thing to do about each, in short.
  brief?: boolean;
  // Where they can be resolved.
  resolve?: Resolve;
}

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

// How it ended, and who saw to it.
function Ended({ resolved, now }: { resolved: Schema<"AlertResolution">; now: Date }) {
  const { by, note, at } = resolved;
  return (
    <p className="text-mute">
      {by ? `${by} resolved it` : "It ended by itself"} {ago(new Date(at), now)}
      {note && <span className="wrap-anywhere">: “{note}”</span>}
    </p>
  );
}

function ResolveButton({ alert, resolve }: { alert: Alert; resolve: Resolve }) {
  const { id, type, message } = alert;
  return (
    <AskButton
      look="quiet"
      name={type.label}
      label={`Resolve: ${message}`}
      question={{
        title: "Resolve this alert?",
        about: message,
        verb: "Resolve",
        doing: "Saving…",
        fields: ({ fields = {}, typed }) => (
          <TextArea
            name="note"
            label="What was done (optional)"
            hint="Your colleagues see it beside the alert."
            rows={2}
            maxLength={300}
            defaultValue={typed?.note}
            error={fields.note}
          />
        ),
        action: resolve.bind(null, id),
      }}
    >
      Resolve
    </AskButton>
  );
}

function Item({ alert, now, base, brief, resolve }: Shown & { alert: Alert }) {
  const { type, message, at, driver, customer, resolved, actions } = alert;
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
          {resolved && <Ended resolved={resolved} now={now} />}
        </div>
        <div className="flex flex-wrap gap-2">
          {driver?.phone && !resolved && (
            <a
              className="btn"
              href={`tel:${driver.phone}`}
              aria-label={`Call ${driver.name}`}
            >
              <Phone aria-hidden />
              Call {driver.name.split(" ")[0]}
            </a>
          )}
          {!brief && customer && !resolved && (
            <a
              className="btn"
              href={`sms:${customer.phone}`}
              aria-label={`Text the customer, ${customer.name}`}
            >
              <MessageSquareText aria-hidden />
              Text the customer
            </a>
          )}
          {to && (
            <ButtonLink href={to.href} aria-label={`${to.words} ${to.about}`}>
              {brief ? "Open" : to.words}
            </ButtonLink>
          )}
          {resolve && actions.includes("resolve") && (
            <ResolveButton alert={alert} resolve={resolve} />
          )}
        </div>
      </div>
    </li>
  );
}

// What needs someone, each with what can be done about it.
export function AlertList({ alerts, ...rest }: Shown & { alerts: Alert[] }) {
  return (
    <ul className="list">
      {alerts.map((alert) => (
        <Item key={alert.id} alert={alert} {...rest} />
      ))}
    </ul>
  );
}
