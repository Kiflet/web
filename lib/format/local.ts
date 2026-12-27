// A time as a field takes it, on the company's clock: "2026-12-28T09:00".
export function localTime(at: Date | string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(at));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((one) => one.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

// When that was, whatever clock the browser or the server is on.
export function fromLocal(local: string, timeZone: string): Date {
  const asIfUtc = Date.parse(`${local}Z`);
  const ahead = Date.parse(`${localTime(new Date(asIfUtc), timeZone)}Z`) - asIfUtc;
  return new Date(asIfUtc - ahead);
}
