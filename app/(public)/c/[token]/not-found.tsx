import { getTranslations } from "next-intl/server";

import { DeadEnd } from "@/components/shell/dead-end";
import { ButtonLink } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations();
  return (
    <DeadEnd
      title={t("error.linkGone")}
      actions={
        <ButtonLink look="primary" href="/track">
          {t("form.title")}
        </ButtonLink>
      }
    >
      <p>{t("error.linkGoneDetail")}</p>
    </DeadEnd>
  );
}
