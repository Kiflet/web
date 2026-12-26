"use client";

import { createContext, use, type ReactNode } from "react";

import type { Language } from "./language";

// The page's language, for the client components that must choose words
// themselves. next-intl's own provider would add 10 KB to every page.
const ReaderLanguage = createContext<Language>("en");

export function ReaderLanguageProvider({
  language,
  children,
}: {
  language: Language;
  children: ReactNode;
}) {
  return <ReaderLanguage value={language}>{children}</ReaderLanguage>;
}

export const useReaderLanguage = () => use(ReaderLanguage);
