"use client";

import { CHIP, groupColor } from "@/components/years/styles";
import type { ScheduleEntry, Subject } from "@/data/schema";
import { localize } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import type { Enablement } from "@/lib/plan-years";
import type { WeekGroup } from "@/lib/week";

interface ChipProps {
  enablement: Enablement;
  /** Year the subject is planned for, if any. */
  planned: number | undefined;
  /** Names of the subjects a "waiting" chip is waiting for. */
  missingNames: string;
}

/** The year a subject can be taken from: green when fine, amber by the 30-hour rule, red when early. */
function EnablementChip({ enablement, planned, missingNames }: ChipProps) {
  const t = useI18n().dict.years;
  if (enablement.kind === "waiting")
    return (
      <span
        className={`inline-block border px-1 text-xs font-semibold ${CHIP.waiting}`}
        title={t.chipWaiting(missingNames)}
      >
        ?
      </span>
    );
  const tooEarly = planned !== undefined && planned < enablement.year;
  const tone = tooEarly
    ? CHIP.early
    : enablement.relieved
      ? CHIP.relief
      : CHIP.ok;
  return (
    <span
      className={`inline-block border px-1 text-xs font-semibold ${tone}`}
      title={
        enablement.relieved
          ? t.chipRelief(enablement.year)
          : t.chipFrom(enablement.year)
      }
    >
      {enablement.year}
    </span>
  );
}

/** How the card relates to the selected subject: itself, a prerequisite, or something it unlocks. */
export type CardRelation = "selected" | "prerequisite" | "unlocks" | null;

const RING: Record<NonNullable<CardRelation>, string> = {
  selected: "outline outline-2 outline-[var(--energy)]",
  prerequisite: "outline outline-2 outline-[#2f6f9f]",
  unlocks: "outline outline-2 outline-dotted outline-[#2f6f9f]",
};

interface Props {
  subject: Subject;
  group: WeekGroup["key"];
  /** The division shown and the text of the slots of the day this card is drawn on; null without a timetable. */
  entry: ScheduleEntry | null;
  timesText: string | null;
  /** Whether the subject has several divisions, so the card names the one it shows. */
  hasDivisions: boolean;
  /** Done subjects are shown for reference only. */
  disabled: boolean;
  relation: CardRelation;
  chip: ChipProps;
  /** Id of the menu trigger: unique per copy of a subject that meets several days. */
  triggerId: string;
  menuOpen: boolean;
  onSelect: () => void;
  onOpenMenu: (trigger: HTMLElement) => void;
}

/** A subject in the planner: a button to select it, a chip with its enablement year, and a menu trigger. */
export function SubjectCard({
  subject,
  group,
  entry,
  timesText,
  hasDivisions,
  disabled,
  relation,
  chip,
  triggerId,
  menuOpen,
  onSelect,
  onOpenMenu,
}: Props) {
  const { locale, dict } = useI18n();
  const t = dict.years;
  const name = localize(subject.name, locale);
  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-pressed={relation === "selected"}
        aria-label={t.select(name)}
        onClick={onSelect}
        className={`${disabled ? "" : "pr-7"} w-full border border-l-[6px] border-[var(--grid)] bg-white px-2 py-1 text-left text-sm hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-[var(--energy)] disabled:cursor-default disabled:opacity-60 ${relation ? RING[relation] : ""}`}
        style={{ borderLeftColor: groupColor(group) }}
      >
        <span className="font-mono text-xs opacity-70">{subject.number}</span>{" "}
        <span className="font-semibold">{name}</span>
        {entry && timesText && (
          <span className="block text-xs opacity-90">
            {hasDivisions && `${entry.division} · `}
            {timesText}
          </span>
        )}
        {!disabled && (
          <span className="mt-0.5 block">
            <EnablementChip {...chip} />
          </span>
        )}
      </button>
      {!disabled && (
        <button
          type="button"
          id={triggerId}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label={t.moveMenu(name)}
          title={t.moveMenu(name)}
          onClick={(e) => onOpenMenu(e.currentTarget)}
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
}
