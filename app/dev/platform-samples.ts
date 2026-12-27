// What Kiflet's operator sees of made-up companies, as the API answers it.
import type { Schema } from "@kiflet/api";

import { invoices } from "./billing-samples";
import { standing } from "./samples";

type Row = Schema<"CompanyRow">;
type Coded = Schema<"CodeLabel">;

export const base = "/dev/platform";

const at = (day: string, time = "09:00") => `${day}T${time}:00+03:00`;
const code = (code: string, label: string): Coded => ({ code, label });
const monthly = code("monthly", "Monthly");
const paid = code("paid", "Paid");

const abay: Row = {
  id: "1",
  name: "Abay Freight PLC",
  city: "Addis Ababa",
  phone: "0911000001",
  since: at("2026-10-08"),
  active: true,
  plan: code("business", "Business"),
  cycle: monthly,
  standing: standing({
    state: "past_due",
    invoice: { number: "KIF-2026-0212", due_at: at("2026-12-22") },
    read_only_at: at("2026-12-29"),
  }),
  period_end: at("2027-01-08"),
  next_plan: null,
  offer: null,
  drivers: { used: 17, allowed: 50 },
  staff: 6,
  shipments_30_days: 171,
  last_shipment_at: at("2026-12-24", "13:52"),
};

const rows: Row[] = [
  {
    ...abay,
    id: "2",
    name: "Gibe Haulage",
    city: "Jimma",
    phone: "0917000002",
    since: at("2026-12-19"),
    plan: code("trial", "Free trial"),
    cycle: null,
    standing: standing({
      state: "trialing",
      days_left: 9,
      trial_ends_at: at("2027-01-02"),
    }),
    period_end: null,
    drivers: { used: 3, allowed: 10 },
    staff: 1,
    shipments_30_days: 6,
    last_shipment_at: at("2026-12-23", "10:05"),
  },
  abay,
  {
    ...abay,
    id: "3",
    name: "Tekeze Transport",
    city: "Mekelle",
    phone: "0914000003",
    since: at("2026-09-14"),
    cycle: code("annual", "Annual"),
    standing: standing({ state: "active" }),
    period_end: at("2027-09-14"),
    offer: { monthly_santim: 3_000_000, drivers: 200, texts: 10_000 },
    drivers: { used: 44, allowed: 50 },
    staff: 9,
    shipments_30_days: 402,
    last_shipment_at: at("2026-12-24", "14:11"),
  },
  {
    ...abay,
    id: "4",
    name: "Omo Valley Logistics",
    city: "Arba Minch",
    phone: null,
    since: at("2026-08-02"),
    active: false,
    plan: code("starter", "Starter"),
    standing: standing({
      state: "read_only",
      read_only: true,
      invoice: { number: "KIF-2026-0160", due_at: at("2026-11-16") },
    }),
    period_end: at("2026-12-02"),
    drivers: { used: 5, allowed: 10 },
    staff: 2,
    shipments_30_days: 0,
    last_shipment_at: null,
  },
];

export const companies: Schema<"PlatformCompanies"> = {
  companies: rows,
  page: 1,
  per_page: 20,
  total: rows.length,
  figures: { companies: 4, drivers: 69, shipments_30_days: 579 },
};

const open = invoices.open!;

const tickets: Schema<"TicketSummary">[] = [
  {
    id: "31",
    number: 31,
    subject: "A driver can’t sign in",
    status: code("open", "Waiting for an answer"),
    opened_by: "Dawit Bekele",
    messages: 3,
    created_at: at("2026-12-23", "08:12"),
    updated_at: at("2026-12-24", "13:40"),
  },
  {
    id: "24",
    number: 24,
    subject: "Our TIN on older invoices",
    status: code("closed", "Closed"),
    opened_by: "Selam Tesfaye",
    messages: 2,
    created_at: at("2026-12-02"),
    updated_at: at("2026-12-03"),
  },
];

const company: Schema<"PlatformCompany"> = {
  ...abay,
  email: "office@abay.et",
  tin: "0012345678",
  texts: { used: 2712, allowed: 3000 },
  invoices: [open, invoices.texts!],
  tickets,
  actions: ["offer", "suspend", "delete"],
};

