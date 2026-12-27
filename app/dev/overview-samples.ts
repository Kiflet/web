// A company's day for the overview and the alerts under /dev.
import type { Schema } from "@kiflet/api";

import { boarded, NORMAL, now, status } from "./samples";

const HOUR = 3_600_000;
const ago = (hours: number) => new Date(now.getTime() - hours * HOUR).toISOString();

const ONLINE = { code: "live", label: "Online now" };
const QUIET = { code: "stale", label: "Not heard from recently" };
const OFFLINE = { code: "offline", label: "Offline for over 4 hours" };

const TOWNS: Record<string, [lat: number, lng: number]> = {
  "Addis Ababa": [9.03, 38.74],
  Djibouti: [11.59, 43.15],
  Mekelle: [13.5, 39.47],
  "Dire Dawa": [9.6, 41.86],
  "Bahir Dar": [11.59, 37.39],
  Hawassa: [7.06, 38.48],
  Jijiga: [9.35, 42.8],
  Jimma: [7.67, 36.83],
  Adama: [8.54, 39.27],
  Harar: [9.31, 42.12],
};

const place = (town: string) => ({
  town,
  lat: TOWNS[town]![0],
  lng: TOWNS[town]![1],
});

// Each driver with what they carry: how far along, and how it is doing.
const trips: [
  name: string,
  ref: string,
  from: string,
  to: string,
  progress: number | null,
  status: string,
  connection: Schema<"CodeLabel">,
][] = [
  ["Abel Tadesse", "4F2K", "Djibouti", "Addis Ababa", 68, "in_transit", ONLINE],
  ["Ruth Mengistu", "5GQA", "Djibouti", "Addis Ababa", 42, "in_transit", QUIET],
  ["Lemma Desta", "8HKA", "Addis Ababa", "Djibouti", 22, "in_transit", ONLINE],
  ["Tigist Mamo", "6RDA", "Addis Ababa", "Djibouti", 96, "arrived", ONLINE],
  ["Mulugeta Abebe", "2BXN", "Addis Ababa", "Mekelle", 14, "in_transit", ONLINE],
  ["Yonas Haile", "8QWM", "Addis Ababa", "Mekelle", 57, "delayed", ONLINE],
  ["Selam Bekele", "9KLP", "Dire Dawa", "Addis Ababa", 30, "in_transit", OFFLINE],
  ["Samuel Worku", "7CPD", "Addis Ababa", "Dire Dawa", 44, "issue", QUIET],
  ["Bereket Alemu", "5VNB", "Addis Ababa", "Bahir Dar", 36, "in_transit", ONLINE],
  ["Dawit Alemu", "6TYC", "Addis Ababa", "Bahir Dar", 39, "in_transit", ONLINE],
  ["Hana Girma", "2HXR", "Addis Ababa", "Hawassa", 80, "in_transit", ONLINE],
  ["Marta Tesfaye", "1TBW", "Dire Dawa", "Jijiga", 52, "in_transit", ONLINE],
  ["Genet Lemma", "3KYE", "Adama", "Harar", 12, "in_transit", QUIET],
  ["Kebede Assefa", "9JTL", "Addis Ababa", "Jimma", null, "assigned", ONLINE],
];

const between = (from: string, to: string, progress: number) => {
  const [a, b] = [place(from), place(to)];
  const way = (one: number, other: number) => one + ((other - one) * progress) / 100;
  return { lat: way(a.lat, b.lat), lng: way(a.lng, b.lng) };
};

export const fleetMap: Schema<"FleetMap"> = {
  drivers: [
    ...trips.map(([name, ref, from, to, progress, , connection], i) => ({
      id: ref,
      name,
      phone: `09125550${31 + i}`,
      ...between(from, to, progress ?? 0),
      at: ago(connection === ONLINE ? 0.05 : connection === QUIET ? 0.8 : 6),
      speed_kph: connection === ONLINE && progress ? 52 : 0,
      battery: 88 - i * 5,
      last_sync_at: ago(0.05),
      connection,
      paused: ref === "9KLP",
      power_saving: ref === "5GQA",
      region: i < 2 ? "Afar" : "Oromia",
    })),
    {
      id: "free",
      name: "Meron Abate",
      phone: null,
      lat: 8.54,
      lng: 39.27,
      at: ago(0.3),
      speed_kph: 0,
      battery: null,
      last_sync_at: ago(0.3),
      connection: ONLINE,
      paused: false,
      power_saving: false,
      region: "Oromia",
    },
  ],
  shipments: trips.map(([name, ref, from, to, progress, code]) => ({
    id: ref,
    tracking_number: `ET-20261223-${ref}Q8W3ZR`,
    status: status(code),
    priority: NORMAL,
    customer: "Merkato Cement Traders",
    origin: place(from),
    destination: place(to),
    due: ago(-5),
    late: code === "delayed",
    driver_id: ref,
    driver_name: name,
    progress,
    regions: ["Addis Ababa", "Oromia"],
  })),
  center: { lat: 9.03, lng: 38.74, zoom: 6 },
  regions: [
    {
      name: "Afar",
      bounds: [
        [8.8, 39.7],
        [14.5, 42.4],
      ],
    },
    {
      name: "Oromia",
      bounds: [
        [3.5, 34.1],
        [10.4, 43],
      ],
    },
  ],
};

