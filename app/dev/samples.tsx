// Made-up people, companies and loads for the pages under /dev.
import type { Schema } from "@kiflet/api";
import { ImageIcon } from "lucide-react";

import type { SignUpChoices } from "@/components/account/sign-up";
import type { Alert } from "@/components/alerts/alert-list";
import type { AlertRule } from "@/components/alerts/alerts-page";
import type { OverviewData } from "@/components/overview/overview";
import type { Plan } from "@/components/public/landing";
import type { Delivery } from "@/components/public/confirm";
import type { MyShipment } from "@/components/public/my-shipments";
import type { TrackedShipment } from "@/components/public/tracking";
import { RouteSketch, type SketchTown } from "@/components/road/route-sketch";
import type { ShipmentDetail } from "@/components/shipments/shipment-page";
import type { ShipmentSummary } from "@/components/shipments/types";
import type { Coded } from "@/components/ui/status";
import type { BookingValues } from "@/lib/booking";

export const base = "/dev/app";
export const now = new Date("2026-12-24T14:20:00+03:00");
// Someone of a made-up company, as the API describes them.
export const me = (of: Partial<Schema<"Me">> = {}): Schema<"Me"> => ({
  person: {
    id: "1",
    name: "Dawit Bekele",
    phone: "0911000003",
    email: "dawit@abay.et",
    email_confirmed: true,
  },
  role: { code: "admin", label: "Admin" },
  company: { id: "1", name: "Abay Freight PLC" },
  must_change_password: false,
  navigation: [
    {
      section: "dispatch",
      pages: ["overview", "shipments", "drivers", "vehicles", "alerts", "reports"],
    },
    { section: "company", pages: ["team", "billing", "settings"] },
    { section: "help", pages: ["help"] },
  ],
  actions: ["book_shipment"],
  counts: { alerts: 3, support: 0 },
  standing: standing({ state: "active" }),
  time_zone: "Africa/Addis_Ababa",
  simulated: [],
  ...of,
});

export const standing = (of: Partial<Schema<"Standing">>): Schema<"Standing"> => ({
  state: "active",
  read_only: false,
  days_left: 0,
  trial_ends_at: null,
  ends_at: null,
  invoice: null,
  read_only_at: null,
  action: null,
  ...of,
});

const today = (time: string) => `2026-12-24T${time}:00+03:00`;
const tomorrow = (time: string) => `2026-12-25T${time}:00+03:00`;

export const statuses: Coded[] = [
  { code: "pending", label: "Pending" },
  { code: "assigned", label: "Assigned" },
  { code: "in_transit", label: "In transit" },
  { code: "delayed", label: "Delayed" },
  { code: "issue", label: "Issue" },
  { code: "arrived", label: "Arrived" },
  { code: "delivered", label: "Delivered" },
  { code: "cancelled", label: "Cancelled" },
];
const status = (code: string) => statuses.find((s) => s.code === code)!;

const load = (
  day: string,
  ref: string,
  rest: Omit<ShipmentSummary, "ref" | "number" | "href" | "driver"> & { driver?: string },
): ShipmentSummary => ({
  ...rest,
  ref,
  number: `ET-${day}-${ref}`,
  href: `${base}/shipments/${ref}`,
  driver: rest.driver ? { name: rest.driver, href: `${base}/drivers` } : undefined,
});

export const shipments: ShipmentSummary[] = [
  load("20261223", "4F2K", {
    from: "Djibouti",
    to: "Addis Ababa",
    customer: "Merkato Cement Traders",
    driver: "Abel Tadesse",
    plate: "3-AA-47210",
    status: status("in_transit"),
    going: "ok",
    progress: 68,
    place: "near Awash",
    due: today("18:30"),
  }),
  load("20261223", "8QWM", {
    from: "Addis Ababa",
    to: "Mekelle",
    customer: "Mekelle Steel Works",
    driver: "Yonas Haile",
    plate: "3-AA-31842",
    status: status("delayed"),
    going: "late",
    progress: 57,
    place: "near Woldia",
    due: today("12:00"),
    trouble: "2 h 20 min late",
  }),
  load("20261223", "7CPD", {
    from: "Addis Ababa",
    to: "Dire Dawa",
    customer: "Dire Dawa Textile Share Co.",
    driver: "Samuel Worku",
    plate: "3-OR-20975",
    status: status("issue"),
    going: "issue",
    progress: 44,
    place: "near Awash",
    due: today("19:00"),
    trouble: "Breakdown",
  }),
  load("20261224", "2HXR", {
    from: "Addis Ababa",
    to: "Hawassa",
    customer: "Hawassa Agro PLC",
    driver: "Hana Girma",
    plate: "3-AA-58316",
    status: status("in_transit"),
    going: "ok",
    progress: 80,
    place: "near Shashamane",
    due: today("16:00"),
  }),
  load("20261224", "5VNB", {
    from: "Addis Ababa",
    to: "Bahir Dar",
    customer: "Bahir Dar Coffee Union",
    driver: "Bereket Alemu",
    plate: "3-AM-11604",
    status: status("in_transit"),
    going: "ok",
    progress: 36,
    place: "near Fiche",
    due: today("21:30"),
  }),
  load("20261222", "6RDA", {
    from: "Addis Ababa",
    to: "Djibouti",
    customer: "Jimma Coffee Export",
    driver: "Tigist Mamo",
    plate: "3-AA-60033",
    status: status("arrived"),
    going: "ok",
    progress: 100,
    place: "Djibouti",
    due: today("13:00"),
  }),
  load("20261224", "9JTL", {
    from: "Addis Ababa",
    to: "Jimma",
    customer: "Jimma Coffee Export",
    driver: "Kebede Assefa",
    plate: "3-OR-18450",
    status: status("assigned"),
    going: "ok",
    place: "Leaves 15:30",
    due: tomorrow("09:00"),
  }),
  load("20261224", "3KYE", {
    from: "Adama",
    to: "Addis Ababa",
    customer: "Adama Flour Mill",
    status: status("pending"),
    going: "ok",
    place: "Pickup tomorrow 07:00",
    due: tomorrow("12:00"),
  }),
];

