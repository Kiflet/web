"use client";

import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

import { useToast } from "@/components/ui/say";
import { burst, changed, isLiveMessage, type LiveAlert } from "@/lib/live/messages";
import { moved } from "@/lib/live/positions";
import { openLive, type LiveState } from "@/lib/live/socket";
import { notify } from "@/lib/notify";

const tones: Record<string, "late" | "bad"> = { warning: "late", critical: "bad" };

const about = ({ shipment_id }: LiveAlert) =>
  shipment_id
    ? { label: "See the shipment", href: `/app/shipments/${shipment_id}` }
    : { label: "See the alerts", href: "/app/alerts" };

// Keeps the queries on screen up to date from the live socket, and says when it
// can't.
export function LiveUpdates() {
  const [state, setState] = useState<LiveState>("connecting");
  const queries = useQueryClient();
  const say = useToast();

  useEffect(() => {
    const again = (queryKey: QueryKey) => void queries.invalidateQueries({ queryKey });
    const soon = burst(again);
    const seldom = burst(again, 30_000);
    // In full: browsers from before 2024 take no other address.
    const close = openLive(`${window.location.origin.replace("http", "ws")}/ws`, {
      state: setState,
      missed: () => void queries.invalidateQueries(),
      message: (message) => {
        if (!isLiveMessage(message)) return;
        if (message.type === "locations") moved(message.data.drivers);
        const keys = changed(message);
        keys.now.forEach(again);
        soon.add(keys.soon ?? []);
        seldom.add(keys.seldom ?? []);
        if (message.type !== "alert") return;
        const { label, message: words, severity } = message.data;
        const link = about(message.data);
        const tone = tones[severity];
        if (tone) say({ title: label, words, tone, link });
        notify(message.data, link.href);
      },
    });
    return () => {
      close();
      soon.stop();
      seldom.stop();
    };
  }, [queries, say]);

  return <LiveIndicator state={state} />;
}

// Nothing while updates arrive. A page that has waited too long can be loaded
// again by hand.
export function LiveIndicator({ state }: { state: LiveState }) {
  return (
    <div role="status" className="live-off-place">
      {(state === "reconnecting" || state === "polling") && (
        <p className="live-off">
          <WifiOff aria-hidden />
          {state === "reconnecting" ? (
            "Reconnecting…"
          ) : (
            <>
              Not live: checking every 30 seconds
              <button type="button" onClick={() => window.location.reload()}>
                Reload
              </button>
            </>
          )}
        </p>
      )}
    </div>
  );
}