const alert = (
  id: string,
  type: Schema<"CodeLabel">,
  severity: string,
  message: string,
  hours: number,
  about: Partial<Schema<"Alert">> = {},
): Schema<"Alert"> => ({
  id,
  type,
  severity: { code: severity, label: severity },
  message,
  at: ago(hours),
  shipment: null,
  vehicle: null,
  driver: null,
  customer: null,
  resolved: null,
  actions: ["resolve"],
  ...about,
});

const about = (ref: string, driver: string, phone: string, destination: string) => ({
  shipment: { id: ref, tracking_number: `ET-20261223-${ref}Q8W3ZR`, destination },
  driver: { id: ref, name: driver, phone },
});

export const alerts: Schema<"Alert">[] = [
  alert(
    "1",
    { code: "issue_reported", label: "Issue reported" },
    "critical",
    "Samuel Worku reported a problem on ET-20261223-7CPDQ8W3ZR: Vehicle breakdown. “Front axle. Waiting for a mechanic from Awash.”",
    0.5,
    about("7CPD", "Samuel Worku", "0912555031", "Dire Dawa"),
  ),
  alert(
    "2",
    { code: "eta_exceeded", label: "Past ETA" },
    "warning",
    "ET-20261223-8QWMQ8W3ZR was due in Mekelle 2 h 20 min ago.",
    2.3,
    about("8QWM", "Yonas Haile", "0912555042", "Mekelle"),
  ),
  alert(
    "3",
    { code: "long_stop", label: "Long stop" },
    "warning",
    "Ruth Mengistu has stood still near Mille for 3 hours.",
    3,
    about("5GQA", "Ruth Mengistu", "0912555043", "Addis Ababa"),
  ),
  alert(
    "4",
    { code: "inspection_due", label: "Inspection (ቦሎ) due" },
    "warning",
    "The annual inspection (ቦሎ) of 3-B33210 AA is due on 2 Jan 2027.",
    7,
    { vehicle: { id: "1", plate: "3-B33210 AA" } },
  ),
];

const kinds: Schema<"CodeLabel">[] = [
  { code: "issue_reported", label: "Issue reported" },
  { code: "customer_problem", label: "Customer reported a problem" },
  { code: "eta_exceeded", label: "Past ETA" },
  { code: "long_stop", label: "Long stop" },
  { code: "inspection_due", label: "Inspection (ቦሎ) due" },
];

// The alerts page as the API answers it.
export const alertList = (of: Partial<Schema<"AlertList">> = {}): Schema<"AlertList"> => {
  const list = of.alerts ?? [
    alert(
      "5",
      { code: "customer_problem", label: "Customer reported a problem" },
      "critical",
      "Hiwot Tadesse says ET-20261223-4F2KQ8W3ZR came with damage: “Two boxes were wet.”",
      0.2,
      {
        ...about("4F2K", "Kebede Assefa", "0912555044", "Adama"),
        customer: { name: "Hiwot Tadesse", phone: "0922334455" },
      },
    ),
    ...alerts,
  ];
  return {
    tabs: [
      { code: "open", label: "Open", count: list.length },
      { code: "resolved", label: "Resolved today", count: 2 },
      { code: "all", label: "All", count: 27 },
    ],
    alerts: list,
    page: 1,
    per_page: 30,
    total: list.length,
    types: kinds,
    severities: [
      { code: "critical", label: "Critical" },
      { code: "warning", label: "Warning" },
      { code: "info", label: "Info" },
    ],
    ...of,
  };
};

const over = (hours: number, by: string | null, note = "") => ({
  resolved: { at: ago(hours), by, note },
  actions: [],
});

export const resolvedToday: Schema<"Alert">[] = [
  alert(
    "6",
    { code: "eta_exceeded", label: "Past ETA" },
    "warning",
    "ET-20261223-9JTLQ8W3ZR was due in Adama 50 min ago.",
    4,
    {
      ...about("9JTL", "Kebede Assefa", "0912555044", "Adama"),
      ...over(2, "Dawit Bekele", "Called: a queue at the toll gate."),
    },
  ),
  alert(
    "7",
    { code: "driver_offline", label: "Phone offline" },
    "warning",
    "Nothing heard from Hana Girma for 2 hours.",
    6,
    { ...about("6RDA", "Hana Girma", "0912555045", "Jimma"), ...over(5, null) },
  ),
];

export const alertRules: Schema<"AlertRules"> = {
  problems_on: true,
  late_on: true,
  late_minutes: 30,
  offline_on: true,
  offline_minutes: 120,
  stop_on: true,
  stop_minutes: 90,
  route_on: false,
  route_km: 20,
  limits: [
    { field: "late_minutes", min: 0, max: 1440 },
    { field: "offline_minutes", min: 15, max: 1440 },
    { field: "stop_minutes", min: 10, max: 720 },
    { field: "route_km", min: 2, max: 200 },
  ],
  actions: ["edit"],
};

