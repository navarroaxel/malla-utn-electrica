"use client";

import { useMemo } from "react";
import { useAgenda, useDivisionPicks } from "@/components/useAgenda";
import { useProgress } from "@/components/useProgress";
import { useFirstYear, useYearPlan } from "@/components/useYearPlan";
import { CHIP } from "@/components/years/styles";
import type { Plan, ScheduleEntry, Subject } from "@/data/schema";
import { localize } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import {
  PLAN_YEARS,
  assignYear,
  clashesOf,
  clockHours,
  finishYear,
  isDone,
  placementIn,
  planYears,
  summarizeYear,
  weeklyHours,
  type PlanContext,
  type YearPlan,
} from "@/lib/plan-years";
import { slotsLabel } from "@/lib/schedule";
import { weekGroups } from "@/lib/week";

/** One year offered to move a subject to, with how well it fits there. */
export interface MoveOption {
  year: number | null;
  tone: string;
  reason: string;
  clash: boolean;
  current: boolean;
}

/** One division of a subject, with its times and whether it clashes where it is planned. */
export interface DivisionOption {
  division: string;
  times: string;
  current: boolean;
  clash: boolean;
}

/**
 * Everything the year planner derives from the plan, the agenda, the progress and the stored
 * years: the division each subject uses, the year it is in, and the choices it has. The first
 * year is the agenda, so the two stay in step.
 */
