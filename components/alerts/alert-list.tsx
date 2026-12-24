import {
  Clock,
  MessageCircle,
  Phone,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { Button, ButtonLink } from "@/components/ui/button";
import { cx } from "@/lib/cx";

export interface Alert {
  id: string;
  kind: "late" | "problem" | "customer";
  title: string;
  about: string;
  when: string;
  call?: { name: string; phone: string };
  href: string;
}

const kinds: Record<Alert["kind"], [LucideIcon, string]> = {
  late: [Clock, "text-late-ink"],
  problem: [TriangleAlert, "text-bad-ink"],
  customer: [MessageCircle, "text-bad-ink"],
};

// What needs someone, worst first, each with the next thing to do about it. A
// brief list leaves marking them as handled to the alerts page.
export function AlertList({ alerts, brief }: { alerts: Alert[]; brief?: boolean }) {
  return (
    <ul className="list">
      {alerts.map(({ id, kind, title, about, when, call, href }, i) => {
        const [Icon, colour] = kinds[kind];
        return (
          <li key={id} className="flex items-start gap-3">
            <Icon aria-hidden className={cx("size-6 shrink-0", colour)} />
            <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3">
              <div className="flex-[1_1_260px]">
                <h3 className="text-[1.0625rem]">{title}</h3>
                <p>{about}</p>
                <p className="text-mute">{when}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {call && (
                  <a
                    className={cx("btn", i === 0 && "btn-primary")}
                    href={`tel:${call.phone.replaceAll(" ", "")}`}
                  >
                    <Phone aria-hidden />
                    Call {call.name}
                  </a>
                )}
                <ButtonLink href={href}>Open load</ButtonLink>
                {!brief && <Button look="quiet">Mark as handled</Button>}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
