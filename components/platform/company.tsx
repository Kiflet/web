"use client";

import type { Schema } from "@kiflet/api";
import { ScrollText } from "lucide-react";
import Link from "next/link";

import { State } from "@/components/billing/invoices";
import { AskButton } from "@/components/people/ask-button";
import type { PersonAction } from "@/components/people/ask-first";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Select, TextField } from "@/components/ui/field";
import { Figures } from "@/components/ui/figures";
import { Act, Problems, Submit, useForm } from "@/components/ui/form";
import { Back, Columns, Facts, PageHead, Panel } from "@/components/ui/panel";
import { Status } from "@/components/ui/status";
import { address } from "@/lib/address";
import type { FormAction } from "@/lib/form";
import { count, money } from "@/lib/format/numbers";
import { ago, day } from "@/lib/format/time";
import { CompanyStanding } from "./standing";

type Company = Schema<"PlatformCompany">;

export interface CompanyActions {
  extend: FormAction;
  offer: FormAction;
  withdraw: FormAction;
  suspend: PersonAction;
  restore: FormAction;
  remove: PersonAction;
}

// More days of the free trial.
function Extend({ action, once }: { action: FormAction; once: string }) {
  const { state, act, form, busy } = useForm(action, {});
  return (
    <Panel title="Free trial">
      <form ref={form} action={act} className="flex flex-col gap-4">
        <Problems {...state} />
        <input type="hidden" name="once" value={once} />
        <Select
          name="days"
          label="Give it more days"
          defaultValue={state.typed?.days ?? "14"}
          error={state.fields?.days}
          hint="From when it ends, or from now if it has ended. The company is told by email."
        >
          {[7, 14, 30].map((days) => (
            <option key={days} value={days}>
              {days} days
            </option>
          ))}
        </Select>
        <div>
          <Submit busy={busy} doing="Extending…">
            Extend the trial
          </Submit>
        </div>
      </form>
    </Panel>
  );
}

// The Enterprise terms agreed with the company.
function Offer({
  offer,
  save,
  withdraw,
}: {
  offer: Company["offer"];
  save: FormAction;
  // Where it can still be taken back.
  withdraw?: FormAction;
}) {
  const { state, act, form, busy } = useForm(save, {});
  const { fields = {}, typed = {} } = state;
  return (
    <Panel title="Enterprise terms">
      <form ref={form} action={act} className="flex flex-col gap-4">
        <Problems {...state} />
        <TextField
          name="monthly_santim"
          label="Price a month, in birr"
          hint="Whole birr, before VAT."
          inputMode="numeric"
          required
          defaultValue={
            typed.monthly_santim ?? (offer ? `${offer.monthly_santim / 100}` : undefined)
          }
          error={fields.monthly_santim}
        />
        <div className="flex flex-wrap gap-4">
          <TextField
            name="drivers"
            type="number"
            min={1}
            label="Drivers"
            required
            className="flex-[1_1_110px]"
            defaultValue={typed.drivers ?? offer?.drivers}
            error={fields.drivers}
          />
          <TextField
            name="texts"
            type="number"
            min={0}
            label="Texts a month"
            required
            className="flex-[1_1_110px]"
            defaultValue={typed.texts ?? offer?.texts}
            error={fields.texts}
          />
        </div>
        <p className="text-mute">
          The company is emailed the terms, and chooses Enterprise on its billing page.
        </p>
        <div>
          <Submit busy={busy} doing="Saving…">
            {offer ? "Change the terms" : "Offer Enterprise"}
          </Submit>
        </div>
      </form>
      {withdraw && (
        <div className="mt-3">
          <Act action={withdraw} doing="Withdrawing…">
            Withdraw the offer
          </Act>
        </div>
      )}
    </Panel>
  );
}

// Keeping the company out for a while, or removing it.
function Close({
  company: { name, active, actions: can },
  actions: { suspend, restore, remove },
}: {
  company: Company;
  actions: CompanyActions;
}) {
  return (
    <Panel title={active ? "Suspend or delete" : "Suspended"}>
      <div className="flex flex-col gap-3">
        <p>
          {active
            ? "Suspending keeps everyone in the company out until it is restored, and deletes nothing."
            : "Nobody in the company can sign in. Nothing is deleted."}
        </p>
        <div className="flex flex-wrap gap-3">
          {can.includes("restore") && (
            <Act action={restore} doing="Restoring…" look="primary">
              Restore it
            </Act>
          )}
          {can.includes("suspend") && (
            <AskButton
              name={name}
              question={{
                title: `Suspend ${name}?`,
                about:
                  "Everyone in it is signed out at once, its drivers too, and can’t sign in until you restore it. Nothing is deleted.",
                verb: "Suspend it",
                doing: "Suspending…",
                danger: true,
                action: suspend,
              }}
            >
              Suspend it
            </AskButton>
          )}
          {can.includes("delete") && (
            <AskButton
              look="quiet"
              name={name}
              question={{
                title: `Delete ${name} for good?`,
                about:
                  "Its people, vehicles, shipments, deliveries and photos go, and can’t be brought back. Its invoices stay for the accounts, the open ones cancelled. If it may come back, suspend it instead.",
                verb: "Delete it for good",
                doing: "Deleting…",
                danger: true,
                fields: ({ fields, typed }) => (
                  <TextField
                    name="confirm"
                    label="The company’s name, to be sure"
                    hint={`Type “${name}”.`}
                    autoComplete="off"
                    required
                    defaultValue={typed?.confirm}
                    error={fields?.confirm}
                  />
                ),
                action: remove,
              }}
            >
              Delete it for good
            </AskButton>
          )}
        </div>
      </div>
    </Panel>
  );
}

