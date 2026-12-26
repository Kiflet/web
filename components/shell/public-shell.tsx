import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Segmented } from "@/components/ui/tabs";
import { Brand } from "./brand";

// The language of a customer's page. The links work without JavaScript; the
// proxy keeps the choice for a year.
export async function LanguageSwitch() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("common")]);
  return (
    <Segmented
      onBar
      reload
      label={t("language")}
      views={[
        { label: "English", href: "?lang=en", lang: "en", current: locale === "en" },
        { label: "አማርኛ", href: "?lang=am", lang: "am", current: locale === "am" },
      ]}
    />
  );
}

// A customer's page: the company's name when the page is about a shipment of
// theirs, Kiflet's otherwise.
export async function PublicShell({
  company,
  children,
}: {
  company?: string;
  children: ReactNode;
}) {
  const [t, language] = await Promise.all([getTranslations("common"), getLocale()]);
  return (
    // The page around it stays when a link leads from one load to another, whose
    // company may write to its customers in the other language.
    <div lang={language} className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col">
      <header className="flex items-center justify-between gap-3 bg-plate-deep px-4 py-3 text-white sm:rounded-b-[10px]">
        {company ? (
          <span className="font-head text-[1.375rem] leading-tight font-semibold">
            {company}
          </span>
        ) : (
          <Brand />
        )}
        <LanguageSwitch />
      </header>
      <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-7">{children}</main>
      {company && (
        <footer className="px-4 pb-7 text-center text-sm text-mute">
          {t("trackedWith", { product: "Kiflet" })}
        </footer>
      )}
    </div>
  );
}