export const alerts: Alert[] = [
  {
    id: "1",
    kind: "problem",
    title: "Breakdown near Awash",
    about:
      "Samuel Worku, 7CPD to Dire Dawa: “Front axle. Waiting for a mechanic from Awash.”",
    when: "Today 13:52",
    call: { name: "Samuel", phone: "0912 555 031" },
    href: `${base}/shipments/7CPD`,
  },
  {
    id: "2",
    kind: "late",
    title: "2 h 20 min late to Mekelle",
    about: "Yonas Haile, 8QWM: held at a security checkpoint near Woldia.",
    when: "Due today 12:00",
    call: { name: "Yonas", phone: "0912 555 042" },
    href: `${base}/shipments/8QWM`,
  },
  {
    id: "3",
    kind: "customer",
    title: "A customer reported a problem",
    about: "Gondar Malt Factory, 1LGS: “3 sacks are missing”.",
    when: "Today 12:05",
    call: { name: "the customer", phone: "0918 555 031" },
    href: `${base}/shipments/1LGS`,
  },
];

const views = (names: [string, number?][], href: string) =>
  names.map(([label, count], i) => ({
    label,
    count,
    href: i === 0 ? href : `${href}?view=${i}`,
    current: i === 0,
  }));

const toLoad = (ref: string) => ({
  href: `${base}/shipments/${ref}`,
  label: `Open load ${ref}`,
});

export const overview: OverviewData = {
  title: "14 loads on the road, 3 need you",
  about: (
    <>
      <span>Thursday 24 December, 14:20</span>
      <span className="live">Live</span>
    </>
  ),
  figures: [
    { value: 14, label: "On the road", href: `${base}/shipments` },
    { value: 17, of: 20, label: "Drivers on duty", href: `${base}/drivers` },
    { value: 3, label: "Late or in trouble", href: `${base}/alerts`, needsYou: true },
    { value: 4, label: "Waiting for a driver", href: `${base}/shipments?view=1` },
    { value: 9, label: "Delivered today", href: `${base}/shipments?view=3` },
  ],
  lanes: [
    {
      from: "Addis Ababa",
      to: "Djibouti",
      trucks: [
        { at: 32, back: true, ...toLoad("4F2K") },
        { at: 58, back: true, ...toLoad("5GQA") },
        { at: 22, ...toLoad("8HKA") },
        { at: 96, ...toLoad("6RDA") },
      ],
    },
    {
      from: "Addis Ababa",
      to: "Mekelle",
      trucks: [
        { at: 14, ...toLoad("2BXN") },
        { at: 57, going: "late", ...toLoad("8QWM") },
      ],
    },
    {
      from: "Addis Ababa",
      to: "Dire Dawa",
      trucks: [
        { at: 70, back: true, ...toLoad("9KLP") },
        { at: 44, going: "issue", ...toLoad("7CPD") },
      ],
    },
    {
      from: "Addis Ababa",
      to: "Bahir Dar",
      trucks: [
        { at: 36, ...toLoad("5VNB") },
        { at: 78, ...toLoad("6TYC") },
      ],
    },
    {
      from: "Addis Ababa",
      to: "Hawassa",
      trucks: [
        { at: 25, back: true, ...toLoad("3MWA") },
        { at: 80, ...toLoad("2HXR") },
      ],
    },
    { from: "Dire Dawa", to: "Jijiga", trucks: [{ at: 52, ...toLoad("1TBW") }] },
  ],
  alerts,
  views: views(
    [
      ["Active", 19],
      ["On the road", 14],
      ["Need you", 3],
      ["Waiting for a driver", 4],
      ["Delivered today", 9],
    ],
    base,
  ),
  shipments,
  activity: [
    { at: "14:16", who: "Abel Tadesse", what: "passed Awash with 4F2K." },
    { at: "13:52", who: "Samuel Worku", what: "reported a breakdown." },
    { at: "13:07", who: "Tigist Mamo", what: "arrived in Djibouti with 6RDA." },
    { at: "12:31", who: "Dawit Bekele", what: "gave 9JTL to Kebede Assefa." },
    {
      at: "11:40",
      who: "Lemma Desta",
      what: "delivered 1LGS to Gondar Malt Factory. Signed, 3 photos.",
    },
  ],
  free: [
    {
      name: "Ruth Mengistu",
      href: `${base}/drivers`,
      plate: "3-AA-52708",
      place: "Addis Ababa, back since 10:15",
    },
    {
      name: "Mulugeta Abebe",
      href: `${base}/drivers`,
      plate: "3-OR-40192",
      place: "Adama, back since yesterday",
    },
  ],
};

