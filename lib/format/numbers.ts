const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const birr = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const kilograms = (kg: number) => `${grouped.format(kg)} kg`;
export const kilometres = (km: number) => `${grouped.format(km)} km`;
export const count = (n: number) => grouped.format(n);

// Money travels in santim, a hundredth of a birr.
export const money = (santim: number) => `ETB ${birr.format(santim / 100)}`;

// Of 0 to 1; "–" when there is nothing to count among.
export const percent = (rate: number | null) =>
  rate === null ? "–" : `${Math.round(rate * 100)}%`;

// "17.3 h", and from two days on "2.1 days".
export function hours(n: number | null): string {
  if (n === null) return "–";
  return n < 48 ? `${n.toFixed(1)} h` : `${(n / 24).toFixed(1)} days`;
}

// How much a phone keeps: "640 KB", "48 MB".
export const kilobytes = (kb: number) =>
  kb < 1024 ? `${grouped.format(kb)} KB` : `${grouped.format(kb / 1024)} MB`;
