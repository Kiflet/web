import type { Schema } from "@kiflet/api";

import { cargo, NORMAL, now, status } from "./samples";

type Overview = Schema<"ShipmentOverview">;

const minutes = (n: number) => new Date(now.getTime() + n * 60_000).toISOString();
const hours = (n: number) => minutes(n * 60);
const pick = <T>(...these: T[]) => these;

const DJIBOUTI = {
  city: "Djibouti",
  address: "Doraleh, gate 4",
  lat: 11.589,
  lng: 43.09,
};
const ADDIS = {
  city: "Addis Ababa",
  address: "Kality industrial zone, gate 3",
  lat: 8.895,
  lng: 38.765,
};
const NEAR = 500;

const names = ["Booked", "Driver assigned", "On the way", "Arrived", "Delivered"];
const codes = ["pending", "assigned", "in_transit", "arrived", "delivered"];

// The stages of a trip that got so far, reached at these times.
const trip = (
  reached: string[],
  rest: Partial<Overview["trip"]> = {},
): Overview["trip"] => ({
  stages: names.map((label, i) => ({
    code: codes[i]!,
    label,
    at: reached[i] ?? null,
    done: i < reached.length,
    current: i === reached.length - 1 && i < names.length - 1,
  })),
  progress: null,
  total_km: 562,
  left_km: 562,
  last_seen: null,
  tolerance_m: NEAR,
  ...rest,
});

const abel: Overview["driver"] = {
  id: "3",
  name: "Abel Tadesse",
  phone: "0912555028",
  connection: { code: "live", label: "Online now" },
  last_sync_at: minutes(-1),
};

const reasons = pick(
  { code: "road_conditions", label: "Road conditions" },
  { code: "security_checkpoint", label: "Checkpoint" },
  { code: "mechanical_issue", label: "Mechanical problem" },
  { code: "other", label: "Other" },
);

const shipment: Schema<"Shipment"> = {
  id: "4F2K",
  tracking_number: "ET-20261223-4F2KQ8W3ZR",
  status: status("in_transit"),
  status_reason: null,
  priority: { code: "high", label: "High" },
  origin: DJIBOUTI,
  destination: ADDIS,
  customer: { name: "Merkato Cement Traders", phone: "0911555014" },
  receiver: { name: "Sheba Construction PLC", phone: "0911555077" },
  cargo: {
    ...cargo("Steel rebar, 12 mm", 18_000, 450, "bars"),
    value_santim: 190_000_000,
  },
  instructions: "Call the gate 30 minutes before.\nAsk for Dawit.",
  driver_id: "3",
  vehicle_id: "1",
  planned_pickup: hours(-33),
  estimated_delivery: hours(4),
  picked_up_at: hours(-32),
  delivered_at: null,
  tracking_url: "https://track.kiflet.example/track/ET-20261223-4F2KQ8W3ZR",
  actions: ["update", "assign", "cancel"],
  version: 4,
  created_at: hours(-50),
  updated_at: hours(-1),
};

const onTheWay: Overview = {
  shipment,
  origin_pinned: true,
  destination_pinned: true,
  due_by_office: true,
  late: false,
  on_time: null,
  booked_by: "Dawit Bekele",
  details_removed_at: null,
  confirmation: null,
  trip: trip([hours(-50), hours(-49), hours(-32)], {
    progress: 68,
    left_km: 181,
    last_seen: {
      lat: 8.99,
      lng: 40.17,
      at: minutes(-4),
      near: "Awash",
      near_km: 2,
      speed_kph: 62,
      battery: 64,
    },
  }),
  driver: abel,
  vehicle: {
    id: "1",
    plate: "3-A47210 AA",
    type: { code: "heavy_truck", label: "Heavy truck (over 15 t)" },
  },
  proof: null,
  to_review: [],
  actions: [
    "update",
    "assign",
    "cancel",
    "message",
    "note",
    "add_document",
    "add_charge",
  ],
  moves: [
    { status: "arrived", label: "Arrived", reasons: [], without_proof: false },
    { status: "delayed", label: "Delayed", reasons, without_proof: false },
    { status: "issue", label: "Report a problem", reasons, without_proof: false },
    {
      status: "delivered",
      label: "Confirm delivered",
      reasons: [],
      without_proof: true,
    },
  ],
  cancel_reasons: [
    { code: "returned_to_origin", label: "Returned to origin" },
    { code: "customer_request", label: "Customer request" },
    { code: "other", label: "Other" },
  ],
  quick_messages: [
    "Call the office as soon as you can.",
    "Open the driver app so we can see where you are.",
    "The road ahead is closed. Wait for instructions.",
  ],
  event_count: 6,
  document_count: 2,
  charges_santim: 6_450_000,
};

// Signed on a phone.
const SIGNATURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 110" width="300" height="110"><path d="M18 78C34 30 52 18 55 40s-26 58-10 44 28-50 42-38-10 40 6 34 22-32 34-26-4 28 10 24 14-22 26-20 2 20 14 18 20-26 30-24 0 18 12 16 26-14 56-22" fill="none" stroke="black" stroke-width="3" stroke-linecap="round"/></svg>',
)}`;
const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300"><rect width="400" height="300" fill="#c9d2cd"/><path d="M60 230V120h150v110zm150-70h60l40 40v30H210z" fill="#5f6f67"/></svg>',
)}`;

