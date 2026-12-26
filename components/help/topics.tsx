import { Package, ReceiptText, Rocket, Smartphone, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { To } from "@/components/ui/to";

export interface Topic {
  title: string;
  icon: LucideIcon;
  answers: { question: string; answer: ReactNode }[];
}

// The answers on the help page. `driverApp` is what drivers open, and `texts`
// the number they text without data, if there is one.
export const topics = (driverApp: string, texts: string): Topic[] => [
  {
    title: "Getting started",
    icon: Rocket,
    answers: [
      {
        question: "Add your first truck and driver",
        answer: (
          <>
            Under <To href="/app/vehicles/new">Vehicles</To>, enter the plate, the type
            and what it carries, and when its insurance and inspection (ቦሎ) run out. Then
            under <To href="/app/drivers/new">Drivers</To>, enter the driver’s name and
            phone and choose their usual truck. They get a PIN by text and sign in to the
            driver app with their phone number.
          </>
        ),
      },
      {
        question: "Book and assign a shipment",
        answer: (
          <>
            <To href="/app/shipments/new">New shipment</To> asks for the customer, where
            to pick up and deliver, and the load. Choose a driver now or later: the
            shipment appears on their phone, and the customer gets a text with a tracking
            link. Many shipments at once can be{" "}
            <To href="/app/shipments/import">imported from a spreadsheet</To>.
          </>
        ),
      },
      {
        question: "Invite your team",
        answer: (
          <>
            An administrator adds office staff under <To href="/app/team">Team</To>. Each
            person gets a temporary password, shown once and texted to them, and chooses
            their own when they first sign in.
          </>
        ),
      },
    ],
  },
  {
    title: "Shipments and tracking",
    icon: Package,
    answers: [
      {
        question: "What customers see on the tracking page",
        answer:
          "The status, when the load is expected and whether it is running late, how far along the route it is, where the truck was last seen, each update so far, and your phone number to call. After delivery they can confirm they received it.",
      },
      {
        question: "Change a shipment after it’s booked",
        answer: (
          <>
            Open the shipment and choose <strong>Edit</strong>. Anything can change until
            it is delivered or cancelled. If the driver is affected (a new destination,
            say), they get a text and the app updates. Every change is kept in the
            shipment’s history with who made it.
          </>
        ),
      },
      {
        question: "Proof of delivery: photos and signatures",
        answer:
          "At delivery the driver takes the receiver’s name, a signature and photos in the app, even without signal; they upload when it comes back. They appear on the shipment’s page, with whether the truck was at the drop-off.",
      },
      {
        question: "Keep papers and charges with a load",
        answer: (
          <>
            A shipment’s <strong>Documents</strong> tab keeps the signed waybill, customs
            papers and invoices (PDFs or photos, up to 10 MB). Its{" "}
            <strong>Charges</strong> tab lists what the customer pays, line by line; a
            discount is a negative line.
          </>
        ),
      },
    ],
  },
  {
    title: "Drivers and the app",
    icon: Smartphone,
    answers: [
      {
        question: "Get drivers on the app",
        answer: (
          <>
            On their phone, drivers open <strong>{driverApp}</strong> in the browser and
            sign in with their phone number and PIN. The browser offers to add it to the
            home screen. There is nothing to download from an app store.
          </>
        ),
      },
      {
        question: "When a driver’s phone goes offline",
        answer: (
          <>
            The app keeps working without signal and sends what it saved when it
            reconnects, with the right times. A driver who has been quiet too long while
            carrying a load raises an alert; you choose how long under{" "}
            <To href="/app/alerts#rules">Alerts</To>.
            {texts &&
              ` Without data, a driver can text updates to ${texts}: the text sent with each trip says what to reply.`}
          </>
        ),
      },
      {
        question: "Battery and data use on the driver’s phone",
        answer:
          "The app records the truck’s position every minute or so while on a trip. With the battery saver, which turns on by itself below 20%, it records one every 15 minutes and syncs less often. A driver’s page shows their battery and how much the app stores.",
      },
      {
        question: "A driver forgot their PIN",
        answer:
          "They can reset it from the app’s sign-in screen with a code texted to their phone, or a fleet manager can issue a temporary PIN from the driver’s page.",
      },
    ],
  },
  {
    title: "Billing",
    icon: ReceiptText,
    answers: [
      {
        question: "How plans are priced",
        answer: (
          <>
            Each plan has a monthly price, a number of driver places and an allowance of
            texts. Texts beyond the allowance are charged per part. The{" "}
            <To href="/app/billing">Billing</To> page shows your plan, what you have used
            this month, and the other plans.
          </>
        ),
      },
      {
        question: "Pay with telebirr, CBE Birr or a bank transfer",
        answer: (
          <>
            Open an invoice on the <To href="/app/billing">Billing</To> page and choose
            how to pay. A bank transfer is matched by hand when it arrives, which can take
            a working day; the invoice shows the account.
          </>
        ),
      },
      {
        question: "Invoices for your accountant",
        answer: (
          <>
            Every invoice and receipt is on the Billing page, ready to print, with your
            TIN once it is set under <To href="/app/settings">Settings</To>.
          </>
        ),
      },
      {
        question: "Who changed something?",
        answer: (
          <>
            Each shipment’s history lists every change and who made it. An administrator
            can see sign-ins and account changes in the{" "}
            <To href="/app/audit">audit log</To>, and every text sent and received under
            Settings.
          </>
        ),
      },
    ],
  },
];
