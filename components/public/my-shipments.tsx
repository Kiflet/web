import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { PublicShell } from "@/components/shell/public-shell";
import { Panel } from "@/components/ui/panel";
import { Status, type Coded } from "@/components/ui/status";
import { dayAndTime } from "@/lib/format/time";

export interface MyShipment {
  number: string;
  company: string;
  from: string;
  to: string;
  status: Coded;
  booked: string;
  expected?: string;
  delivered?: string;
}

// The loads of a phone whose owner has shown they hold it.
export async function MyShipments({
  phone,
  shipments,
  now,
}: {
  // Most of its digits hidden.
  phone: string;
  shipments: MyShipment[];
  now: Date;
}) {
  const [t, track, language] = await Promise.all([
    getTranslations("mine"),
    getTranslations("track"),
    getLocale(),
  ]);
  const when = (iso: string) => dayAndTime(new Date(iso), now, { language });
  return (
    <PublicShell>
      <div className="mt-2">
        <h1>{t("title")}</h1>
        <p className="mt-2 text-lg">{t("sentTo", { phone })}</p>
      </div>
      {shipments.length === 0 ? (
        <Panel>
          <p>{t("none")}</p>
        </Panel>
      ) : (
        <Panel flush>
          <ul className="list">
            {shipments.map((s) => (
              <li key={s.number} className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/track/${s.number}`}
                    prefetch={false}
                    className="font-semibold"
                  >
                    {s.from} – {s.to}
                  </Link>
                  <p>
                    {s.delivered
                      ? track("deliveredAt", { when: when(s.delivered) })
                      : s.expected
                        ? track("expected", { when: when(s.expected) })
                        : t("booked", { when: when(s.booked) })}
                  </p>
                  <p className="text-sm text-mute">
                    {s.company} · {s.number}
                  </p>
                </div>
                <Status {...s.status} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <p className="text-center">
        <Link href="/track" prefetch={false} className="font-semibold">
          {track("another")}
        </Link>
      </p>
    </PublicShell>
  );
}
