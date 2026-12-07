"use client";

import type { CardMenu } from "@/components/years/useCardMenu";
import type {
  DivisionOption,
  MoveOption,
} from "@/components/years/useYearsModel";
import type { Subject } from "@/data/schema";
import { localize } from "@/i18n";
import { useI18n } from "@/i18n/provider";

interface Props {
  menu: CardMenu;
  menuRef: React.RefObject<HTMLDivElement | null>;
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  subject: Subject;
  divisions: DivisionOption[];
  moves: MoveOption[];
  onDivision: (division: string) => void;
  onYear: (year: number | null) => void;
}

const itemClass =
  "flex w-full items-start gap-2 px-3 py-1.5 text-left text-sm hover:bg-zinc-100 focus-visible:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-[var(--energy)]";

function Check({ on }: { on: boolean }) {
  return (
    <span aria-hidden className="w-3 pt-0.5 text-xs font-bold">
      {on ? "✓" : ""}
    </span>
  );
}

/**
 * The menu of a card: the divisions to choose from (only when the subject has several) and the
 * years to move it to. It is drawn once, fixed to the viewport, so the scrolling grid never
 * clips it.
 */
export function MoveMenu({
  menu,
  menuRef,
  onKeyDown,
  subject,
  divisions,
  moves,
  onDivision,
  onYear,
}: Props) {
  const { locale, dict } = useI18n();
  const t = dict.years;
  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={t.moveMenu(localize(subject.name, locale))}
      onKeyDown={onKeyDown}
      className="fixed z-30 w-60 overflow-y-auto border border-[var(--ink)] bg-white py-1 shadow-lg"
      style={{
        left: Math.max(8, menu.x - 240),
        maxHeight: menu.maxHeight,
        ...(menu.up
          ? { bottom: window.innerHeight - menu.y + 32 }
          : { top: menu.y + 4 }),
      }}
    >
      {divisions.length > 0 && (
        <div role="group" aria-label={t.divisionLabel}>
          <div className="px-3 py-1 text-xs text-[var(--ink-soft)]">
            {t.divisionLabel}
          </div>
          {divisions.map((o) => (
            <button
              key={o.division}
              type="button"
              role="menuitemradio"
              aria-checked={o.current}
              onClick={() => onDivision(o.division)}
              className={itemClass}
            >
              <Check on={o.current} />
              <span className="min-w-0 flex-1">
                <span className="font-semibold">{o.division}</span>
                {o.clash && (
                  <span className="text-[#b00020]" title={t.placeClash}>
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
        {moves.map((o) => (
          <button
            key={o.year ?? "none"}
            type="button"
            role="menuitemradio"
            aria-checked={o.current}
            title={o.reason}
            onClick={() => onYear(o.year)}
            className={itemClass}
          >
            <Check on={o.current} />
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
}
