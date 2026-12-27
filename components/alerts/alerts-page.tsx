import type { Schema } from "@kiflet/api";
import { Mail } from "lucide-react";

import { Button, ButtonLink } from "@/components/ui/button";
import { Check } from "@/components/ui/field";
import { Columns, PageHead, Panel } from "@/components/ui/panel";
import { Tabs, type View } from "@/components/ui/tabs";
import { AlertList } from "./alert-list";

export interface AlertRule {
  code: string;
  label: string;
  about?: string;
  on: boolean;
}

export function AlertsPage({
  title,
  views,
  alerts,
  rules,
  now,
  base,
}: {
  title: string;
  views: View[];
  alerts: Schema<"Alert">[];
  rules: AlertRule[];
  now: Date;
  base: string;
}) {
  return (
    <>
      <PageHead
        title={title}
        actions={
          <ButtonLink href={`${base}/alerts/recipients`}>
            <Mail aria-hidden />
            Who gets told
          </ButtonLink>
        }
      />
      <Columns
        side={
          <Panel title="When to tell you">
            <form>
              {rules.map(({ code, label, about, on }) => (
                <Check
                  key={code}
                  name={code}
                  label={label}
                  hint={about}
                  defaultChecked={on}
                />
              ))}
              <Button type="submit" look="primary" className="mt-2.5">
                Save
              </Button>
            </form>
            <p className="mt-3 text-sm text-mute">
              Customer problems, deliveries to check and papers running out are always
              shown.
            </p>
          </Panel>
        }
      >
        <section className="panel panel-flush">
          <Tabs views={views} className="px-3 pt-1.5" />
          <h2 className="sr-only">{views.find((view) => view.current)?.label}</h2>
          <AlertList alerts={alerts} now={now} base={base} />
        </section>
      </Columns>
    </>
  );
}
