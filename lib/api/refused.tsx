import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { TooMany } from "@/components/shell/too-many";
import { ApiError, type Refusal } from "./answer";

// The page a refusal becomes (docs/architecture.md, section 4). Next.js draws a
// not-found or a failed page only in the browser, so a page that must work
// without JavaScript gives its own for what is missing.
export function refused(refusal: Refusal, missing?: ReactNode) {
  if (refusal.status === 404) return missing ?? notFound();
  if (refusal.status === 429) return <TooMany retryAfter={refusal.retryAfter} />;
  throw new ApiError(refusal);
}
