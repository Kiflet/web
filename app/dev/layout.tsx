import { notFound } from "next/navigation";
import type { ReactNode } from "react";

// Every part and page with sample data, to look at and to test. Shown by
// `pnpm dev`, and by a build only when DEV_PAGES is set, which production
// never does.
export default function DevLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== "development" && process.env.DEV_PAGES !== "1") notFound();
  return children;
}
