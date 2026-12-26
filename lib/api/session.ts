import "server-only";

import type { Schema } from "@kiflet/api";
import { cookies } from "next/headers";

import { answer } from "./answer";
import { api } from "./server";

// The backend's cookie. It alone decides whether the session is still good.
const SESSION = "session";

export async function signedIn(): Promise<boolean> {
  if (!(await cookies()).has(SESSION)) return false;
  return (await answer(api().GET("/me"))).data !== undefined;
}

// The page someone who has just signed in starts on. These are the Go app's
// addresses until the pages have moved.
export function firstPage(who: Schema<"SignedIn">, next?: string): string {
  if (who.must_change_password) return "/app/account/password";
  if (who.invoice_id) return `/app/billing/invoices/${who.invoice_id}`;
  if (next && next !== "/app") return next;
  return who.role.code === "platform_admin" ? "/app/platform" : "/app";
}
