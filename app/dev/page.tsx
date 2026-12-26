import Link from "next/link";

import { Brand } from "@/components/shell/brand";
import { Panel } from "@/components/ui/panel";

const pages: [string, [string, string][]][] = [
  ["The look", [["Every part", "/dev/components"]]],
  [
    "The office",
    [
      ["Overview", "/dev/app"],
      ["Shipments", "/dev/app/shipments"],
      ["A load", "/dev/app/shipments/4F2K"],
      ["Book a load", "/dev/app/shipments/new"],
      ["Drivers", "/dev/app/drivers"],
      ["Alerts", "/dev/app/alerts"],
    ],
  ],
  [
    "The public pages",
    [
      ["Tracking, on the way", "/dev/track/on-the-way"],
      ["Tracking, late", "/dev/track/late"],
      ["Tracking, delivered", "/dev/track/delivered"],
      ["Tracking, cancelled", "/dev/track/cancelled"],
      ["Finding one's loads", "/dev/track/phone"],
      ["One's loads", "/dev/track/mine"],
      ["Confirming a delivery", "/dev/confirm/open"],
      ["A delivery confirmed", "/dev/confirm/confirmed"],
      ["A delivery with a problem", "/dev/confirm/problem"],
      ["Sign in", "/dev/login"],
      ["Front page", "/dev/landing"],
      ["Not found", "/dev/nothing-here"],
      ["Something broke", "/dev/broken"],
      ["Too many requests", "/dev/track/too-many"],
    ],
  ],
];

export default function DevIndex() {
  return (
    <>
      <header className="bar">
        <Brand href="/dev" />
      </header>
      <main className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 px-6 py-10">
        <h1>Pages with sample data</h1>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] items-start gap-5">
          {pages.map(([title, links]) => (
            <Panel key={title} title={title}>
              <ul className="list">
                {links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      </main>
    </>
  );
}
