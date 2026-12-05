import { describe, expect, it } from "vitest";
import { loadPlan2023 } from "@/data/load";
import { entryKey } from "@/lib/agenda";
import { sliceForTimetable } from "@/lib/plan-slice";
import {
  clashKeys,
  dayStacks,
  addMissingPicks,
  toggleSubject,
  visibleEntries,
  weekGroups,
} from "@/lib/week";

const plan = sliceForTimetable(loadPlan2023());
const groups = weekGroups(plan.subjects, plan.schedule?.entries ?? []);
const item = (id: string) =>
  groups.flatMap((g) => g.items).find((i) => i.subject.id === id)!;

describe("weekGroups", () => {
  it("groups levels 1 to 5 and the electives, ordered by number", () => {
    expect(groups.map((g) => g.key)).toEqual([1, 2, 3, 4, 5, "elective"]);
    for (const g of groups) {
      const numbers = g.items.map((i) => i.subject.number);
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    }
  });

  it("keeps electives out of the level groups", () => {
    const level5 = groups.find((g) => g.key === 5)!;
    expect(level5.items.some((i) => i.subject.isElective)).toBe(false);
  });

  it("has no entries for subjects without a timetable", () => {
    expect(item("ingles-2").entries).toEqual([]);
  });

  it("keeps every division of the first two levels, ordered", () => {
    const divisions = item("integracion-electrica-2").entries.map(
      (e) => e.division,
    );
    expect(divisions).toEqual(["Q2051", "Q2052"]);
    expect(item("maquinas-electricas-1").entries).toHaveLength(1);
  });
});

describe("toggles", () => {
  it("flips an item", () => {
    const on = toggleSubject(new Set<string>(), "a");
    expect([...on]).toEqual(["a"]);
    expect(toggleSubject(on, "a").size).toBe(0);
  });

  it("adds only the subjects that have no division picked", () => {
    const picks = { a: "Q2052" };
    const next = addMissingPicks(picks, [
      { subjectId: "a", division: "Q2051" },
      { subjectId: "b", division: "Q3051" },
    ]);
    expect(next).toEqual({ a: "Q2052", b: "Q3051" });
    expect(picks).toEqual({ a: "Q2052" });
    expect(
      addMissingPicks(next, [{ subjectId: "b", division: "Q3052" }]),
    ).toEqual(next);
  });

  it("only returns entries that are on", () => {
    const entry = item("maquinas-electricas-1").entries[0];
    expect(visibleEntries(groups, new Set())).toEqual([]);
    expect(visibleEntries(groups, new Set([entryKey(entry)]))).toEqual([entry]);
  });
});

describe("dayStacks", () => {
  const stacks = dayStacks(groups);

  it("has one stack per weekday, lowest level first and electives last", () => {
    expect([...stacks.keys()]).toHaveLength(6);
    const order = (key: number | "elective") => (key === "elective" ? 99 : key);
    for (const cards of stacks.values()) {
      const levels = cards.map((c) => order(c.group));
      expect(levels).toEqual([...levels].sort((a, b) => a - b));
    }
  });

  it("lists a subject on every day it meets, with that day's slots only", () => {
    const days = [...stacks]
      .filter(([, cards]) =>
        cards.some((c) => c.subject.id === "maquinas-electricas-1"),
      )
      .map(([day]) => day);
    expect(days).toEqual(["tuesday", "thursday"]);
    for (const [day, cards] of stacks) {
      for (const card of cards)
        expect(card.slots.every((s) => s.day === day)).toBe(true);
    }
  });

  it("gives a card per division, each knowing its siblings", () => {
    const cards = [...stacks.values()]
      .flat()
      .filter((c) => c.subject.id === "integracion-electrica-2");
    expect(new Set(cards.map((c) => c.entry.division))).toEqual(
      new Set(["Q2051", "Q2052"]),
    );
    for (const card of cards) {
      expect(card.siblings).toHaveLength(1);
      expect(card.siblings).not.toContain(card.key);
    }
  });
});

describe("clashKeys", () => {
  it("flags entries that overlap on a day, and only there", () => {
    // Máquinas Eléctricas I and Instalaciones both meet on Tuesday night.
    const a = item("maquinas-electricas-1").entries[0];
    const b = item("instalaciones-electricas-y-luminotecnia").entries[0];
    const keys = clashKeys([a, b]);
    expect(keys.has(`tuesday:${entryKey(a)}`)).toBe(true);
    expect(keys.has(`tuesday:${entryKey(b)}`)).toBe(true);
    expect(keys.has(`thursday:${entryKey(a)}`)).toBe(false);
  });
});
