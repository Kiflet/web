import type { Schema } from "@kiflet/api";

import { fromLocal, localTime } from "./format/local";

// The booking form's fields, by the names the API gives them when it refuses one.
const FIELDS = [
  "customer_name",
  "customer_phone",
  "has_receiver",
  "consignee_name",
  "consignee_phone",
  "origin_city",
  "origin_address",
  "origin_lat",
  "origin_lng",
  "destination_city",
  "destination_address",
  "destination_lat",
  "destination_lng",
  "planned_pickup",
  "estimated_delivery",
  "cargo_description",
  "cargo_weight",
  "cargo_pieces",
  "cargo_value",
  "special_instructions",
  "priority",
  "driver_id",
  "vehicle_id",
] as const;

export type BookingField = (typeof FIELDS)[number];
export type BookingValues = Partial<Record<BookingField, string>>;
type Town = Schema<"TownOption">;

export const bookingFields = (form: FormData): BookingValues =>
  Object.fromEntries(
    FIELDS.map((name) => [name, form.get(name)]).filter(
      ([, value]) => typeof value === "string",
    ),
  );

// "152 bales" is 152 of them. The API says what is wrong with one that has no number.
export function pieces(written = ""): { pieces: number; unit: string } {
  const [, number = "", unit = ""] = /^([\d,]*)\s*(.*)$/.exec(written.trim()) ?? [];
  return { pieces: Number(number.replaceAll(",", "")), unit };
}

const place = (city = "", address = "", lat = "", lng = "") => ({
  city: city.trim(),
  address: address.trim(),
  lat: lat ? Number(lat) : null,
  lng: lng ? Number(lng) : null,
});

// What the form asks the API to record. Its times are on the company's clock.
export function bookingBody(
  values: BookingValues,
  timeZone: string,
): Schema<"ShipmentChange"> {
  const at = (local?: string) =>
    local ? fromLocal(local, timeZone).toISOString() : null;
  const v = values;
  return {
    priority: v.priority as Schema<"Priority">,
    customer: { name: v.customer_name ?? "", phone: v.customer_phone ?? "" },
    receiver: v.has_receiver
      ? { name: v.consignee_name ?? "", phone: v.consignee_phone ?? "" }
      : null,
    origin: place(v.origin_city, v.origin_address, v.origin_lat, v.origin_lng),
    destination: place(
      v.destination_city,
      v.destination_address,
      v.destination_lat,
      v.destination_lng,
    ),
    planned_pickup: at(v.planned_pickup),
    estimated_delivery: at(v.estimated_delivery),
    cargo: {
      description: v.cargo_description ?? "",
      weight_kg: Number(v.cargo_weight ?? 0),
      value_santim: Math.round(Number(v.cargo_value ?? 0) * 100),
      ...pieces(v.cargo_pieces),
    },
    instructions: v.special_instructions ?? "",
  };
}

// A shipment as the form has it.
export function bookingValues(
  {
    shipment,
    origin_pinned,
    destination_pinned,
    due_by_office,
  }: Pick<
    Schema<"ShipmentOverview">,
    "shipment" | "origin_pinned" | "destination_pinned" | "due_by_office"
  >,
  timeZone: string,
): Required<Omit<BookingValues, "driver_id" | "vehicle_id">> {
  const { origin, destination, customer, receiver, cargo, planned_pickup } = shipment;
  const pin = (pinned: boolean, at?: number | null) => (pinned ? `${at ?? ""}` : "");
  const { description = "", weight_kg = 0, value_santim = 0, unit = "" } = cargo;
  return {
    customer_name: customer.name,
    customer_phone: customer.phone,
    has_receiver: receiver ? "on" : "",
    consignee_name: receiver?.name ?? "",
    consignee_phone: receiver?.phone ?? "",
    origin_city: origin.city,
    origin_address: origin.address,
    origin_lat: pin(origin_pinned, origin.lat),
    origin_lng: pin(origin_pinned, origin.lng),
    destination_city: destination.city,
    destination_address: destination.address,
    destination_lat: pin(destination_pinned, destination.lat),
    destination_lng: pin(destination_pinned, destination.lng),
    planned_pickup: planned_pickup ? localTime(planned_pickup, timeZone) : "",
    // Left empty, it is estimated.
    estimated_delivery:
      due_by_office && shipment.estimated_delivery
        ? localTime(shipment.estimated_delivery, timeZone)
        : "",
    cargo_description: description,
    cargo_weight: weight_kg ? `${weight_kg}` : "",
    cargo_pieces: cargo.pieces ? `${cargo.pieces} ${unit}`.trim() : "",
    cargo_value: value_santim ? `${value_santim / 100}` : "",
    special_instructions: shipment.instructions ?? "",
    priority: shipment.priority.code,
  };
}

// The same load again, for another day.
export const again = (values: BookingValues): BookingValues => ({
  ...values,
  planned_pickup: "",
  estimated_delivery: "",
});

// A town by any of its names.
export function townNamed(towns: Town[], written = ""): Town | undefined {
  const name = written.trim().toLocaleLowerCase();
  if (!name) return;
  return towns.find((town) =>
    [town.name, ...town.other_names].some((one) => one.toLocaleLowerCase() === name),
  );
}

export interface Route {
  from: string;
  to: string;
  // When it leaves, unless that is now.
  pickup?: string;
}

// What the API can estimate, once the form names two towns it knows.
export function routeOf(
  values: BookingValues,
  towns: Town[],
  timeZone: string,
): Route | undefined {
  const from = townNamed(towns, values.origin_city);
  const to = townNamed(towns, values.destination_city);
  if (!from || !to || from === to) return;
  const { planned_pickup: at } = values;
  return {
    from: from.name,
    to: to.name,
    pickup: at ? fromLocal(at, timeZone).toISOString() : undefined,
  };
}

// "9 h", "1 day 4 h".
export function roadTime(hours: number): string {
  const whole = Math.max(1, Math.round(hours));
  if (whole < 24) return `${whole} h`;
  const days = Math.floor(whole / 24);
  const rest = whole % 24;
  return `${days} ${days === 1 ? "day" : "days"}${rest ? ` ${rest} h` : ""}`;
}
