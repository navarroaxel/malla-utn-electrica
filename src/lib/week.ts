import type { ScheduleEntry, Subject, Weekday } from "@/data/schema";
import { WEEKDAYS, entryKey, placeEntry } from "@/lib/agenda";

/** Levels of the plan shown in the weekly view. Levels 1 and 2 have several divisions per subject. */
export const WEEK_LEVELS = [1, 2, 3, 4, 5] as const;

export interface WeekItem {
  subject: Subject;
  /** Divisions of the subject; empty when no timetable is loaded (e.g. Taller Interdisciplinario). */
  entries: ScheduleEntry[];
}

export interface WeekGroup {
  /** Plan level, or "elective" for the elective subjects. */
  key: number | "elective";
  items: WeekItem[];
}

/**
 * Subjects of the given levels, grouped by level (electives in their own group), each with its
 * divisions. Subjects are ordered by number.
 */
export function weekGroups(
  subjects: readonly Subject[],
  entries: readonly ScheduleEntry[],
  levels: readonly number[] = WEEK_LEVELS,
): WeekGroup[] {
  const entriesOf = new Map<string, ScheduleEntry[]>();
  for (const e of entries) {
    const list = entriesOf.get(e.subjectId) ?? [];
    list.push(e);
    entriesOf.set(e.subjectId, list);
  }
  const sorted = [...subjects].sort((a, b) => a.number - b.number);
  const toItem = (subject: Subject): WeekItem => ({
    subject,
    entries: [...(entriesOf.get(subject.id) ?? [])].sort((a, b) =>
      a.division.localeCompare(b.division),
    ),
  });
  const groups: WeekGroup[] = levels.map((level) => ({
    key: level,
    items: sorted.filter((s) => s.level === level && !s.isElective).map(toItem),
  }));
  const electives = sorted
    .filter((s) => levels.includes(s.level) && s.isElective)
    .map(toItem);
  if (electives.length > 0) groups.push({ key: "elective", items: electives });
  return groups.filter((g) => g.items.length > 0);
}

/** Entries that are switched on (`on` holds `entryKey`s). */
export function visibleEntries(
  groups: readonly WeekGroup[],
  on: ReadonlySet<string>,
): ScheduleEntry[] {
  return groups.flatMap((g) =>
    g.items.flatMap((i) => i.entries.filter((e) => on.has(entryKey(e)))),
  );
}

/** Flips one item of a set. */
export function toggleSubject<T>(on: ReadonlySet<T>, id: T): Set<T> {
  const next = new Set(on);
  if (!next.delete(id)) next.add(id);
  return next;
}

/**
 * Adds the first division of each subject that has none picked yet. Picks that exist stay as
 * they are: this never switches anything off or changes a division.
 */
export function addMissingPicks(
  picks: Readonly<Record<string, string>>,
  candidates: readonly { subjectId: string; division: string }[],
): Record<string, string> {
  const next = { ...picks };
  for (const { subjectId, division } of candidates) {
    if (!(subjectId in next)) next[subjectId] = division;
  }
  return next;
}

export interface DayCard {
  subject: Subject;
  entry: ScheduleEntry;
  /** `entryKey` of the entry. */
  key: string;
  /** Keys of the other divisions of the same subject. */
  siblings: string[];
  /** Group the card comes from (the level, or "elective"). */
  group: WeekGroup["key"];
  /** The entry's slots that fall on this day. */
  slots: ScheduleEntry["slots"];
}

/**
 * One stack per weekday: every division that meets that day, lowest level first and electives
 * last (the order of `groups`), then by subject number. A division that meets on several days
 * appears in each of them.
 */
export function dayStacks(
  groups: readonly WeekGroup[],
): Map<Weekday, DayCard[]> {
  const stacks = new Map<Weekday, DayCard[]>(WEEKDAYS.map((d) => [d, []]));
  for (const group of groups) {
    for (const { subject, entries } of group.items) {
      for (const entry of entries) {
        const key = entryKey(entry);
        const siblings = entries.map(entryKey).filter((k) => k !== key);
        for (const day of WEEKDAYS) {
          const slots = entry.slots.filter((s) => s.day === day);
          if (slots.length > 0)
            stacks.get(day)?.push({
              subject,
              entry,
              key,
              siblings,
              group: group.key,
              slots,
            });
        }
      }
    }
  }
  return stacks;
}

/** `day:entryKey` of every switched-on entry that overlaps another one on that day. */
export function clashKeys(entries: readonly ScheduleEntry[]): Set<string> {
  const byCell = new Map<string, string[]>();
  for (const entry of entries) {
    for (const cell of placeEntry(entry).cells) {
      const key = `${cell.day}:${cell.shift}:${cell.module}`;
      const keys = byCell.get(key) ?? [];
      keys.push(entryKey(entry));
      byCell.set(key, keys);
    }
  }
  const clashes = new Set<string>();
  for (const [cell, keys] of byCell) {
    if (keys.length < 2) continue;
    const day = cell.split(":")[0];
    for (const key of keys) clashes.add(`${day}:${key}`);
  }
  return clashes;
}