export const detail: ShipmentDetail = {
  ...shipments[0]!,
  towns: {
    from: { name: "Djibouti", amharic: "ጅቡቲ" },
    to: { name: "Addis Ababa", amharic: "አዲስ አበባ" },
  },
  headline: "On time. 290 km to go.",
  seen: { place: "near Awash", at: today("14:16") },
  stops: [
    { town: "Djibouti", at: 0, about: "Left Wed 06:40" },
    { town: "Semera", at: 31, about: "Wed 14:05" },
    { town: "Mille", at: 44, about: "Wed 15:10" },
    { town: "Awash", at: 68, about: "14:16, now" },
    { town: "Addis Ababa", at: 100, about: "Due 18:30" },
  ],
  people: [
    { role: "Driver", name: "Abel Tadesse", about: "Battery 64%", phone: "0912 555 028" },
    {
      role: "Customer",
      name: "Merkato Cement Traders",
      about: "0911 555 014",
      phone: "0911 555 014",
    },
    {
      role: "Receiver",
      name: "Sheba Construction PLC",
      about: "0911 555 077, Kality industrial zone, gate 3",
      phone: "0911 555 077",
    },
  ],
  cargo: {
    what: "Steel rebar, 12 mm",
    weightKg: 18_000,
    capacityKg: 20_000,
    pieces: "450 bars",
    valueSantim: 190_000_000,
    reference: "PO 8841",
    note: "Call the gate 30 minutes before.",
  },
  trackingHref: "/dev/track/on-the-way",
};

export const detailViews = views(
  [["The load"], ["History", 12], ["Documents", 3], ["Charges"]],
  detail.href,
);

const road: SketchTown[] = [
  { name: "Addis Ababa", at: [9.03, 38.74], end: true },
  { name: "Adama", at: [8.54, 39.27], nameSide: "below" },
  { name: "Awash", at: [8.983, 40.167], nameSide: "below" },
  { name: "Mille", at: [11.417, 40.767], nameSide: "left" },
  { name: "Semera", at: [11.792, 41.009], nameSide: "above" },
  { name: "Galafi", at: [11.717, 41.833], nameSide: "below" },
  { name: "Djibouti", at: [11.589, 43.146], end: true },
];

// The office sees where the phone had no signal; a customer doesn't.
export function Sketch({
  label,
  narrow,
  silentFrom,
}: {
  label: string;
  narrow?: boolean;
  silentFrom?: string[];
}) {
  return (
    <RouteSketch
      label={label}
      routes={[road]}
      trucks={[{ route: 0, at: 0.68, back: true }]}
      trail={{ truck: 0, silentFrom }}
      box={
        narrow
          ? { south: 7.4, north: 13.1, west: 37.6, east: 44.2 }
          : { south: 7.9, north: 12.5, west: 37.8, east: 44.1 }
      }
      width={narrow ? 390 : 860}
      height={narrow ? 420 : 470}
    />
  );
}

export const alertViews = views(
  [["Need you", 3], ["Good to know", 4], ["Handled today", 6], ["All"]],
  `${base}/alerts`,
);

export const rules: AlertRule[] = [
  { code: "problem", label: "A driver reports a problem or a delay", on: true },
  {
    code: "late",
    label: "A load runs late",
    about: "More than 30 minutes past its due time",
    on: true,
  },
  {
    code: "quiet",
    label: "A phone goes quiet",
    about: "For 2 hours with a load on board",
    on: true,
  },
  {
    code: "long_stop",
    label: "A long stop",
    about: "Over 90 minutes outside a town",
    on: true,
  },
  {
    code: "wrong_way",
    label: "Moving the wrong way",
    about: "20 km further from the drop-off than an hour ago",
    on: false,
  },
];

const stepNames = [
  ["booked", "Booked"],
  ["preparing", "Preparing"],
  ["on_the_way", "On the way"],
  ["arrived", "Arrived"],
  ["delivered", "Delivered"],
] as const;

// The stages of a load, from when each was reached.
const steps = (...times: string[]): TrackedShipment["steps"] =>
  stepNames.map(([code, label], i) => ({
    code,
    label,
    at: times[i],
    state: i === times.length - 1 ? "now" : i < times.length ? "done" : "next",
  }));
const reached = [
  "2026-12-22T15:48:00+03:00",
  "2026-12-22T16:02:00+03:00",
  "2026-12-23T06:40:00+03:00",
];
const updates = [
  { at: reached[0]!, label: "Shipment booked" },
  { at: reached[1]!, label: "Driver assigned" },
  { at: reached[2]!, label: "In transit" },
];

const onTheWay: TrackedShipment = {
  number: "ET-20261223-4F2K",
  company: { name: "Abay Freight", phone: "0911 555 001" },
  from: "Djibouti",
  to: "Addis Ababa",
  status: status("in_transit"),
  expected: today("18:30"),
  kilometresLeft: 290,
  confirmByText: true,
  seen: { place: "near Awash", at: today("14:16") },
  journey: {
    from: { town: "Djibouti", at: [11.589, 43.146] },
    to: { town: "Addis Ababa", at: [9.03, 38.74] },
    truck: [9, 40.15],
  },
  steps: steps(...reached),
  updates,
};

export const tracked: Record<string, TrackedShipment> = {
  "on-the-way": onTheWay,
  late: {
    ...onTheWay,
    number: "ET-20261223-8QWM",
    from: "Addis Ababa",
    to: "Mekelle",
    status: status("delayed"),
    late: true,
    reason: "Road conditions",
    expected: today("19:00"),
    seen: { place: "near Woldia", at: today("14:11") },
    journey: {
      from: { town: "Addis Ababa", at: [9.03, 38.74] },
      to: { town: "Mekelle", at: [13.497, 39.475] },
      truck: [11.85, 39.6],
    },
    updates: [
      ...updates,
      { at: today("13:20"), label: "Delayed", detail: "Road conditions" },
    ],
  },
  delivered: {
    ...onTheWay,
    number: "ET-20261221-1LGS",
    from: "Addis Ababa",
    to: "Gondar",
    status: status("delivered"),
    delivered: today("11:40"),
    confirmed: true,
    kilometresLeft: undefined,
    seen: undefined,
    journey: undefined,
    steps: steps(...reached, today("11:05"), today("11:40")),
    updates: [
      ...updates,
      { at: today("11:05"), label: "Arrived" },
      { at: today("11:40"), label: "Delivered" },
    ],
  },
  cancelled: {
    ...onTheWay,
    status: status("cancelled"),
    expected: undefined,
    kilometresLeft: undefined,
    seen: undefined,
    journey: undefined,
    steps: steps(),
    updates: [updates[0]!, { at: today("09:10"), label: "Cancelled" }],
  },
};

