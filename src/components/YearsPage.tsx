"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SiteNav } from "@/components/SiteNav";
import { useAgenda, useDivisionPicks } from "@/components/useAgenda";
import { useProgress } from "@/components/useProgress";
import { useFirstYear, useYearPlan } from "@/components/useYearPlan";
import type { Plan, ScheduleEntry, Subject } from "@/data/schema";
import { localize } from "@/i18n";
import { useDocumentTitle, useI18n } from "@/i18n/provider";
import { WEEKDAYS, colorFor } from "@/lib/agenda";
import {
  ELECTIVE_CLOCK_HOURS,
  PLAN_YEARS,
  assignYear,
  clockHours,
  enablement,
  clashesOf,
  finishYear,
  placementIn,
  planYears,
  summarizeYear,
  weeklyHours,
  type PlanContext,
  type YearPlan,
} from "@/lib/plan-years";
import { formatModules, slotRuns } from "@/lib/schedule";
import { dayStacks, weekGroups, type WeekGroup } from "@/lib/week";

const GROUP_ORDER: readonly WeekGroup["key"][] = [1, 2, 3, 4, 5, "elective"];
const groupColor = (key: WeekGroup["key"]) =>
  colorFor(GROUP_ORDER.map(String), String(key));

/** Chip colors: green = fine, amber = only by the 30-hour rule, red = too early, gray = unknown. */
const CHIP = {
  ok: "border-[#1f6b3a] bg-[#e6f3ea] text-[#1f6b3a]",
  relief: "border-[#8a5a00] bg-[#fff4d6] text-[#6b4500]",
  early: "border-[#b00020] bg-[#fdecef] text-[#8a0019]",
  waiting: "border-[var(--ink-soft)] bg-zinc-100 text-[var(--ink-soft)]",
} as const;

