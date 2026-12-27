import type { ReactNode } from "react";

import { PageHead } from "@/components/ui/panel";
import { Tabs } from "@/components/ui/tabs";

// The parts of the settings, by their addresses.
const PARTS = [
  ["settings", "Company"],
  ["settings/messages", "Messages"],
  ["settings/api", "API keys"],
  ["settings/webhooks", "Webhooks"],
  ["settings/sms", "SMS log"],
  ["audit", "Audit log"],
] as const;

export type Part = (typeof PARTS)[number][0];

// The top of each part, with the way to the others.
export function SettingsHead({
  part,
  title,
  about,
  actions,
  base,
}: {
  part: Part;
  title: string;
  about?: ReactNode;
  actions?: ReactNode;
  base: string;
}) {
  return (
    <>
      <PageHead title={title} about={about} actions={actions} />
      <Tabs
        label="Parts of the settings"
        views={PARTS.map(([path, label]) => ({
          label,
          href: `${base}/${path}`,
          current: path === part,
        }))}
      />
    </>
  );
}