export const mine: MyShipment[] = [
  {
    number: "ET-20261223-4F2K",
    company: "Abay Freight",
    from: "Djibouti",
    to: "Addis Ababa",
    status: status("in_transit"),
    booked: reached[0]!,
    expected: today("18:30"),
  },
  {
    number: "ET-20261224-7K3M",
    company: "Selam Transport",
    from: "Hawassa",
    to: "Addis Ababa",
    status: { code: "pending", label: "Booked" },
    booked: today("08:12"),
  },
  {
    number: "ET-20261221-1LGS",
    company: "Abay Freight",
    from: "Addis Ababa",
    to: "Gondar",
    status: status("delivered"),
    booked: "2026-12-21T09:30:00+03:00",
    delivered: today("11:40"),
  },
];

const delivery: Delivery = {
  company: "Abay Freight",
  number: "ET-20261221-1LGS",
  from: "Addis Ababa",
  to: "Gondar",
  cargo: "Wheat flour, 15,000 kg",
  status: status("delivered"),
  deliveredAt: today("11:40"),
  receivedBy: "Girma Wolde",
  canConfirm: true,
  canReport: true,
  signature: (
    <svg viewBox="0 0 300 110" role="img" aria-label="Girma Wolde" className="max-w-75">
      <path
        d="M18 78C34 30 52 18 55 40s-26 58-10 44 28-50 42-38-10 40 6 34 22-32 34-26-4 28 10 24 14-22 26-20 2 20 14 18 20-26 30-24 0 18 12 16 26-14 56-22"
        className="fill-none stroke-ink"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  ),
  photos: [0, 1].map((i) => (
    <div
      key={i}
      className="grid aspect-4/3 place-items-center rounded-control bg-sunk text-mute"
    >
      <ImageIcon aria-hidden className="size-8" />
    </div>
  )),
  trackingHref: "/dev/track/delivered",
};

// What the receiver has answered: nothing yet, that it came, or what is wrong.
export const deliveries: Record<string, Delivery> = {
  open: delivery,
  confirmed: { ...delivery, confirmedAt: today("13:55"), canConfirm: false },
  problem: { ...delivery, problem: "3 bags missing" },
};

export const landing: {
  plans: Plan[];
  trialDays: number;
  vatPercent: number;
  supportEmail: string;
} = {
  plans: [
    { code: "starter", name: "Starter", monthlySantim: 250_000, drivers: 10, texts: 500 },
    {
      code: "business",
      name: "Business",
      monthlySantim: 900_000,
      drivers: 50,
      texts: 3000,
      popular: true,
    },
    { code: "enterprise", name: "Enterprise", drivers: 500, texts: 10_000 },
  ],
  trialDays: 14,
  vatPercent: 15,
  supportEmail: "support@example.com",
};

export const signUpChoices: SignUpChoices = {
  towns: ["Adama", "Addis Ababa", "Bahir Dar", "Dire Dawa", "Hawassa", "Mekelle"],
  trialDays: 14,
  trialDrivers: 10,
  plans: [
    { code: "starter", name: "Starter", monthlySantim: 250000, annualSantim: 2500000 },
    { code: "business", name: "Business", monthlySantim: 900000, annualSantim: 9000000 },
  ],
};

// Questions to Kiflet.
export const questions: Schema<"TicketSummary">[] = [
  ["A driver can’t sign in", "open", "Open", 1, 25],
  ["Paying by bank transfer", "answered", "Answered", 4, 60 * 26],
  [
    "How do I import last month’s loads from our spreadsheet?",
    "closed",
    "Closed",
    3,
    60 * 24 * 12,
  ],
].map(([subject, code, label, messages, minutes], i) => {
  const at = new Date(now.getTime() - Number(minutes) * 60_000).toISOString();
  return {
    id: String(i + 1),
    number: 140 - i,
    subject: String(subject),
    status: { code: String(code), label: String(label) },
    opened_by: i === 1 ? "" : "Dawit Bekele",
    messages: Number(messages),
    created_at: at,
    updated_at: at,
  };
});

