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
