"use client";

import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/say";
import { notifying, turn, type Notifying } from "@/lib/notify";

const listeners = new Set<() => void>();
const listen = (listener: () => void) => {
  listeners.add(listener);
  // Allowed or blocked in the browser's settings, in another tab.
  window.addEventListener("focus", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("focus", listener);
  };
};

export function Notifications() {
  const state = useSyncExternalStore<Notifying>(listen, notifying, () => "unsupported");
  const say = useToast();
  if (state === "unsupported") return null;
  const on = state === "on";
  const change = async () => {
    await turn(!on);
    listeners.forEach((listener) => listener());
    if (notifying() === "on")
      say({ title: "Critical alerts will pop up while this tab is in the background." });
  };
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <p className="flex-[1_1_300px]">
        Critical alerts can pop up on this device while Kiflet is in a background tab.{" "}
        {state === "blocked" ? (
          <strong>
            This browser blocks them: allow notifications from this site in its settings
            first.
          </strong>
        ) : (
          <strong>{on ? "On in this browser." : "Off in this browser."}</strong>
        )}
      </p>
      {state !== "blocked" && (
        <Button onClick={() => void change()}>
          {on ? "Turn off notifications" : "Turn on notifications"}
        </Button>
      )}
    </div>
  );
}
