import type { Schema } from "@kiflet/api";
import { Circle, CircleCheckBig } from "lucide-react";

import { Copy } from "@/components/ui/copy";
import { Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";

// What a new company does first.
export function SetUp({
  setup: { vehicle, driver, shipment, driver_app_url },
  base,
}: {
  setup: Schema<"OverviewSetup">;
  base: string;
}) {
  const steps = [
    {
      done: vehicle,
      href: `${base}/vehicles/new`,
      title: "Add a vehicle",
      about: "Its number plate and what it carries.",
    },
    {
      done: driver,
      href: `${base}/drivers/new`,
      title: "Add a driver",
      about: "They get a PIN by SMS for the driver app.",
    },
    {
      done: shipment,
      href: `${base}/shipments/new`,
      title: "Book your first shipment",
      about: "Give it to the driver, and it appears on their phone.",
    },
  ];
  return (
    <Panel title="Getting started">
      <ol className="list">
        {steps.map(({ done, href, title, about }) => {
          const Icon = done ? CircleCheckBig : Circle;
          return (
            <li key={title} className="flex gap-3.5">
              <Icon
                role="img"
                aria-label={done ? "Done" : "To do"}
                className={`mt-0.5 size-6 flex-none ${done ? "text-green" : "text-mute"}`}
              />
              <div>
                {done ? title : <To href={href}>{title}</To>}
                <p className="text-mute">{about}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 mb-3">
        Drivers open <strong className="wrap-anywhere">{driver_app_url}</strong> on their
        phones to get the app. It works without signal.
      </p>
      <Copy text={driver_app_url} label="Copy the address" />
    </Panel>
  );
}
