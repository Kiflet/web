import { Phone } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { StatusSign } from "@/components/road/sign";
import { Steps, type Step } from "@/components/road/road";
import { PublicShell } from "@/components/shell/public-shell";
import { ButtonLink } from "@/components/ui/button";
import { Facts } from "@/components/ui/panel";
import { capitalised, dayAndTime, since } from "@/lib/format/time";

export interface TrackedShipment {
  number: string;
  company: { name: string; phone: string };
  from: string;
  to: string;
  cargo: string;
  // The step the load is at.
  step: "booked" | "preparing" | "on_the_way" | "arrived" | "delivered";
  late?: boolean;
  expected?: string;
  kilometresLeft?: number;
  seen?: { place: string; at: string };
  // When each step happened.
  times: Partial<Record<TrackedShipment["step"], string>>;
  confirmHref?: string;
}

const order = ["booked", "preparing", "on_the_way", "arrived", "delivered"] as const;

const stepKeys = {
  booked: "stepBooked",
  preparing: "stepPreparing",
  on_the_way: "stepOnTheWay",
  arrived: "stepArrived",
  delivered: "stepDelivered",
} as const;

// Where a customer's load is: the answer first, then how to ask about it, then
// the road so far. The map is asked for, because it costs data; it opens
// without JavaScript.
export async function Tracking({
  shipment: s,
  map,
  now,
}: {
  shipment: TrackedShipment;
  map?: ReactNode;
  now: Date;
}) {
  const [t, common, language] = await Promise.all([
    getTranslations("track"),
    getTranslations("common"),
    getLocale(),
  ]);
  const when = (iso: string) => dayAndTime(new Date(iso), now, { language });
  const at = order.indexOf(s.step);
  const title = {
    booked: t("booked", { from: s.from, town: s.to }),
    preparing: t("booked", { from: s.from, town: s.to }),
    on_the_way: t(s.late ? "delayed" : "onTheWay", { town: s.to }),
    arrived: t("arrived", { town: s.to }),
    delivered: t("delivered", { town: s.to }),
  }[s.step];
  const delivered = s.times.delivered;

  const steps = order.map((step, i): Step => {
    const time = s.times[step];
    return {
      title: t(stepKeys[step]),
      about: time
        ? capitalised(when(time))
        : step === "arrived" && s.expected
          ? t("expected", { when: when(s.expected) })
          : step === "delivered"
            ? t("whenArrives")
            : undefined,
      state: i < at ? "done" : i === at ? "now" : "next",
    };
  });

  const ago = s.seen && since(new Date(s.seen.at), now);
  const agoWords =
    ago &&
    (ago.unit === "now"
      ? t("agoNow")
      : t(
          ({ minutes: "agoMinutes", hours: "agoHours", days: "agoDays" } as const)[
            ago.unit
          ],
          { count: ago.count },
        ));

  return (
    <PublicShell company={s.company.name}>
      <StatusSign
        title={title}
        late={s.late}
        when={
          delivered
            ? t("deliveredAt", { when: when(delivered) })
            : s.expected && t("expected", { when: when(s.expected) })
        }
      >
        {!delivered && !s.late && s.kilometresLeft !== undefined && (
          <p>
            {t("onTime")}. {t("distanceLeft", { km: s.kilometresLeft })}
          </p>
        )}
      </StatusSign>
      {s.confirmHref && (
        <ButtonLink look="primary" large href={s.confirmHref}>
          {t("confirm")}
        </ButtonLink>
      )}
      <a className="btn btn-large" href={`tel:${s.company.phone.replaceAll(" ", "")}`}>
        <Phone aria-hidden />
        {common("call", { name: s.company.name })}
      </a>
      <section className="panel">
        {s.seen && agoWords && !delivered && (
          <p className="mb-4">{t("lastSeen", { place: s.seen.place, ago: agoWords })}</p>
        )}
        <Steps steps={steps} going={s.late ? "late" : "ok"} />
      </section>
      {map && (
        <details className="panel panel-flush">
          <summary className="px-5.5 py-4 font-semibold">{t("showMap")}</summary>
          {map}
          <p className="px-5.5 py-3 text-mute">{t("mapRough")}</p>
        </details>
      )}
      <section className="panel">
        <h2 className="mb-3.5">{t("shipment")}</h2>
        <Facts
          facts={[
            [t("number"), s.number],
            [t("from"), s.from],
            [t("to"), s.to],
            [t("cargo"), s.cargo],
            [t("carrier"), s.company.name],
          ]}
        />
      </section>
      <p className="text-center">
        <Link href="/track" prefetch={false} className="font-semibold">
          {t("another")}
        </Link>
      </p>
    </PublicShell>
  );
}
