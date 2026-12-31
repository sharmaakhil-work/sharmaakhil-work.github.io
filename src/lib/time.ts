// Shows slot times in the visitor's timezone. Every function takes the zone explicitly.

export type Slot = { start: string; free: boolean };
export type Day = { key: string; slots: Slot[] };

export const localTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

const format = (iso: string, timeZone: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, { timeZone, ...options }).format(new Date(iso));

// Groups slots by calendar day in the given zone. A working day in India can span two days elsewhere.
export function groupByDay(slots: Slot[], timeZone: string): Day[] {
  const keyOf = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const days = new Map<string, Slot[]>();
  for (const slot of slots) {
    const key = keyOf.format(new Date(slot.start));
    days.set(key, [...(days.get(key) ?? []), slot]);
  }
  return [...days].map(([key, daySlots]) => ({ key, slots: daySlots }));
}

export const formatTime = (iso: string, timeZone: string) =>
  format(iso, timeZone, { hour: "numeric", minute: "2-digit" });

export const formatWeekday = (iso: string, timeZone: string) => format(iso, timeZone, { weekday: "short" });

export const formatDate = (iso: string, timeZone: string) =>
  format(iso, timeZone, { day: "numeric", month: "short" });

export const formatLongDate = (iso: string, timeZone: string) =>
  format(iso, timeZone, { weekday: "long", day: "numeric", month: "long" });

export const formatFull = (iso: string, timeZone: string) =>
  `${format(iso, timeZone, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, ${formatTime(iso, timeZone)}`;

// For example "India Standard Time (Asia/Calcutta)", with daylight saving as it is on that date.
export function zoneLabel(timeZone: string, iso: string) {
  const name = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "long" })
    .formatToParts(new Date(iso))
    .find((part) => part.type === "timeZoneName")?.value;
  return name ? `${name} (${timeZone})` : timeZone;
}
