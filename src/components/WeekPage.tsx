"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  SubjectDetail,
  type DetailNavigation,
} from "@/components/panel/SubjectDetail";
import { useAgenda } from "@/components/useAgenda";
import { useProgress } from "@/components/useProgress";
import type { Plan, ScheduleEntry, Subject } from "@/data/schema";
import { localize } from "@/i18n";
import { useDocumentTitle, useI18n } from "@/i18n/provider";
import {
  WEEKDAYS,
  colorFor,
  entryKey,
  toggleDivision,
  type Agenda,
} from "@/lib/agenda";
import { buildGraph } from "@/lib/graph";
import { setStatus } from "@/lib/progress/progress";
import { buildProgressView, displayStatus } from "@/lib/progress/view";
import { formatModules, slotRuns } from "@/lib/schedule";
import { AGENDA_PATH, subjectPath } from "@/lib/site";
import {
  clashKeys,
  dayStacks,
  toggleGroup,
  toggleSubject,
  visibleEntries,
  weekGroups,
  type WeekGroup,
  type WeekItem,
} from "@/lib/week";

const linkClass =
  "underline decoration-dotted underline-offset-2 hover:decoration-solid focus-visible:outline-2 focus-visible:outline-[var(--energy)]";
const buttonClass =
  "border border-[var(--ink)] px-3 py-1 text-sm hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-[var(--energy)]";

/** One hue per level so the stack reads as bands from top (low level) to bottom (high level). */
const GROUP_ORDER: readonly WeekGroup["key"][] = [1, 2, 3, 4, 5, "elective"];
const groupColor = (key: WeekGroup["key"]) =>
  colorFor(GROUP_ORDER.map(String), String(key));

