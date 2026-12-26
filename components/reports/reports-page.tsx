import type { Schema } from "@kiflet/api";
import { Download } from "lucide-react";
import Form from "next/form";
import type { ReactNode } from "react";

import { Button, ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Select, TextField } from "@/components/ui/field";
import { Figures } from "@/components/ui/figures";
import { PageHead, Panel } from "@/components/ui/panel";
import { Print } from "@/components/ui/print";
import { Segmented } from "@/components/ui/tabs";
import { To } from "@/components/ui/to";
import { count, hours, percent } from "@/lib/format/numbers";
import { calendarDay, day } from "@/lib/format/time";
import { DeliveriesChart, periodName } from "./chart";

type Report = Schema<"Report">;

// What was asked for, as it is in the page's address.
export interface ReportFilters {
  from?: string;
  to?: string;
  driver?: string;
  origin?: string;
  destination?: string;
  group?: "day" | "week" | "month";
}

const GROUPS = { day: "Per day", week: "Per week", month: "Per month" };

const query = (filters: Record<string, string | undefined>) =>
  new URLSearchParams(
    Object.entries(filters).filter((entry): entry is [string, string] => !!entry[1]),
  ).toString();

const date = (at: string) =>
  calendarDay(at, { day: "numeric", month: "short", year: "numeric" });

function Csv({ section, filters }: { section: string; filters: ReportFilters }) {
  return (
    <a
      href={`/api/v1/reports.csv?${query({ section, ...filters })}`}
      download
      aria-label={`CSV of ${section}`}
      className="inline-flex items-center gap-1.5 font-semibold print:hidden"
    >
      <Download aria-hidden className="size-4.5" />
      CSV
    </a>
  );
}

