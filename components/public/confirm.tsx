import { Check } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { PublicShell } from "@/components/shell/public-shell";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";
import { dayAndTime } from "@/lib/format/time";

export interface Delivery {
  company: string;
  cargo: string;
  deliveredAt: string;
  receivedBy: string;
  signature?: ReactNode;
  photos: ReactNode[];
  trackingHref: string;
}

// The receiver's answer: one tap when all is well, and a place to say what
// isn't. Both work without JavaScript.
export async function Confirm({
  delivery: d,
  action,
  now,
}: {
  delivery: Delivery;
  action?: (form: FormData) => Promise<void>;
  now: Date;
}) {
  const [t, language] = await Promise.all([getTranslations("confirm"), getLocale()]);
  return (
    <PublicShell company={d.company}>
      <h1 className="mt-2">{t("title")}</h1>
      <p className="text-lg">
        {d.cargo}.{" "}
        {t("deliveredAt", {
          when: dayAndTime(new Date(d.deliveredAt), now, { language }),
        })}
      </p>
      <form action={action} className="contents">
        <Button type="submit" name="ok" value="yes" look="primary" large>
          <Check aria-hidden />
          {t("yes")}
        </Button>
      </form>
      <details className="group">
        <summary className="btn btn-large list-none">{t("problem")}</summary>
        <form action={action} className="panel mt-4 flex flex-col gap-4">
          <TextArea
            name="feedback"
            label={t("whatsWrong")}
            placeholder={t("placeholder")}
            required
          />
          <Button type="submit" name="ok" value="no" look="primary">
            {t("report")}
          </Button>
        </form>
      </details>
      <section className="panel">
        <p className="text-mute">{t("receivedBy")}</p>
        <p className="text-[1.1875rem] font-semibold">{d.receivedBy}</p>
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
      <p className="text-center">
        <Link href={d.trackingHref} prefetch={false} className="font-semibold">
          {t("full")}
        </Link>
      </p>
    </PublicShell>
  );
}
