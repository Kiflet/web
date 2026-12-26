import type { Schema } from "@kiflet/api";

import type { Delivery } from "@/components/public/confirm";

// A delivery as the page shows it. Its pictures come from the API itself, on
// this app's address.
export function toDelivery(token: string, d: Schema<"DeliveryConfirmation">): Delivery {
  const picture = (n: number, className: string) => (
    // The caption beside it says what it is.
    // eslint-disable-next-line @next/next/no-img-element -- already sized by the API
    <img
      key={n}
      src={`/api/v1/confirm/${token}/media/${n}`}
      alt=""
      loading="lazy"
      className={className}
    />
  );
  const signature = d.media.find(({ kind }) => kind === "signature");
  return {
    company: d.carrier.name,
    number: d.tracking_number,
    from: d.origin,
    to: d.destination,
    cargo: d.cargo || undefined,
    status: d.status,
    deliveredAt: d.delivered_at ?? undefined,
    receivedBy: d.received_by || undefined,
    signature:
      signature && picture(signature.n, "mt-1 max-w-75 rounded-control bg-white"),
    photos: d.media
      .filter(({ kind }) => kind === "photo")
      .map(({ n }) => picture(n, "aspect-4/3 w-full rounded-control object-cover")),
    confirmedAt: d.confirmed_at ?? undefined,
    problem: d.problem || undefined,
    canConfirm: d.actions.includes("confirm"),
    canReport: d.actions.includes("report_problem"),
    trackingHref: `/track/${d.tracking_number}`,
  };
}
