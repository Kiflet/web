"use server";

import type { FormState } from "@/lib/form";

// What every form does on a page with sample data.
export async function refuse(): Promise<FormState> {
  return { problem: "This page shows sample data: nothing is sent." };
}
