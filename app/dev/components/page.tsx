import {
  Check as CheckIcon,
  Clock,
  Pencil,
  Phone,
  Plus,
  Printer,
  TriangleAlert,
  X,
} from "lucide-react";
import tokens from "@kiflet/tokens/tokens.json";
import type { ReactNode } from "react";

import { Plate } from "@/components/road/plate";
import { Lane, Progress, RoadKey, Steps } from "@/components/road/road";
import { RouteSign, StatusSign } from "@/components/road/sign";
import { Brand } from "@/components/shell/brand";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Check, Select, TextArea, TextField } from "@/components/ui/field";
import { Figures } from "@/components/ui/figures";
import { Menu } from "@/components/ui/menu";
import { Note } from "@/components/ui/note";
import { Facts, Panel } from "@/components/ui/panel";
import { Status } from "@/components/ui/status";
import { Segmented, Tabs } from "@/components/ui/tabs";
import { statuses } from "../samples";

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[1.875rem]">{title}</h2>
      {children}
    </section>
  );
}

function Theme({ theme }: { theme: "day" | "night" }) {
  const colours = [
    ...Object.entries(tokens.themed).map(([name, { use }]) => ({ name, use })),
    ...Object.entries(tokens.fixed).map(([name, { use }]) => ({ name, use })),
  ];
  const name = (field: string) => `${theme}-${field}`;
  return (
    <div
      data-theme={theme}
      className="flex flex-col gap-10 bg-ground px-6 py-12 text-ink"
    >
      <h1 className="text-[3.5rem] capitalize">{theme}</h1>
      <Part title="Colours">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
          {colours.map(({ name, use }) => (
            <li key={name}>
              <div
                className="h-16 rounded-panel border-[1.5px] border-rule"
                style={{ background: `var(--${name})` }}
              />
              <p className="mt-1.5 font-semibold">{name}</p>
              <p className="text-sm text-mute">{use}</p>
            </li>
          ))}
        </ul>
      </Part>
      <Part title="Type">
        <p className="font-head text-6xl font-semibold">Djibouti 18:30</p>
        <p lang="am" className="font-head text-4xl font-semibold">
          አዲስ አበባ – ጅቡቲ
        </p>
        <p className="max-w-[40em]">
          Barlow is drawn from highway signs and number plates. Its condensed cut names
          places, times, plates and headings; the regular one is for everything else.
        </p>
      </Part>
      <Part title="From the road">
        <div className="grid gap-5 desk:grid-cols-2">
          <RouteSign
            as="p"
            from={{ name: "Djibouti", amharic: "ጅቡቲ" }}
            to={{ name: "Addis Ababa", amharic: "አዲስ አበባ" }}
          >
            ET-20261223-4F2K
          </RouteSign>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Plate number="3-AA-47210" large />
              <Plate number="3-OR-20975" />
              <Plate number="UN 0142" />
            </div>
            <Progress percent={62} />
          </div>
        </div>
        <Panel>
          <Lane
            from="Addis Ababa"
            to="Dire Dawa"
            trucks={[
              { at: 70, back: true },
              { at: 44, going: "issue" },
            ]}
          />
          <RoadKey />
        </Panel>
        <Panel className="max-w-[420px]">
          <Steps
            steps={[
              { title: "Booked", about: "Tue 22 Dec 15:48", state: "done" },
              { title: "On the way", about: "Yesterday 06:40", state: "now" },
              { title: "Delivered", state: "next" },
            ]}
          />
        </Panel>
      </Part>
      <Part title="Status">
        <div className="flex flex-wrap gap-3">
          {statuses.map((status) => (
            <Status key={status.code} {...status} />
          ))}
          <Status code="weighing" label="A code this version doesn’t know" />
        </div>
      </Part>
      <Part title="Buttons and menus">
        <div className="flex flex-wrap items-center gap-3">
          <Button look="primary">
            <Plus aria-hidden />
            Book a load
          </Button>
          <Button>
            <Printer aria-hidden />
            Print
          </Button>
          <Button look="quiet">Cancel</Button>
          <Button disabled>Not yet</Button>
          <IconButton edged label="Call">
            <Phone aria-hidden />
          </IconButton>
          <Dialog
            trigger={<Button look="danger">Cancel the load</Button>}
            title="Cancel 4F2K?"
            about="Abel is told at once, and so is the customer. The history stays."
            actions={<Button look="danger">Cancel the load</Button>}
          />
          <Menu
            trigger={<Button>More</Button>}
            items={[
              { label: "Change it", icon: <Pencil aria-hidden />, href: "/dev" },
              { label: "Cancel the load", icon: <X aria-hidden />, danger: true },
            ]}
          />
        </div>
      </Part>
      <Part title="Fields">
        <div className="grid gap-5 desk:grid-cols-2">
          <TextField name={name("town")} label="Town" hint="Where it leaves from" />
          <TextField
            name={name("mobile")}
            label="Mobile"
            defaultValue="0912 555 09"
            error="10 digits, like 0912 345 678"
          />
          <Select name={name("priority")} label="Priority">
            <option>Normal</option>
            <option>High</option>
          </Select>
          <TextField name={name("code")} label="Code" code defaultValue="4816" />
          <TextArea name={name("note")} label="Note for the driver" />
          <Check
            name={name("receiver")}
            label="Someone else receives it"
            hint="They get the texts"
            defaultChecked
          />
        </div>
      </Part>
      <Part title="Panels, figures and notes">
        <Figures
          figures={[
            { value: 14, label: "On the road", href: "#on-the-road" },
            { value: 17, of: 20, label: "Drivers on duty" },
            { value: 3, label: "Late or in trouble", needsYou: true },
            { value: 9, label: "Delivered today" },
          ]}
        />
        <div className="grid items-start gap-5 desk:grid-cols-2">
          <Panel title="What’s on the truck">
            <Facts
              facts={[
                ["Cargo", "Steel rebar, 12 mm"],
                ["Weight", "18,000 kg of 20,000 kg"],
              ]}
            />
          </Panel>
          <StatusSign
            late
            title="Delayed on the way to Mekelle"
            when="Expected today 19:00"
          />
        </div>
        <Note icon={Clock} tone="late" actions={<Button>Call</Button>}>
          <span className="font-semibold">Yellow says late.</span> It needs you soon.
        </Note>
        <Note icon={TriangleAlert} tone="bad" actions={<Button>Call</Button>}>
          <span className="font-semibold">Red says trouble.</span> It needs you now.
        </Note>
        <Note icon={CheckIcon} tone="good">
          <span className="font-semibold">Green says done, or moving.</span>
        </Note>
      </Part>
      <Part title="Views">
        <Tabs
          label={`Tabs, ${theme}`}
          views={[
            { label: "Active", count: 19, href: "#active", current: true },
            { label: "Waiting for a driver", count: 4, href: "#waiting" },
            { label: "Delivered today", href: "#delivered" },
          ]}
        />
        <Segmented
          label={`Road or map, ${theme}`}
          views={[
            { label: "Road", href: "?view=road", current: true },
            { label: "Map", href: "?view=map" },
          ]}
        />
      </Part>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <header className="bar">
        <Brand href="/dev" />
      </header>
      <main>
        <Theme theme="day" />
        <Theme theme="night" />
      </main>
    </>
  );
}
