// The browser's own notifications of critical alerts, turned on for each browser
// (FR-033).
import type { LiveAlert } from "./live/messages";

// The Go app's, so that what was chosen there holds here.
const KEY = "kiflet.notify";

// "blocked" by the browser, for this site.
export type Notifying = "unsupported" | "blocked" | "on" | "off";

export function notifying(): Notifying {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const on = Notification.permission === "granted" && localStorage.getItem(KEY) === "1";
  return on ? "on" : "off";
}

export async function turn(on: boolean) {
  if (on && (await Notification.requestPermission()) !== "granted") return;
  localStorage.setItem(KEY, on ? "1" : "0");
}

// Tells someone whose tab is in the background about a critical alert.
export function notify({ id, label, message, severity }: LiveAlert, href: string) {
  if (severity !== "critical" || !document.hidden || notifying() !== "on") return;
  try {
    // The tag keeps to one for an alert, however many tabs are open.
    const notification = new Notification(label, {
      body: message,
      tag: `kiflet-${id}`,
      icon: "/icon.svg",
    });
    notification.addEventListener("click", () => {
      window.focus();
      notification.close();
      window.location.assign(href);
    });
  } catch {
    // Chrome on Android only takes them from a service worker.
  }
}
