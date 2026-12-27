import type { Schema } from "@kiflet/api";
import Link from "next/link";

import { DataTable, type Column } from "@/components/ui/data-table";
import { Figures } from "@/components/ui/figures";
import { Pages } from "@/components/ui/pages";
import { PageHead } from "@/components/ui/panel";
import { Search } from "@/components/ui/search";
import { address } from "@/lib/address";
import { count } from "@/lib/format/numbers";
import { ago, capitalised, day } from "@/lib/format/time";
import { CompanyStanding } from "./standing";

type Company = Schema<"CompanyRow">;

const columns = (now: Date, timeZone: string, base: string): Column<Company>[] => [
  {
    title: "Company",
    width: 30,
    cell: ({ id, name, active, city, since, phone }) => (
      <>
        <Link href={`${base}/tenants/${id}`}>{name}</Link>
        {!active && <span className="font-semibold text-bad-ink"> Suspended</span>}
        <span className="under">
          {[city, `since ${day(new Date(since), { language: "en", timeZone })}`, phone]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </>
    ),
  },
  {
    title: "Plan",
    width: 26,
    cell: ({ plan, cycle, ...company }) => (
      <>
        {plan.label}
        {cycle?.code === "annual" && ", by the year"}
        <CompanyStanding company={company} timeZone={timeZone} className="under" />
      </>
    ),
  },
  {
    title: "Drivers",
    width: 11,
    right: true,
    cell: ({ drivers: { used, allowed } }) => `${count(used)} of ${count(allowed)}`,
  },
  {
    title: "Staff",
    width: 7,
    right: true,
    wide: true,
    cell: ({ staff }) => count(staff),
  },
  {
    title: "Shipments, 30 days",
    width: 13,
    right: true,
    cell: ({ shipments_30_days }) => count(shipments_30_days),
  },
  {
    title: "Last shipment",
    width: 13,
    wide: true,
    cell: ({ last_shipment_at }) =>
      last_shipment_at ? (
        capitalised(ago(new Date(last_shipment_at), now))
      ) : (
        <span className="text-mute">Never</span>
      ),
  },
];

// Every company, the newest first.
export function CompaniesPage({
  list: { companies, figures, page, per_page, total },
  search = "",
  now,
  timeZone,
  base,
}: {
  list: Schema<"PlatformCompanies">;
  search?: string;
  now: Date;
  timeZone: string;
  base: string;
}) {
  return (
    <>
      <PageHead title="Companies" />
      <Figures
        figures={[
          { value: count(figures.companies), label: "Companies" },
          { value: count(figures.drivers), label: "Active drivers" },
          { value: count(figures.shipments_30_days), label: "Shipments, last 30 days" },
        ]}
      />
      <section className="panel panel-flush">
        <Search
          action={base}
          label="Find a company"
          placeholder="Name, town, phone, email or TIN"
          value={search}
        />
        {companies.length === 0 ? (
          <p className="px-5.5 pb-5 text-mute">
            {search ? (
              <>
                No company matches “{search}”. <Link href={base}>Clear the search</Link>
              </>
            ) : page > 1 ? (
              "Nothing is on this page any more."
            ) : (
              "No company has signed up yet."
            )}
          </p>
        ) : (
          <DataTable
            cards
            label="Companies"
            columns={columns(now, timeZone, base)}
            rows={companies}
            rowKey={({ id }) => id}
            minWidth={980}
          />
        )}
        <Pages
          page={page}
          perPage={per_page}
          total={total}
          href={(page) => address(base, { q: search, page: page > 1 ? page : undefined })}
        />
      </section>
    </>
  );
}
