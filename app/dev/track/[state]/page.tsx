import { notFound } from "next/navigation";

import { FindShipments } from "@/components/public/find-shipments";
import { MyShipments } from "@/components/public/my-shipments";
import type { PhoneStep } from "@/components/public/phone-form";
import { Tracking } from "@/components/public/tracking";
import { TooMany } from "@/components/shell/too-many";
import { mine, now, tracked } from "../../samples";

// Always answers that a code was sent.
async function sent(_: PhoneStep, form: FormData): Promise<PhoneStep> {
  "use server";
  return { sentTo: String(form.get("phone")) };
}

export default async function Page({ params }: PageProps<"/dev/track/[state]">) {
  const { state } = await params;
  if (state === "phone") return <FindShipments action={sent} />;
  if (state === "mine")
    return <MyShipments phone="0911 ••• 001" shipments={mine} now={now} />;
  if (state === "too-many") return <TooMany retryAfter={60} />;
  const shipment = Object.hasOwn(tracked, state) ? tracked[state] : undefined;
  if (!shipment) notFound();
  return <Tracking shipment={shipment} now={now} />;
}
