import { describe, expect, it } from "vitest";
import { loadPlan2023 } from "@/data/load";
import { sliceForTimetable } from "@/lib/plan-slice";
import {
  planFirstYear,
  RELIEF_HOURS,
  assignYear,
  clashesOf,
  clockHours,
  enablement,
  finishYear,
  isRelieved,
  missingBefore,
  parseYearPlan,
  placementIn,
  planYears,
  remainingHours,
  summarizeYear,
  weeklyHours,
  type PlanContext,
  type YearPlan,
} from "@/lib/plan-years";
import type { ProgressState } from "@/lib/progress/progress";

const plan = sliceForTimetable(loadPlan2023());
const subjects = new Map(plan.subjects.map((s) => [s.id, s]));
const entries = plan.schedule?.entries ?? [];
const entryOf = (id: string) => entries.find((e) => e.subjectId === id);
const years = planYears(2027);
const [y1, y2, y3, y4] = years;

function ctx(planned: YearPlan, progress: ProgressState = {}): PlanContext {
  const hours = new Map(
    plan.subjects.map((s) => [s.id, weeklyHours(s, entryOf(s.id))]),
  );
  return { subjects, progress, plan: planned, years, hours };
}
const subject = (id: string) => subjects.get(id)!;

/** Everything up to level 2 and a few more, passed. */
const passed: ProgressState = Object.fromEntries(
  plan.subjects.filter((s) => s.level <= 2).map((s) => [s.id, "passed"]),
);

describe("years", () => {
  it("spans four years from the first one", () => {
    expect(planYears(2027)).toEqual([2027, 2028, 2029, 2030]);
  });

  it("starts in the current year, and in the next one from October", () => {
    expect(planFirstYear(new Date(2026, 0, 15))).toBe(2026);
    expect(planFirstYear(new Date(2026, 8, 30))).toBe(2026);
    expect(planFirstYear(new Date(2026, 9, 1))).toBe(2027);
    expect(planFirstYear(new Date(2026, 11, 31))).toBe(2027);
  });
});

describe("weeklyHours / clockHours", () => {
  it("uses the plan's figure, or the modules of the timetable for electives", () => {
    expect(weeklyHours(subject("maquinas-electricas-1"))).toBe(6);
    const redes = subject("redes-electricas-inteligentes");
    expect(redes.hoursPerWeek).toBeNull();
    // 3 modules in a semester course: 1.5 hours a week over the year.
    expect(weeklyHours(redes, entryOf(redes.id))).toBe(1.5);
  });

  it("converts modules to clock hours: 45 minutes, 16 weeks a semester", () => {
    expect(clockHours(entryOf("redes-electricas-inteligentes")!)).toBe(36);
    expect(
      clockHours(entryOf("proteccion-y-control-de-sistemas-electricos")!),
    ).toBe(72);
  });
});

describe("placementIn / enablement", () => {
  it("is ok when the prerequisites are done in an earlier year", () => {
    const c = ctx({ "maquinas-electricas-1": y1 }, passed);
    expect(placementIn(subject("maquinas-electricas-2"), y2, c).kind).not.toBe(
      "ok",
    ); // other prerequisites are still missing
    const all = ctx(
      {
        "tecnologias-y-ensayos-de-materiales-electricos": y1,
        "instrumentos-y-mediciones-electricas": y1,
        "maquinas-electricas-1": y1,
        "electrotecnia-2": y1,
      },
      { ...passed, "teoria-de-los-campos": "passed" },
    );
    expect(placementIn(subject("maquinas-electricas-2"), y2, all)).toEqual({
      kind: "ok",
    });
  });

  it("flags a subject placed in the same year as its prerequisite", () => {
    const c = ctx(
      {
        "maquinas-electricas-1": y1,
        "maquinas-electricas-2": y1,
      },
      passed,
    );
    const p = placementIn(subject("maquinas-electricas-2"), y1, c);
    expect(p.kind).not.toBe("ok");
    expect("missing" in p && p.missing).toContain("maquinas-electricas-1");
  });

  it("gives the first year a subject can be taken", () => {
    const c = ctx({ "electrotecnia-2": y2 }, passed);
    // Electrónica II needs Electrotecnia II, Electrónica I and Taller before it.
    const e = enablement(subject("electronica-2"), c);
    expect(e.kind).toBe("waiting");
    const planned = ctx(
      {
        "electrotecnia-2": y1,
        "electronica-1": y2,
        "taller-interdisciplinario": y1,
        "electronica-2": y4,
      },
      passed,
    );
    expect(enablement(subject("electronica-2"), planned)).toEqual({
      kind: "from",
      year: y3,
      relieved: false,
    });
  });

  it("is enabled the year after the last displayed one when its prerequisites fill it", () => {
    const late = ctx(
      {
        "electrotecnia-2": y4,
        "electronica-1": y4,
        "taller-interdisciplinario": y4,
      },
      passed,
    );
    expect(enablement(subject("electronica-2"), late)).toEqual({
      kind: "from",
      year: y4 + 1,
      relieved: false,
    });
  });

  it("lets a taken subject meet a taken prerequisite but not a passed one", () => {
    const progress: ProgressState = { ...passed, "electrotecnia-1": "taken" };
    // Electrónica I needs Electrotecnia I taken; Máquinas II needs it passed.
    expect(
      missingBefore(subject("electronica-1"), y1, ctx({}, progress)),
    ).toEqual([]);
    expect(
      missingBefore(subject("maquinas-electricas-2"), y1, ctx({}, progress)),
    ).toContain("electrotecnia-1");
  });

  it("is enabled from the first year when nothing is missing", () => {
    expect(enablement(subject("electronica-1"), ctx({}, passed))).toEqual({
      kind: "from",
      year: y1,
      relieved: false,
    });
  });
});

