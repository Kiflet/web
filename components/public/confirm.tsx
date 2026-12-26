import { Check, CircleCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { PublicShell } from "@/components/shell/public-shell";
import { Button } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import type { Coded } from "@/components/ui/status";
import { dayAndTime } from "@/lib/format/time";
import { getAgo } from "./ago";
import { ReportForm, type Report } from "./report-form";

export interface Delivery {
  company: string;
  number: string;
  from: string;
  to: string;
  cargo?: string;
  status: Coded;
  // When it was delivered; not yet, without one.
  deliveredAt?: string;
  receivedBy?: string;
  signature?: ReactNode;
  photos: ReactNode[];
  // The receiver's answer so far.
  confirmedAt?: string;
  problem?: string;
  // The answers the API takes now.
  canConfirm: boolean;
  canReport: boolean;
  trackingHref: string;
}

// The receiver's answer: one tap when all is well, and a place to say what
// isn't. Both work without JavaScript.
export async function Confirm({
  delivery: d,
  confirm,
  report,
  now,
}: {
  delivery: Delivery;
  confirm?: () => Promise<void>;
  report?: (before: Report, form: FormData) => Promise<Report>;
  now: Date;
}) {
  const [t, language, ago] = await Promise.all([
    getTranslations("confirm"),
    getLocale(),
    getAgo(now),
  ]);
  return (
    <PublicShell company={d.company}>
      <div className="mt-2">
        <h1>{t("title")}</h1>
        <p className="mt-2 text-lg">
          {d.cargo && <>{d.cargo}. </>}
          {d.deliveredAt
            ? t("deliveredAt", {
                when: dayAndTime(new Date(d.deliveredAt), now, { language }),
              })
            : t("status", { status: d.status.label })}
        </p>
        <p className="text-mute">
          {d.from} – {d.to} · {d.number}
        </p>
      </div>
      {d.problem ? (
        <Note icon={TriangleAlert} tone="late">
          <p>{t("problemReported", { company: d.company })}</p>
          <p className="mt-1 text-mute">“{d.problem}”</p>
        </Note>
      ) : (
        d.confirmedAt && (
          <Note icon={CircleCheck} tone="good">
            {t("confirmed", { ago: ago(d.confirmedAt) })}
          </Note>
        )
      )}
      {d.canConfirm && (
        <form action={confirm} className="contents">
          <Button type="submit" look={d.problem ? undefined : "primary"} large>
            <Check aria-hidden />
            {t("yes")}
          </Button>
        </form>
      )}
      {d.canReport && (
        <ReportForm
          action={report}
          words={{
            open: t(d.problem ? "problemAgain" : "problem"),
            label: t("whatsWrong"),
            placeholder: t("placeholder"),
            send: t("report"),
          }}
        />
      )}
      {(d.receivedBy || d.signature || d.photos.length > 0) && (
        <section className="panel">
          {d.receivedBy && (
            <>
              <p className="text-mute">{t("receivedBy")}</p>
              <p className="text-[1.1875rem] font-semibold">{d.receivedBy}</p>
            </>
          )}
          {d.signature && (
            <figure className="mt-3">
              <figcaption className="text-mute">{t("signature")}</figcaption>
              {d.signature}
            </figure>
          )}
          {d.photos.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              {d.photos.map((photo, i) => (
                <figure key={i}>
                  {photo}
                  <figcaption className="mt-1.5 text-sm text-mute">
                    {t("photo", { number: i + 1 })}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>
      )}
      <p className="text-center">
        <Link href={d.trackingHref} prefetch={false} className="font-semibold">
          {t("full")}
        </Link>
      </p>
    </PublicShell>
  );
}
