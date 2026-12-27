import type { Schema } from "@kiflet/api";
import { Check, CircleCheck, WifiOff } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Road } from "@/components/road/road";
import { Truck } from "@/components/road/truck";
import { Brand } from "@/components/shell/brand";
import { Button, ButtonLink } from "@/components/ui/button";
import { cx } from "@/lib/cx";
import { count, money } from "@/lib/format/numbers";

type Prices = Schema<"Plans">;
type Plan = Prices["plans"][number];

const inWhole = (santim: number) => money(santim).replace(".00", "");

function Claim({
  title,
  children,
  picture,
}: {
  title: string;
  children: string;
  picture: ReactNode;
}) {
  return (
    <section className="flex flex-wrap items-center gap-x-16 gap-y-8">
      <div className="flex-[1_1_360px]">
        <h2 className="text-[2.75rem] leading-[1.1] max-desk:text-[2.125rem]">{title}</h2>
        <p className="mt-3 max-w-[34em] text-[1.1875rem]">{children}</p>
      </div>
      <div className="min-w-0 flex-[1_1_min(400px,100%)]">{picture}</div>
    </section>
  );
}

// The plan that stands out.
const OURS = "business";

function PlanCard({
  plan: { code, label, self_serve, monthly_santim, drivers, texts },
  supportEmail,
}: {
  plan: Plan;
  supportEmail: string;
}) {
  const lines = self_serve
    ? [`Up to ${count(drivers)} drivers`, `${count(texts)} customer texts a month`]
    : ["Hundreds of drivers", "Texts and a price agreed with you"];
  return (
    <article
      className={cx(
        "panel flex flex-col gap-3 p-6",
        code === OURS && "ring-[2.5px] ring-green",
      )}
    >
      <h3 className="font-head text-[1.625rem]">{label}</h3>
      <p>
        <span className="font-head text-4xl font-semibold">
          {monthly_santim === null ? "Let’s talk" : inWhole(monthly_santim)}
        </span>
        {monthly_santim !== null && <span className="text-mute"> a month</span>}
      </p>
      <ul className="flex flex-1 flex-col gap-1.5">
        {[...lines, "The whole product"].map((line) => (
          <li key={line} className="flex gap-2">
            <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-green" />
            {line}
          </li>
        ))}
      </ul>
      {self_serve ? (
        <ButtonLink
          look={code === OURS ? "primary" : undefined}
          href={`/signup?plan=${code}`}
          prefetch={false}
        >
          Start with {label}
        </ButtonLink>
      ) : (
        <a className="btn" href={`mailto:${supportEmail}?subject=${label}%20plan`}>
          Ask for an offer
        </a>
      )}
    </article>
  );
}

// How many months of a year paid at once cost nothing.
function free(plans: Plan[]): number {
  const plan = plans.find(({ annual_santim }) => annual_santim !== null);
  if (!plan?.monthly_santim || !plan.annual_santim) return 0;
  return Math.round(12 - plan.annual_santim / plan.monthly_santim);
}

function Costs({
  prices: { plans, vat_percent, extra_text_santim, support_email },
}: {
  prices: Prices;
}) {
  const months = free(plans);
  return (
    <section>
      <h2 className="text-[3.25rem] leading-[1.1] max-desk:text-[2.25rem]">
        What it costs
      </h2>
      <p className="mt-2.5 mb-6.5 max-w-[44em] text-[1.1875rem]">
        Every plan has the whole product, and as many office staff and loads as you like.
        Before {vat_percent}% VAT.
        {months > 0 &&
          ` Pay for a year and ${months} ${months === 1 ? "month is" : "months are"} free.`}
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-5">
        {plans.map((plan) => (
          <PlanCard key={plan.code} plan={plan} supportEmail={support_email} />
        ))}
      </div>
      <p className="mt-5 max-w-[50em] text-mute">
        Texts beyond a plan’s are still sent, for {money(extra_text_santim)} each. A long
        text, or one in Amharic, counts as two or more.
      </p>
    </section>
  );
}