/** Weekly view of the third-to-fifth-year subjects: one column per day, lowest level on top. */
export function WeekPage({ plan }: { plan: Plan }) {
  const { locale, dict } = useI18n();
  const t = dict.week;
  useDocumentTitle(`${t.title} · ${dict.app.title}`);
  // The switched-on divisions are the planner's picks, so both pages share them.
  const [agenda, setAgenda] = useAgenda(plan);
  const on = useMemo<ReadonlySet<string>>(
    () => new Set(Object.entries(agenda).map(([id, d]) => `${id}/${d}`)),
    [agenda],
  );
  const setOnKeys = (keys: ReadonlySet<string>) => {
    const next: Record<string, string> = {};
    for (const key of keys) {
      const slash = key.lastIndexOf("/");
      next[key.slice(0, slash)] = key.slice(slash + 1);
    }
    setAgenda(next satisfies Agenda);
  };
  const [hidden, setHidden] = useState<ReadonlySet<WeekGroup["key"]>>(
    new Set(),
  );
  const [showPassed, setShowPassed] = useState(false);
  const [progressState, setProgressState] = useProgress(plan);
  const graph = useMemo(() => buildGraph(plan), [plan]);
  const progress = useMemo(
    () => buildProgressView(graph, progressState),
    [graph, progressState],
  );
  // The subject whose detail is open in the side panel.
  const [detailId, setDetailId] = useState<string | null>(null);
  const detailSubject = plan.subjects.find((s) => s.id === detailId) ?? null;
  const navigation: DetailNavigation = {
    subjectLink: (id, content) => (
      <button
        type="button"
        onClick={() => setDetailId(id)}
        className={`text-left ${linkClass}`}
      >
        {content}
      </button>
    ),
    competencyLink: (id, content) => (
      <Link
        href={`/?lens=${encodeURIComponent(id)}`}
        title={dict.profile.showInMap}
        className={linkClass}
      >
        {content}
      </Link>
    ),
  };

  const entries = useMemo(() => plan.schedule?.entries ?? [], [plan]);
  const groups = useMemo(
    () => weekGroups(plan.subjects, entries),
    [plan.subjects, entries],
  );
  const keysOf = (item: WeekItem) => item.entries.map(entryKey);
  // Passed subjects are hidden unless asked for; one that is switched on stays so it can be switched off.
  const isListed = (item: WeekItem) =>
    showPassed ||
    progressState[item.subject.id] !== "passed" ||
    keysOf(item).some((k) => on.has(k));
  const shownGroups = groups
    .filter((g) => !hidden.has(g.key))
    .map((g) => ({ ...g, items: g.items.filter(isListed) }));
  const hiddenPassed = groups
    .filter((g) => !hidden.has(g.key))
    .flatMap((g) => g.items)
    .filter((i) => !isListed(i)).length;
  const stacks = dayStacks(shownGroups);
  const withoutTimetable = shownGroups.flatMap((g) =>
    g.items.filter((i) => i.entries.length === 0).map((i) => i.subject),
  );
  // "Switch the visible ones on" picks the first division of each subject.
  const visibleKeys = shownGroups.flatMap((g) =>
    g.items.flatMap((i) => (i.entries[0] ? [entryKey(i.entries[0])] : [])),
  );
  const clashes = useMemo(
    () => clashKeys(visibleEntries(groups, on)),
    [groups, on],
  );
  const times = plan.schedule?.moduleTimes;
  const name = (s: Subject) => localize(s.name, locale);
  const groupLabel = (key: WeekGroup["key"]) =>
    key === "elective" ? t.electives : t.level(key);
  const onCount = groups
    .flatMap((g) => g.items)
    .filter((i) => keysOf(i).some((k) => on.has(k))).length;

  const slotsText = (
    entry: ScheduleEntry,
    slots: ScheduleEntry["slots"],
  ): string =>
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

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[var(--ink)] px-4 py-2">
        <Link href="/" className="text-base font-semibold tracking-tight">
          {dict.app.title}
        </Link>
        <Link href="/" className={`text-sm ${linkClass}`}>
          ← {t.back}
        </Link>
        <Link href={AGENDA_PATH} className={`text-sm ${linkClass}`}>
          {t.toAgenda}
        </Link>
        <div className="ml-auto">
          <LanguageSwitcher />
        </div>
      </header>
      <div className="flex flex-1 items-start">
        <main className="mx-auto w-full max-w-[90rem] min-w-0 flex-1 px-4 py-6">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="mt-1 max-w-3xl text-[var(--ink-soft)]">{t.intro}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-sm font-semibold">{t.levels}:</span>
            {groups.map((g) => {
              const shown = !hidden.has(g.key);
              return (
                <button
                  key={g.key}
                  type="button"
                  aria-pressed={shown}
                  onClick={() =>
                    setHidden((prev) => toggleSubject(prev, g.key))
                  }
                  className={`border px-2 py-0.5 text-sm focus-visible:outline-2 focus-visible:outline-[var(--energy)] ${
                    shown
                      ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                      : "border-[var(--grid)] text-[var(--ink-soft)] hover:bg-zinc-100"
                  }`}
                >
                  <span
                    aria-hidden
                    className="mr-1.5 inline-block size-2.5"
                    style={{ background: groupColor(g.key) }}
                  />
                  {groupLabel(g.key)}
                </button>
              );
            })}
            <button
              type="button"
              className={buttonClass}
              onClick={() => setOnKeys(toggleGroup(on, visibleKeys))}
            >
              {t.on}
            </button>
            {onCount > 0 && (
              <button
                type="button"
                className={buttonClass}
                onClick={() => setAgenda({})}
              >
                {t.clear}
              </button>
            )}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={showPassed}
                onChange={(e) => setShowPassed(e.target.checked)}
              />
              {dict.agenda.showPassed}
              {!showPassed && hiddenPassed > 0 && (
                <span className="text-[var(--ink-soft)]">
                  ({dict.agenda.hiddenPassed(hiddenPassed)})
                </span>
              )}
            </label>
            <span className="text-sm" aria-live="polite">
              {t.summary(onCount)} · {t.synced}
            </span>
          </div>

          {clashes.size > 0 && (
            <div
              role="alert"
              className="mt-3 border-l-4 border-[#b00020] bg-[#fdecef] px-3 py-2 text-sm text-[#6e0014]"
            >
              <strong>{t.conflictsTitle}</strong>{" "}
              {t.conflictsText(
                [
                  ...new Set(
                    [...clashes].map((k) => {
                      const id = k.slice(k.indexOf(":") + 1).split("/")[0];
                      const subject = plan.subjects.find((s) => s.id === id);
                      return subject ? name(subject) : id;
                    }),
                  ),
                ].join(", "),
              )}
            </div>
          )}

          <section aria-label={t.grid} className="mt-4 overflow-x-auto">
            <div className="grid min-w-[60rem] grid-cols-6 gap-x-2 gap-y-1">
              {WEEKDAYS.map((day) => {
                const dayOn = (stacks.get(day) ?? []).filter((c) =>
                  on.has(c.key),
                ).length;
                return (
                  <div
                    key={day}
                    className="flex items-baseline justify-between border border-[var(--ink)] bg-[var(--ink)] px-2 py-1.5 text-white"
                  >
                    <h2 className="font-semibold">{dict.schedule.days[day]}</h2>
                    <span className="text-xs opacity-80">
                      {dayOn > 0 ? t.dayCount(dayOn) : ""}
                    </span>
                  </div>
                );
              })}
              {shownGroups
                .filter((g) => g.items.some((i) => i.entries.length > 0))
                .map((g) => (
                  <Fragment key={g.key}>
                    <div
                      className="col-span-6 mt-3 border-t-2 pt-1 text-xs font-semibold tracking-wide text-[var(--ink-soft)] uppercase"
                      style={{ borderTopColor: groupColor(g.key) }}
                    >
                      {groupLabel(g.key)}
                    </div>
                    {WEEKDAYS.map((day) => (
                      <div key={day} className="flex min-w-0 flex-col gap-1">
                        {(stacks.get(day) ?? [])
                          .filter((c) => c.group === g.key)
                          .map(({ subject, entry, key, siblings, slots }) => {
                            const isOn = on.has(key);
                            const clash = isOn && clashes.has(`${day}:${key}`);
                            const status = displayStatus(progress, subject.id);
                            return (
                              <div key={key} className="relative">
                                <button
                                  type="button"
                                  aria-pressed={isOn}
                                  aria-label={
                                    siblings.length > 0
                                      ? `${t.toggle(name(subject))} (${dict.agenda.divisionLabel(entry.division)})`
                                      : t.toggle(name(subject))
                                  }
                                  onClick={() =>
                                    setAgenda(
                                      toggleDivision(
                                        agenda,
                                        subject.id,
                                        entry.division,
                                      ),
                                    )
                                  }
                                  className={`w-full border border-l-[6px] py-1 pr-8 pl-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-[var(--energy)] ${
                                    clash
                                      ? "border-[#b00020] bg-[#fdecef] text-[#6e0014]"
                                      : isOn
                                        ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                                        : status === "blocked"
                                          ? "border-dashed border-[var(--ink-soft)]/50 text-[var(--ink-soft)] hover:bg-zinc-100"
                                          : "border-[var(--grid)] hover:bg-zinc-100"
                                  }`}
                                  style={{ borderLeftColor: groupColor(g.key) }}
                                >
                                  <span className="font-mono text-xs opacity-70">
                                    {subject.number}
                                  </span>{" "}
                                  <span className="font-semibold">
                                    {name(subject)}
                                  </span>
                                  {clash && <span aria-hidden> !</span>}
                                  <span className="block text-xs opacity-90">
                                    {siblings.length > 0 &&
                                      `${entry.division} · `}
                                    {slotsText(entry, slots)}
                                  </span>
                                  {status === "available" && !isOn && (
                                    <span className="mt-0.5 inline-block border border-[#1f6b3a] bg-[#e6f3ea] px-1 text-xs font-semibold text-[#1f6b3a]">
                                      {dict.progress.state.available}
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  aria-pressed={detailId === subject.id}
                                  aria-label={t.details(name(subject))}
                                  title={t.details(name(subject))}
                                  onClick={() =>
                                    setDetailId(
                                      detailId === subject.id
                                        ? null
                                        : subject.id,
                                    )
                                  }
                                  className={`absolute top-1 right-1 flex size-6 items-center justify-center rounded-full border font-serif text-xs italic focus-visible:outline-2 focus-visible:outline-[var(--energy)] ${
                                    detailId === subject.id
                                      ? "border-[var(--energy)] bg-[var(--energy)] text-white"
                                      : "border-current bg-white text-[var(--ink)] hover:bg-zinc-100"
                                  }`}
                                >
                                  i
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    ))}
                  </Fragment>
                ))}
            </div>
          </section>

          {withoutTimetable.length > 0 && (
            <p className="mt-4 text-sm text-[var(--ink-soft)]">
              <strong>{t.noTimetable}:</strong>{" "}
              {withoutTimetable.map(name).join(", ")}.
            </p>
          )}
        </main>
        {detailSubject && (
          <aside
            aria-label={dict.panel.title}
            className="fixed inset-x-0 bottom-0 z-10 max-h-[55vh] overflow-y-auto border-t border-[var(--ink)] bg-white p-4 md:sticky md:top-0 md:max-h-screen md:w-96 md:shrink-0 md:border-t-0 md:border-l"
          >
            <SubjectDetail
              plan={plan}
              graph={graph}
              subject={detailSubject}
              headingLevel={2}
              navigation={navigation}
              onClose={() => setDetailId(null)}
              progress={progress}
              onSetStatus={(id, status) =>
                setProgressState(setStatus(progressState, id, status))
              }
            />
            <p className="mt-5 text-sm">
              <Link href={subjectPath(detailSubject.id)} className={linkClass}>
                {dict.page.openPage} →
              </Link>
            </p>
          </aside>
        )}
      </div>
    </div>
  );
}