// Thirty days of deliveries.
export const report: Schema<"Report"> = {
  from: "2026-11-25",
  to: "2026-12-24",
  presets: [
    { label: "Last 7 days", from: "2026-12-18", to: "2026-12-24" },
    { label: "Last 30 days", from: "2026-11-25", to: "2026-12-24" },
    { label: "This month", from: "2026-12-01", to: "2026-12-24" },
    { label: "Last month", from: "2026-11-01", to: "2026-11-30" },
    { label: "Last 90 days", from: "2026-09-26", to: "2026-12-24" },
    { label: "This year", from: "2026-01-01", to: "2026-12-24" },
  ],
  options: {
    drivers: [
      { id: "1", name: "Abebe Girma" },
      { id: "2", name: "Tigist Haile" },
    ],
    towns: ["Adama", "Addis Ababa", "Dessie", "Djibouti", "Mekelle"],
  },
  summary: {
    booked: 131,
    delivered: 118,
    on_time: 88,
    with_due_time: 104,
    on_time_rate: 88 / 104,
    average_transit_hours: 21.4,
    with_proof: 116,
    issues: 7,
    cancelled: 5,
  },
  group: "day",
  periods: [
    3, 5, 4, 6, 2, 0, 4, 7, 5, 3, 6, 4, 0, 5, 8, 4, 3, 6, 5, 1, 4, 5, 3, 7, 4, 2, 0, 5, 4,
    3,
  ].map((delivered, i) => ({
    start: new Date(Date.UTC(2026, 10, 25 + i)).toISOString().slice(0, 10),
    delivered,
    on_time: Math.max(0, delivered - (i % 3)),
  })),
  drivers: [
    {
      id: "1",
      name: "Abebe Girma",
      delivered: 41,
      on_time_rate: 0.88,
      average_transit_hours: 19.2,
      issues: 1,
    },
    {
      id: "2",
      name: "Tigist Haile",
      delivered: 0,
      on_time_rate: null,
      average_transit_hours: null,
      issues: 0,
    },
  ],
  routes: [
    {
      origin: "Djibouti",
      destination: "Addis Ababa",
      delivered: 52,
      on_time_rate: 0.79,
      average_transit_hours: 49.6,
    },
    {
      origin: "Addis Ababa",
      destination: "Mekelle",
      delivered: 18,
      on_time_rate: 0.94,
      average_transit_hours: 26.1,
    },
  ],
  customers: [
    {
      name: "Merkato Cement Traders",
      phone: "0911223344",
      shipments: 34,
      delivered: 31,
      last_shipment_at: "2026-12-23T09:00:00Z",
    },
    {
      name: "Adama Flour Mill",
      phone: "0922334455",
      shipments: 12,
      delivered: 12,
      last_shipment_at: "2026-12-20T09:00:00Z",
    },
  ],
  cancellations: [
    {
      reason: { code: "customer_cancelled", label: "Customer cancelled" },
      cancelled: 4,
      after_departure: 0,
    },
    {
      reason: { code: "vehicle_unavailable", label: "No truck available" },
      cancelled: 1,
      after_departure: 1,
    },
  ],
};

export const auditEntries: Schema<"AuditEntry">[] = [
  {
    who: "Dawit Bekele",
    action: { code: "login", label: "Signed in" },
    subject: { type: "staff", id: "1", name: "Dawit Bekele" },
    changes: [],
    ip: "196.188.12.40",
  },
  {
    who: "Dawit Bekele",
    action: { code: "driver_updated", label: "Edited a driver" },
    subject: { type: "driver", id: "2", name: "Abebe Girma" },
    changes: [
      { field: "phone", from: "0911223345", to: "0911223354" },
      { field: "licence expires on", from: null, to: "2028-03-14" },
    ],
    ip: "196.188.12.40",
  },
  {
    who: null,
    action: { code: "login_failed", label: "Failed sign-in" },
    subject: null,
    changes: [],
    ip: "41.72.96.1",
  },
  {
    who: null,
    action: { code: "retention", label: "Removed old customer details" },
    subject: null,
    changes: [{ field: "shipments", from: null, to: "12" }],
    ip: "",
  },
].map((entry, i) => ({
  ...entry,
  id: String(i + 1),
  at: new Date(now.getTime() - i ** 3 * 3_600_000).toISOString(),
}));

const DISPATCHER = { code: "dispatcher", label: "Dispatcher" };
const MANAGER = { code: "fleet_manager", label: "Fleet manager" };
const ADMIN = { code: "admin", label: "Administrator" };

const member = (
  id: string,
  name: string,
  more: Partial<Schema<"TeamMember">> = {},
): Schema<"TeamMember"> => ({
  id,
  name,
  email: `${name.split(" ")[0]!.toLowerCase()}@abay.example`,
  phone: null,
  role: DISPATCHER,
  you: false,
  active: true,
  invited_at: "2026-09-01T07:00:00Z",
  last_sign_in_at: new Date(now.getTime() - 42 * 60_000).toISOString(),
  details_removed_at: null,
  actions: ["edit", "change_role", "reset_password", "deactivate"],
  ...more,
});

const left = { active: false, last_sign_in_at: "2026-10-02T07:00:00Z" };

export const team: Schema<"Team"> = {
  members: [
    member("1", "Dawit Bekele", { you: true, role: ADMIN, actions: ["edit"] }),
    member("2", "Hirut Alemu", { phone: "0911039463", role: MANAGER }),
    member("3", "Mahlet Desta"),
  ],
  waiting: [
    member("4", "Rahel Girma", {
      phone: "0911072811",
      email: null,
      last_sign_in_at: null,
      invited_at: new Date(now.getTime() - 3 * 86_400_000).toISOString(),
    }),
  ],
  former: [
    member("5", "Samuel Tesfaye", {
      ...left,
      actions: ["edit", "change_role", "reset_password", "reactivate", "anonymise"],
    }),
    member("6", "Former staff member", {
      ...left,
      email: null,
      details_removed_at: "2026-11-20T09:00:00Z",
      actions: [],
    }),
  ],
  roles: [
    {
      ...DISPATCHER,
      can: "Books and assigns shipments, follows them on the map, deals with alerts.",
    },
    { ...MANAGER, can: "Everything a dispatcher does, plus drivers and vehicles." },
    {
      ...ADMIN,
      can: "Everything, including the team, billing, settings, alert rules and the audit log.",
    },
  ],
};

export const password: Schema<"Credential"> = {
  kind: "password",
  value: "mofa-7K3M-dire",
  texted_to: "0911 ••• 811",
  sign_in_as: "0911072811",
  sign_in_at: "https://app.kiflet.example/login",
};

const VALID = { code: "valid", label: "Valid" };
const DUE = { code: "due", label: "Runs out soon" };
const LAPSED = { code: "lapsed", label: "Ran out" };
const HEAVY = { code: "heavy_truck", label: "Heavy truck (over 15 t)" };
export const vehicleTypes = [
  { code: "medium_truck", label: "Medium truck (7–15 t)" },
  HEAVY,
  { code: "trailer", label: "Truck and trailer" },
];

