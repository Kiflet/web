// The billing of a made-up company, as the API answers it.
import type { Schema } from "@kiflet/api";

import { standing } from "./samples";

type Billing = Schema<"Billing">;
type Coded = Schema<"CodeLabel">;

const kinds = {
  subscription: { code: "subscription", label: "First period" },
  upgrade: { code: "upgrade", label: "Upgrade" },
  renewal: { code: "renewal", label: "Renewal" },
  usage: { code: "usage", label: "Text messages" },
};
const monthly: Coded = { code: "monthly", label: "Monthly" };
const telebirr: Coded = { code: "telebirr", label: "telebirr" };
const cbebirr: Coded = { code: "cbebirr", label: "CBE Birr" };
const paid: Coded = { code: "paid", label: "Paid" };
const overdue: Coded = { code: "overdue", label: "Overdue" };
const at = (day: string) => `${day}T09:00:00+03:00`;

const summary = (
  number: string,
  kind: keyof typeof kinds,
  issued: string,
  total_santim: number,
  of: Partial<Schema<"InvoiceSummary">> = {},
): Schema<"InvoiceSummary"> => ({
  id: number,
  number,
  kind: kinds[kind],
  status: paid,
  issued_at: at(issued),
  due_at: at(issued),
  paid_at: at(issued),
  total_santim,
  lapses: false,
  ...of,
});
const late = summary("KIF-2026-0212", "renewal", "2026-12-08", 1_035_000, {
  status: overdue,
  due_at: at("2026-12-22"),
  paid_at: null,
});

const offer = (
  code: string,
  label: string,
  monthly_santim: number | null,
  drivers: number,
  texts: number,
  of: Partial<Schema<"PlanOffer">> = {},
): Schema<"PlanOffer"> => ({
  code,
  label,
  monthly_santim,
  annual_santim: monthly_santim && monthly_santim * 10,
  drivers,
  texts,
  current: false,
  next: false,
  change: null,
  blocked: null,
  ...of,
});

const bank_details = "Commercial Bank of Ethiopia, 1000 0000 0000 0, Kiflet";

const active: Billing = {
  standing: standing({ state: "active" }),
  plan: {
    code: "business",
    label: "Business",
    cycle: monthly,
    price_santim: 900_000,
    drivers: 50,
    texts: 3000,
    period_start: at("2026-12-08"),
    period_end: at("2027-01-08"),
  },
  renews: true,
  next_period: null,
  this_month: { booked: 148, delivered: 131, vehicles: 22, staff: 6 },
  drivers: { used: 17, allowed: 50 },
  texts: { used: 2712, allowed: 3000 },
  to_pay: [],
  invoices: [
    summary("KIF-2026-0212", "renewal", "2026-12-08", 1_035_000),
    summary("KIF-2026-0187", "usage", "2026-12-01", 8_050),
    summary("KIF-2026-0151", "renewal", "2026-11-08", 1_035_000),
    summary("KIF-2026-0098", "subscription", "2026-10-08", 1_035_000),
  ],
  plans: [
    offer("starter", "Starter", 250_000, 10, 500, {
      change: "downgrade",
      blocked: "You have 17 active drivers; this plan allows 10. Deactivate some first.",
    }),
    offer("business", "Business", 900_000, 50, 3000, { current: true }),
    offer("enterprise", "Enterprise", null, 500, 10_000),
  ],
  billed_to: {
    name: "Abay Freight PLC",
    tin: "0012345678",
    city: "Addis Ababa",
    email: "office@abay.et",
  },
  ways_to_pay: [telebirr, cbebirr],
  bank_details,
  vat_percent: 15,
  extra_text_santim: 50,
  actions: ["stop_renewal"],
};

