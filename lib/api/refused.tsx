import { notFound } from "next/navigation";

import { TooMany } from "@/components/shell/too-many";
import { ApiError, type Refusal } from "./answer";

// The page a refusal becomes (docs/architecture.md, section 4).
export function refused(refusal: Refusal) {
  if (refusal.status === 404) notFound();
  if (refusal.status === 429) return <TooMany retryAfter={refusal.retryAfter} />;
  throw new ApiError(refusal);
}
