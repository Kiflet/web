"use server";

import type { Resent } from "@/components/shell/notices";
import { answer } from "@/lib/api/answer";
import { api } from "@/lib/api/server";

export async function resendEmailLink(): Promise<Resent> {
  const { refusal } = await answer(api().POST("/me/verify-email"));
  return refusal
    ? { problem: refusal.message || "It couldn’t be sent. Please try again." }
    : { sent: true };
}
