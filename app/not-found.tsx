import { getTranslations } from "next-intl/server";

import { DeadEnd } from "@/components/shell/dead-end";
import { ButtonLink } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations();
  return (
    <DeadEnd
      title={t("error.pageMissing")}
      actions={
        <>
          <ButtonLink look="primary" href="/">
            {t("error.home")}
          </ButtonLink>
          <ButtonLink href="/track">{t("start.track")}</ButtonLink>
        </>
      }
    >
      <p>{t("error.pageMissingDetail")}</p>
    </DeadEnd>
  );
}
