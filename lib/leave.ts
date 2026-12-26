import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

// Whether this request is a form sent by JavaScript. An action that sets a
// cookie has the page around its form drawn again, with the answer: by then a
// link or a code has been used up, and someone is signed in, so the page would
// say that it has expired, or go somewhere, before the browser leaves for where
// the action said. Such a page gives <Keep /> instead, which keeps the form.
export const answering = async () => (await headers()).has("next-action");

// Sends someone, from a server action, to a page that may still be the Go app's
// (docs/migration.md, section 1). A redirect is followed inside this app, which
// would look for the page here; so the browser is told to go there itself
// (components/ui/form.tsx). Without JavaScript the browser follows the redirect.
export async function leave(to: string): Promise<{ go: string }> {
  if (!(await answering())) redirect(to);
  return { go: to };
}
