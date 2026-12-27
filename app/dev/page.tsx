import Link from "next/link";

import { Brand } from "@/components/shell/brand";
import { Panel } from "@/components/ui/panel";

const pages: [string, [string, string][]][] = [
  ["The look", [["Every part", "/dev/components"]]],
  [
    "The office",
    [
      ["Overview", "/dev/app"],
      ["The overview with the map", "/dev/app?show=map"],
      ["The overview of a new company", "/dev/app?show=new"],
      ["Shipments", "/dev/app/shipments"],
      ["Shipments that wait for a driver", "/dev/app/shipments/waiting"],
      ["Shipments, narrowed", "/dev/app/shipments/filtered"],
      ["Shipments, a first day", "/dev/app/shipments/none"],
      ["A shipment", "/dev/app/shipments/4F2K"],
      ["A shipment’s activity", "/dev/app/shipments/4F2K?tab=activity"],
      ["A shipment’s documents", "/dev/app/shipments/4F2K?tab=documents"],
      ["A shipment’s charges", "/dev/app/shipments/4F2K?tab=charges"],
      ["A shipment that was delivered", "/dev/app/shipments/delivered"],
      ["A shipment with a delivery to look at", "/dev/app/shipments/held"],
      ["A shipment that waits for a driver", "/dev/app/shipments/unassigned"],
      ["A shipment that was cancelled", "/dev/app/shipments/cancelled"],
      ["A shipment’s waybill", "/dev/app/shipments/4F2K/waybill"],
      ["Import shipments", "/dev/app/shipments/import"],
      ["A file that is ready to book", "/dev/app/shipments/import?file=ready"],
      ["A file with rows to correct", "/dev/app/shipments/import?file=wrong"],
      ["Book a shipment", "/dev/app/shipments/new"],
      ["A booking that was sent back", "/dev/app/shipments/new/filled"],
      ["Edit a shipment that changed", "/dev/app/shipments/new/changed"],
      ["Drivers", "/dev/app/drivers"],
      ["Drivers, a first day", "/dev/app/drivers/none"],
      ["A driver", "/dev/app/drivers/3"],
      ["A driver who left", "/dev/app/drivers/gone"],
      ["Add a driver", "/dev/app/drivers/new"],
      ["A driver added", "/dev/app/drivers/added"],
      ["Edit a driver", "/dev/app/drivers/3/edit"],
      ["Message drivers", "/dev/app/drivers/message"],
      ["Alerts", "/dev/app/alerts"],
      ["Alerts, when nothing needs anyone", "/dev/app/alerts?show=none"],
      ["Who gets a copy of alerts", "/dev/app/alerts/recipients"],
      ["Vehicles", "/dev/app/vehicles"],
      ["Vehicles, a first day", "/dev/app/vehicles/none"],
      ["A vehicle", "/dev/app/vehicles/1"],
      ["Add a vehicle", "/dev/app/vehicles/new"],
      ["Edit a vehicle", "/dev/app/vehicles/1/edit"],
      ["Team", "/dev/app/team"],
      ["Invite someone", "/dev/app/team/new"],
      ["Someone invited", "/dev/app/team/invited"],
      ["Edit a member, changed meanwhile", "/dev/app/team/2/edit"],
      ["Reports", "/dev/app/reports"],
      ["Reports, a first day", "/dev/app/reports/empty"],
      ["Audit log", "/dev/app/audit"],
      ["Billing", "/dev/app/billing"],
      ["Billing, an invoice late", "/dev/app/billing?show=overdue"],
      ["Billing, on a trial", "/dev/app/billing?show=trial"],
      ["An invoice to pay", "/dev/app/billing/invoices/open"],
      ["An invoice, before the email is confirmed", "/dev/app/billing/invoices/email"],
      ["An invoice for texts, paid", "/dev/app/billing/invoices/texts"],
      ["A payment that waits", "/dev/app/billing/payments/pending"],
      ["A payment that arrived", "/dev/app/billing/payments/paid"],
      ["A payment that was made twice", "/dev/app/billing/payments/twice"],
      ["A payment that failed", "/dev/app/billing/payments/failed"],
      ["Settings", "/dev/app/settings"],
      ["Messages", "/dev/app/settings/messages"],
      ["API keys", "/dev/app/settings/api"],
      ["An API key that was just made", "/dev/app/settings/api?show=made"],
      ["Webhooks", "/dev/app/settings/webhooks"],
      ["A webhook", "/dev/app/settings/webhooks/1"],
      ["SMS log", "/dev/app/settings/sms"],
      ["Your account", "/dev/app/account"],
      ["Help", "/dev/app/help"],
      ["Ask a question", "/dev/app/help/new"],
      ["A question", "/dev/app/help/1"],
    ],
  ],
  [
    "The operator’s pages",
    [
      ["Companies", "/dev/platform"],
      ["A company", "/dev/platform/tenants/1"],
      ["A company on its trial", "/dev/platform/tenants/2"],
      ["A suspended company", "/dev/platform/tenants/4"],
      ["Billing", "/dev/platform/billing"],
      ["An invoice", "/dev/platform/invoices/1"],
      ["Support", "/dev/platform/support"],
      ["A question", "/dev/platform/support/31"],
      ["Audit log", "/dev/platform/audit"],
      ["System health", "/dev/platform/health"],
      ["System health, with trouble", "/dev/platform/health?show=trouble"],
    ],
  ],
  [
    "The frame",
    [
      ["The operator's", "/dev/frame/operator"],
      ["A dispatcher's, an invoice overdue", "/dev/frame/dispatcher"],
      ["A trial that ends, an email to confirm", "/dev/frame/trial"],
      ["Read-only, reconnecting", "/dev/frame/read-only"],
      ["Messages, not live", "/dev/frame/messages"],
      ["Change password", "/dev/frame/password"],
      ["A password they were given", "/dev/frame/password-given"],
    ],
  ],
  [
    "Signing in and up",
    [
      ["Sign in", "/dev/account/login"],
      ["Sign in, refused", "/dev/account/login-refused"],
      ["Sign in, a driver", "/dev/account/login-driver"],
      ["Sign up", "/dev/account/signup"],
      ["Sign up, to correct", "/dev/account/signup-refused"],
      ["The code to sign up", "/dev/account/verify"],
      ["Forgot the password", "/dev/account/forgot"],
      ["A link by email", "/dev/account/forgot-email"],
      ["A code by text", "/dev/account/forgot-code"],
      ["A link that expired", "/dev/account/forgot-expired"],
      ["A new password", "/dev/account/reset"],
      ["An email confirmed", "/dev/account/email-confirmed"],
      ["Too late to confirm", "/dev/account/email-expired"],
    ],
  ],
  [
    "The public pages",
    [
      ["Tracking, on the way", "/dev/track/on-the-way"],
      ["Tracking, late", "/dev/track/late"],
      ["Tracking, delivered", "/dev/track/delivered"],
      ["Tracking, cancelled", "/dev/track/cancelled"],
      ["Finding one's loads", "/dev/track/phone"],
      ["One's loads", "/dev/track/mine"],
      ["Confirming a delivery", "/dev/confirm/open"],
      ["A delivery confirmed", "/dev/confirm/confirmed"],
      ["A delivery with a problem", "/dev/confirm/problem"],
      ["Front page", "/dev/landing"],
      ["Not found", "/dev/nothing-here"],
      ["Something broke", "/dev/broken"],
      ["Too many requests", "/dev/track/too-many"],
    ],
  ],
];

export default function DevIndex() {
  return (
    <>
      <header className="bar">
        <Brand href="/dev" />
      </header>
      <main className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 px-6 py-10">
        <h1>Pages with sample data</h1>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] items-start gap-5">
          {pages.map(([title, links]) => (
            <Panel key={title} title={title}>
              <ul className="list">
                {links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      </main>
    </>
  );
}
