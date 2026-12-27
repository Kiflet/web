"use client";

import type { Schema } from "@kiflet/api";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Columns, Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import type { FormAction, FormState } from "@/lib/form";
import { count } from "@/lib/format/numbers";
import { SettingsHead } from "./head";

type Settings = Schema<"CompanySettings">;

// Who the company is, to its customers and on its invoices.
export function CompanySettings({
  settings,
  version,
  save,
  base,
  start = {},
}: {
  settings: Settings;
  version?: string;
  save: FormAction;
  base: string;
  start?: FormState;
}) {
  const { state, act, form, busy } = useForm(save, start);
  const { fields = {}, typed, now = {} } = state;
  const field = (name: "name" | "tin" | "contact_phone" | "contact_email") => ({
    name,
    defaultValue: typed?.[name] ?? settings[name] ?? undefined,
    error: fields[name],
    now: now[name],
    autoComplete: "off",
  });
  const town = typed?.region_city ?? settings.region_city;
  const towns = settings.towns.map(({ name }) => name);
  return (
    <>
      <SettingsHead part="settings" title="Settings" base={base} />
      <Columns
        side={
          <>
            <Panel title="Your plan">
              <p>
                You’re on <strong>{settings.plan.label}</strong>.{" "}
                <To href={`${base}/billing`}>Plans, invoices and payments</To>
              </p>
            </Panel>
            <Panel title="Your data">
              <p>
                Everything Kiflet holds for {settings.name}, as spreadsheets in one ZIP
                file: shipments with their history, documents and charges, deliveries with
                signatures and photos, people and vehicles.
              </p>
              {/* The browser saves the answer, however large it is. */}
              <form method="post" action="/api/v1/export" className="my-4">
                <Button type="submit">
                  <Download aria-hidden />
                  Download all data
                </Button>
              </form>
              <p className="text-mute">
                Customers’ details are removed {count(settings.kept_days)} days after a
                shipment finishes; the figures in reports stay. Each download is written
                in the <To href={`${base}/audit`}>audit log</To>.
              </p>
            </Panel>
          </>
        }
      >
        <Panel title="Company" about="Customers see it on the tracking page.">
          <form ref={form} action={act} className="flex flex-col gap-4">
            <Problems {...state} />
            <input type="hidden" name="version" value={state.version ?? version ?? ""} />
            <TextField {...field("name")} label="Company name" required />
            <TextField
              {...field("contact_phone")}
              type="tel"
              label="Phone customers call"
              hint="On every tracking page and in the texts to customers."
            />
            <TextField
              {...field("contact_email")}
              type="email"
              label="Email (optional)"
            />
            <TextField
              {...field("tin")}
              inputMode="numeric"
              label="TIN (optional)"
              hint="Your taxpayer number, printed on invoices."
            />
            <Select
              name="region_city"
              label="Main town"
              hint="New shipments start here unless you change it."
              defaultValue={town}
              error={fields.region_city}
              now={now.region_city}
            >
              {!towns.includes(town) && <option>{town}</option>}
              {towns.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </Select>
            <div>
              <Submit busy={busy} doing="Saving…">
                Save
              </Submit>
            </div>
          </form>
        </Panel>
      </Columns>
    </>
  );
}