export const companyPages: Record<string, Schema<"PlatformCompany">> = {
  "1": company,
  "2": {
    ...company,
    ...rows[0]!,
    email: null,
    tin: null,
    texts: { used: 14, allowed: 500 },
    invoices: [],
    tickets: [],
    actions: ["extend_trial", "offer", "suspend", "delete"],
  },
  "4": {
    ...company,
    ...rows[3]!,
    texts: { used: 0, allowed: 500 },
    offer: { monthly_santim: 3_000_000, drivers: 200, texts: 10_000 },
    actions: ["offer", "withdraw_offer", "restore", "delete"],
  },
};

const payment = (
  id: string,
  of: Partial<Schema<"PlatformPayment">> = {},
): Schema<"PlatformPayment"> => ({
  id,
  company: { id: "3", name: "Tekeze Transport" },
  invoice: { id: "KIF-2026-0204", number: "KIF-2026-0204" },
  provider: code("telebirr", "telebirr"),
  status: paid,
  amount_santim: 1_035_000,
  at: at("2026-12-23", "16:20"),
  reference: "KF7Q2M9XA41",
  payer_phone: "0914000003",
  note: null,
  refund_due: false,
  ...of,
});
const twice = payment("1", {
  refund_due: true,
  note: "Invoice KIF-2026-0204 was already paid, so this payment will be refunded.",
});

export const billing: Schema<"PlatformBilling"> = {
  recurring_santim: 2_050_000,
  paying: 3,
  collected_santim: 4_140_000,
  unpaid_santim: 1_322_500,
  overdue: 1,
  refunds: [twice],
  unpaid: [
    {
      company: { id: "2", name: "Gibe Haulage" },
      plan: code("starter", "Starter"),
      invoice: {
        ...open,
        id: "KIF-2026-0219",
        number: "KIF-2026-0219",
        kind: code("subscription", "First period"),
        status: code("open", "Open"),
        issued_at: at("2026-12-23"),
        due_at: at("2027-01-06"),
        total_santim: 287_500,
        lapses: true,
      },
    },
    { company: { id: "1", name: "Abay Freight PLC" }, plan: company.plan, invoice: open },
  ],
  payments: [
    twice,
    payment("2", {
      provider: code("bank", "Bank transfer"),
      reference: "FT26357XK2",
      payer_phone: null,
      at: at("2026-12-23", "11:02"),
    }),
    payment("3", {
      // It was deleted since.
      company: { id: null, name: "Baro Cargo" },
      invoice: { id: "KIF-2026-0177", number: "KIF-2026-0177" },
      status: code("failed", "Failed"),
      at: at("2026-12-19", "09:41"),
    }),
  ],
};

export const invoice: Schema<"PlatformInvoice"> = {
  company: { id: "1", name: "Abay Freight PLC" },
  invoice: { ...open, pay: null },
  actions: ["mark_paid", "cancel"],
};

export const inbox: Schema<"PlatformTickets"> = {
  tabs: [
    { code: "open", label: "Waiting for an answer", count: 2 },
    { code: "answered", label: "Answered", count: 5 },
    { code: "closed", label: "Closed", count: 24 },
    { code: "all", label: "All", count: 31 },
  ],
  tickets: [
    { company: { id: "1", name: "Abay Freight PLC" }, ticket: tickets[0]! },
    {
      company: { id: "2", name: "Gibe Haulage" },
      ticket: {
        ...tickets[0]!,
        id: "30",
        number: 30,
        subject: "Can we pay by the year from the start?",
        opened_by: "",
        messages: 1,
        updated_at: at("2026-12-24", "09:15"),
      },
    },
  ],
  page: 1,
  per_page: 20,
  total: 2,
};

export const question: Schema<"Ticket"> = {
  ...tickets[0]!,
  company: "Abay Freight PLC",
  messages: [
    {
      author: "Dawit Bekele",
      from_kiflet: false,
      body: "Mulugeta’s PIN isn’t taken since this morning.",
      at: at("2026-12-23", "08:12"),
    },
    {
      author: "Hanna Girma",
      from_kiflet: true,
      body: "Give them a new one from the driver’s page, with “New PIN”. Does it work then?",
      at: at("2026-12-23", "08:40"),
    },
    {
      author: "Dawit Bekele",
      from_kiflet: false,
      body: "It says that the account is locked.",
      at: at("2026-12-24", "13:40"),
    },
  ],
  actions: ["reply", "close"],
};

const entry = (
  id: string,
  action: Coded,
  of: Partial<Schema<"AuditEntry">> = {},
): Schema<"AuditEntry"> => ({
  id,
  at: at("2026-12-24", "13:58"),
  who: "Hanna Girma",
  action,
  subject: null,
  changes: [],
  ip: "196.188.32.7",
  ...of,
});

