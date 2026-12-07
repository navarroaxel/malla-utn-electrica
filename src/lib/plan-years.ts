import type { ScheduleEntry, Subject } from "@/data/schema";
import type { ProgressState } from "@/lib/progress/progress";
import { SCHEDULE_TARGET_YEAR } from "@/lib/schedule";
import { entryKey } from "@/lib/agenda";
import { clashKeys } from "@/lib/week";

/** First year of the plan when the date is unknown (the static page): the year after the timetable's. */
export const FALLBACK_FIRST_YEAR = SCHEDULE_TARGET_YEAR + 1;
export const PLAN_YEARS = 4;
/**
 * Reglamento de Estudio (Ord. C.S. 908), as the department's student FAQ states it: a student
 * with 30 or fewer class hours (horas cátedra) left to finish the degree may enroll without the
 * prerequisite check. It only applies to taking the course; finals still need the prerequisites.
 * The FAQ does not say whether the 30 are weekly, so the weekly class hours of the plan are used.
 */
export const RELIEF_HOURS = 30;
/** Clock hours of electives the plan requires (Ord. C.S. 1873, fifth level). */
export const ELECTIVE_CLOCK_HOURS = 240;

/** Year each subject is planned for, by subject id. A subject missing from it is unassigned. */
export type YearPlan = Readonly<Record<string, number>>;

/**
 * The plan starts in the current year, or in the next one from October on: the second semester
 * ends in November, so by then what is left to plan is the next year.
 */
export const planFirstYear = (now: Date = new Date()): number =>
  now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0);

export const planYears = (
  first = planFirstYear(),
  count = PLAN_YEARS,
): number[] => Array.from({ length: count }, (_, i) => first + i);

export interface PlanContext {
  subjects: ReadonlyMap<string, Subject>;
  progress: ProgressState;
  plan: YearPlan;
  years: readonly number[];
  /** Weekly class hours by subject id (see `weeklyHours`). */
  hours: ReadonlyMap<string, number>;
}

/** Whether the student has taken or passed a subject already: it is not left to plan. */
export const isDone = (progress: ProgressState, id: string): boolean =>
  progress[id] !== undefined;

/**
 * Weekly class hours of a subject: the plan's figure, or for electives (which have none) the
 * module count of the timetable, halved when it is a semester course because the plan averages
 * semester subjects over the whole year.
 */
export function weeklyHours(subject: Subject, entry?: ScheduleEntry): number {
  if (subject.hoursPerWeek) return subject.hoursPerWeek;
  if (!entry) return 0;
  const modules = entry.slots.reduce((n, s) => n + new Set(s.modules).size, 0);
  return entry.modality === "semester" ? modules / 2 : modules;
}

/** Clock hours of a division from its modules (45 minutes each; 16 weeks a semester, 32 a year). */
export function clockHours(entry: ScheduleEntry): number {
  const modules = entry.slots.reduce((n, s) => n + new Set(s.modules).size, 0);
  return modules * 0.75 * (entry.modality === "semester" ? 16 : 32);
}

/**
 * Prerequisites not met before `year`. A "taken" prerequisite is met by either progress state; a
 * "passed" one needs the final, so only "passed" counts (the same rule as the availability of the
 * map). A prerequisite planned for an earlier year counts as met: the plan assumes it is passed.
 */
export function missingBefore(
  subject: Subject,
  year: number,
  ctx: PlanContext,
): string[] {
  const { taken, passed } = subject.prerequisites;
  const needsFinal = new Set(passed);
  return [...new Set([...taken, ...passed])].filter((id) => {
    const state = ctx.progress[id];
    if (state === "passed" || (state === "taken" && !needsFinal.has(id)))
      return false;
    const planned = ctx.plan[id];
    return planned === undefined || planned >= year;
  });
}

/** Weekly class hours still to take at the start of `year`: everything planned from then on, plus what is unassigned. */
export function remainingHours(year: number, ctx: PlanContext): number {
  let total = 0;
  for (const [id] of ctx.subjects) {
    if (isDone(ctx.progress, id)) continue;
    const planned = ctx.plan[id];
    if (planned === undefined || planned >= year)
      total += ctx.hours.get(id) ?? 0;
  }
  return total;
}

/** Whether the 30-hour rule lifts the prerequisite check for courses taken in `year`. */
export const isRelieved = (year: number, ctx: PlanContext): boolean =>
  remainingHours(year, ctx) <= RELIEF_HOURS;

