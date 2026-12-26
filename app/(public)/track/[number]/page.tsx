import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { TrackPage } from "@/components/public/track-form";
import { Tracking } from "@/components/public/tracking";
import { getLoad } from "@/lib/api/customer";
import { refused } from "@/lib/api/refused";
import { part } from "@/lib/path";
import { toTracked } from "./view";

export async function generateMetadata({
  params,
}: PageProps<"/track/[number]">): Promise<Metadata> {
  const { data } = await getLoad((await params).number);
  return {
    title: data
      ? `${data.tracking_number} · ${data.carrier.name}`
      : (await getTranslations("form"))("title"),
    robots: { index: false },
  };
}

export default async function Page({ params }: PageProps<"/track/[number]">) {
  const { number } = await params;
  const { data, refusal } = await getLoad(number);
  if (refusal) {
    const t = await getTranslations("form");
    // The number as it was typed, to be corrected.
    return refused(refusal, <TrackPage number={part(number)} error={t("unknown")} />);
  }
  return <Tracking shipment={toTracked(data)} now={new Date()} />;
}
