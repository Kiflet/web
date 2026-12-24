import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Tracking } from "@/components/public/tracking";
import { now, Sketch, tracked } from "../../samples";

export default async function Page({ params }: PageProps<"/dev/track/[state]">) {
  const { state } = await params;
  const shipment = Object.hasOwn(tracked, state) ? tracked[state] : undefined;
  if (!shipment) notFound();
  const t = await getTranslations("track");
  const map = state === "on-the-way" && (
    <Sketch narrow label={t("mapLabel", { from: shipment.from, to: shipment.to })} />
  );
  return <Tracking shipment={shipment} map={map || undefined} now={now} />;
}
