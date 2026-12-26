import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";

import { TrackPage } from "@/components/public/track-form";
import { PATH_HEADER } from "@/lib/i18n/language";

// The number as it was typed, to be corrected.
function typed(path: string): string {
  try {
    return decodeURIComponent(path.slice(path.lastIndexOf("/") + 1));
  } catch {
    return "";
  }
}

export default async function NotFound() {
  const [from, t] = await Promise.all([headers(), getTranslations("form")]);
  return <TrackPage number={typed(from.get(PATH_HEADER) ?? "")} error={t("unknown")} />;
}
