import { headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { companyLanguage } from "@/lib/api/customer";
import en from "@/messages/en.json";
import am from "@/messages/am.json";
import { chosenLanguage } from "./chosen";
import { fromAcceptLanguage, isLanguage, PATH_HEADER } from "./language";

const messages = { en, am };

// What was asked for or chosen before, then the language of the company the
// page is about, then the browser's, then English.
export default getRequestConfig(async ({ locale: given }) => {
  const from = await headers();
  const locale =
    (isLanguage(given) ? given : undefined) ??
    (await chosenLanguage()) ??
    (await companyLanguage(from.get(PATH_HEADER) ?? "")) ??
    fromAcceptLanguage(from.get("accept-language")) ??
    "en";
  return { locale, messages: messages[locale], timeZone: "Africa/Addis_Ababa" };
});