const proof: Schema<"DeliveryProof"> = {
  id: "1",
  state: "accepted",
  held_reason: null,
  received_by: "Girma Wolde",
  received_by_phone: "0911555077",
  recorded_at: hours(-2),
  synced_at: hours(-1.4),
  driver: "Abel Tadesse",
  notes: "Left at gate 3, all bars counted.",
  location_verified: true,
  distance_m: 120,
  location_reason: null,
  lat: 8.896,
  lng: 38.766,
  media: [
    { kind: "signature", url: SIGNATURE },
    { kind: "photo", url: PHOTO },
    { kind: "photo", url: `${PHOTO}#2` },
  ],
  reviewed_at: null,
  reviewed_by: null,
  actions: [],
};

const reached = [hours(-50), hours(-49), hours(-32), hours(-2.5), hours(-2)];

const of = (id: string, rest: Partial<Schema<"Shipment">>): Schema<"Shipment"> => ({
  ...shipment,
  id,
  ...rest,
});

// A shipment's page by the end of its address: on its way, handed over late, with a
// delivery that nobody has decided on, without a driver, and cancelled long ago.
export const overviews: Record<string, Overview> = {
  "4F2K": onTheWay,
  delivered: {
    ...onTheWay,
    shipment: of("delivered", {
      status: status("delivered"),
      priority: NORMAL,
      delivered_at: hours(-2),
      estimated_delivery: hours(-5),
      actions: [],
    }),
    on_time: false,
    confirmation: { at: minutes(-35), problem: "3 bars missing" },
    trip: trip(reached, { progress: 100, left_km: 0 }),
    proof,
    actions: ["add_document", "add_charge"],
    moves: [],
    cancel_reasons: [],
  },
  held: {
    ...onTheWay,
    shipment: of("held", {
      status: status("delayed"),
      status_reason: { code: "mechanical_issue", label: "Mechanical problem" },
      estimated_delivery: hours(-3),
    }),
    late: true,
    to_review: [
      {
        ...proof,
        state: "held",
        held_reason: {
          code: "reassigned",
          label: "The shipment had been given to another driver.",
        },
        driver: "Hana Girma",
        location_verified: false,
        distance_m: 2400,
        location_reason: { code: "gate_moved", label: "Delivered at another gate" },
        synced_at: null,
        media: [{ kind: "photo", url: PHOTO }],
        actions: ["accept", "dismiss"],
      },
      {
        ...proof,
        id: "2",
        state: "dismissed",
        location_verified: null,
        synced_at: null,
        media: [],
        reviewed_at: hours(-1),
        reviewed_by: "Dawit Bekele",
      },
    ],
    trip: { ...onTheWay.trip, progress: 41, left_km: 330 },
  },
  unassigned: {
    ...onTheWay,
    shipment: of("unassigned", {
      status: status("pending"),
      origin: { city: "Woldiya", address: "Bus station" },
      destination: { city: "", address: "Kombolcha dry port" },
      receiver: null,
      driver_id: null,
      vehicle_id: null,
      picked_up_at: null,
      planned_pickup: hours(18),
      estimated_delivery: null,
      cargo: cargo(""),
      instructions: "",
      actions: ["update", "assign", "cancel"],
    }),
    due_by_office: false,
    origin_pinned: false,
    destination_pinned: false,
    trip: trip([hours(-1)], { total_km: null, left_km: null, tolerance_m: 15_000 }),
    driver: null,
    vehicle: null,
    actions: ["update", "assign", "cancel", "note", "add_document", "add_charge"],
    moves: [],
    event_count: 1,
    document_count: 0,
    charges_santim: null,
  },
  cancelled: {
    ...onTheWay,
    shipment: of("cancelled", {
      status: status("cancelled"),
      status_reason: { code: "customer_request", label: "Customer request" },
      customer: { name: "Removed", phone: "" },
      receiver: null,
      actions: [],
    }),
    details_removed_at: "2026-12-01T00:00:00Z",
    trip: trip(reached.slice(0, 2)),
    actions: [],
    moves: [],
    cancel_reasons: [],
  },
};

const road = [
  [11.589, 43.09],
  [11.55, 42.71],
  [11.717, 41.833],
  [11.792, 41.009],
  [11.417, 40.767],
  [10.35, 40.4],
  [9.85, 40.55],
  [9.3, 40.32],
  [8.99, 40.17],
];

export const trail: Schema<"Trail"> = {
  points: road,
  gaps: [{ at: 5, minutes: 95 }],
  capped: false,
};
export const noTrail: Schema<"Trail"> = { points: [], gaps: [], capped: false };

