import { Plus } from "lucide-react";
import type { ReactNode } from "react";

import { To } from "@/components/ui/to";
import { Brand } from "./brand";
import { Find } from "./find";
import type { Frame } from "./frame";
import { PhoneTabs, Sections } from "./nav-links";
import { Notices, type Resend } from "./notices";
import { PersonMenu } from "./person-menu";

// The frame of every page of the dashboard: the bar with its sections on a
// computer, and the tabs along the bottom on a phone. In English until the
// dashboard's Amharic is reviewed.
export function AppShell({
  frame,
  resend,
  children,
}: {
  frame: Frame;
  // Sends the link that confirms their email address again.
  resend: Resend;
  children: ReactNode;
}) {
  const { person, home, bar, company, help, tabs, more, held, find, book, notices } =
    frame;
  return (
    <div lang="en" className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="btn sr-only focus:not-sr-only focus:fixed focus:top-2.5 focus:left-2.5 focus:z-50"
      >
        Go to the page
      </a>
      <header className="bar">
        <Brand href={home} />
        {!held && (
          <nav className="bar-nav" aria-label="Main">
            <Sections bar={bar} company={company} />
          </nav>
        )}
        {find && !held && <Find action={find} />}
        {book && !held && (
          <To href={book} className="bar-new">
            <Plus aria-hidden />
            New shipment
          </To>
        )}
        <PersonMenu person={person} help={help} held={held} />
      </header>
      <Notices notices={notices} home={home} resend={resend} />
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col gap-6 px-6 pt-7 pb-14 outline-none max-desk:gap-4.5 max-desk:px-3.5 max-desk:pt-5 max-desk:pb-10"
      >
        {children}
      </main>
      {!held && (
        <nav className="tab-bar" aria-label="Main">
          <PhoneTabs tabs={tabs} more={more} />
        </nav>
      )}
    </div>
  );
}
