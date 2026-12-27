// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { burst, changed, isLiveMessage } from "./messages";
import { openLive } from "./socket";

class FakeSocket extends EventTarget {
  static all: FakeSocket[] = [];
  close = vi.fn(() => this.dispatchEvent(new Event("close")));
  constructor(readonly url: string) {
    super();
    FakeSocket.all.push(this);
  }
  opens = () => this.dispatchEvent(new Event("open"));
  drops = () => this.dispatchEvent(new Event("close"));
  says = (data: string) => this.dispatchEvent(new MessageEvent("message", { data }));
}
const last = () => FakeSocket.all.at(-1)!;

const listener = { state: vi.fn(), message: vi.fn(), missed: vi.fn() };
let close: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(1);
  vi.stubGlobal("WebSocket", FakeSocket);
  FakeSocket.all = [];
  for (const each of Object.values(listener)) each.mockReset();
  close = openLive("/ws", listener);
});
afterEach(() => {
  close();
  vi.useRealTimers();
});

it("passes messages on, but for what isn't one", () => {
  last().opens();
  expect(listener.state).toHaveBeenLastCalledWith("live");
  last().says('{"type":"alert","data":{}}');
  last().says("not json");
  expect(listener.message).toHaveBeenCalledExactlyOnceWith({ type: "alert", data: {} });
});

it("asks for what changed between the drawing of the page and its opening", () => {
  expect(listener.missed).not.toHaveBeenCalled();
  last().opens();
  expect(listener.missed).toHaveBeenCalledTimes(1);
});

it("opens again after a drop, and asks for what was missed", () => {
  last().opens();
  listener.missed.mockReset();
  last().drops();
  expect(listener.state).toHaveBeenLastCalledWith("reconnecting");
  // Whether the session is still good.
  expect(listener.missed).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(999);
  expect(FakeSocket.all).toHaveLength(1);
  vi.advanceTimersByTime(1);
  expect(FakeSocket.all).toHaveLength(2);
  last().opens();
  expect(listener.state).toHaveBeenLastCalledWith("live");
  expect(listener.missed).toHaveBeenCalledTimes(2);
});

it("waits longer each time, and asks every 30 seconds meanwhile", () => {
  last().drops();
  vi.advanceTimersByTime(1000);
  last().drops();
  expect(listener.state).toHaveBeenLastCalledWith("reconnecting");
  vi.advanceTimersByTime(1999);
  expect(FakeSocket.all).toHaveLength(2);
  vi.advanceTimersByTime(1);
  last().drops();
  expect(listener.state).toHaveBeenLastCalledWith("polling");
  expect(listener.missed).not.toHaveBeenCalled();
  vi.advanceTimersByTime(30_000);
  expect(listener.missed).toHaveBeenCalledTimes(1);
  // It opens, and there is nothing left to ask for.
  last().opens();
  listener.missed.mockReset();
  vi.advanceTimersByTime(90_000);
  expect(listener.missed).not.toHaveBeenCalled();
});

it("tries at once when the browser is back online, and never after it is closed", () => {
  last().opens();
  window.dispatchEvent(new Event("online"));
  expect(FakeSocket.all).toHaveLength(1);
  last().drops();
  window.dispatchEvent(new Event("online"));
  expect(FakeSocket.all).toHaveLength(2);
  close();
  vi.advanceTimersByTime(60_000);
  window.dispatchEvent(new Event("online"));
  expect(FakeSocket.all).toHaveLength(2);
});

it("knows what each message changes", () => {
  expect(isLiveMessage({ type: "shipment", data: { id: "7" } })).toBe(true);
  expect(isLiveMessage({ type: "weather", data: {} })).toBe(false);
  expect(isLiveMessage(null)).toBe(false);
  const { now, soon } = changed({ type: "shipment", data: { id: "7" } });
  expect(now).toEqual([
    ["shipment", "7"],
    ["of-shipment", "7"],
  ]);
  expect(soon).toContainEqual(["overview"]);
  expect(soon).toContainEqual(["drivers"]);
  expect(soon).toContainEqual(["me"]);
  expect(changed({ type: "invoice", data: { id: "3" } }).now).toContainEqual([
    "invoice",
    "3",
  ]);
  // The invoice a payment is for shows it too.
  expect(changed({ type: "payment", data: { id: "4" } }).now).toEqual([
    ["payment", "4"],
    ["invoice"],
    ["billing"],
    ["me"],
  ]);
  // Positions come every few seconds: only the words about them follow, seldom.
  expect(changed({ type: "locations", data: { drivers: [] } })).toEqual({
    now: [],
    seldom: [["drivers"], ["shipments"], ["shipment"], ["map", "fleet"]],
  });
});

it("fetches once for a burst", () => {
  const refetch = vi.fn();
  const soon = burst(refetch);
  soon.add([["shipments"], ["overview"]]);
  vi.advanceTimersByTime(900);
  soon.add([["shipments"]]);
  vi.advanceTimersByTime(100);
  expect(refetch.mock.calls).toEqual([[["shipments"]], [["overview"]]]);
  soon.add([["shipments"]]);
  soon.stop();
  vi.advanceTimersByTime(2000);
  expect(refetch).toHaveBeenCalledTimes(2);
});