describe("30-hour rule", () => {
  const rest = plan.subjects.filter((s) => !passed[s.id]);

  it("counts what is planned from that year on, plus what is unassigned", () => {
    const none = ctx({}, passed);
    const everything = remainingHours(y1, none);
    expect(everything).toBeGreaterThan(RELIEF_HOURS);
    expect(isRelieved(y1, none)).toBe(false);
    const c = ctx(Object.fromEntries(rest.map((s) => [s.id, y1])), passed);
    expect(remainingHours(y2, c)).toBe(0);
    expect(isRelieved(y2, c)).toBe(true);
  });

  it("lifts the prerequisite check for the courses of a year with few hours left", () => {
    // Everything planned in the first year, so nothing is left for the second.
    const planned = Object.fromEntries(rest.map((s) => [s.id, y1]));
    const c = ctx(planned, passed);
    expect(isRelieved(y1, c)).toBe(false);
    expect(placementIn(subject("proyecto-final"), y1, c).kind).toBe("early");
    // Leave only Proyecto Final for the last year: 30 hours or fewer remain.
    const last = ctx({ ...planned, "proyecto-final": y4 }, passed);
    expect(isRelieved(y4, last)).toBe(true);
    expect(placementIn(subject("proyecto-final"), y4, last).kind).toBe("ok");
    // Proyecto Final and one of its prerequisites both in the second year: the prerequisite
    // is missing, but only a few hours remain, so the rule allows it.
    const same = ctx(
      {
        ...planned,
        "proyecto-final": y2,
        "instalaciones-electricas-y-luminotecnia": y2,
      },
      passed,
    );
    const p = placementIn(subject("proyecto-final"), y2, same);
    expect(p.kind).toBe("relieved");
    expect("missing" in p && p.missing).toEqual([
      "instalaciones-electricas-y-luminotecnia",
    ]);
  });
});

describe("clashesOf", () => {
  it("only flags a division that is itself in the clash set", () => {
    const entry = entryOf("maquinas-electricas-1")!;
    const day = entry.slots[0].day;
    const key = `${entry.subjectId}/${entry.division}`;
    expect(clashesOf(entry, new Set([`${day}:${key}`]))).toBe(true);
    expect(clashesOf(entry, new Set([`${day}:other/Q1`]))).toBe(false);
    expect(clashesOf(entry, new Set())).toBe(false);
  });
});

describe("summarizeYear / finishYear", () => {
  it("flags clashes between subjects planned in the same year", () => {
    const c = ctx(
      {
        "maquinas-electricas-1": y1,
        "instalaciones-electricas-y-luminotecnia": y1,
      },
      passed,
    );
    const s = summarizeYear(y1, c, entryOf);
    expect(s.ids).toHaveLength(2);
    expect([...s.clashes].some((k) => k.startsWith("tuesday:"))).toBe(true);
    expect(summarizeYear(y2, c, entryOf).clashes.size).toBe(0);
  });

  it("knows the last year once everything is assigned", () => {
    const rest = plan.subjects.filter((s) => !passed[s.id]);
    expect(finishYear(ctx({}, passed))).toBeNull();
    const c = ctx(
      Object.fromEntries(rest.map((s, i) => [s.id, i === 0 ? y3 : y1])),
      passed,
    );
    expect(finishYear(c)).toBe(y3);
  });
});

describe("assignYear / parseYearPlan", () => {
  it("moves a subject and unassigns it", () => {
    const p = assignYear({}, "a", y2);
    expect(p).toEqual({ a: y2 });
    expect(assignYear(p, "a", null)).toEqual({});
  });

  it("drops unknown subjects, bad years and malformed json", () => {
    const valid = new Set(["a", "b"]);
    expect(
      parseYearPlan(JSON.stringify({ a: y1, b: 1999, c: y2 }), valid, years),
    ).toEqual({ a: y1 });
    expect(parseYearPlan("nope", valid, years)).toEqual({});
    expect(parseYearPlan(null, valid, years)).toEqual({});
  });
});
