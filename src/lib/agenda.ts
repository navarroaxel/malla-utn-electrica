import type { ScheduleEntry, Weekday } from "@/data/schema";
import type { ProgressState } from "@/lib/progress/progress";

export type Shift = ScheduleEntry["shifts"][number];

export const WEEKDAYS: readonly Weekday[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export const SHIFTS: readonly Shift[] = ["morning", "afternoon", "evening"];

/** The division the student picked for each subject, by subject id. */
export type Agenda = Readonly<Record<string, string>>;

export const emptyAgenda: Agenda = {};

/** One square of the weekly grid. */
export interface Cell {
  day: Weekday;
  shift: Shift;
  module: number;
}

export const cellKey = (c: Cell): string => `${c.day}:${c.shift}:${c.module}`;

export interface Placement {
  cells: Cell[];
  /** Days whose shift the sheet does not say (entries that span two shifts). */
  unplacedDays: Weekday[];
}

/**
 * Where a division sits on the grid. An entry with a single shift is placed in it. An entry
 * that spans two shifts is not: the source sheet does not say which day belongs to which
 * shift, so those days are reported instead of guessed.
 */
export function placeEntry(
  entry: Pick<ScheduleEntry, "shifts" | "slots">,
): Placement {
  const [shift, ...others] = entry.shifts;
  if (!shift || others.length > 0) {
    return {
      cells: [],
      unplacedDays: [...new Set(entry.slots.map((s) => s.day))],
    };
  }
  return {
    cells: entry.slots.flatMap((slot) =>
      [...new Set(slot.modules)].map((module) => ({
        day: slot.day,
        shift,
        module,
      })),
    ),
    unplacedDays: [],
  };
}

export const entryKey = (e: Pick<ScheduleEntry, "subjectId" | "division">) =>
  `${e.subjectId}/${e.division}`;

/** The divisions the student picked, as entries. Unknown choices are ignored. */
export function chosenEntries(
  entries: readonly ScheduleEntry[],
  agenda: Agenda,
): ScheduleEntry[] {
  return entries.filter((e) => agenda[e.subjectId] === e.division);
}

/** Subject ids per occupied cell (key: `cellKey`). */
export function occupancy(
  entries: readonly ScheduleEntry[],
): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const entry of entries) {
    for (const cell of placeEntry(entry).cells) {
      const key = cellKey(cell);
      const ids = map.get(key) ?? [];
      if (!ids.includes(entry.subjectId)) ids.push(entry.subjectId);
      map.set(key, ids);
    }
  }
  return map;
}

/** Cells where two or more chosen subjects overlap. */
export function conflictingCells(occ: ReadonlyMap<string, string[]>): string[] {
  return [...occ].filter(([, ids]) => ids.length > 1).map(([key]) => key);
}

/** Subjects involved in at least one overlap. */
export function conflictingSubjects(
  occ: ReadonlyMap<string, string[]>,
): Set<string> {
  return new Set(
    [...occ.values()].filter((ids) => ids.length > 1).flatMap((ids) => ids),
  );
}

/**
 * Subjects that `candidate` would overlap with if chosen, given the other choices. The
 * candidate's own subject is left out: picking a division replaces the previous one.
 */
export function overlapsWith(
  candidate: ScheduleEntry,
  entries: readonly ScheduleEntry[],
  agenda: Agenda,
): string[] {
  const mine = new Set(placeEntry(candidate).cells.map(cellKey));
  const others = chosenEntries(entries, agenda).filter(
    (e) => e.subjectId !== candidate.subjectId,
  );
  return [
    ...new Set(
      others
        .filter((e) =>
          placeEntry(e).cells.some((cell) => mine.has(cellKey(cell))),
        )
        .map((e) => e.subjectId),
    ),
  ];
}

/** Picks a division, or clears the subject when `division` is null or already picked. */
export function toggleDivision(
  agenda: Agenda,
  subjectId: string,
  division: string | null,
): Agenda {
  const { [subjectId]: current, ...rest } = agenda;
  if (division === null || current === division) return rest;
  return { ...rest, [subjectId]: division };
}

/** Division ids of every subject that has a timetable: the only valid choices. */
export function validChoices(
  entries: readonly ScheduleEntry[],
): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const e of entries) {
    const set = map.get(e.subjectId) ?? new Set<string>();
    set.add(e.division);
    map.set(e.subjectId, set);
  }
  return map;
}

export function serializeAgenda(agenda: Agenda): string {
  return JSON.stringify(agenda);
}

/** Tolerant: anything malformed or pointing to unknown subjects or divisions is dropped. */
export function parseAgenda(
  json: string | null,
  valid: ReadonlyMap<string, ReadonlySet<string>>,
): Agenda {
  if (!json) return emptyAgenda;
  try {
    const raw: unknown = JSON.parse(json);
    if (typeof raw !== "object" || raw === null || Array.isArray(raw))
      return emptyAgenda;
    const result: Record<string, string> = {};
    for (const [id, division] of Object.entries(raw)) {
      if (typeof division === "string" && valid.get(id)?.has(division))
        result[id] = division;
    }
    return result;
  } catch {
    return emptyAgenda;
  }
}

/** Distinct hues for the subjects of the agenda; the cell also carries the subject number. */
export const AGENDA_COLORS = [
  "#1f6f9f",
  "#2f7d4f",
  "#a4532f",
  "#7a4a9a",
  "#9a6b00",
  "#b0365b",
  "#2d7f86",
  "#5a6b1f",
  "#6a5acd",
  "#8a4b3a",
] as const;

/** Stable color by position in the chosen list (order of subject number). */
export function colorFor(orderedIds: readonly string[], id: string): string {
  const i = orderedIds.indexOf(id);
  return AGENDA_COLORS[(i < 0 ? 0 : i) % AGENDA_COLORS.length];
}

/**
 * Ids of the subjects to list. Passed subjects are hidden unless `showPassed`, but one the
 * student already put in the agenda always stays so it can be changed or removed.
 */
export function listedSubjectIds(
  orderedIds: readonly string[],
  progress: ProgressState,
  showPassed: boolean,
  agenda: Agenda,
): string[] {
  return orderedIds.filter(
    (id) => showPassed || progress[id] !== "passed" || agenda[id] !== undefined,
  );
}
