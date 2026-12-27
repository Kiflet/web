// The settings of a made-up company, as the API answers them.
import type { Schema } from "@kiflet/api";

const ago = (minutes: number) =>
  new Date(Date.parse("2026-12-24T14:20:00+03:00") - minutes * 60_000).toISOString();
const DAY = 24 * 60;

const texts: [code: string, label: string, en: string, am: string][] = [
  [
    "created",
    "When it's booked",
    "Abay Freight: your shipment from Addis Ababa to Dire Dawa is booked. Follow it: https://app.kiflet.example/track",
    "አባይ ፍሬይት፦ ከአዲስ አበባ ወደ ድሬዳዋ የሚሄደው ጭነትዎ ተመዝግቧል። ይከታተሉ፦ https://app.kiflet.example/track",
  ],
  [
    "dispatched",
    "When the trip starts",
    "Abay Freight: your shipment has left Addis Ababa and is due in Dire Dawa tomorrow at 14:00.",
    "አባይ ፍሬይት፦ ጭነትዎ ከአዲስ አበባ ተነስቷል፤ ነገ 8:00 ሰዓት ድሬዳዋ ይደርሳል።",
  ],
  [
    "cancelled",
    "If it's cancelled",
    "Abay Freight: your shipment to Dire Dawa is cancelled. Questions? Call 0911000001.",
    "አባይ ፍሬይት፦ ወደ ድሬዳዋ የሚሄደው ጭነትዎ ተሰርዟል። ለጥያቄ 0911000001 ይደውሉ።",
  ],
];

export const settings: Schema<"CompanySettings"> = {
  name: "Abay Freight PLC",
  tin: "0012345678",
  contact_phone: "0911000001",
  contact_email: "office@abay.et",
  region_city: "Addis Ababa",
  sms_on_created: true,
  sms_on_dispatched: true,
  sms_on_delayed: true,
  sms_on_arrived: false,
  sms_on_delivered: true,
  sms_on_cancelled: true,
  customer_language: "en",
  sms_driver_on_assign: true,
  max_active_per_driver: 5,
  alert_on_delivery: false,
  languages: [
    { code: "en", name: "English" },
    { code: "am", name: "አማርኛ" },
  ],
  previews: texts.flatMap(([code, label, en, am]) =>
    Object.entries({ en, am }).map(([language, body]) => ({
      text: { code, label },
      language,
      body,
      characters: body.length,
      parts: Math.ceil(body.length / (language === "en" ? 160 : 70)),
    })),
  ),
  towns: ["Adama", "Addis Ababa", "Dire Dawa", "Mekelle"].map((name) => ({
    name,
    other_names: [],
    region: name,
    lat: 9,
    lng: 38.7,
  })),
  plan: { code: "growth", label: "Growth" },
  driver_app_url: "https://app.kiflet.example/driver",
  kept_days: 365,
};

const key = (id: string, name: string, of: Partial<Schema<"ApiKey">>) => ({
  id,
  name,
  prefix: `kfl_${id}x7Qm`,
  created_at: ago(40 * DAY),
  last_used_at: null,
  revoked_at: null,
  actions: ["revoke"],
  ...of,
});

export const apiKeys: Schema<"ApiKeys"> = {
  keys: [
    key("1", "Warehouse system", { last_used_at: ago(4) }),
    key("2", "Monthly report", {}),
    key("3", "Old warehouse system", { revoked_at: ago(12 * DAY), actions: [] }),
  ],
  most: 10,
  base_url: "https://app.kiflet.example/api/v1",
  specification_url: "https://app.kiflet.example/api/v1/openapi.json",
};

const events: Schema<"CodeLabel">[] = [
  { code: "shipment.created", label: "A shipment is booked" },
  { code: "shipment.status_changed", label: "A shipment's status changes" },
  { code: "shipment.delivered", label: "A shipment is delivered" },
  {
    code: "shipment.issue_reported",
    label: "A problem is reported, by the driver or the receiver",
  },
];

