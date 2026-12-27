"use client";

import type { Schema } from "@kiflet/api";
import { BellRing, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Pages } from "@/components/ui/pages";
import { Columns, PageHead, Panel } from "@/components/ui/panel";
import { Tabs } from "@/components/ui/tabs";
import { address } from "@/lib/address";
import type { AlertQuery } from "@/lib/alerts";
import { count } from "@/lib/format/numbers";
import { AlertList, type Resolve } from "./alert-list";

type Alerts = Schema<"AlertList">;

const headline = (open: number) =>
  open === 0
    ? "Nothing needs you"
    : `${count(open)} ${open === 1 ? "thing needs" : "things need"} you`;

function Choice({
  name,
  label,
  every,
  choices,
  query,
  here,
}: {
  name: "type" | "severity";
  label: string;
  every: string;
  choices: Schema<"CodeLabel">[];
  query: AlertQuery;
  here: string;
}) {
  const router = useRouter();
  return (
    <Select
      name={name}
      label={label}
      className="flex-[1_1_200px]"
      defaultValue={query[name] ?? ""}
      onChange={({ target }) =>
        router.push(
          address(here, { ...query, page: undefined, [name]: target.value || undefined }),
        )
      }
    >
      <option value="">{every}</option>
      {choices.map(({ code, label }) => (
        <option key={code} value={code}>
          {label}
        </option>
      ))}
    </Select>
  );
}

function None({ query, here }: { query: AlertQuery; here: string }) {
  const { tab, type, severity, page = 1 } = query;
  if (page > 1)
    return (
      <>
        Nothing is on this page any more.{" "}
        <Link href={address(here, { ...query, page: undefined })}>
          Go to the first page
        </Link>
      </>
    );
  if (type || severity)
    return (
      <>
        None of this kind. <Link href={address(here, { tab })}>Show every kind</Link>
      </>
    );
  if (tab === "resolved") return "Nothing has been resolved today.";
  if (tab) return "Nothing has needed you yet.";
  return "Nothing needs you right now. When something does, it shows here and on every page.";
}

// What needs someone, when the company is told, and who gets a copy.
export function AlertsPage({
  list: { tabs, alerts, types, severities, page, per_page, total },
  resolved,
  query,
  resolve,
  canChoose,
  rules,
  now,
  base,
}: {
  list: Alerts;
  // The last of today's that are over, beside those that are open.
  resolved: Schema<"Alert">[];
  query: AlertQuery;
  resolve: Resolve;
  // Whether they choose who gets a copy.
  canChoose: boolean;
  // The panel that says when the company is told.
  rules: ReactNode;
  now: Date;
  base: string;
}) {
  const here = `${base}/alerts`;
  const [first] = tabs;
  const current = query.tab ?? first?.code;
  return (
    <>
      <PageHead
        title={
          query.type || query.severity || !first ? "Alerts" : headline(first.count ?? 0)
        }
        actions={
          <>
            <ButtonLink href={`${base}/account#alerts`}>
              <BellRing aria-hidden />
              What you’re emailed
            </ButtonLink>
            {canChoose && (
              <ButtonLink href={`${here}/recipients`}>
                <Mail aria-hidden />
                Who gets a copy
              </ButtonLink>
            )}
          </>
        }
      />
      <Columns
        side={
          <>
            {rules}
            {resolved.length > 0 && (
              <Panel
                title="Resolved today"
                flush
                actions={
                  <Link href={address(here, { tab: "resolved" })}>All of them</Link>
                }
              >
                <AlertList alerts={resolved} now={now} base={base} brief />
              </Panel>
            )}
          </>
        }
      >
        <section className="panel panel-flush">
          <Tabs
            label="Alerts by whether they are over"
            className="px-3 pt-1.5"
            views={tabs.map(({ code, label, count }) => ({
              label,
              count: count ?? undefined,
              href: address(here, {
                ...query,
                page: undefined,
                tab: code === first?.code ? undefined : code,
              }),
              current: code === current,
            }))}
          />
          <h2 className="sr-only">{tabs.find(({ code }) => code === current)?.label}</h2>
          <div className="flex flex-wrap gap-3 px-5.5 py-4">
            <Choice
              name="type"
              label="Kind"
              every="Every kind"
              choices={types}
              query={query}
              here={here}
            />
            <Choice
              name="severity"
              label="How bad it is"
              every="All"
              choices={severities}
              query={query}
              here={here}
            />
          </div>
          {alerts.length === 0 ? (
            <p className="px-5.5 pb-5 text-mute">
              <None query={query} here={here} />
            </p>
          ) : (
            <AlertList alerts={alerts} now={now} base={base} resolve={resolve} />
          )}
          <Pages
            page={page}
            perPage={per_page}
            total={total}
            href={(page) => address(here, { ...query, page })}
          />
        </section>
      </Columns>
    </>
  );
}
