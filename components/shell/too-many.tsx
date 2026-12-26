import { getTranslations } from "next-intl/server";

import { DeadEnd } from "./dead-end";

// Too many requests from one address: how long to wait, from the API's
// Retry-After in seconds.
export async function TooMany({ retryAfter = 60 }: { retryAfter?: number }) {
  const t = await getTranslations("error");
  return (
    <DeadEnd stopped title={t("slowDown")}>
      <p>{t("slowDownDetail", { minutes: Math.ceil(retryAfter / 60) })}</p>
    </DeadEnd>
  );
}