const every = { code: "all", label: "Every alert" };
const problems = { code: "problems", label: "Problems only" };
const none = { code: "none", label: "None" };

export const recipients: Schema<"AlertRecipients"> = {
  choices: [every, problems, none],
  people: [
    {
      id: "1",
      name: "Selam Tesfaye",
      role: { code: "admin", label: "Admin" },
      emails: every,
      texts: problems,
      email_confirmed: true,
      has_phone: true,
    },
    {
      id: "2",
      name: "Dawit Bekele",
      role: { code: "dispatcher", label: "Dispatcher" },
      emails: { code: "own", label: "Their own choice" },
      texts: none,
      email_confirmed: true,
      has_phone: true,
    },
    {
      id: "3",
      name: "Meron Haile",
      role: { code: "dispatcher", label: "Dispatcher" },
      emails: none,
      texts: none,
      email_confirmed: false,
      has_phone: false,
    },
  ],
};

const happened = (
  hours: number,
  ref: string,
  kind: string,
  title: string,
  more: Partial<Schema<"TimelineItem">> = {},
): Schema<"ActivityItem"> => ({
  event: {
    kind,
    title,
    detail: "",
    note: "",
    by: "",
    source: { code: "driver_app", label: "Driver app" },
    status: null,
    at: ago(hours),
    lat: null,
    lng: null,
    ...more,
  },
  shipment: { id: ref, tracking_number: `ET-20261223-${ref}Q8W3ZR` },
});

export const overview: Schema<"Overview"> = {
  figures: {
    active: 19,
    on_the_road: 14,
    attention: 2,
    waiting: 4,
    delivered_today: 9,
    on_duty: 17,
    drivers: 20,
  },
  setup: null,
  alerts,
  open_alerts: 7,
  board: {
    tabs: [
      { code: "active", label: "On the road", count: 14 },
      { code: "attention", label: "Attention", count: 2 },
      { code: "waiting", label: "Waiting", count: 5 },
      { code: "delivered", label: "Delivered", count: null },
    ],
    tab: "active",
    shipments: [
      boarded(1, "delayed", {
        status_reason: { code: "checkpoint", label: "Checkpoint queue" },
        due: ago(2.3),
        late: true,
      }),
      boarded(2, "in_transit"),
      boarded(3, "issue", {
        status_reason: { code: "breakdown", label: "Vehicle breakdown" },
        progress: 44,
      }),
      boarded(4, "arrived", { progress: 100 }),
    ],
    total: 14,
    list_tab: "active",
  },
  activity: [
    happened(0.1, "6RDA", "status_changed", "Arrived", {
      by: "Tigist Mamo",
      status: "arrived",
    }),
    happened(0.5, "7CPD", "status_changed", "Issue", {
      by: "Samuel Worku",
      status: "issue",
      detail: "Vehicle breakdown",
      note: "Front axle. Waiting for a mechanic from Awash.",
    }),
    happened(1.8, "9JTL", "assigned", "Assigned to Kebede Assefa", {
      by: "Dawit Bekele",
      source: { code: "dashboard", label: "Dashboard" },
    }),
    ...Array.from({ length: 9 }, (_, i) =>
      happened(2 + i, "4F2K", "note", "Note", {
        by: "Dawit Bekele",
        note: `The customer asked when it arrives (${i + 1}).`,
        source: { code: "dashboard", label: "Dashboard" },
      }),
    ),
  ],
  free_drivers: [
    {
      id: "free",
      name: "Meron Abate",
      phone: "0912555077",
      vehicle: { id: "2", plate: "3-A52708 AA" },
      connection: ONLINE,
      near: "Adama",
      near_km: 2,
      seen_at: ago(0.3),
    },
    {
      id: "far",
      name: "Girma Tolossa",
      phone: null,
      vehicle: null,
      connection: OFFLINE,
      near: "Awash",
      near_km: 31,
      seen_at: ago(9),
    },
    {
      id: "unseen",
      name: "Sara Hailu",
      phone: null,
      vehicle: null,
      connection: { code: "never", label: "Never connected" },
      near: null,
      near_km: null,
      seen_at: null,
    },
  ],
  free_driver_count: 5,
};

export const newCompany: Schema<"Overview"> = {
  ...overview,
  figures: {
    active: 0,
    on_the_road: 0,
    attention: 0,
    waiting: 0,
    delivered_today: 0,
    on_duty: 1,
    drivers: 1,
  },
  setup: {
    vehicle: true,
    driver: false,
    shipment: false,
    driver_app_url: "https://app.kiflet.example/driver",
  },
  alerts: [],
  open_alerts: 0,
  board: {
    ...overview.board,
    tabs: overview.board.tabs.map((tab) => ({ ...tab, count: tab.count && 0 })),
    shipments: [],
    total: 0,
  },
  activity: [],
  free_drivers: [],
  free_driver_count: 0,
};

export const emptyMap: Schema<"FleetMap"> = { ...fleetMap, drivers: [], shipments: [] };
