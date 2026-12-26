import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";

import { NoAccess } from "@/components/shell/no-access";
import { TooMany } from "@/components/shell/too-many";
import { PATH_HEADER } from "@/lib/i18n/language";
import { ApiError, type Refusal } from "./answer";
import { signInAgain } from "./gate";
import { getMe } from "./me";

// The page a refusal becomes (docs/architecture.md, section 4). Next.js draws a
// not-found or a failed page only in the browser, so a page that must work
// without JavaScript gives its own for what is missing.
export async function refused(refusal: Refusal, missing?: ReactNode) {
  const to = signInAgain(refusal, (await headers()).get(PATH_HEADER) ?? "/app");
  if (to) redirect(to);
  if (refusal.status === 403) {
    // The operator works for no company, whose page this is.
    if ((await getMe()).data?.company === null) redirect("/app/platform");
    return <NoAccess />;
  }
  if (refusal.status === 404) return missing ?? notFound();
  if (refusal.status === 429) return <TooMany retryAfter={refusal.retryAfter} />;
  throw new ApiError(refusal);
}