export type Placement =
  | { kind: "ok" }
  | { kind: "relieved"; missing: string[] }
  | { kind: "early"; missing: string[] };

/** How a subject sits in `year`: fine, allowed only by the 30-hour rule, or too early. */
export function placementIn(
  subject: Subject,
  year: number,
  ctx: PlanContext,
): Placement {
  const missing = missingBefore(subject, year, ctx);
  if (missing.length === 0) return { kind: "ok" };
  return isRelieved(year, ctx)
    ? { kind: "relieved", missing }
    : { kind: "early", missing };
}

export type Enablement =
  /** From this year on the subject can be taken (it can be past the planned years). */
  | { kind: "from"; year: number; relieved: boolean }
  /** Some prerequisite is not planned yet, so no year can be given. */
  | { kind: "waiting"; missing: string[] };

/** The first year the subject can be taken, given how the other subjects are planned. */
export function enablement(subject: Subject, ctx: PlanContext): Enablement {
  for (const year of ctx.years) {
    const p = placementIn(subject, year, ctx);
    if (p.kind === "ok") return { kind: "from", year, relieved: false };
    if (p.kind === "relieved") return { kind: "from", year, relieved: true };
  }
  // No displayed year works: what is still missing in the last one is unplanned, or planned
  // for that year or later, and then the subject is enabled the year after the latest of those.
  const lastShown = ctx.years[ctx.years.length - 1];
  const missing = missingBefore(subject, lastShown, ctx);
  const unplanned = missing.filter((id) => ctx.plan[id] === undefined);
  if (unplanned.length > 0) return { kind: "waiting", missing: unplanned };
  const last = Math.max(lastShown, ...missing.map((id) => ctx.plan[id]));
  return { kind: "from", year: last + 1, relieved: false };
}

export interface YearSummary {
  year: number;
  /** Planned subject ids, once each. */
  ids: string[];
  weeklyHours: number;
  relieved: boolean;
  /** `entryKey`s that overlap another planned division on some day, as `day:key`. */
  clashes: Set<string>;
}

export function summarizeYear(
  year: number,
  ctx: PlanContext,
  entryOf: (id: string) => ScheduleEntry | undefined,
): YearSummary {
  const ids = Object.entries(ctx.plan)
    .filter(
      ([id, y]) =>
        y === year && ctx.subjects.has(id) && !isDone(ctx.progress, id),
    )
    .map(([id]) => id);
  const entries = ids.flatMap((id) => {
    const e = entryOf(id);
    return e ? [e] : [];
  });
  return {
    year,
    ids,
    weeklyHours: ids.reduce((n, id) => n + (ctx.hours.get(id) ?? 0), 0),
    relieved: isRelieved(year, ctx),
    clashes: clashKeys(entries),
  };
}

/** Whether this division is one of those that overlap another in `clashes` (as `day:key`). */
export const clashesOf = (
  entry: ScheduleEntry,
  clashes: ReadonlySet<string>,
): boolean =>
  entry.slots.some((slot) => clashes.has(`${slot.day}:${entryKey(entry)}`));

/** Last year with a planned subject, or null while something is still unassigned. */
export function finishYear(ctx: PlanContext): number | null {
  let last: number | null = null;
  for (const [id] of ctx.subjects) {
    if (isDone(ctx.progress, id)) continue;
    const y = ctx.plan[id];
    if (y === undefined) return null;
    last = Math.max(last ?? y, y);
  }
  return last;
}

/** Moves a subject to a year, or back to unassigned when `year` is null. */
export function assignYear(
  plan: YearPlan,
  id: string,
  year: number | null,
): YearPlan {
  const rest = Object.fromEntries(
    Object.entries(plan).filter(([other]) => other !== id),
  );
  return year === null ? rest : { ...rest, [id]: year };
}

export const serializeYearPlan = (plan: YearPlan): string =>
  JSON.stringify(plan);

/** Tolerant: anything malformed, or pointing to unknown subjects or years, is dropped. */
export function parseYearPlan(
  json: string | null,
  validIds: ReadonlySet<string>,
  years: readonly number[],
): YearPlan {
  if (!json) return {};
  try {
    const raw: unknown = JSON.parse(json);
    if (typeof raw !== "object" || raw === null || Array.isArray(raw))
      return {};
    const result: Record<string, number> = {};
    for (const [id, year] of Object.entries(raw)) {
      if (validIds.has(id) && typeof year === "number" && years.includes(year))
        result[id] = year;
    }
    return result;
  } catch {
    return {};
  }
}
