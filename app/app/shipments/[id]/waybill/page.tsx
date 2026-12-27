import type { Metadata } from "next";
import { cache } from "react";

import { Waybill } from "@/components/shipments/waybill";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { part } from "@/lib/path";

// Asked for once by the page and its title.
const waybillOf = cache((ref: string) =>
  answer(api().GET("/shipments/{ref}/waybill", { params: { path: { ref } } })),
);

type Props = PageProps<"/app/shipments/[id]/waybill">;

// A browser names the PDF after it.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { data } = await waybillOf(part((await params).id));
  return { title: `Waybill ${data?.shipment.tracking_number ?? ""}`.trim() };
}

export default async function Page({ params }: Props) {
  const ref = part((await params).id);
  const [waybill, me] = await Promise.all([waybillOf(ref), getMe()]);
  if (waybill.refusal) return refused(waybill.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <Waybill
      waybill={waybill.data}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/app"
    />
  );
}