export const billings: Record<string, Billing> = {
  active,
  overdue: {
    ...active,
    standing: standing({
      state: "past_due",
      invoice: { number: late.number, due_at: late.due_at },
      read_only_at: "2026-12-29T09:00:00+03:00",
      action: "pay",
    }),
    to_pay: [late],
    invoices: [late, ...active.invoices.slice(1)],
    drivers: { used: 50, allowed: 50 },
    next_period: {
      from: at("2027-01-08"),
      plan: null,
      cycle: { code: "annual", label: "Annual" },
    },
  },
  trial: {
    ...active,
    standing: standing({
      state: "trialing",
      days_left: 9,
      trial_ends_at: "2027-01-02T14:00:00+03:00",
      action: "choose_plan",
    }),
    plan: {
      code: "trial",
      label: "Free trial",
      cycle: null,
      price_santim: null,
      drivers: 10,
      texts: 500,
      period_start: null,
      period_end: null,
    },
    renews: false,
    this_month: { booked: 6, delivered: 2, vehicles: 3, staff: 1 },
    drivers: { used: 3, allowed: 10 },
    texts: { used: 14, allowed: 500 },
    invoices: [],
    plans: active.plans.map((plan) => ({
      ...plan,
      current: false,
      blocked: null,
      change: plan.monthly_santim ? "subscribe" : null,
    })),
    actions: [],
  },
};

const payment = (
  id: string,
  status: Coded,
  of: Partial<Schema<"InvoicePayment">> = {},
): Schema<"InvoicePayment"> => ({
  id,
  provider: telebirr,
  status,
  amount_santim: 1_035_000,
  at: "2026-12-24T14:02:00+03:00",
  reference: "KF7Q2M9XA41",
  payer_phone: "0911 ••• 003",
  note: null,
  refund_due: false,
  ...of,
});

const open: Schema<"Invoice"> = {
  ...late,
  cancelled_at: null,
  period_start: at("2026-12-08"),
  period_end: at("2027-01-08"),
  plan: { code: "business", label: "Business" },
  cycle: monthly,
  billed_to: active.billed_to,
  lines: [
    {
      description: "Business plan, 8 Dec 2026 to 8 Jan 2027",
      quantity: 1,
      unit_santim: 900_000,
      amount_santim: 900_000,
    },
  ],
  subtotal_santim: 900_000,
  vat_percent: 15,
  vat_santim: 135_000,
  support_email: "support@example.com",
  texts: null,
  payments: [
    payment(
      "1",
      { code: "failed", label: "Failed" },
      { note: "The payer declined the payment." },
    ),
  ],
  pay: {
    confirm_email: false,
    checkouts: [telebirr],
    by_phone: [
      {
        provider: cbebirr,
        merchant_id: "700123",
        reference: "KF20260212",
        simulator_url: null,
      },
    ],
    bank_details,
    simulated: false,
  },
};

export const invoices: Record<string, Schema<"Invoice">> = {
  open,
  email: { ...open, payments: [], pay: { ...open.pay!, confirm_email: true } },
  texts: {
    ...open,
    ...summary("KIF-2026-0187", "usage", "2026-12-01", 8_050),
    lines: [
      {
        description: "Texts beyond the plan’s, November 2026",
        quantity: 140,
        unit_santim: 50,
        amount_santim: 7_000,
      },
    ],
    subtotal_santim: 7_000,
    vat_santim: 1_050,
    texts: { month: "2026-11", sent: 3140, included: 3000, charged: 140 },
    payments: [payment("2", paid, { amount_santim: 8_050 })],
    pay: null,
  },
};

const detail = (
  status: Coded,
  of: Partial<Schema<"PaymentDetail">> = {},
): Schema<"PaymentDetail"> => ({
  id: "1",
  invoice: { id: open.id, number: open.number },
  provider: telebirr,
  status,
  amount_santim: 1_035_000,
  at: "2026-12-24T14:02:00+03:00",
  note: null,
  refund_due: false,
  simulated: false,
  ...of,
});

export const payments: Record<string, Schema<"PaymentDetail">> = {
  pending: detail({ code: "pending", label: "Pending" }, { simulated: true }),
  paid: detail(paid),
  twice: detail(paid, {
    refund_due: true,
    note: "The invoice was already paid, so this will be sent back.",
  }),
  refunded: detail(
    { code: "refunded", label: "Refunded" },
    { note: "The invoice was paid twice." },
  ),
  failed: detail({ code: "failed", label: "Failed" }),
  expired: detail({ code: "expired", label: "Expired" }),
};
