import { getTranslations } from "next-intl/server";

import { DeadEnd } from "@/components/shell/dead-end";
import { ButtonLink } from "@/components/ui/button";

// A link to confirm a delivery that has expired, or never was one.
export async function LinkGone() {
  const t = await getTranslations();
  return (
    <DeadEnd
      title={t("error.linkGone")}
      actions={
        <ButtonLink look="primary" href="/track" prefetch={false}>
          {t("form.title")}
        </ButtonLink>
      }
    >
      <p>{t("error.linkGoneDetail")}</p>
    </DeadEnd>
  );
}
