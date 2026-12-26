import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { Tracking } from "@/components/public/tracking";
import { getLoad } from "@/lib/api/customer";
import { refused } from "@/lib/api/refused";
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
  const { data, refusal } = await getLoad((await params).number);
  if (refusal) return refused(refusal);
  return <Tracking shipment={toTracked(data)} now={new Date()} />;
}