const APP = { code: "app", label: "Driver app" };
const DASHBOARD = { code: "dashboard", label: "Dashboard" };
const event = (
  at: string,
  kind: string,
  title: string,
  rest: Partial<Schema<"TimelineItem">> = {},
): Schema<"TimelineItem"> => ({
  at,
  kind,
  title,
  detail: "",
  note: "",
  by: "Dawit Bekele",
  source: DASHBOARD,
  status: null,
  lat: null,
  lng: null,
  ...rest,
});

export const timeline: Schema<"ShipmentTimeline"> = {
  items: [
    event(hours(-1), "message", "Message to Abel Tadesse", {
      note: "The road ahead is closed. Wait for instructions.",
      detail: "Also by SMS",
    }),
    event(hours(-9), "edited", "Details changed", {
      detail: "Drop-off: gate 1 → gate 3",
    }),
    event(hours(-32), "status_changed", "In transit", {
      status: "in_transit",
      by: "Abel Tadesse",
      source: APP,
    }),
    event(hours(-48), "note", "Office note", {
      note: "Customs papers are with the agent.",
    }),
    event(hours(-49), "assigned", "Assigned to Abel Tadesse"),
    event(hours(-50), "created", "Shipment booked"),
  ],
};

export const positions: Schema<"TripPositions"> = {
  positions: road.toReversed().map(([lat, lng], i) => ({
    at: minutes(-4 - i * 180),
    lat: lat!,
    lng: lng!,
    accuracy_m: i === 3 ? null : 12 + i,
    speed_kph: i === 2 ? null : 62 - i,
    battery: i === 4 ? null : 64 + i,
  })),
  total: 1840,
  capped: false,
};

export const documents: Schema<"ShipmentDocuments"> = {
  documents: [
    {
      id: "1",
      name: "Customs declaration 8841.pdf",
      kind: { code: "customs", label: "Customs papers" },
      content_type: "application/pdf",
      size_bytes: 418_000,
      added_at: hours(-47),
      added_by: "Dawit Bekele",
      url: "/api/v1/shipments/4F2K/documents/1",
    },
    {
      id: "2",
      name: "waybill-signed.jpg",
      kind: { code: "waybill", label: "Waybill" },
      content_type: "image/jpeg",
      size_bytes: 2_400_000,
      added_at: hours(-30),
      added_by: "",
      url: "/api/v1/shipments/4F2K/documents/2",
    },
  ],
  kinds: [
    { code: "waybill", label: "Waybill" },
    { code: "customs", label: "Customs papers" },
    { code: "invoice", label: "Invoice" },
    { code: "other", label: "Other" },
  ],
  max_bytes: 10 * 1024 * 1024,
  most: 20,
};

export const charges: Schema<"ShipmentCharges"> = {
  charges: [
    { id: "1", description: "Freight", amount_santim: 6_500_000, added_at: hours(-50) },
    {
      id: "2",
      description: "Waiting time",
      amount_santim: 150_000,
      added_at: hours(-20),
    },
    { id: "3", description: "Discount", amount_santim: -200_000, added_at: hours(-20) },
  ],
  total_santim: 6_450_000,
};

export const waybill: Schema<"Waybill"> = {
  company: { name: "Abay Freight PLC", phone: "0911000001", email: "office@abay.et" },
  shipment,
  driver: { name: "Abel Tadesse", phone: "0912555028" },
  plate: "3-A47210 AA",
};

const column = (name: string, help: string, required = false) => ({
  name,
  help,
  required,
});

export const importGuide: Schema<"ImportGuide"> = {
  columns: [
    column("Origin", "A town from the list, as on the booking form", true),
    column("Origin address", "Where in the town to collect"),
    column("Destination", "A town from the list", true),
    column("Customer", "Who booked the shipment", true),
    column("Customer phone", "09… or +251…", true),
    column("Pieces", "How many, and of what: 152 bales"),
    column("Weight (kg)", ""),
  ],
  max_rows: 200,
  texts_customer: true,
};

const line = (
  line: number,
  destination: string,
  problems: Schema<"ImportProblem">[] = [],
): Schema<"ImportLine"> => ({
  line,
  origin: "Addis Ababa",
  destination,
  destination_address: line % 2 ? "Lakeside store" : "",
  customer: "Abyssinia Traders",
  customer_phone: line === 4 ? "91122" : "0911223344",
  receiver: line % 2 ? "Lakeside Hardware" : "",
  receiver_phone: line % 2 ? "0913220011" : "",
  cargo: "Cement",
  weight_kg: 10_000,
  planned_pickup: line % 2 ? hours(18) : null,
  problems,
});

export const importReady: Schema<"ImportCheck"> = {
  rows: [line(2, "Hawassa"), line(3, "Adama"), line(4, "Mekelle")],
  bad: 0,
  ignored_columns: [],
};

export const importWrong: Schema<"ImportCheck"> = {
  rows: [
    line(2, "Hawassa"),
    line(3, "Atlantis", [
      { column: "Destination", message: "This town isn't in the list." },
    ]),
    line(4, "Mekelle", [
      {
        column: "Customer phone",
        message: "Enter an Ethiopian mobile number, like 0912345678.",
      },
      { column: null, message: "The pickup is in the past." },
    ]),
  ],
  bad: 2,
  ignored_columns: ["Colour", "Our reference"],
};