const paper = (until: string, state = VALID) => ({ until, state });

const vehicle = (
  id: string,
  plate: string,
  group: Schema<"VehicleRow">["group"],
  drivers: string,
  more: Partial<Schema<"VehicleRow">> = {},
): Schema<"VehicleRow"> => ({
  id,
  plate,
  type: HEAVY,
  capacity_kg: 25_000,
  group,
  drivers,
  insurance: paper("2027-10-22"),
  inspection: paper("2027-03-11"),
  actions: ["edit"],
  ...more,
});

const ROAD = { code: "road", label: "On the road" };

export const fleet: Schema<"Vehicles"> = {
  tabs: [
    { code: "all", label: "All", count: 64 },
    { ...ROAD, count: 38 },
    { code: "booked", label: "Waiting to leave", count: 9 },
    { code: "available", label: "Available", count: 15 },
    { code: "out", label: "Out of service", count: 2 },
    { code: "papers", label: "Papers due", count: 2 },
  ],
  capacity_kg: 1_480_000,
  papers_due: [
    {
      vehicle: { id: "2", plate: "3-B33210 AA" },
      paper: { code: "insurance", label: "Insurance" },
      until: "2026-12-20",
      state: LAPSED,
      on_road: true,
      drivers: "Yonas Tadesse",
    },
    {
      vehicle: { id: "3", plate: "2-C77881 OR" },
      paper: { code: "inspection", label: "Annual inspection (ቦሎ)" },
      until: "2027-01-04",
      state: DUE,
      on_road: false,
      drivers: "",
    },
  ],
  vehicles: [
    vehicle("1", "3-A47210 AA", ROAD, "Abebe Girma"),
    vehicle("2", "3-B33210 AA", ROAD, "Yonas Tadesse", {
      insurance: paper("2026-12-20", LAPSED),
    }),
    vehicle("3", "2-C77881 OR", { code: "booked", label: "Waiting to leave" }, "", {
      type: vehicleTypes[0],
      capacity_kg: 12_000,
      inspection: paper("2027-01-04", DUE),
    }),
    vehicle("4", "3-D11604 AM", { code: "available", label: "Available" }, "Hana Girma", {
      type: null,
      capacity_kg: null,
      insurance: null,
      inspection: null,
    }),
    vehicle("5", "UN 0142", { code: "out", label: "Out of service" }, ""),
  ],
  page: 1,
  per_page: 5,
  total: 64,
  actions: ["add_vehicle"],
};

export const recent: Schema<"ShipmentLine">[] = [
  {
    id: "1",
    tracking_number: "ET-20261224-MWFZPRQ7HP",
    customer: "Adama Flour Mill",
    driver: "Abebe Girma",
    origin: "Addis Ababa",
    destination: "Mekelle",
    status: { code: "in_transit", label: "In transit" },
    created_at: "2026-12-24T06:44:00Z",
    delivered_at: null,
  },
  {
    id: "2",
    tracking_number: "ET-20261215-RJSTZ6YV41",
    customer: "Jimma Coffee Export",
    driver: null,
    origin: "Adama",
    destination: "Addis Ababa",
    status: { code: "delivered", label: "Delivered" },
    created_at: "2026-12-15T10:42:00Z",
    delivered_at: "2026-12-15T19:08:00Z",
  },
];

export const oneVehicle: Schema<"VehicleDetail"> = {
  id: "1",
  plate: "3-A47210 AA",
  type: HEAVY,
  capacity_kg: 25_000,
  in_service: true,
  insurance: paper("2027-10-22"),
  inspection: paper("2027-01-04", DUE),
  drivers: [
    { id: "1", name: "Abebe Girma", active: true },
    { id: "9", name: "Samuel Tesfaye", active: false },
  ],
  recent_shipments: recent,
  actions: ["edit"],
};

const ONLINE = { code: "live", label: "Online now" };
const OFFLINE = { code: "offline", label: "Offline" };
const TRIP = { code: "trip", label: "On a trip" };
const FREE = { code: "available", label: "Available" };

const rostered = (
  id: string,
  name: string,
  more: Partial<Schema<"RosterDriver">> = {},
): Schema<"RosterDriver"> => ({
  id,
  name,
  phone: `091234560${id}`,
  group: TRIP,
  current_load: {
    id,
    tracking_number: "ET-20261224-MWFZPRQ7HP",
    status: status("in_transit"),
  },
  active_loads: 1,
  vehicle: { id, plate: "3-A47210 AA" },
  connection: ONLINE,
  last_sync_at: new Date(now.getTime() - 4 * 60_000).toISOString(),
  battery: 64,
  location_off: false,
  last_seen: { town: "Awash", inside: false, at: now.toISOString() },
  licence: paper("2029-06-13"),
  actions: ["edit"],
  ...more,
});

const expiring = rostered("3", "Yonas Tadesse", {
  licence: paper("2027-01-09", DUE),
  actions: ["edit", "remind_licence"],
});

