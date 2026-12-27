import type { QueryKey } from "@tanstack/react-query";

import type { Moved } from "./positions";

// What the live socket sends, from the backend's api/asyncapi/live.yaml, which
// @kiflet/api doesn't carry. Only what this app uses.
export type LiveMessage =
  | { type: "shipment"; data: { id: string } }
  | { type: "alert"; data: LiveAlert }
  | { type: "payment" | "invoice"; data: { id: string } }
  | { type: "locations"; data: { drivers: Moved[] } };

export interface LiveAlert {
  id: string;
  label: string;
  severity: string;
  message: string;
  // Empty when it is about no shipment.
  shipment_id: string;
}

const KINDS = ["shipment", "alert", "payment", "invoice", "locations"];

// A kind this build doesn't know is left alone: a page is right after its next
// fetch.
export function isLiveMessage(message: unknown): message is LiveMessage {
  const { type, data } = (message ?? {}) as Partial<LiveMessage>;
  return typeof type === "string" && KINDS.includes(type) && typeof data === "object";
}

interface Changed {
  now: QueryKey[];
  // With everything else that comes within a moment.
  soon?: QueryKey[];
  // Positions come every few seconds: the maps show each (positions.ts), and
  // these say them in words.
  seldom?: QueryKey[];
}

// What has to be fetched again after a message (docs/architecture.md, section 8).
export function changed(message: LiveMessage): Changed {
  switch (message.type) {
    case "shipment":
      return {
        now: [
          ["shipment", message.data.id],
          ["of-shipment", message.data.id],
        ],
        // A load that moves on resolves its alerts, which sends no message.
        soon: [
          ["shipments"],
          ["drivers"],
          ["overview"],
          ["map", "fleet"],
          ["me"],
          ["alerts"],
        ],
      };
    case "alert":
      return { now: [["me"], ["alerts"]], soon: [["overview"]] };
    case "payment":
      // The invoice it is for shows it too, and the message doesn't name it.
      return {
        now: [["payment", message.data.id], ["invoice"], ["billing"], ["me"]],
      };
    case "invoice":
      return { now: [["invoice", message.data.id], ["billing"], ["me"]] };
    case "locations":
      return {
        now: [],
        seldom: [["drivers"], ["shipments"], ["shipment"], ["map", "fleet"]],
      };
  }
}

// Fetches keys again a moment later, once for a burst of messages.
export function burst(refetch: (key: QueryKey) => void, wait = 1000) {
  const waiting = new Map<string, QueryKey>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    add(keys: QueryKey[]) {
      for (const key of keys) waiting.set(JSON.stringify(key), key);
      if (waiting.size === 0) return;
      timer ??= setTimeout(() => {
        timer = undefined;
        const due = [...waiting.values()];
        waiting.clear();
        for (const key of due) refetch(key);
      }, wait);
    },
    stop: () => clearTimeout(timer),
  };
}