const invoiceColumns = (
  timeZone: string,
  base: string,
): Column<Company["invoices"][number]>[] => [
  {
    title: "Invoice",
    width: 30,
    cell: ({ id, number, issued_at }) => (
      <>
        <Link href={`${base}/invoices/${id}`} className="number">
          {number}
        </Link>
        <span className="under">
          {day(new Date(issued_at), { language: "en", timeZone })}
        </span>
      </>
    ),
  },
  { title: "For", width: 28, cell: ({ kind }) => kind.label },
  { title: "Status", width: 20, cell: ({ status }) => <State status={status} /> },
  {
    title: "Amount",
    width: 22,
    right: true,
    cell: ({ total_santim }) => money(total_santim),
  },
];

export function CompanyPage({
  company,
  actions,
  once,
  now,
  timeZone,
  base,
}: {
  company: Company;
  actions: CompanyActions;
  once: string;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const { id, name, city, phone, email, tin, plan, cycle, offer, drivers, texts } =
    company;
  const { invoices, tickets, last_shipment_at } = company;
  const can = (action: string) => company.actions.includes(action);
  return (
    <>
      <PageHead
        back={<Back href={base}>Companies</Back>}
        title={name}
        about={
          company.active ? undefined : (
            <strong className="font-semibold text-bad-ink">Suspended</strong>
          )
        }
        actions={
          <ButtonLink href={address(`${base}/audit`, { company: id })}>
            <ScrollText aria-hidden />
            Its audit log
          </ButtonLink>
        }
      />
      <Figures
        figures={[
          { value: count(drivers.used), of: drivers.allowed, label: "Active drivers" },
          { value: count(company.staff), label: "Office staff" },
          {
            value: count(company.shipments_30_days),
            label: "Shipments, last 30 days",
            about: last_shipment_at
              ? `The latest ${ago(new Date(last_shipment_at), now)}`
              : "None yet",
          },
          { value: count(texts.used), of: texts.allowed, label: "Texts this month" },
        ]}
      />
      <Columns
        side={
          <>
            {can("extend_trial") && <Extend action={actions.extend} once={once} />}
            {can("offer") && (
              <Offer
                offer={offer}
                save={actions.offer}
                withdraw={can("withdraw_offer") ? actions.withdraw : undefined}
              />
            )}
            <Close company={company} actions={actions} />
          </>
        }
      >
        <Panel title="The company">
          <Facts
            facts={[
              [
                "Plan",
                <>
                  {plan.label}
                  {cycle && `, by the ${cycle.code === "annual" ? "year" : "month"}`}
                  <CompanyStanding
                    company={company}
                    timeZone={timeZone}
                    className="block font-normal text-mute"
                  />
                </>,
              ],
              ["Town", city],
              ["Phone", phone ? <a href={`tel:${phone}`}>{phone}</a> : "Not given"],
              ["Email", email ? <a href={`mailto:${email}`}>{email}</a> : "Not given"],
              ["TIN", tin ?? "Not given"],
              ["Since", day(new Date(company.since), { language: "en", timeZone })],
            ]}
          />
        </Panel>
        <Panel title="Invoices" flush>
          {invoices.length === 0 ? (
            <p className="px-5.5 pb-5 text-mute">No invoices yet.</p>
          ) : (
            <DataTable
              cards
              label="Invoices"
              columns={invoiceColumns(timeZone, base)}
              rows={invoices}
              rowKey={({ id }) => id}
              minWidth={560}
            />
          )}
        </Panel>
        <Panel title="Questions" flush>
          {tickets.length === 0 ? (
            <p className="px-5.5 pb-5 text-mute">It hasn’t asked anything.</p>
          ) : (
            <ul className="list">
              {tickets.map(({ id, number, subject, status, opened_by, updated_at }) => (
                <li key={id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`${base}/support/${id}`}
                      className="font-semibold wrap-anywhere"
                    >
                      {subject}
                    </Link>
                    <p className="text-mute">
                      {[`#${number}`, opened_by, ago(new Date(updated_at), now)]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <Status {...status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </Columns>
    </>
  );
}