// Kiflet's front page, in English until its Amharic is written and reviewed.
export function Landing({
  prices,
  signedIn,
}: {
  // Without them, when they can't be had, the page still says what Kiflet does.
  prices?: Prices;
  signedIn: boolean;
}) {
  const inner = "mx-auto w-full max-w-[1240px] px-6 max-desk:px-4";
  return (
    <div lang="en">
      <header className="bar justify-between">
        <Brand />
        <nav aria-label="Main" className="flex">
          <Link href="/track" prefetch={false} className="p-3">
            Follow a shipment
          </Link>
          <Link href={signedIn ? "/app" : "/login"} prefetch={false} className="p-3">
            {signedIn ? "Your dashboard" : "Sign in"}
          </Link>
        </nav>
      </header>
      <main>
        <div className="bg-plate-deep text-white">
          <div className={cx(inner, "pt-22 pb-18 max-desk:pt-12 max-desk:pb-12")}>
            <h1 className="max-w-[9.5em] text-[clamp(3rem,8.4vw,7.25rem)] leading-[0.98]">
              Follow every load. Prove every delivery.
            </h1>
            <p className="mt-6 max-w-[36em] text-[1.3125rem]">
              Kiflet gives Ethiopian trucking companies a dispatch board, a driver app
              that works without signal, and signed, photographed proof of delivery. Your
              customers follow along by text.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/signup"
                prefetch={false}
                className="btn min-h-14 border-white bg-white px-6.5 text-[1.1875rem] text-plate-deep hover:text-plate-deep"
              >
                Start a free {prices ? `${prices.trial_days}-day trial` : "trial"}
              </Link>
              <span>No card needed</span>
            </div>
          </div>
        </div>
        <div
          aria-hidden
          className="relative h-28 overflow-hidden bg-road bg-[repeating-linear-gradient(90deg,var(--line)_0_40px,transparent_40px_80px)] bg-[length:100%_4px] bg-center bg-no-repeat"
        >
          {[8, 24, 40].map((left, i) => (
            <Truck
              key={left}
              className={cx("absolute bottom-2.5 w-24", i > 0 && "max-desk:hidden")}
              style={{ left: `${left}%` }}
            />
          ))}
          <Truck className="absolute top-2.5 w-24 -scale-x-100" style={{ left: "70%" }} />
        </div>
        <div className={cx(inner, "flex flex-col gap-22 pt-10 pb-22 max-desk:gap-14")}>
          <form
            action="/track"
            className="panel flex flex-wrap items-end gap-3 px-7 py-6"
          >
            <div className="field flex-[999_1_300px]">
              <label htmlFor="number" className="font-head text-[1.625rem]!">
                Waiting for a load?
              </label>
              <input
                id="number"
                name="n"
                className="input"
                placeholder="ET-20261223-4F2K"
                autoCapitalize="characters"
                aria-describedby="number-hint"
                required
              />
              <p id="number-hint" className="field-hint">
                The tracking number in your text
              </p>
            </div>
            <Button type="submit" look="primary" className="desk:mb-[27px]">
              Follow it
            </Button>
            <ButtonLink
              look="quiet"
              href="/track/phone"
              prefetch={false}
              className="desk:mb-[27px]"
            >
              Find it by phone
            </ButtonLink>
          </form>
          <Claim
            title="No signal, no problem"
            picture={
              <div className="panel p-7">
                <div aria-hidden>
                  <Road trucks={[{ at: 52 }]} />
                </div>
                <div className="mt-3.5 flex flex-wrap justify-between gap-2">
                  <span className="font-semibold">Mille</span>
                  <span className="flex items-center gap-1.5 text-mute">
                    <WifiOff aria-hidden className="size-5" />
                    No signal for 41 min
                  </span>
                  <span className="font-semibold">Awash</span>
                </div>
                <p className="mt-3.5">3 updates saved on the phone, sent at 15:51.</p>
              </div>
            }
          >
            Drivers record departures, delays, signatures and photos wherever they are. It
            stays on the phone and goes out when the network returns.
          </Claim>
          <Claim
            title="Proof that settles arguments"
            picture={
              <div className="panel p-7">
                <p className="text-mute">Received by</p>
                <p className="text-xl font-semibold">Girma Wolde, store keeper</p>
                <p className="mt-3 flex items-center gap-1.5">
                  <CircleCheck aria-hidden className="size-5 text-green" />
                  At the drop-off, 11:40, with a signature and 3 photos
                </p>
              </div>
            }
          >
            Every delivery has a name, a signature, up to three photos and where the phone
            was. If that’s far from the address, you are told.
          </Claim>
          <Claim
            title="Customers stop calling"
            picture={
              <p className="max-w-[30em] rounded-[14px_14px_14px_3px] bg-green-soft px-5 py-4 text-lg">
                Abay Freight: shipment ET-20261223-4F2K is on its way to Addis Ababa.
                Expected Thu 24 Dec 18:30.
              </p>
            }
          >
            They get a text when the load leaves, runs late, arrives and is delivered,
            with a link to follow it. In English or Amharic.
          </Claim>
          <Claim
            title="Feature phones too"
            picture={
              <div className="rounded-[14px] bg-road p-8 text-white">
                <p className="font-head text-6xl font-semibold">ET 4F2K 3</p>
                <p className="mt-3 text-lg">3 means “arrived”.</p>
              </div>
            }
          >
            A driver without a smartphone texts ET, the last four characters of the load
            and a number. The board updates the same way.
          </Claim>
          {prices && <Costs prices={prices} />}
        </div>
      </main>
      <footer className="bg-plate-deep px-6 py-10 text-white">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3">
          <Brand />
          <span>Made for the road in Ethiopia</span>
          <nav aria-label="More" className="flex gap-6">
            <Link href="/track" prefetch={false} className="text-white hover:text-white">
              Follow a shipment
            </Link>
            <a href="/driver/" className="text-white hover:text-white">
              The drivers’ app
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
