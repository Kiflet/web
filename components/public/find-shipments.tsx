import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { PublicShell } from "@/components/shell/public-shell";
import { PhoneForm, type PhoneStep } from "./phone-form";

// Finding one's loads by the phone the company has for them.
export async function FindShipments({
  action,
  expired,
}: {
  action: (before: PhoneStep, form: FormData) => Promise<PhoneStep>;
  // The time to look at them after a code has run out.
  expired?: boolean;
}) {
  const t = await getTranslations("phone");
  return (
    <PublicShell>
      <h1 className="mt-2">{t("title")}</h1>
      <PhoneForm
        action={action}
        start={expired ? { problem: t("expired") } : undefined}
        words={{
          help: t("help"),
          number: t("number"),
          send: t("send"),
          sent: t.raw("sent"),
          code: t("code"),
          show: t("show"),
          other: t("other"),
        }}
      />
      <p className="text-center">
        <Link href="/track" prefetch={false} className="font-semibold">
          {t("haveNumber")}
        </Link>
      </p>
    </PublicShell>
  );
}
