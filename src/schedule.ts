import type { Outage } from "./api";

// Everything is shown in Dominican time, wherever the phone is.
const timeZone = "America/Santo_Domingo";
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
const clock = new Intl.DateTimeFormat("es-DO", { timeZone, hour: "numeric", minute: "2-digit", hour12: true });
const stamp = new Intl.DateTimeFormat("es-DO", { timeZone, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });

export const dayOf = (date: Date) => isoDay.format(date);
export const formatTime = (iso: string) => clock.format(new Date(iso));
export const formatStamp = (iso: string) => stamp.format(new Date(iso));

/** The `count` days starting today, as YYYY-MM-DD. */
export function daysFrom(now: Date, count: number): string[] {
  // Noon UTC keeps the arithmetic on the right calendar day.
  const first = Date.parse(`${dayOf(now)}T12:00:00Z`);
  return Array.from({ length: count }, (_, i) => new Date(first + i * 86_400_000).toISOString().slice(0, 10));
}

export function dayLabel(day: string, today: string) {
  const date = new Date(`${day}T12:00:00Z`);
  const format = (o: Intl.DateTimeFormatOptions) => date.toLocaleDateString("es-DO", { ...o, timeZone: "UTC" });
  return { name: day === today ? "Hoy" : format({ weekday: "short" }).replace(".", ""), number: format({ day: "numeric" }), full: format({ weekday: "long", day: "numeric", month: "long" }) };
}

export const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

export function matches(o: Outage, query: string) {
  const text = fold([o.province, o.municipality, o.circuit, ...o.sectors].join(" | "));
  return fold(query).split(" ").every((word) => text.includes(word));
}

/** An outage that crosses midnight belongs to both days. */
export const isOnDay = (o: Outage, day: string) =>
  dayOf(new Date(o.start)) <= day && dayOf(new Date(Date.parse(o.end) - 1)) >= day;

export function phase(o: Outage, now: Date): "now" | "next" | "past" {
  if (Date.parse(o.end) <= now.getTime()) return "past";
  return Date.parse(o.start) <= now.getTime() ? "now" : "next";
}

/** Puts the sectors the person searched for first, so they show in a short list. */
export function sortByMatch(sectors: string[], query: string) {
  const words = fold(query).split(" ").filter(Boolean);
  const hit = (s: string) => words.some((word) => fold(s).includes(word));
  return [...sectors.filter(hit), ...sectors.filter((s) => !hit(s))];
}