function Filters({
  report: { from, to, presets, options },
  chosen,
  here,
}: {
  report: Report;
  chosen: ReportFilters;
  here: string;
}) {
  const { driver, origin, destination, group } = chosen;
  const narrowed = driver || origin || destination;
  return (
    <Panel className="print:hidden">
      <Segmented
        label="Period"
        views={presets.map((preset) => ({
          label: preset.label,
          href: `${here}?${query({ ...chosen, from: preset.from, to: preset.to })}`,
          current: preset.from === from && preset.to === to,
        }))}
      />
      {/* Filled in anew when another period is chosen above. */}
      <Form
        key={query({ ...chosen, from, to })}
        action={here}
        className="mt-4.5 grid grid-cols-2 items-end gap-4 desk:grid-cols-6"
      >
        <TextField name="from" type="date" label="From" defaultValue={from} />
        <TextField name="to" type="date" label="To" defaultValue={to} />
        <Select name="driver" label="Driver" defaultValue={driver}>
          <option value="">Every driver</option>
          {options.drivers.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
        <TextField
          name="origin"
          label="From town"
          list="towns"
          placeholder="Any"
          autoComplete="off"
          defaultValue={origin}
        />
        <TextField
          name="destination"
          label="To town"
          list="towns"
          placeholder="Any"
          autoComplete="off"
          defaultValue={destination}
        />
        <Select name="group" label="Chart" defaultValue={group}>
          <option value="">Best fit</option>
          {Object.entries(GROUPS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <datalist id="towns">
          {options.towns.map((town) => (
            <option key={town} value={town} />
          ))}
        </datalist>
        <div className="col-span-full flex flex-wrap gap-3">
          <Button type="submit" look="primary">
            Show
          </Button>
          {narrowed && (
            <ButtonLink look="quiet" href={`${here}?${query({ from, to, group })}`}>
              Any driver and route
            </ButtonLink>
          )}
        </div>
      </Form>
    </Panel>
  );
}

function Table<Row>({
  title,
  rows,
  none,
  csv,
  ...table
}: {
  title: string;
  rows: Row[];
  none: string;
  csv: ReactNode;
  columns: Column<Row>[];
  rowKey: (row: Row) => string;
  minWidth?: number;
}) {
  return (
    <Panel title={title} actions={rows.length > 0 && csv} flush>
      {rows.length === 0 ? (
        <p className="px-5.5 pb-5 text-mute">{none}</p>
      ) : (
        <DataTable label={title} rows={rows} {...table} />
      )}
    </Panel>
  );
}

const drivers = (base: string): Column<Report["drivers"][number]>[] => [
  {
    title: "Driver",
    width: 36,
    cell: ({ id, name }) => <To href={`${base}/drivers/${id}`}>{name}</To>,
  },
  { title: "Delivered", width: 16, right: true, cell: (r) => count(r.delivered) },
  { title: "On time", width: 15, right: true, cell: (r) => percent(r.on_time_rate) },
  {
    title: "Transit",
    width: 17,
    right: true,
    cell: (r) => hours(r.average_transit_hours),
  },
  { title: "Problems", width: 16, right: true, cell: (r) => count(r.issues) },
];

const routes: Column<Report["routes"][number]>[] = [
  { title: "Route", width: 48, cell: (r) => `${r.origin} → ${r.destination}` },
  { title: "Delivered", width: 18, right: true, cell: (r) => count(r.delivered) },
  { title: "On time", width: 16, right: true, cell: (r) => percent(r.on_time_rate) },
  {
    title: "Transit",
    width: 18,
    right: true,
    cell: (r) => hours(r.average_transit_hours),
  },
];

const customers = (
  base: string,
  timeZone: string,
): Column<Report["customers"][number]>[] => [
  {
    title: "Customer",
    width: 31,
    cell: ({ name, phone }) => (
      <To href={`${base}/shipments?${query({ q: phone })}`}>{name}</To>
    ),
  },
  { title: "Phone", width: 19, cell: (r) => r.phone },
  { title: "Shipments", width: 15, right: true, cell: (r) => count(r.shipments) },
  { title: "Delivered", width: 15, right: true, cell: (r) => count(r.delivered) },
  {
    title: "Last one",
    width: 20,
    right: true,
    cell: (r) => day(new Date(r.last_shipment_at), { language: "en", timeZone }),
  },
];

const cancellations: Column<Report["cancellations"][number]>[] = [
  { title: "Reason", width: 50, cell: (r) => r.reason.label },
  { title: "Cancelled", width: 22, right: true, cell: (r) => count(r.cancelled) },
  {
    title: "After departure",
    width: 28,
    right: true,
    cell: (r) => count(r.after_departure),
  },
];

const periods = (group: string): Column<Report["periods"][number]>[] => [
  { title: "Period", width: 50, cell: (r) => periodName(r.start, group) },
  { title: "Delivered", width: 25, right: true, cell: (r) => count(r.delivered) },
  { title: "On time", width: 25, right: true, cell: (r) => count(r.on_time) },
];

export function ReportsPage({
  report,
  chosen,
  timeZone,
  base,
}: {
  report: Report;
  chosen: ReportFilters;
  timeZone: string;
  base: string;
}) {
  const { from, to, summary, group, options } = report;
  const { driver, origin, destination } = chosen;
  // The period the report covers, whatever was asked for.
  const filters = { ...chosen, from, to };
  const about = [
    `${date(from)} to ${date(to)}`,
    options.drivers.find(({ id }) => id === driver)?.name,
    (origin || destination) && `${origin ?? "anywhere"} → ${destination ?? "anywhere"}`,
  ];
  const delivered = report.periods.some(({ delivered }) => delivered > 0);
  const csv = (section: string) => <Csv section={section} filters={filters} />;
  return (
    <>
      <PageHead
        title="Reports"
        about={about.filter(Boolean).join(" · ")}
        actions={
          <span className="print:hidden">
            <Print />
          </span>
        }
      />
      <Filters report={report} chosen={chosen} here={`${base}/reports`} />
      <Figures
        figures={[
          {
            value: count(summary.delivered),
            label: "Delivered",
            about: `${count(summary.booked)} booked`,
          },
          {
            value: percent(summary.on_time_rate),
            label: "On time",
            about: summary.with_due_time
              ? `${count(summary.on_time)} of ${count(summary.with_due_time)} with a due time`
              : "no due times yet",
          },
          {
            value: hours(summary.average_transit_hours),
            label: "Average transit",
            about: "departure to delivery",
          },
          {
            value: percent(
              summary.delivered ? summary.with_proof / summary.delivered : null,
            ),
            label: "With proof",
            about: "a signature or a photo",
          },
          {
            value: count(summary.issues),
            label: "With a problem",
            about: "reported on the way",
          },
          { value: count(summary.cancelled), label: "Cancelled", about: "shipments" },
        ]}
      />
      <Panel title={`Deliveries per ${group}`} actions={delivered && csv("daily")}>
        {delivered ? (
          <>
            <p className="flex flex-wrap gap-x-5 text-mute">
              <span>
                <span className="swatch on-time" />
                On time
              </span>
              <span>
                <span className="swatch" />
                Late, or without a due time
              </span>
            </p>
            <DeliveriesChart
              periods={report.periods}
              group={group}
              label={`Deliveries per ${group}, ${date(from)} to ${date(to)}. The table below lists them.`}
            />
            <details className="print:hidden">
              <summary className="cursor-pointer py-1 font-semibold">
                Show as a table
              </summary>
              <DataTable
                label={`Deliveries per ${group}`}
                columns={periods(group)}
                rows={report.periods}
                rowKey={({ start }) => start}
              />
            </details>
          </>
        ) : (
          <p className="text-mute">No deliveries in this period.</p>
        )}
      </Panel>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(580px,100%),1fr))] items-start gap-6 max-desk:gap-4.5">
        <Table
          title="Drivers"
          columns={drivers(base)}
          rows={report.drivers}
          rowKey={({ id }) => id}
          none={
            driver || origin || destination
              ? "No driver delivered on this route in this period."
              : "No drivers yet."
          }
          csv={csv("drivers")}
          minWidth={520}
        />
        <Table
          title="Routes"
          columns={routes}
          rows={report.routes}
          rowKey={({ origin, destination }) => `${origin} ${destination}`}
          none="No deliveries in this period."
          csv={csv("routes")}
          minWidth={520}
        />
        <Table
          title="Top customers"
          columns={customers(base, timeZone)}
          rows={report.customers}
          rowKey={({ name, phone }) => `${name} ${phone}`}
          none="No shipments in this period."
          csv={csv("customers")}
          minWidth={580}
        />
        <Table
          title="Cancellations"
          columns={cancellations}
          rows={report.cancellations}
          rowKey={({ reason }) => reason.code}
          none="No cancellations in this period."
          csv={csv("cancellations")}
        />
      </div>
    </>
  );
}
