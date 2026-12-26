import { getTranslations } from "next-intl/server";

import { since } from "@/lib/format/time";

const keys = {
  now: "agoNow",
  minutes: "agoMinutes",
  hours: "agoHours",
  days: "agoDays",
} as const;

// How long ago something was, in the customer's language.
export async function getAgo(now: Date) {
  const t = await getTranslations("track");
  return (iso: string) => {
    const { unit, count } = since(new Date(iso), now);
    return t(keys[unit], { count });
  };
}
