"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAgenda } from "@/components/useAgenda";
import { useProgress } from "@/components/useProgress";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  DetailButton,
  SubjectSidebar,
} from "@/components/panel/SubjectSidebar";
import type { Plan, Subject } from "@/data/schema";
import { localize } from "@/i18n";
import { buildGraph } from "@/lib/graph";
import { setStatus } from "@/lib/progress/progress";
import { buildProgressView, displayStatus } from "@/lib/progress/view";
import { useDocumentTitle, useI18n } from "@/i18n/provider";
import {
  SHIFTS,
  WEEKDAYS,
  cellKey,
  chosenEntries,
  colorFor,
  conflictingSubjects,
  entryKey,
  listedSubjectIds,
  occupancy,
  overlapsWith,
  placeEntry,
  toggleDivision,
  type Shift,
} from "@/lib/agenda";
import { WEEK_PATH, YEARS_PATH } from "@/lib/site";
import { searchSubjects } from "@/lib/search";
import {
  SCHEDULE_TARGET_YEAR,
  formatModules,
  scheduleFor,
  slotRuns,
} from "@/lib/schedule";

const linkClass =
  "underline decoration-dotted underline-offset-2 hover:decoration-solid focus-visible:outline-2 focus-visible:outline-[var(--energy)]";
const buttonClass =
  "border border-[var(--ink)] px-3 py-1 text-sm hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-[var(--energy)]";

/** Modules shown per shift: those with a clock time, or all of 0–6 when times are unknown. */
function modulesOf(
  shift: Shift,
  times: NonNullable<Plan["schedule"]>["moduleTimes"],
): number[] {
  return [0, 1, 2, 3, 4, 5, 6].filter(
    (m) => !times || times.shifts[shift][m] !== null,
  );
}

