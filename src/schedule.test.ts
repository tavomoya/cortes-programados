import { expect, test } from "vitest";
import type { Outage } from "./api";
import { daysFrom, isOnDay, matches, phase, sortByMatch } from "./schedule";

const outage: Outage = {
  id: "1", company: "EDENorte", province: "Santiago", circuit: "CANA105",
  sectors: ["Los Jardines", "Cristo Réy"], sourceUrl: "",
  start: "2026-03-10T22:00:00-04:00", end: "2026-03-11T00:00:00-04:00",
};

test("the week starts on the Dominican date, not the UTC date", () => {
  expect(daysFrom(new Date("2026-03-01T02:00:00Z"), 2)).toEqual(["2026-02-28", "2026-03-01"]);
});

test("an outage ending at midnight is not shown the next day", () => {
  expect(isOnDay(outage, "2026-03-10")).toBe(true);
  expect(isOnDay(outage, "2026-03-11")).toBe(false);
  expect(isOnDay({ ...outage, end: "2026-03-11T02:00:00-04:00" }, "2026-03-11")).toBe(true);
});

test("search ignores accents, case and word order", () => {
  expect(matches(outage, "rey SANTIAGO")).toBe(true);
  expect(matches(outage, "cana105")).toBe(true);
  expect(matches(outage, "moca")).toBe(false);
});

test("phase follows the clock", () => {
  expect(phase(outage, new Date("2026-03-11T01:00:00Z"))).toBe("next");
  expect(phase(outage, new Date("2026-03-11T02:00:00Z"))).toBe("now");
  expect(phase(outage, new Date("2026-03-11T04:00:00Z"))).toBe("past");
});

test("searched sectors come first and the rest keep their order", () => {
  expect(sortByMatch(["A", "Gascué", "B"], "gascue")).toEqual(["Gascué", "A", "B"]);
  expect(sortByMatch(["B", "A"], "")).toEqual(["B", "A"]);
});