export const log: Schema<"PlatformAuditPage"> = {
  entries: [
    {
      company: { id: null, name: "Kiflet" },
      entry: entry("4", code("tenant_suspend", "Suspended a company"), {
        subject: { type: "company", id: "4", name: "Omo Valley Logistics" },
        changes: [{ field: "Active", from: "yes", to: "no" }],
      }),
    },
    {
      company: { id: "1", name: "Abay Freight PLC" },
      entry: entry("3", code("login", "Signed in"), {
        who: "Dawit Bekele",
        ip: "196.189.2.40",
        subject: { type: "person", id: "2", name: "Dawit Bekele" },
      }),
    },
    {
      company: null,
      entry: entry("2", code("login_failed", "Failed sign-in"), {
        who: null,
        ip: "41.90.7.12",
        changes: [{ field: "Tried", from: "", to: "admin@example.com" }],
      }),
    },
    {
      company: { id: "2", name: "Gibe Haulage" },
      entry: entry("1", code("invoice_issued", "Issued an invoice"), {
        who: null,
        ip: "",
        subject: { type: "invoice", id: "KIF-2026-0219", name: null },
      }),
    },
  ],
  next: "older",
  actions: [
    code("login_failed", "Failed sign-in"),
    code("login", "Signed in"),
    code("tenant_suspend", "Suspended a company"),
  ],
};

const job = (
  name: string,
  label: string,
  every_seconds: number,
  of: Partial<Schema<"HealthJob">> = {},
): Schema<"HealthJob"> => ({
  job: code(name, label),
  state: code("ok", "OK"),
  every_seconds,
  last_run_at: at("2026-12-24", "14:19"),
  took_ms: 12,
  runs: 20_412,
  failures: 3,
  error: null,
  last_ok_at: at("2026-12-24", "14:19"),
  ...of,
});

const well: Schema<"PlatformHealth"> = {
  version: "0.12.0",
  started_at: at("2026-12-21", "22:10"),
  live_connections: 14,
  database: {
    reply_ms: 0.84,
    size_bytes: 2_870_000_000,
    connections_open: 12,
    connections_used: 3,
    schema_version: 87,
    schema_needed: 87,
  },
  jobs: [
    job("alerts", "Alerts", 60, { took_ms: 41 }),
    job("sms", "Sending texts", 5),
    job("billing", "Invoices", 3600, { took_ms: 220, runs: 1_640 }),
  ],
  events: { waiting: 0, oldest_seconds: 0 },
  messages: [
    {
      channel: code("sms", "Text messages"),
      status: code("delivered", "Delivered"),
      count: 1_284,
      oldest_at: at("2026-12-23", "14:31"),
    },
    {
      channel: code("email", "Email"),
      status: code("failed", "Failed"),
      count: 1,
      oldest_at: at("2026-12-24", "08:02"),
    },
  ],
  services: [
    {
      service: code("sms", "Text messages"),
      provider: "ethiotelecom",
      state: code("live", "Live"),
    },
    { service: code("email", "Email"), provider: "smtp", state: code("live", "Live") },
    {
      service: code("payments", "Payments"),
      provider: "telebirr,cbebirr",
      state: code("sandbox", "Sandbox"),
    },
  ],
  storage: {
    place: "s3",
    bucket: "kiflet-files",
    free_bytes: null,
    total_bytes: null,
    low: false,
  },
  last_backup_at: at("2026-12-24", "02:00"),
  tickets_waiting: 2,
};

export const healths: Record<string, Schema<"PlatformHealth">> = {
  well,
  trouble: {
    ...well,
    database: { ...well.database, schema_version: 86 },
    jobs: [
      job("alerts", "Alerts", 60, {
        state: code("not_running", "Not running"),
        last_run_at: at("2026-12-24", "11:02"),
      }),
      job("sms", "Sending texts", 5, {
        state: code("failing", "Failing"),
        error: "the provider answered 503",
        last_ok_at: at("2026-12-24", "13:55"),
        failures: 212,
      }),
      ...well.jobs.slice(2),
    ],
    events: { waiting: 1_204, oldest_seconds: 5_400 },
    storage: {
      place: "local",
      bucket: null,
      free_bytes: 900_000_000,
      total_bytes: 64_000_000_000,
      low: true,
    },
    last_backup_at: null,
  },
};
