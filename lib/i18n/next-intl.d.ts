// No page imports "next-intl" itself, and TypeScript extends only what it has read.
import type {} from "next-intl";

import type en from "@/messages/en.json";
import type { Language } from "./language";

declare module "next-intl" {
  interface AppConfig {
    Locale: Language;
    Messages: typeof en;
  }
}
