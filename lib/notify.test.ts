// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { notify, notifying, turn } from "./notify";

class FakeNotification extends EventTarget {
  static permission: NotificationPermission = "default";
  static answer: NotificationPermission = "granted";
  static requestPermission = async () =>
    (FakeNotification.permission = FakeNotification.answer);
  static shown: FakeNotification[] = [];
  close = vi.fn();
  constructor(
    readonly title: string,
    readonly options: NotificationOptions,
  ) {
    super();
    FakeNotification.shown.push(this);
  }
}

const alert = {
  id: "7",
  label: "Issue reported",
  severity: "critical",
  message: "Abebe Girma reported a problem.",
  shipment_id: "",
};
const hidden = vi.spyOn(document, "hidden", "get");

beforeEach(() => {
  vi.stubGlobal("Notification", FakeNotification);
  FakeNotification.permission = "default";
  FakeNotification.answer = "granted";
  FakeNotification.shown = [];
  localStorage.clear();
  hidden.mockReturnValue(true);
});
afterEach(() => vi.unstubAllGlobals());

it("is off until someone turns it on and the browser allows it", async () => {
  expect(notifying()).toBe("off");
  FakeNotification.answer = "denied";
  await turn(true);
  expect(notifying()).toBe("blocked");
  FakeNotification.permission = "default";
  FakeNotification.answer = "granted";
  await turn(true);
  expect(notifying()).toBe("on");
  await turn(false);
  expect(notifying()).toBe("off");
});

it("isn't there in a browser without it", () => {
  vi.unstubAllGlobals();
  expect(notifying()).toBe("unsupported");
  expect(() => notify(alert, "/app/alerts")).not.toThrow();
});

it("shows critical alerts, and only while the tab is in the background", async () => {
  notify(alert, "/app/alerts");
  expect(FakeNotification.shown).toHaveLength(0);
  await turn(true);
  notify({ ...alert, severity: "warning" }, "/app/alerts");
  hidden.mockReturnValue(false);
  notify(alert, "/app/alerts");
  expect(FakeNotification.shown).toHaveLength(0);
  hidden.mockReturnValue(true);
  notify(alert, "/app/alerts");
  expect(FakeNotification.shown[0]).toMatchObject({
    title: "Issue reported",
    options: { body: "Abebe Girma reported a problem.", tag: "kiflet-7" },
  });
});
