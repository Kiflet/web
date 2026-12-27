import { describe, expect, it } from "vitest";

import { distance, fileSize, kilobytes, kilograms, money, santim } from "./numbers";
import { ago, capitalised, dayAndTime, since } from "./time";

const now = new Date("2026-12-24T14:20:00+03:00");
const en = { language: "en" } as const;
const at = (iso: string) => new Date(iso);

describe("dayAndTime", () => {
  it("names the days next to today", () => {
    expect(dayAndTime(at("2026-12-24T18:30:00+03:00"), now, en)).toBe("today 18:30");
    expect(dayAndTime(at("2026-12-25T09:00:00+03:00"), now, en)).toBe("tomorrow 09:00");
    expect(dayAndTime(at("2026-12-23T06:40:00+03:00"), now, en)).toBe("yesterday 06:40");
  });

  it("gives the date of any other", () => {
    expect(dayAndTime(at("2026-12-26T14:00:00+03:00"), now, en)).toBe("Sat 26 Dec 14:00");
  });

  it("goes by the company's day, not the server's", () => {
    // Already the 25th in Addis Ababa, still the 24th in London.
    expect(dayAndTime(at("2026-12-24T21:30:00Z"), now, en)).toBe("tomorrow 00:30");
  });

  it("speaks Amharic", () => {
    expect(dayAndTime(at("2026-12-24T18:30:00+03:00"), now, { language: "am" })).toBe(
      "ዛሬ 18:30",
    );
  });
});

it("says how long ago", () => {
  expect(ago(at("2026-12-24T14:19:40+03:00"), now)).toBe("just now");
  expect(ago(at("2026-12-24T14:16:00+03:00"), now)).toBe("4 min ago");
  expect(ago(at("2026-12-24T11:00:00+03:00"), now)).toBe("3 h ago");
  expect(ago(at("2026-12-23T10:00:00+03:00"), now)).toBe("yesterday");
  expect(ago(at("2026-12-20T10:00:00+03:00"), now)).toBe("4 days ago");
  // A phone whose clock is ahead.
  expect(since(at("2026-12-24T14:25:00+03:00"), now).unit).toBe("now");
});

it("writes weights and money", () => {
  expect(kilograms(18000)).toBe("18,000 kg");
  expect(money(1_035_000)).toBe("ETB 10,350.00");
});

it("starts a sentence", () => {
  expect(capitalised("today 18:30")).toBe("Today 18:30");
  expect(capitalised("ዛሬ")).toBe("ዛሬ");
});

it("says how much a phone keeps", () => {
  expect(kilobytes(640)).toBe("640 KB");
  expect(kilobytes(49_152)).toBe("48 MB");
});

describe("an amount in birr", () => {
  it("is read as people write it", () => {
    expect(["1,250.50", " 500 ", "ETB 12.5", "-500", "−0.05"].map(santim)).toEqual([
      125_050, 50_000, 1250, -50_000, -5,
    ]);
  });

  it("isn't guessed at", () => {
    for (const typed of ["", "twelve", "1.250,50", "1.234", "5-", "1e3"])
      expect(santim(typed), typed).toBeUndefined();
  });
});

it("says how far something is, and how large a file is", () => {
  expect([12.4, 850, 2430].map(distance)).toEqual(["12 m", "850 m", "2.4 km"]);
  expect([200, 418_000, 2_500_000].map(fileSize)).toEqual(["1 KB", "408 KB", "2.4 MB"]);
});