/** Weekly planner: pick one division per subject and see the week, Guaraní-style. */
export function AgendaPage({ plan }: { plan: Plan }) {
  const { locale, dict } = useI18n();
  const t = dict.agenda;
  useDocumentTitle(`${t.title} · ${dict.app.title}`);
  const [agenda, setAgenda] = useAgenda(plan);
  const [query, setQuery] = useState("");
  const [showPassed, setShowPassed] = useState(false);
  const [progressState, setProgressState] = useProgress(plan);
  const graph = useMemo(() => buildGraph(plan), [plan]);
  const progress = useMemo(
    () => buildProgressView(graph, progressState),
    [graph, progressState],
  );
  // The subject whose detail is open in the side panel.
  const [sidebarId, setSidebarId] = useState<string | null>(null);

  const entries = useMemo(() => plan.schedule?.entries ?? [], [plan]);
  const subjects = useMemo(
    () => [...plan.subjects].sort((a, b) => a.number - b.number),
    [plan],
  );
  const listed = useMemo(
    () =>
      new Set(
        listedSubjectIds(
          subjects.map((s) => s.id),
          progressState,
          showPassed,
          agenda,
        ),
      ),
    [subjects, progressState, showPassed, agenda],
  );
  // Only subjects with a timetable can be planned.
  const scheduledIds = useMemo(
    () => new Set(entries.map((e) => e.subjectId)),
    [entries],
  );
  const visible = useMemo(
    () =>
      searchSubjects(
        subjects.filter((s) => scheduledIds.has(s.id) && listed.has(s.id)),
        query,
        locale,
      ),
    [subjects, scheduledIds, listed, query, locale],
  );
  const hiddenPassed = subjects.filter(
    (s) => scheduledIds.has(s.id) && !listed.has(s.id),
  ).length;
  const name = (s: Subject) => localize(s.name, locale);
  const byId = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects],
  );

  const chosen = useMemo(
    () => chosenEntries(entries, agenda),
    [entries, agenda],
  );
  const chosenIds = useMemo(
    () => subjects.filter((s) => agenda[s.id]).map((s) => s.id),
    [subjects, agenda],
  );
  const occ = useMemo(() => occupancy(chosen), [chosen]);
  const clashing = useMemo(() => conflictingSubjects(occ), [occ]);
  const clashNames = [...clashing]
    .map((id) => byId.get(id))
    .filter((s): s is Subject => s !== undefined)
    .map(name)
    .join(", ");
  const unplaced = chosen.flatMap((e) => {
    const { unplacedDays } = placeEntry(e);
    const subject = byId.get(e.subjectId);
    return unplacedDays.length > 0 && subject
      ? [{ subject, days: unplacedDays }]
      : [];
  });

  const times = plan.schedule?.moduleTimes;
  const columns = SHIFTS.map((shift) => ({
    shift,
    modules: modulesOf(shift, times),
  }));
  const reference = plan.schedule?.reference;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[var(--ink)] px-4 py-2">
        <Link href="/" className="text-base font-semibold tracking-tight">
          {dict.app.title}
        </Link>
        <Link href="/" className={`text-sm ${linkClass}`}>
          ← {t.back}
        </Link>
        <Link href={WEEK_PATH} className={`text-sm ${linkClass}`}>
          {dict.week.link}
        </Link>
        <Link href={YEARS_PATH} className={`text-sm ${linkClass}`}>
          {dict.years.link}
        </Link>
        <div className="ml-auto">
          <LanguageSwitcher />
        </div>
      </header>
      <div className="flex flex-1 items-start">
        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="mt-1 text-[var(--ink-soft)]">{t.intro}</p>
          {reference && (
            <p className="mt-2 text-sm text-[var(--ink-soft)]">
              {reference.confirmedFor
                ? dict.schedule.confirmed(reference.confirmedFor)
                : dict.schedule.reference(
                    reference.year,
                    reference.plan,
                    SCHEDULE_TARGET_YEAR,
                  )}
            </p>
          )}

          {entries.length === 0 ? (
            <p className="mt-6">{t.empty}</p>
          ) : (
            <>
              <section aria-label={t.grid} className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[44rem] table-fixed border-collapse text-center text-sm">
                  <caption className="sr-only">{t.grid}</caption>
                  <thead>
                    <tr>
                      <td className="w-24" />
                      {columns.map(({ shift, modules }) => (
                        <th
                          key={shift}
                          scope="colgroup"
                          colSpan={modules.length}
                          className="border border-[var(--ink)] bg-[var(--ink)] px-1 py-1.5 text-white"
                        >
                          {dict.schedule.shifts[shift]}
                        </th>
                      ))}
                    </tr>
                    <tr>
                      <th
                        scope="col"
                        className="py-1 text-left font-normal text-[var(--ink-soft)]"
                      >
                        <span className="sr-only">{t.day}</span>
                      </th>
                      {columns.flatMap(({ shift, modules }) =>
                        modules.map((m) => {
                          const span = times?.shifts[shift][m];
                          return (
                            <th
                              key={`${shift}-${m}`}
                              scope="col"
                              title={span ? `${span[0]}–${span[1]}` : undefined}
                              aria-label={t.module(m)}
                              className="border border-[var(--grid)] py-1 font-mono text-xs font-normal text-[var(--ink-soft)]"
                            >
                              {m}
                            </th>
                          );
                        }),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {WEEKDAYS.map((day) => (
                      <tr key={day}>
                        <th
                          scope="row"
                          className="border border-[var(--ink)] bg-[var(--paper)] px-2 py-2 text-left font-semibold"
                        >
                          {dict.schedule.days[day]}
                        </th>
                        {columns.flatMap(({ shift, modules }) =>
                          modules.map((module) => {
                            const ids =
                              occ.get(cellKey({ day, shift, module })) ?? [];
                            const names = ids
                              .map((id) => name(byId.get(id)!))
                              .join(", ");
                            const first = ids[0] ? byId.get(ids[0]) : undefined;
                            const clash = ids.length > 1;
                            return (
                              <td
                                key={`${shift}-${module}`}
                                title={ids.length > 0 ? names : undefined}
                                aria-label={
                                  clash
                                    ? t.conflictCell(names)
                                    : ids.length > 0
                                      ? names
                                      : undefined
                                }
                                className="h-9 border border-[var(--grid)] p-0 font-mono text-xs text-white"
                                style={
                                  ids.length === 0
                                    ? undefined
                                    : clash
                                      ? {
                                          background:
                                            "repeating-linear-gradient(45deg,#b00020,#b00020 5px,#6e0014 5px,#6e0014 10px)",
                                        }
                                      : {
                                          background: colorFor(
                                            chosenIds,
                                            ids[0],
                                          ),
                                        }
                                }
                              >
                                {clash ? "!" : first?.number}
                              </td>
                            );
                          }),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <div
                className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2"
                aria-live="polite"
              >
                <span className="text-sm">{t.summary(chosenIds.length)}</span>
                {chosenIds.length > 0 && (
                  <button
                    type="button"
                    className={buttonClass}
                    onClick={() => setAgenda({})}
                  >
                    {t.clear}
                  </button>
                )}
                <span className="text-xs text-[var(--ink-soft)]">
                  {t.persisted}
                </span>
              </div>

              {clashing.size > 0 && (
                <div
                  role="alert"
                  className="mt-3 border-l-4 border-[#b00020] bg-[#fdecef] px-3 py-2 text-sm text-[#6e0014]"
                >
                  <strong>{t.conflictsTitle}</strong>{" "}
                  {t.conflictsText(clashNames)}
                </div>
              )}
              {unplaced.length > 0 && (
                <div className="mt-3 border-l-4 border-[var(--energy)] px-3 py-2 text-sm">
                  <strong>{t.unplacedTitle}</strong>
                  <ul>
                    {unplaced.map(({ subject, days }) => (
                      <li key={subject.id}>
                        {t.unplacedText(
                          name(subject),
                          days.map((d) => dict.schedule.days[d]).join(", "),
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <section aria-labelledby="agenda-subjects" className="mt-8">
                <h2 id="agenda-subjects" className="text-lg font-semibold">
                  {t.subjects}
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={dict.search.placeholder}
                    aria-label={dict.search.title}
                    className="w-full max-w-sm border border-[var(--ink)] px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-[var(--energy)]"
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={showPassed}
                      onChange={(e) => setShowPassed(e.target.checked)}
                      className="size-4 accent-[var(--ink)]"
                    />
                    {t.showPassed}
                    {!showPassed && hiddenPassed > 0 && (
                      <span className="text-[var(--ink-soft)]">
                        ({t.hiddenPassed(hiddenPassed)})
                      </span>
                    )}
                  </label>
                  <span
                    className="text-sm text-[var(--ink-soft)]"
                    aria-live="polite"
                  >
                    {query.trim() !== "" && dict.search.results(visible.length)}
                  </span>
                </div>
                {visible.length === 0 && (
                  <p className="mt-3 text-sm">{dict.search.none}</p>
                )}
                <ul className="mt-3 grid gap-4 md:grid-cols-2">
                  {visible.map((subject) => {
                    const options = scheduleFor(plan, subject.id);
                    const picked = agenda[subject.id];
                    const status = displayStatus(progress, subject.id);
                    return (
                      <li
                        key={subject.id}
                        className={`border p-3 ${
                          status === "blocked"
                            ? "border-dashed border-[var(--ink-soft)]/50 text-[var(--ink-soft)]"
                            : "border-[var(--grid)]"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {picked && (
                            <span
                              aria-hidden
                              className="inline-block size-3 shrink-0"
                              style={{
                                background: colorFor(chosenIds, subject.id),
                              }}
                            />
                          )}
                          <h3 className="font-semibold">
                            <span className="font-mono text-xs text-[var(--ink-soft)]">
                              {subject.number}
                            </span>{" "}
                            <Link
                              href={`/materias/${subject.id}/`}
                              className={linkClass}
                            >
                              {name(subject)}
                            </Link>
                          </h3>
                          <div className="ml-auto flex shrink-0 items-center gap-2">
                            {status === "available" && (
                              <span className="border border-[#1f6b3a] bg-[#e6f3ea] px-1.5 py-0.5 text-xs font-semibold text-[#1f6b3a]">
                                {dict.progress.state.available}
                              </span>
                            )}
                            <DetailButton
                              label={dict.week.details(name(subject))}
                              active={sidebarId === subject.id}
                              onClick={() =>
                                setSidebarId(
                                  sidebarId === subject.id ? null : subject.id,
                                )
                              }
                            />
                          </div>
                        </div>
                        {status === "blocked" && (
                          <p className="mt-1 text-xs text-[var(--ink-soft)]">
                            <strong>{dict.progress.state.blocked}</strong>
                            {" · "}
                            {dict.progress.missing}:{" "}
                            {(progress.blocked.get(subject.id) ?? [])
                              .map((m) => {
                                const needed = byId.get(m.id);
                                return needed
                                  ? dict.progress.missingItem(
                                      name(needed),
                                      m.requirement,
                                    )
                                  : m.id;
                              })
                              .join(", ")}
                            . {t.blockedNote}
                          </p>
                        )}
                        <ul className="mt-2 flex flex-col gap-1">
                          {options.map((entry) => {
                            const isPicked = picked === entry.division;
                            const detailId = `agenda-option-${subject.id}-${entry.division}`;
                            const overlaps = overlapsWith(
                              entry,
                              entries,
                              agenda,
                            )
                              .map((id) => byId.get(id))
                              .filter((s): s is Subject => s !== undefined)
                              .map(name)
                              .join(", ");
                            return (
                              <li key={entryKey(entry)}>
                                <button
                                  type="button"
                                  aria-pressed={isPicked}
                                  aria-describedby={detailId}
                                  aria-label={t.pick(
                                    name(subject),
                                    entry.division,
                                  )}
                                  onClick={() =>
                                    setAgenda(
                                      toggleDivision(
                                        agenda,
                                        subject.id,
                                        entry.division,
                                      ),
                                    )
                                  }
                                  className={`w-full border px-2 py-1 text-left text-sm focus-visible:outline-2 focus-visible:outline-[var(--energy)] ${
                                    isPicked
                                      ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                                      : "border-[var(--grid)] hover:bg-zinc-100"
                                  }`}
                                >
                                  <span className="font-semibold">
                                    {t.divisionLabel(entry.division)}
                                  </span>
                                  {" · "}
                                  <span id={detailId}>
                                    {entry.shifts
                                      .map((s) => dict.schedule.shifts[s])
                                      .join(" / ")}
                                    {entry.modality &&
                                      ` · ${dict.schedule.modality[entry.modality]}`}
                                    <span className="block text-xs opacity-90">
                                      {entry.slots
                                        .map((slot) => {
                                          const runs = slotRuns(
                                            entry,
                                            slot,
                                            times,
                                          );
                                          const text = runs
                                            .map((r) =>
                                              r.from && r.to
                                                ? dict.schedule.time(
                                                    r.from,
                                                    r.to,
                                                  )
                                                : dict.schedule.modules(
                                                    r.modules,
                                                  ),
                                            )
                                            .join(", ");
                                          return `${dict.schedule.days[slot.day]} ${text || formatModules(slot.modules)}`;
                                        })
                                        .join(" · ")}
                                    </span>
                                    {overlaps && !isPicked && (
                                      <span className="block text-xs text-[#b00020]">
                                        {t.overlaps(overlaps)}
                                      </span>
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </>
          )}
        </main>
        <SubjectSidebar
          plan={plan}
          graph={graph}
          subjectId={sidebarId}
          progress={progress}
          onSetStatus={(id, status) =>
            setProgressState(setStatus(progressState, id, status))
          }
          onSelect={setSidebarId}
          onClose={() => setSidebarId(null)}
        />
      </div>
    </div>
  );
}