export const webhook: Schema<"Webhook"> = {
  id: "1",
  url: "https://erp.abay.example/hooks/kiflet",
  events: events.slice(1),
  active: true,
  created_at: ago(30 * DAY),
  last_delivered_at: ago(6),
  failed_this_week: 2,
  actions: ["edit", "test", "pause", "delete"],
};

export const webhooks: Schema<"Webhooks"> = {
  webhooks: [
    webhook,
    {
      ...webhook,
      id: "2",
      url: "https://hooks.customer-portal.example/a-rather-long-address/for/shipments",
      events: events.slice(2, 3),
      active: false,
      last_delivered_at: null,
      failed_this_week: 0,
    },
  ],
  events,
  most: 5,
};

const sent = (
  id: string,
  status: Schema<"CodeLabel">,
  minutes: number,
  of: Partial<Schema<"WebhookDelivery">>,
): Schema<"WebhookDelivery"> => ({
  id,
  message_id: `5f2b7c1e-0000-4000-8000-00000000000${id}`,
  event: events[1]!,
  shipment: { id: "1", tracking_number: `ET-20261223-${id}F2KQ8W3ZR` },
  at: ago(minutes),
  status,
  attempts: 1,
  next_attempt_at: null,
  response_status: 200,
  response_body: "ok",
  error: null,
  took_ms: 182,
  payload: {
    type: "shipment.status_changed",
    timestamp: ago(minutes),
    data: { shipment: { tracking_number: `ET-20261223-${id}F2KQ8W3ZR` } },
  },
  actions: ["resend"],
  ...of,
});

export const deliveries: Schema<"WebhookDeliveries"> = {
  deliveries: [
    sent("1", { code: "retrying", label: "Trying again" }, 6, {
      attempts: 2,
      next_attempt_at: ago(-5),
      response_status: 503,
      response_body: "Service unavailable",
      error: "It answered 503.",
      actions: [],
    }),
    sent("2", { code: "delivered", label: "Delivered" }, 60, {}),
    sent("3", { code: "failed", label: "Failed" }, 26 * 60, {
      attempts: 7,
      response_status: null,
      response_body: null,
      took_ms: null,
      error: "No answer within 10 seconds.",
    }),
    sent("4", { code: "delivered", label: "Delivered" }, 3 * DAY, {
      event: { code: "test", label: "A test" },
      shipment: null,
    }),
  ],
  page: 1,
  per_page: 25,
  more: true,
};

const text = (
  id: string,
  minutes: number,
  of: Partial<Schema<"SmsMessage">>,
): Schema<"SmsMessage"> => ({
  id,
  incoming: false,
  phone: "0911 •••• 45",
  body: "Abay Freight: your shipment has left Addis Ababa and is due in Dire Dawa tomorrow at 14:00.",
  shipment: { id: "1", tracking_number: "ET-20261223-4F2KQ8W3ZR" },
  status: { code: "delivered", label: "Delivered" },
  error: null,
  attempts: 1,
  parts: 1,
  at: ago(minutes),
  delivered_at: ago(minutes),
  ...of,
});

export const smsLog: Schema<"SmsLog"> = {
  messages: [
    text("1", 3, {}),
    text("2", 20, {
      incoming: true,
      phone: "0912 •••• 01",
      body: "ET 4F2K 3",
      status: { code: "received", label: "Received" },
      delivered_at: null,
    }),
    text("3", 50, { body: null, shipment: null, parts: 1 }),
    text("4", 90, {
      status: { code: "undelivered", label: "Not delivered" },
      error: "The phone was switched off.",
      attempts: 3,
      parts: 2,
      delivered_at: null,
    }),
  ],
  page: 1,
  per_page: 50,
  total: 1204,
  number: "8202",
  report_codes: [
    { code: "1", label: "Departed" },
    { code: "2", label: "Delayed" },
    { code: "3", label: "Arrived" },
    { code: "4", label: "Delivered" },
    { code: "5", label: "Problem" },
  ],
  can_simulate: true,
};
