import type { Schema } from "@kiflet/api";

import { Act } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import type { FormAction } from "@/lib/form";
import { ago } from "@/lib/format/time";

type Session = Schema<"BrowserSession">;

const FEW = 5;

// Where someone is signed in, this browser first.
export function Sessions({
  sessions,
  now,
  signOut,
  signOutElsewhere,
}: {
  sessions: Session[];
  now: Date;
  signOut: (session: string) => FormAction;
  signOutElsewhere: FormAction;
}) {
  const sorted = sessions.toSorted((a, b) => Number(b.current) - Number(a.current));
  const list = (some: Session[]) => (
    <ul className="list">
      {some.map(({ id, current, device, ip, last_active_at }) => (
        <li key={id} className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold">
              {current ? "This browser" : device || "Another browser"}
            </p>
            <p className="text-mute">
              {[
                current && device,
                ip,
                !current &&
                  last_active_at &&
                  `active ${ago(new Date(last_active_at), now)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          {!current && (
            <Act
              action={signOut(id)}
              doing="Signing out…"
              label={`Sign out ${device || "another browser"}`}
            >
              Sign out
            </Act>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <Panel title="Where you’re signed in">
      {list(sorted.slice(0, FEW))}
      {sorted.length > FEW && (
        <details>
          <summary className="cursor-pointer border-t-[1.5px] border-rule py-3 font-semibold">
            {sorted.length - FEW} more
          </summary>
          {list(sorted.slice(FEW))}
        </details>
      )}
      {sorted.length > 1 && (
        <div className="mt-3">
          <Act action={signOutElsewhere} doing="Signing out…">
            Sign out everywhere else
          </Act>
        </div>
      )}
    </Panel>
  );
}