export const roster: Schema<"DriverRoster"> = {
  tabs: [
    { code: "all", label: "All", count: 62 },
    { ...TRIP, count: 41 },
    { ...FREE, count: 14 },
    { code: "off", label: "Off duty", count: 7 },
    { code: "inactive", label: "Deactivated", count: 3 },
  ],
  places: { used: 62, allowed: 100, plan: "Business" },
  licences_due: [
    rostered("2", "Hana Girma", {
      licence: paper("2026-12-20", LAPSED),
      actions: ["edit", "remind_licence"],
    }),
    expiring,
  ],
  drivers: [
    rostered("1", "Abebe Girma", { active_loads: 2 }),
    rostered("2", "Hana Girma", {
      group: FREE,
      current_load: null,
      active_loads: 0,
      last_seen: { town: "Addis Ababa", inside: true, at: now.toISOString() },
      licence: paper("2026-12-20", LAPSED),
    }),
    expiring,
    rostered("4", "Bereket Alemu", {
      connection: OFFLINE,
      last_sync_at: new Date(now.getTime() - 5 * 3_600_000).toISOString(),
      battery: 12,
      location_off: true,
      vehicle: null,
    }),
    rostered("5", "Samuel Tesfaye", {
      group: { code: "off", label: "Off duty" },
      current_load: null,
      active_loads: 0,
      connection: { code: "never", label: "Never online" },
      last_sync_at: null,
      battery: null,
      last_seen: null,
      licence: null,
    }),
  ],
  page: 2,
  per_page: 5,
  total: 62,
  actions: ["message_drivers", "add_driver"],
};

export const oneDriver: Schema<"DriverDetail"> = {
  id: "3",
  name: "Yonas Tadesse",
  phone: "0912345603",
  active: true,
  details_removed_at: null,
  group: TRIP,
  vehicle: { id: "2", plate: "3-B33210 AA" },
  licence: paper("2027-01-09", DUE),
  figures: {
    active_loads: 1,
    delivered_today: 0,
    delivered_this_month: 14,
    delivered_in_all: 212,
  },
  last_30_days: {
    delivered: 16,
    on_time: 13,
    with_due_time: 15,
    on_time_rate: 13 / 15,
    average_transit_hours: 15.6,
    issues: 1,
  },
  position: {
    lat: 9.09,
    lng: 40.43,
    at: new Date(now.getTime() - 4 * 60_000).toISOString(),
    speed_kph: 61,
  },
  recent_shipments: recent,
  app: {
    connection: ONLINE,
    last_sync_at: new Date(now.getTime() - 60_000).toISOString(),
    battery: 44,
    location_off: false,
    power_saving: true,
    waiting: 3,
    storage_kb: 49_152,
    language: "am",
    clock_off_by_seconds: 312,
    facts: [
      { name: "App", value: "Installed, version 1.0.0", warn: false },
      { name: "Location permission", value: "Only while the app is open", warn: true },
    ],
  },
  last_sign_in_at: "2026-12-24T05:00:00Z",
  reports: [{ id: "1", at: "2026-12-23T12:00:00Z", app_version: "1.0.0" }],
  actions: ["edit", "reset_pin", "deactivate", "remind_licence"],
};

export const driverOptions: Schema<"DriverOptions"> = {
  vehicles: [
    { id: "1", plate: "3-A47210 AA", type: HEAVY },
    { id: "3", plate: "2-C77881 OR", type: null },
  ],
  places: roster.places,
};

export const pin: Schema<"Credential"> = {
  kind: "pin",
  value: "482915",
  texted_to: "0912 ••• 603",
  sign_in_as: "0912345603",
  sign_in_at: "https://app.kiflet.example/driver",
};

export const broadcasts: Schema<"Broadcasts"> = {
  recipients: [
    {
      id: "1",
      name: "Abebe Girma",
      connection: ONLINE,
      last_sync_at: new Date(now.getTime() - 60_000).toISOString(),
      loads: 2,
      by_sms: false,
    },
    {
      id: "4",
      name: "Bereket Alemu",
      connection: OFFLINE,
      last_sync_at: null,
      loads: 1,
      by_sms: true,
    },
  ],
  quick_messages: [
    "Call the office as soon as you can.",
    "The road ahead is closed. Wait for instructions.",
    "Checkpoint delays reported ahead. Drive carefully.",
  ],
  sent: [
    {
      id: "1",
      body: "The road at Awash is closed until 16:00. Wait at Metehara.",
      sender: "Hirut Alemu",
      at: new Date(now.getTime() - 3 * 3_600_000).toISOString(),
      drivers: 17,
      by_sms: 3,
    },
  ],
};

const NORMAL = { code: "normal", label: "Normal" };
const cargo = (description: string, weight_kg = 0, pieces = 0, unit = "") => ({
  description,
  weight_kg,
  pieces,
  unit,
});

export const booking: BookingValues = {
  customer_name: "Mekelle Steel Works",
  customer_phone: "0922334455",
  has_receiver: "on",
  consignee_name: "Tana Wholesale",
  consignee_phone: "0918330022",
  origin_city: "Addis Ababa",
  origin_address: "Kality industrial zone, gate 3",
  destination_city: "Mekelle",
  destination_address: "Industrial park",
  destination_lat: "13.51",
  destination_lng: "39.49",
  planned_pickup: "2026-12-25T06:00",
  estimated_delivery: "",
  cargo_description: "Steel rebar, 12 mm",
  cargo_weight: "18000",
  cargo_pieces: "450 bars",
  cargo_value: "1450000",
  special_instructions: "Ask for Selam at the gate.",
  priority: "high",
  driver_id: "1",
};

export const estimate: Schema<"Estimate"> = {
  road_km: 782,
  hours: 19.4,
  leaves_at: tomorrow("06:00"),
  arrives_at: "2026-12-25T22:24:00Z",
  from_history: true,
};

