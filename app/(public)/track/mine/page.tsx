import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { MyShipments } from "@/components/public/my-shipments";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("mine"))("title"), robots: { index: false } };
}

export default async function Page() {
  const { data, refusal } = await answer(
    api().GET("/track/mine", { params: { query: { lang: await getLocale() } } }),
  );
  if (refusal?.status === 401) redirect("/track/phone?expired");
  if (refusal) return refused(refusal);
  return (
    <MyShipments
      phone={data.phone}
      now={new Date()}
      shipments={data.shipments.map((s) => ({
        number: s.tracking_number,
        company: s.carrier,
        from: s.origin,
        to: s.destination,
        status: s.status,
        booked: s.booked_at,
        expected: s.expected_at ?? undefined,
        delivered: s.delivered_at ?? undefined,
      }))}
    />
  );
}
