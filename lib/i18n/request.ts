import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import en from "@/messages/en.json";
import am from "@/messages/am.json";
import { chooseLanguage, LANGUAGE_COOKIE, LANGUAGE_HEADER } from "./language";

const messages = { en, am };

export default getRequestConfig(async ({ locale: given }) => {
  const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
  const locale = chooseLanguage({
    asked: given ?? requestHeaders.get(LANGUAGE_HEADER),
    cookie: requestCookies.get(LANGUAGE_COOKIE)?.value,
    accept: requestHeaders.get("accept-language"),
  });
  return { locale, messages: messages[locale], timeZone: "Africa/Addis_Ababa" };
});
