import type { Metadata } from "next";

import { Landing } from "@/components/public/landing";
import { answer } from "@/lib/api/answer";
import { api } from "@/lib/api/server";
import { signedIn } from "@/lib/api/session";

export const metadata: Metadata = {
  title: { absolute: "Kiflet: follow every load, prove every delivery" },
};

export default async function Page() {
  // The page is worth reading without the prices, so it doesn't fail with them.
  const [prices, known] = await Promise.all([answer(api().GET("/plans")), signedIn()]);
  return <Landing prices={prices.data} signedIn={known} />;
}
