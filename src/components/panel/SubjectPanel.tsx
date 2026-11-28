"use client";

import Link from "next/link";
import type { Plan, Subject } from "@/data/schema";
import { useState } from "react";
import { romanLevel } from "@/lib/levels";
import { useI18n } from "@/i18n/provider";
import type { Graph } from "@/lib/graph";
import type { ProgressState, Status } from "@/lib/progress/progress";
import type { ProgressView } from "@/lib/progress/view";
import { subjectPath } from "@/lib/site";
import { SubjectDetail, type DetailNavigation } from "./SubjectDetail";

interface Props {
  plan: Plan;
  graph: Graph;
  subject: Subject | null;
  /** Level selected to mark it as a whole; wins over nothing selected, never over a subject. */
  level: number | null;
  onSetLevelStatus: (
    level: number,
    status: Status,
    includeEarlier: boolean,
  ) => void;
  onSelect: (id: string) => void;
  onClose: () => void;
  lensId: string | null;
  onPickCompetency: (id: string | null) => void;
  /** "Mi progreso": null when the feature is off. */
  progress: ProgressView | null;
  onSetStatus: (id: string, status: Status) => void;
}

const linkClass =
  "text-left underline decoration-dotted underline-offset-2 hover:decoration-solid focus-visible:outline-2 focus-visible:outline-[var(--energy)]";

/** The map's side panel (bottom sheet on small screens). */
export function SubjectPanel({
  plan,
  graph,
  subject,
  level,
  onSetLevelStatus,
  onSelect,
  onClose,
  lensId,
  onPickCompetency,
  progress,
  onSetStatus,
}: Props) {
  const { dict } = useI18n();

  const navigation: DetailNavigation = {
    subjectLink: (id, content) => (
      <button type="button" onClick={() => onSelect(id)} className={linkClass}>
        {content}
      </button>
    ),
    competencyLink: (id, content) => (
      <button
        type="button"
        aria-pressed={lensId === id}
        onClick={() => onPickCompetency(lensId === id ? null : id)}
        title={dict.profile.showInMap}
        className={linkClass}
      >
        {content}
      </button>
    ),
  };

  return (
    <aside
      aria-label={dict.panel.title}
      aria-live="polite"
      className={`${subject || level ? "" : "hidden md:block"} fixed inset-x-0 bottom-0 z-10 max-h-[55vh] overflow-y-auto border-t border-[var(--ink)] bg-white p-4 md:static md:max-h-none md:w-96 md:shrink-0 md:border-t-0 md:border-l`}
    >
      {subject ? (
        <>
          <SubjectDetail
            plan={plan}
            graph={graph}
            subject={subject}
            headingLevel={2}
            navigation={navigation}
            onClose={onClose}
            progress={progress}
            onSetStatus={onSetStatus}
          />
          <p className="mt-5 text-sm">
            <Link href={subjectPath(subject.id)} className={linkClass}>
              {dict.page.openPage} →
            </Link>
          </p>
        </>
      ) : level !== null && progress ? (
        <LevelDetail
          plan={plan}
          level={level}
          state={progress.state}
          onSetStatus={(status, includeEarlier) =>
            onSetLevelStatus(level, status, includeEarlier)
          }
          onClose={onClose}
        />
      ) : (
        <p className="text-[var(--ink-soft)]">{dict.panel.empty}</p>
      )}
    </aside>
  );
}

function LevelDetail({
  plan,
  level,
  state,
  onSetStatus,
  onClose,
}: {
  plan: Plan;
  level: number;
  state: ProgressState;
  onSetStatus: (status: Status, includeEarlier: boolean) => void;
  onClose: () => void;
}) {
  const { dict } = useI18n();
  // Off by default: "not taken" on level II should not silently wipe level I.
  const [earlier, setEarlier] = useState(false);
  const ids = plan.subjects.filter((s) => s.level === level).map((s) => s.id);
  const passed = ids.filter((id) => state[id] === "passed").length;
  const taken = ids.filter((id) => state[id] === "taken").length;
  return (
    <section aria-labelledby="level-heading">
      <div className="flex items-start justify-between gap-2">
        <h2 id="level-heading" className="text-lg font-semibold">
          {dict.list.caption(romanLevel(level))}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={dict.progress.levelClose}
          className="px-2 text-xl leading-none focus-visible:outline-2 focus-visible:outline-[var(--energy)]"
        >
          ×
        </button>
      </div>
      <p className="mt-1 text-sm text-[var(--ink-soft)]">
        {dict.progress.levelTitle}.{" "}
        {dict.progress.levelSummary(passed, taken, ids.length)}
      </p>
      <p className="mt-4 text-sm font-medium">{dict.progress.levelMark}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {(["passed", "taken", "none"] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => onSetStatus(status, earlier)}
            className="border border-[var(--ink)] bg-white px-3 py-1 text-sm hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-[var(--energy)]"
          >
            {dict.progress.status[status]}
          </button>
        ))}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={earlier}
          onChange={(e) => setEarlier(e.target.checked)}
          className="size-4 accent-[var(--ink)]"
        />
        {dict.progress.levelEarlier}
      </label>
    </section>
  );
}
