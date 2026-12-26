import type { Schema } from "@kiflet/api";

import type { TrackedShipment } from "@/components/public/tracking";

// What the driver or the office says when a load will be late.
const DELAYS = ["delayed", "issue"];

// A load as the page shows it.
export function toTracked(load: Schema<"TrackedShipment">): TrackedShipment {
  const { origin, destination, last_seen: seen, status } = load;
  const delayed = DELAYS.includes(status.code);
  const at = ({ lat, lng }: { lat: number | null; lng: number | null }) =>
    lat === null || lng === null ? undefined : ([lat, lng] as const);
  const [from, to] = [at(origin), at(destination)];
  return {
    number: load.tracking_number,
    company: { name: load.carrier.name, phone: load.carrier.phone || undefined },
    from: origin.town,
    to: destination.town,
    status,
    late: load.late || delayed,
    reason: (delayed && load.updates.at(-1)?.detail) || undefined,
    expected: load.expected_at ?? undefined,
    delivered: load.delivered_at ?? undefined,
    confirmed: load.confirmed,
    confirmByText: load.confirm_by_text,
    kilometresLeft: load.km_left ?? undefined,
    seen: seen ? { place: seen.place, at: seen.at } : undefined,
    journey:
      seen && from && to
        ? {
            from: { town: origin.town, at: from },
            to: { town: destination.town, at: to },
            truck: [seen.lat, seen.lng],
          }
        : undefined,
    steps: load.steps.map(({ at, ...step }) => ({ ...step, at: at ?? undefined })),
    updates: load.updates.map(({ at, event, detail }) => ({
      at,
      label: event.label,
      detail: detail || undefined,
    })),
  };
}