/** Plan the next four years: one row per year, one column per weekday. */
export function YearsPage({ plan }: { plan: Plan }) {
  const { locale, dict } = useI18n();
  const t = dict.years;
  useDocumentTitle(`${t.title} · ${dict.app.title}`);
  const [agenda, setAgenda] = useAgenda(plan);
  const [picks, setPicks] = useDivisionPicks(plan);
  const [stored, setStored] = useYearPlan(plan);
  const [progress] = useProgress(plan);
  const [showDone, setShowDone] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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
  const isDone = (id: string) => progress[id] !== undefined;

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

  const rows = [
    {
      key: "unassigned",
      label: t.unassigned,
      year: null as number | null,
      member: (id: string) => !isDone(id) && effective[id] === undefined,
    },
    ...years.map((year) => ({
      key: String(year),
      label: String(year),
      year: year as number | null,
      member: (id: string) => !isDone(id) && effective[id] === year,
    })),
    ...(showDone
      ? [
          {
            key: "done",
            label: t.doneRow,
            year: null as number | null,
            member: (id: string) => isDone(id),
          },
        ]
      : []),
  ];

  const selected = selectedId ? byId.get(selectedId) : undefined;
  const prereqIds = useMemo(
    () =>
      new Set(
        selected
          ? [...selected.prerequisites.taken, ...selected.prerequisites.passed]
          : [],
      ),
    [selected],
  );
  const unlockIds = useMemo(
    () =>
      new Set(
        selected
          ? plan.subjects
              .filter((s) =>
                [...s.prerequisites.taken, ...s.prerequisites.passed].includes(
                  selected.id,
                ),
              )
              .map((s) => s.id)
          : [],
      ),
    [selected, plan.subjects],
  );

  const names = (ids: string[]) =>
    ids.map((id) => (byId.get(id) ? name(byId.get(id)!) : id)).join(", ");
  const finish = finishYear(ctx);
  const electiveHours = Math.round(
    plan.subjects
      .filter(
        (s) => s.isElective && (isDone(s.id) || effective[s.id] !== undefined),
      )
      .reduce((n, s) => {
        const e = entryOf(s.id);
        return n + (e ? clockHours(e) : 0);
      }, 0),
  );
  const times = plan.schedule?.moduleTimes;
  const slotsText = (entry: ScheduleEntry, slots: ScheduleEntry["slots"]) =>
    slots
      .map((slot) =>
        slotRuns(entry, slot, times)
          .map((r) =>
            r.from && r.to
              ? dict.schedule.time(r.from, r.to)
              : dict.schedule.modules(r.modules),
          )
          .join(", "),
      )
      .map((text, i) => text || formatModules(slots[i].modules))
      .join(" · ");

  /** Where a subject can go, each year with how well it fits (shared by the bar and the card menu). */
  const moveOptions = (subject: Subject) => {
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
  const divisionOptions = (subject: Subject) => {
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

  // The card menu is drawn once, fixed to the viewport, so the scrolling grid never clips it.
  const [menu, setMenu] = useState<{
    subjectId: string;
    triggerId: string;
    x: number;
    y: number;
    up: boolean;
    maxHeight: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = (restoreFocus: boolean) => {
    if (menu && restoreFocus) document.getElementById(menu.triggerId)?.focus();
    setMenu(null);
  };
  useEffect(() => {
    if (!menu) return;
    menuRef.current?.querySelector<HTMLElement>("[role^=menuitem]")?.focus();
    const close = () => setMenu(null);
    // Scrolling inside the menu itself (a long list of divisions) must not close it.
    const onScroll = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) close();
    };
    const outside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !menuRef.current?.contains(target) &&
        !document.getElementById(menu.triggerId)?.contains(target)
      )
        close();
    };
    document.addEventListener("mousedown", outside);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", outside);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [menu]);
  const onMenuKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [
      ...(menuRef.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ??
        []),
    ];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => {
      e.preventDefault();
      items[(i + items.length) % items.length]?.focus();
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if (e.key === "Escape") {
      e.preventDefault();
      closeMenu(true);
    } else if (e.key === "Tab") setMenu(null);
  };

  const chip = (subject: Subject) => {
    const e = enablement(subject, ctx);
    const planned = effective[subject.id];
    if (e.kind === "waiting")
      return (
        <span
          className={`inline-block border px-1 text-xs font-semibold ${CHIP.waiting}`}
          title={t.chipWaiting(names(e.missing))}
        >
          ?
        </span>
      );
    const tooEarly = planned !== undefined && planned < e.year;
    const tone = tooEarly ? CHIP.early : e.relieved ? CHIP.relief : CHIP.ok;
    return (
      <span
        className={`inline-block border px-1 text-xs font-semibold ${tone}`}
        title={e.relieved ? t.chipRelief(e.year) : t.chipFrom(e.year)}
      >
        {e.year}
      </span>
    );
  };

  const card = ({
    subject,
    entry,
    slots,
    group,
    disabled,
    cell,
  }: {
    subject: Subject;
    entry: ScheduleEntry | null;
    slots: ScheduleEntry["slots"] | null;
    group: WeekGroup["key"];
    disabled: boolean;
    /** Where the card is drawn, to tell apart the copies of a subject that meets several days. */
    cell: string;
  }) => {
    const triggerId = `move-${subject.id}-${cell}`;
    const menuOpen = menu?.triggerId === triggerId;
    const isSelected = selectedId === subject.id;
    const ring = isSelected
      ? "outline outline-2 outline-[var(--energy)]"
      : prereqIds.has(subject.id)
        ? "outline outline-2 outline-[#2f6f9f]"
        : unlockIds.has(subject.id)
          ? "outline outline-2 outline-dotted outline-[#2f6f9f]"
          : "";
    return (
      <div key={subject.id} className="relative">
        <button
          type="button"
          disabled={disabled}
          aria-pressed={isSelected}
          aria-label={t.select(name(subject))}
          onClick={() => setSelectedId(isSelected ? null : subject.id)}
          className={`${disabled ? "" : "pr-7"} w-full border border-l-[6px] border-[var(--grid)] bg-white px-2 py-1 text-left text-sm hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-[var(--energy)] disabled:cursor-default disabled:opacity-60 ${ring}`}
          style={{ borderLeftColor: groupColor(group) }}
        >
          <span className="font-mono text-xs opacity-70">{subject.number}</span>{" "}
          <span className="font-semibold">{name(subject)}</span>
          {entry && slots && (
            <span className="block text-xs opacity-90">
              {entriesOf(subject.id).length > 1 && `${entry.division} · `}
              {slotsText(entry, slots)}
            </span>
          )}
          {!disabled && <span className="mt-0.5 block">{chip(subject)}</span>}
        </button>
        {!disabled && (
          <button
            type="button"
            id={triggerId}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={t.moveMenu(name(subject))}
            title={t.moveMenu(name(subject))}
            onClick={(e) => {
              if (menuOpen) return closeMenu(false);
              const r = e.currentTarget.getBoundingClientRect();
              const below = window.innerHeight - r.bottom - 12;
              const above = r.top - 12;
              // Open on the side with more room, and scroll inside if it still does not fit.
              const up = below < 320 && above > below;
              setMenu({
                subjectId: subject.id,
                triggerId,
                x: r.right,
                y: r.bottom,
                up,
                maxHeight: Math.max(160, up ? above : below),
              });
            }}
            className="absolute top-1 right-1 flex size-6 items-center justify-center border border-transparent hover:border-[var(--ink-soft)] hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-[var(--energy)]"
          >
            <svg
              aria-hidden
              viewBox="0 0 12 12"
              className="size-3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M2 4.5 6 8.5 10 4.5" />
            </svg>
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <SiteNav current="years" />
      <main className="mx-auto w-full max-w-[90rem] px-4 py-6">
        <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
        <p className="mt-1 max-w-3xl text-[var(--ink-soft)]">{t.intro}</p>

        <div
          className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm"
          aria-live="polite"
        >
          <strong>
            {finish === null
              ? t.finishOpen
              : finish > years[years.length - 1]
                ? t.finishLate(finish)
                : electiveHours < ELECTIVE_CLOCK_HOURS
                  ? t.finishElectives(
                      finish,
                      ELECTIVE_CLOCK_HOURS - electiveHours,
                    )
                  : t.finish(finish)}
          </strong>
          <span title={t.electivesNote}>
            {t.electives(electiveHours, ELECTIVE_CLOCK_HOURS)}
          </span>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showDone}
              onChange={(e) => setShowDone(e.target.checked)}
            />
            {dict.agenda.showPassed}
          </label>
          <span className="text-xs text-[var(--ink-soft)]">
            {t.legendPrereq} · {t.legendUnlocks}
          </span>
        </div>

        <div
          className="sticky top-0 z-10 mt-3 border border-[var(--ink)] bg-[var(--paper)] px-3 py-2"
          role="region"
          aria-live="polite"
        >
          {selected ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <strong>{t.selected(name(selected))}.</strong>
              <span>{t.moveTo}:</span>
              {moveOptions(selected).map((o) => (
                <button
                  key={o.year ?? "none"}
                  type="button"
                  aria-pressed={o.current}
                  title={o.reason}
                  onClick={() => setYear(selected.id, o.year)}
                  className={`border px-2 py-0.5 font-semibold focus-visible:outline-2 focus-visible:outline-[var(--energy)] ${o.tone} ${
                    o.current ? "ring-2 ring-[var(--ink)]" : ""
                  }`}
                >
                  {o.year ?? t.unassigned}
                  {o.clash && <span aria-hidden> ⚠</span>}
                </button>
              ))}
              <button
                type="button"
                className="ml-auto border border-[var(--ink)] px-2 py-0.5 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-[var(--energy)]"
                onClick={() => setSelectedId(null)}
              >
                {t.done}
              </button>
            </div>
          ) : (
            <p className="text-sm text-[var(--ink-soft)]">{t.pickHint}</p>
          )}
        </div>

        <section aria-label={t.title} className="mt-4 overflow-x-auto">
          <div className="grid min-w-[64rem] grid-cols-[7.5rem_repeat(6,minmax(0,1fr))] gap-x-2 gap-y-1">
            <div />
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="border border-[var(--ink)] bg-[var(--ink)] px-2 py-1.5 font-semibold text-white"
              >
                {dict.schedule.days[day]}
              </div>
            ))}
            {rows.map((row) => {
              const rowDone = row.key === "done";
              const ids = plan.subjects
                .map((s) => s.id)
                .filter((id) => row.member(id));
              const groupsOfRow = rowGroups(row.member);
              const stacks = dayStacks(groupsOfRow);
              const noTimetable = groupsOfRow.flatMap((g) =>
                g.items
                  .filter((i) => i.entries.length === 0)
                  .map((i) => ({ subject: i.subject, group: g.key })),
              );
              const summary =
                row.year !== null
                  ? summarizeYear(row.year, ctx, entryOf)
                  : null;
              const where =
                selected && row.year !== null
                  ? placementIn(selected, row.year, ctx).kind
                  : null;
              const rowTone =
                where === "ok"
                  ? "#1f6b3a"
                  : where === "relieved"
                    ? "#8a5a00"
                    : where === "early"
                      ? "#b00020"
                      : "var(--ink)";
              return (
                <div key={row.key} className="contents">
                  <div
                    className="col-span-7 mt-3 border-t-2"
                    style={{ borderTopColor: rowTone }}
                  />
                  <div className="flex flex-col gap-1 pr-1 text-sm">
                    <span className="text-lg font-semibold">{row.label}</span>
                    {!rowDone && (
                      <span className="text-[var(--ink-soft)]">
                        {t.poolCount(ids.length)}
                      </span>
                    )}
                    {summary && (
                      <span className="text-xs text-[var(--ink-soft)]">
                        {t.hours(Math.round(summary.weeklyHours * 10) / 10)}
                      </span>
                    )}
                    {summary?.relieved && ids.length > 0 && (
                      <span
                        className={`border px-1 text-xs font-semibold ${CHIP.relief}`}
                        title={t.reliefTitle}
                      >
                        {t.reliefBadge}
                      </span>
                    )}
                    {summary && summary.clashes.size > 0 && (
                      <span className="text-xs font-semibold text-[#b00020]">
                        ⚠ {t.clashesRow}
                      </span>
                    )}
                  </div>
                  {WEEKDAYS.map((day) => (
                    <div key={day} className="flex min-w-0 flex-col gap-1">
                      {(stacks.get(day) ?? []).map((c) =>
                        card({
                          subject: c.subject,
                          entry: c.entry,
                          slots: c.slots,
                          group: c.group,
                          disabled: rowDone,
                          cell: `${row.key}-${day}`,
                        }),
                      )}
                    </div>
                  ))}
                  {noTimetable.length > 0 && (
                    <div className="col-span-7 flex flex-wrap items-start gap-1 text-sm">
                      <span className="py-1 text-xs text-[var(--ink-soft)]">
                        {dict.week.noTimetable}:
                      </span>
                      {noTimetable.map(({ subject, group }) => (
                        <div key={subject.id} className="w-56">
                          {card({
                            subject,
                            entry: null,
                            slots: null,
                            group,
                            disabled: rowDone,
                            cell: `${row.key}-none`,
                          })}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        {menu &&
          (() => {
            const subject = byId.get(menu.subjectId);
            if (!subject) return null;
            return (
              <div
                ref={menuRef}
                role="menu"
                aria-label={t.moveMenu(name(subject))}
                onKeyDown={onMenuKey}
                className="fixed z-30 w-60 overflow-y-auto border border-[var(--ink)] bg-white py-1 shadow-lg"
                style={{
                  left: Math.max(8, menu.x - 240),
                  maxHeight: menu.maxHeight,
                  ...(menu.up
                    ? { bottom: window.innerHeight - menu.y + 32 }
                    : { top: menu.y + 4 }),
                }}
              >
                {divisionOptions(subject).length > 0 && (
                  <div role="group" aria-label={t.divisionLabel}>
                    <div className="px-3 py-1 text-xs text-[var(--ink-soft)]">
                      {t.divisionLabel}
                    </div>
                    {divisionOptions(subject).map((o) => (
                      <button
                        key={o.division}
                        type="button"
                        role="menuitemradio"
                        aria-checked={o.current}
                        onClick={() => setDivision(subject.id, o.division)}
                        className="flex w-full items-start gap-2 px-3 py-1.5 text-left text-sm hover:bg-zinc-100 focus-visible:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-[var(--energy)]"
                      >
                        <span
                          aria-hidden
                          className="w-3 pt-0.5 text-xs font-bold"
                        >
                          {o.current ? "✓" : ""}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="font-semibold">{o.division}</span>
                          {o.clash && (
                            <span
                              className="text-[#b00020]"
                              title={t.placeClash}
                            >
                              {" "}
                              ⚠
                            </span>
                          )}
                          <span className="block text-xs text-[var(--ink-soft)]">
                            {o.times}
                          </span>
                        </span>
                      </button>
                    ))}
                    <div className="my-1 border-t border-[var(--grid)]" />
                  </div>
                )}
                <div role="group" aria-label={t.moveTo}>
                  <div className="px-3 py-1 text-xs text-[var(--ink-soft)]">
                    {t.moveTo}
                  </div>
                  {moveOptions(subject).map((o) => (
                    <button
                      key={o.year ?? "none"}
                      type="button"
                      role="menuitemradio"
                      aria-checked={o.current}
                      title={o.reason}
                      onClick={() => {
                        setYear(subject.id, o.year);
                        closeMenu(true);
                      }}
                      className="flex w-full items-start gap-2 px-3 py-1.5 text-left text-sm hover:bg-zinc-100 focus-visible:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-[var(--energy)]"
                    >
                      <span
                        aria-hidden
                        className="w-3 pt-0.5 text-xs font-bold"
                      >
                        {o.current ? "✓" : ""}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`inline-block border px-1.5 font-semibold ${o.tone}`}
                        >
                          {o.year ?? t.unassigned}
                          {o.clash && <span aria-hidden> ⚠</span>}
                        </span>
                        <span className="block text-xs text-[var(--ink-soft)]">
                          {o.reason}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
      </main>
    </>
  );
}
