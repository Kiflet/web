import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { TrackPage } from "@/components/public/track-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("form"))("title") };
}

// Asks for a tracking number, and goes to its load once it has one (?n=).
export default async function Page({ searchParams }: PageProps<"/track">) {
  const { n } = await searchParams;
  if (n === undefined) return <TrackPage />;
  const number = [n].flat().join("").replaceAll(/\s/g, "").toUpperCase();
  if (number) redirect(`/track/${encodeURIComponent(number)}`);
  return <TrackPage error={(await getTranslations("form"))("required")} />;
}
