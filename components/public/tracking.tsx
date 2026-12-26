import { Phone } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { StatusSign } from "@/components/road/sign";
import { Steps, type Step } from "@/components/road/road";
import { PublicShell } from "@/components/shell/public-shell";
import { Facts, Panel } from "@/components/ui/panel";
import type { Coded } from "@/components/ui/status";
import { capitalised, dayAndTime } from "@/lib/format/time";
import { JourneySketch, type Journey } from "./journey";
import { getAgo } from "./ago";
import { TrackForm } from "./track-form";

export interface TrackedShipment {
  number: string;
  company: { name: string; phone?: string };
  from: string;
  to: string;
  status: Coded;
  // It is past its time, or the driver has said it will be.
  late?: boolean;
  // Why, in a few words.
  reason?: string;
  expected?: string;
  delivered?: string;
  // The receiver has said it arrived.
  confirmed?: boolean;
  // The receiver will be texted a link to say so.
  confirmByText?: boolean;
  kilometresLeft?: number;
  seen?: { place: string; at: string };
  journey?: Journey;
  steps: (Coded & Pick<Step, "state"> & { at?: string })[];
  updates: { at: string; label: string; detail?: string }[];
}

// Where a customer's load is: the answer first, then how to ask about it, then
// the road so far. The map is asked for, because it costs data; it opens
// without JavaScript.
export async function Tracking({
  shipment: s,
  now,
}: {
  shipment: TrackedShipment;
  now: Date;
}) {
  const [t, common, language, ago] = await Promise.all([
    getTranslations("track"),
    getTranslations("common"),
    getLocale(),
    getAgo(now),
  ]);
  const when = (iso: string) => dayAndTime(new Date(iso), now, { language });
  const at = s.steps.find(({ state }) => state === "now")?.code;
  const moving = at === "on_the_way";

  // The words of a step or a status this version doesn't know are its own.
  const title =
    s.status.code === "cancelled"
      ? t("cancelled")
      : at === "booked" || at === "preparing"
        ? t("booked", { from: s.from, town: s.to })
        : moving
          ? t(s.late ? "delayed" : "onTheWay", { town: s.to })
          : at === "arrived"
            ? t("arrived", { town: s.to })
            : at === "delivered"
              ? t("delivered", { town: s.to })
              : s.status.label;

  const about = [
    s.confirmed && t("confirmed"),
    s.reason,
    moving && !s.late && s.expected && t("onTime"),
    s.kilometresLeft !== undefined && t("distanceLeft", { km: s.kilometresLeft }),
  ].filter(Boolean);

  const steps = s.steps.map(({ code, label, state, at }): Step => {
    return {
      title: label,
      about: at
        ? capitalised(when(at))
        : code === "arrived" && s.expected
          ? capitalised(t("expected", { when: when(s.expected) }))
          : code === "delivered" && s.confirmByText
            ? t("whenArrives")
            : undefined,
      state,
    };
  });

  return (
    <PublicShell company={s.company.name}>
      <StatusSign
        title={title}
        late={s.late}
        when={
          s.delivered
            ? t("deliveredAt", { when: when(s.delivered) })
            : s.expected && t("expected", { when: when(s.expected) })
        }
      >
        {about.length > 0 && <p>{about.join(". ")}</p>}
      </StatusSign>
      {s.company.phone && (
        <a className="btn btn-large" href={`tel:${s.company.phone.replaceAll(" ", "")}`}>
          <Phone aria-hidden />
          {common("call", { name: s.company.name })}
        </a>
      )}
      {steps.length > 0 && s.status.code !== "cancelled" && (
        <section className="panel">
          {s.seen && (
            <p className="mb-4">
              {t("lastSeen", { place: s.seen.place, ago: ago(s.seen.at) })}
            </p>
          )}
          <Steps steps={steps} going={s.late ? "late" : "ok"} />
        </section>
      )}
      {s.journey && (
        <details className="panel panel-flush">
          <summary className="px-5.5 py-4 font-semibold">{t("showMap")}</summary>
          <JourneySketch journey={s.journey} going={s.late ? "late" : "ok"} />
          <p className="px-5.5 py-3 text-mute">{t("mapRough")}</p>
        </details>
      )}
      <details className="panel panel-flush">
        <summary className="px-5.5 py-4 font-semibold">{t("updates")}</summary>
        <ol className="list">
          {s.updates.toReversed().map(({ at, label, detail }, i) => (
            <li key={i}>
              <div>
                <p className="font-semibold">{label}</p>
                {detail && <p>{detail}</p>}
                <p className="text-mute">
                  <time dateTime={at}>{capitalised(when(at))}</time>
                </p>
              </div>
            </li>
          ))}
        </ol>
      </details>
      <Panel title={t("shipment")}>
        <Facts
          facts={[
            [t("number"), s.number],
            [t("from"), s.from],
            [t("to"), s.to],
            [t("carrier"), s.company.name],
          ]}
        />
      </Panel>
      <Panel title={t("another")}>
        <TrackForm />
      </Panel>
    </PublicShell>
  );
}
