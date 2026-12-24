import { getTranslations } from "next-intl/server";

import { PublicShell } from "@/components/shell/public-shell";
import { ButtonLink } from "@/components/ui/button";

// Until the landing page moves here (docs/migration.md, wave 9). Both links are
// the Go app's pages.
export default async function Start() {
  const t = await getTranslations("start");
  return (
    <PublicShell>
      <h1 className="mt-6">Kiflet</h1>
      <ButtonLink look="primary" large href="/track" prefetch={false}>
        {t("track")}
      </ButtonLink>
      <ButtonLink large href="/login" prefetch={false}>
        {t("signIn")}
      </ButtonLink>
    </PublicShell>
  );
}