const boarded = (
  n: number,
  code: string,
  more: Partial<Schema<"BoardShipment">> = {},
): Schema<"BoardShipment"> => ({
  id: `${n}`,
  tracking_number: `ET-20261224-MWFZPRQ7H${n}`,
  status: status(code),
  status_reason: null,
  priority: NORMAL,
  origin: { town: "Addis Ababa", address: "Kality industrial zone, gate 3" },
  destination: { town: "Mekelle", address: "Industrial park" },
  customer: { name: "Mekelle Steel Works", phone: "0922334455" },
  receiver: null,
  driver: {
    id: "1",
    name: "Abebe Girma",
    connection: ONLINE,
    last_sync_at: new Date(now.getTime() - 60_000).toISOString(),
  },
  vehicle: { id: "1", plate: "3-A47210 AA" },
  cargo: cargo("Steel rebar, 12 mm", 18_000, 450, "bars"),
  progress: 57,
  due: today("19:00"),
  late: false,
  delivered_at: null,
  created_at: "2026-12-23T06:00:00Z",
  tracking_url: "/track/ET-20261224-MWFZPRQ7HP",
  actions: ["update", "assign", "cancel"],
  ...more,
});

const waiting = { driver: null, vehicle: null, progress: null };

export const board: Schema<"ShipmentBoard"> = {
  tabs: [
    { code: "all", label: "All", count: 1312 },
    { code: "pending", label: "Unassigned", count: 4 },
    { code: "active", label: "Active", count: 38 },
    { code: "attention", label: "Needs attention", count: 3 },
    { code: "delivered", label: "Delivered", count: 1254 },
    { code: "cancelled", label: "Cancelled", count: 13 },
  ],
  shipments: [
    boarded(1, "pending", {
      ...waiting,
      priority: { code: "high", label: "High" },
      due: tomorrow("09:00"),
      receiver: { name: "Tana Wholesale", phone: "0918330022" },
    }),
    boarded(2, "in_transit"),
    boarded(3, "delayed", {
      status_reason: { code: "checkpoint", label: "Checkpoint queue" },
      due: today("12:00"),
      late: true,
    }),
    boarded(4, "issue", {
      priority: { code: "urgent", label: "Urgent" },
      status_reason: { code: "breakdown", label: "Vehicle breakdown" },
      destination: { town: null, address: "Km 214, the Djibouti road" },
      progress: 44,
      driver: {
        id: "4",
        name: "Bereket Alemu",
        connection: OFFLINE,
        last_sync_at: new Date(now.getTime() - 5 * 3_600_000).toISOString(),
      },
      vehicle: null,
    }),
    boarded(5, "delivered", {
      progress: 100,
      delivered_at: today("08:20"),
      cargo: cargo(""),
      actions: [],
    }),
    boarded(6, "cancelled", {
      ...waiting,
      status_reason: { code: "customer_request", label: "The customer asked" },
      due: null,
      actions: ["reopen"],
    }),
  ],
  page: 1,
  per_page: 25,
  total: 1312,
  actions: ["book", "import", "assign"],
};

export const waitingBoard: Schema<"ShipmentBoard"> = {
  ...board,
  shipments: [1, 2, 3].map((n) => boarded(n, "pending", waiting)),
  total: 3,
};

const ADAMA = {
  name: "Adama",
  other_names: ["Nazareth", "Nazret"],
  region: "Oromia",
  lat: 8.54,
  lng: 39.27,
};

export const shipmentFilters: Schema<"ShipmentFilters"> = {
  statuses,
  priorities: [
    NORMAL,
    { code: "high", label: "High" },
    { code: "urgent", label: "Urgent" },
  ],
  drivers: [
    { id: "1", name: "Abebe Girma", active: true },
    { id: "9", name: "Tesfaye Bekele", active: false },
  ],
  vehicles: [{ id: "1", plate: "3-A47210 AA" }],
  towns: [ADAMA],
};

export const savedViews: Schema<"SavedView">[] = [
  { id: "1", name: "Late to Djibouti", query: "destination=Djibouti&sort=eta_asc" },
  { id: "2", name: "Urgent for Abebe", query: "driver=1&priority=urgent" },
];

export const shipmentOptions: Schema<"ShipmentOptions"> = {
  towns: [
    { name: "Addis Ababa", other_names: ["አዲስ አበባ"], region: "", lat: 9.01, lng: 38.76 },
    { name: "Mekelle", other_names: ["መቐለ"], region: "Tigray", lat: 13.5, lng: 39.47 },
    ADAMA,
  ],
  priorities: shipmentFilters.priorities,
  most_loads: 3,
  office_town: "Addis Ababa",
  texts_customer: true,
  drivers: [
    {
      id: "1",
      name: "Abebe Girma",
      active_loads: 2,
      vehicle_id: "1",
      disabled_reason: null,
    },
    {
      id: "2",
      name: "Hana Girma",
      active_loads: 0,
      vehicle_id: null,
      disabled_reason: { code: "licence_lapsed", label: "Licence ran out" },
    },
  ],
  vehicles: [
    { id: "1", plate: "3-A47210 AA", type: HEAVY, capacity_kg: 20_000 },
    { id: "3", plate: "2-C77881 OR", type: null, capacity_kg: null },
  ],
};

export const bookedShipment: Schema<"Shipment"> = {
  id: "1",
  tracking_number: "ET-20261224-MWFZPRQ7H1",
  status: status("assigned"),
  priority: NORMAL,
  origin: { city: "Addis Ababa", address: "Kality industrial zone, gate 3" },
  destination: { city: "Mekelle", address: "Industrial park" },
  customer: { name: "Mekelle Steel Works", phone: "0922334455" },
  receiver: null,
  cargo: cargo("Steel rebar, 12 mm", 18_000, 450, "bars"),
  driver_id: "1",
  estimated_delivery: "2026-12-25T22:24:00Z",
  tracking_url: "/track/ET-20261224-MWFZPRQ7H1",
  actions: ["update", "assign", "unassign", "cancel"],
  version: 3,
  created_at: "2026-12-23T06:00:00Z",
  updated_at: "2026-12-23T06:00:00Z",
};
