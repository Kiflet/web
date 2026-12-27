import type { Schema } from "@kiflet/api";
import Form from "next/form";

import { AuditTable, Older, type Subjects } from "@/components/audit/audit-log";
import { Button, ButtonLink } from "@/components/ui/button";
import { Select, TextField } from "@/components/ui/field";
import { PageHead, Panel } from "@/components/ui/panel";
import { address } from "@/lib/address";

// What was asked for, as it is in the page's address.
export interface AuditFilters {
  company?: string;
  action?: string;
  ip?: string;
  from?: string;
  to?: string;
}

const PAGES: Subjects = { company: "tenants", invoice: "invoices", ticket: "support" };

// What was done in every company, and to them.
export function PlatformAuditPage({
  log: { entries, next, actions },
  companies,
  chosen,
  problem,
  older,
  now,
  timeZone,
  base,
}: {
  log: Schema<"PlatformAuditPage">;
  companies: Pick<Schema<"CompanyRow">, "id" | "name">[];
  chosen: AuditFilters;
  // What is wrong with what was asked for, by its field.
  problem?: Record<string, string>;
  // Whether these are older ones, with newer before them.
  older: boolean;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const here = `${base}/audit`;
  const asked = address(here, { ...chosen });
  return (
    <>
      <PageHead
        title="Audit log"
        about="Every company’s sign-ins and changes, and what Kiflet did to companies. Nothing in it can be changed or removed."
      />
      <Panel>
        {/* Filled in anew when something else is chosen in the log below. */}
        <Form
          key={asked}
          action={here}
          className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 desk:grid-cols-5"
        >
          <Select
            name="company"
            label="Company"
            defaultValue={chosen.company}
            error={problem?.company}
          >
            <option value="">Every company</option>
            {companies.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
          <Select
            name="action"
            label="What was done"
            defaultValue={chosen.action}
            error={problem?.action}
          >
            <option value="">Anything</option>
            {actions.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </Select>
          <TextField
            name="from"
            type="date"
            label="From"
            defaultValue={chosen.from}
            error={problem?.from}
          />
          <TextField
            name="to"
            type="date"
            label="To"
            defaultValue={chosen.to}
            error={problem?.to}
          />
          <TextField
            name="ip"
            label="Internet address"
            autoComplete="off"
            placeholder="196.188.0.1"
            defaultValue={chosen.ip}
            error={problem?.ip}
          />
          <div className="col-span-full flex flex-wrap gap-3">
            <Button type="submit" look="primary">
              Show
            </Button>
            {asked !== here && (
              <ButtonLink look="quiet" href={here}>
                Show everything
              </ButtonLink>
            )}
          </div>
        </Form>
      </Panel>
      <section className="panel panel-flush">
        {entries.length === 0 ? (
          <p className="px-5.5 py-5 text-mute">Nothing matches.</p>
        ) : (
          <AuditTable
            companies
            rows={entries}
            pages={PAGES}
            from={(ip) => address(here, { ...chosen, ip })}
            now={now}
            timeZone={timeZone}
            base={base}
          />
        )}
      </section>
      <Older
        older={older}
        newest={asked}
        next={next ? address(here, { ...chosen, after: next }) : undefined}
      />
    </>
  );
}