export function useYearsModel(plan: Plan) {
  const { locale, dict } = useI18n();
  const t = dict.years;
  const [agenda, setAgenda] = useAgenda(plan);
  const [picks, setPicks] = useDivisionPicks(plan);
  const [stored, setStored] = useYearPlan(plan);
  const [progress] = useProgress(plan);

  const firstYear = useFirstYear();
  const years = useMemo(() => planYears(firstYear, PLAN_YEARS), [firstYear]);
  const entries = useMemo(() => plan.schedule?.entries ?? [], [plan]);
  const byId = useMemo(
    () => new Map(plan.subjects.map((s) => [s.id, s])),
    [plan.subjects],
  );
  // Divisions of each subject, ordered by code (levels 1 and 2 have several).
  const entriesOf = useMemo(() => {
    const map = new Map<string, ScheduleEntry[]>();
    for (const e of entries) {
      const list = map.get(e.subjectId) ?? [];
      list.push(e);
      map.set(e.subjectId, list);
    }
    for (const list of map.values())
      list.sort((a, b) => a.division.localeCompare(b.division));
    return (id: string) => map.get(id) ?? [];
  }, [entries]);
  // The division of each subject: the planner's pick, then the one chosen here, then the first.
  const entryOf = useMemo(() => {
    return (id: string): ScheduleEntry | undefined => {
      const list = entriesOf(id);
      const wanted = agenda[id] ?? picks[id];
      return list.find((e) => e.division === wanted) ?? list[0];
    };
  }, [entriesOf, agenda, picks]);

  // The planner is the first year: what it holds is planned for that year.
  const effective = useMemo<YearPlan>(() => {
    // A subject with a timetable is in the first year only through the planner, so that removing
    // it from the agenda also takes it out of the year; the others are placed by hand.
    const next: Record<string, number> = Object.fromEntries(
      Object.entries(stored).filter(
        ([id, year]) =>
          year !== firstYear || !(entriesOf(id).length > 0 && !(id in agenda)),
      ),
    );
    for (const id of Object.keys(agenda)) next[id] = firstYear;
    return next;
  }, [stored, agenda, firstYear, entriesOf]);
  const hours = useMemo(
    () =>
      new Map(plan.subjects.map((s) => [s.id, weeklyHours(s, entryOf(s.id))])),
    [plan.subjects, entryOf],
  );
  const ctx = useMemo<PlanContext>(
    () => ({ subjects: byId, progress, plan: effective, years, hours }),
    [byId, progress, effective, years, hours],
  );

  const name = (s: Subject) => localize(s.name, locale);
  const done = (id: string) => isDone(progress, id);

  /** Plans a subject for a year, or for none when `year` is null. */
  function setYear(id: string, year: number | null) {
    setStored(assignYear(stored, id, year));
    const rest = Object.fromEntries(
      Object.entries(agenda).filter(([other]) => other !== id),
    );
    const chosen = entryOf(id);
    // Keep the division in use, so leaving the planner does not reset it to the first one.
    if (chosen && picks[id] !== chosen.division)
      setPicks({ ...picks, [id]: chosen.division });
    if (year === firstYear && chosen) {
      setAgenda({ ...rest, [id]: chosen.division });
    } else if (id in agenda) {
      setAgenda(rest);
    }
  }

  /** Picks the division of a subject; the planner follows when the subject is in it. */
  function setDivision(id: string, division: string) {
    setPicks({ ...picks, [id]: division });
    if (id in agenda) setAgenda({ ...agenda, [id]: division });
  }

  const groups = useMemo(
    () => weekGroups(plan.subjects, entries),
    [plan.subjects, entries],
  );
  /** Groups restricted to the subjects of a row, each with its single division. */
  const rowGroups = (member: (id: string) => boolean) =>
    groups
      .map((g) => ({
        ...g,
        items: g.items
          .filter((i) => member(i.subject.id))
          .map((i) => {
            const entry = entryOf(i.subject.id);
            return { ...i, entries: entry ? [entry] : [] };
          }),
      }))
      .filter((g) => g.items.length > 0);

  const names = (ids: string[]) =>
    ids.map((id) => (byId.get(id) ? name(byId.get(id)!) : id)).join(", ");
  const finish = finishYear(ctx);
  const electiveHours = Math.round(
    plan.subjects
      .filter(
        (s) => s.isElective && (done(s.id) || effective[s.id] !== undefined),
      )
      .reduce((n, s) => {
        const e = entryOf(s.id);
        return n + (e ? clockHours(e) : 0);
      }, 0),
  );
  const times = plan.schedule?.moduleTimes;
  const slotsText = (entry: ScheduleEntry, slots: ScheduleEntry["slots"]) =>
    slotsLabel(entry, slots, times, dict.schedule);

  /** Where a subject can go, each year with how well it fits (shared by the bar and the card menu). */
  const moveOptions = (subject: Subject): MoveOption[] => {
    const entry = entryOf(subject.id);
    return [null, ...years].map((year) => {
      const proposed = {
        ...ctx,
        plan: assignYear(effective, subject.id, year),
      };
      const p = year === null ? null : placementIn(subject, year, proposed);
      const tone =
        p === null
          ? "border-[var(--ink)]"
          : p.kind === "ok"
            ? CHIP.ok
            : p.kind === "relieved"
              ? CHIP.relief
              : CHIP.early;
      const base =
        p === null
          ? t.unassigned
          : p.kind === "ok"
            ? t.placeOk
            : p.kind === "relieved"
              ? t.placeRelief(names(p.missing))
              : t.placeEarly(names(p.missing));
      const clash =
        year !== null &&
        entry !== undefined &&
        clashesOf(
          entry,
          summarizeYear(year, proposed, (id) =>
            id === subject.id ? entry : entryOf(id),
          ).clashes,
        );
      return {
        year,
        tone,
        reason: clash ? `${base}. ${t.placeClash}` : base,
        clash,
        current: (effective[subject.id] ?? null) === year,
      };
    });
  };

  /** The divisions of a subject with their times, and whether each clashes in the year it is planned for. Empty when it has just one. */
  const divisionOptions = (subject: Subject): DivisionOption[] => {
    const list = entriesOf(subject.id);
    if (list.length < 2) return [];
    const planned = effective[subject.id];
    const current = entryOf(subject.id);
    return list.map((entry) => ({
      division: entry.division,
      times: slotsText(entry, entry.slots),
      current: entry.division === current?.division,
      clash:
        planned !== undefined &&
        clashesOf(
          entry,
          summarizeYear(planned, ctx, (id) =>
            id === subject.id ? entry : entryOf(id),
          ).clashes,
        ),
    }));
  };

  return {
    years,
    firstYear,
    byId,
    entriesOf,
    entryOf,
    effective,
    ctx,
    done,
    name,
    names,
    setYear,
    setDivision,
    rowGroups,
    finish,
    electiveHours,
    slotsText,
    moveOptions,
    divisionOptions,
  };
}

export type YearsModel = ReturnType<typeof useYearsModel>;
