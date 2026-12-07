"use client";

import { useMemo, useState } from "react";
import { SiteNav } from "@/components/SiteNav";
import { MoveMenu } from "@/components/years/MoveMenu";
import { SubjectCard, type CardRelation } from "@/components/years/SubjectCard";
import { CHIP } from "@/components/years/styles";
import { useCardMenu } from "@/components/years/useCardMenu";
import { useYearsModel } from "@/components/years/useYearsModel";
import type { Plan, ScheduleEntry, Subject } from "@/data/schema";
import { useDocumentTitle, useI18n } from "@/i18n/provider";
import { WEEKDAYS } from "@/lib/agenda";
import {
  ELECTIVE_CLOCK_HOURS,
  enablement,
  placementIn,
  summarizeYear,
} from "@/lib/plan-years";
import type { WeekGroup } from "@/lib/week";
import { dayStacks } from "@/lib/week";

/** Plan the next four years: one row per year, one column per weekday. */
export function YearsPage({ plan }: { plan: Plan }) {
  const { dict } = useI18n();
  const t = dict.years;
  useDocumentTitle(`${t.title} · ${dict.app.title}`);
  const model = useYearsModel(plan);
  const {
    years,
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
  } = model;
  const cardMenu = useCardMenu();
  const [showDone, setShowDone] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = [
    {
      key: "unassigned",
      label: t.unassigned,
      year: null as number | null,
      member: (id: string) => !done(id) && effective[id] === undefined,
    },
    ...years.map((year) => ({
      key: String(year),
      label: String(year),
      year: year as number | null,
      member: (id: string) => !done(id) && effective[id] === year,
    })),
    ...(showDone
      ? [
          {
            key: "done",
            label: t.doneRow,
            year: null as number | null,
            member: (id: string) => done(id),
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

  /** A card for a subject, drawn in the cell `cell` of a row (a subject that meets several days has several). */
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
    cell: string;
  }) => {
    const triggerId = `move-${subject.id}-${cell}`;
    const relation: CardRelation =
      selectedId === subject.id
        ? "selected"
        : prereqIds.has(subject.id)
          ? "prerequisite"
          : unlockIds.has(subject.id)
            ? "unlocks"
            : null;
    return (
      <SubjectCard
        key={subject.id}
        subject={subject}
        group={group}
        entry={entry}
        timesText={entry && slots ? slotsText(entry, slots) : null}
        hasDivisions={entriesOf(subject.id).length > 1}
        disabled={disabled}
        relation={relation}
        chip={(() => {
          const e = enablement(subject, ctx);
          return {
            enablement: e,
            planned: effective[subject.id],
            missingNames: e.kind === "waiting" ? names(e.missing) : "",
          };
        })()}
        triggerId={triggerId}
        menuOpen={cardMenu.menu?.triggerId === triggerId}
        onSelect={() =>
          setSelectedId(selectedId === subject.id ? null : subject.id)
        }
        onOpenMenu={(trigger) =>
          cardMenu.toggle(subject.id, triggerId, trigger)
        }
      />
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
        {cardMenu.menu &&
          (() => {
            const subject = byId.get(cardMenu.menu.subjectId);
            if (!subject) return null;
            return (
              <MoveMenu
                menu={cardMenu.menu}
                menuRef={cardMenu.menuRef}
                onKeyDown={cardMenu.onKeyDown}
                subject={subject}
                divisions={divisionOptions(subject)}
                moves={moveOptions(subject)}
                onDivision={(division) => setDivision(subject.id, division)}
                onYear={(year) => {
                  setYear(subject.id, year);
                  cardMenu.close(true);
                }}
              />
            );
          })()}
      </main>
    </>
  );
}
