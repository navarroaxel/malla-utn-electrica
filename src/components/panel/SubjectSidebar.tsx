"use client";

import Link from "next/link";
import type { Plan } from "@/data/schema";
import { useI18n } from "@/i18n/provider";
import type { Graph } from "@/lib/graph";
import type { Status } from "@/lib/progress/progress";
import type { ProgressView } from "@/lib/progress/view";
import { subjectPath } from "@/lib/site";
import { SubjectDetail, type DetailNavigation } from "./SubjectDetail";

const linkClass =
  "underline decoration-dotted underline-offset-2 hover:decoration-solid focus-visible:outline-2 focus-visible:outline-[var(--energy)]";

/** The small "i" that opens a subject's detail from a card, next to the card's own action. */
export function DetailButton({
  label,
  active,
  onClick,
  className = "",
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`flex size-6 shrink-0 items-center justify-center rounded-full border font-serif text-xs italic focus-visible:outline-2 focus-visible:outline-[var(--energy)] ${
        active
          ? "border-[var(--energy)] bg-[var(--energy)] text-white"
          : "border-current bg-white text-[var(--ink)] hover:bg-zinc-100"
      } ${className}`}
    >
      i
    </button>
  );
}

/**
 * A subject's detail in a side panel (bottom sheet on small screens), for the pages that list
 * subjects by their timetable. Subjects it links to replace the one shown.
 */
export function SubjectSidebar({
  plan,
  graph,
  subjectId,
  progress,
  onSetStatus,
  onSelect,
  onClose,
}: {
  plan: Plan;
  graph: Graph;
  subjectId: string | null;
  progress: ProgressView;
  onSetStatus: (id: string, status: Status) => void;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const { dict } = useI18n();
  const subject = plan.subjects.find((s) => s.id === subjectId);
  if (!subject) return null;

  const navigation: DetailNavigation = {
    subjectLink: (id, content) => (
      <button
        type="button"
        onClick={() => onSelect(id)}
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

  return (
    <aside
      aria-label={dict.panel.title}
      className="fixed inset-x-0 bottom-0 z-10 max-h-[55vh] overflow-y-auto border-t border-[var(--ink)] bg-white p-4 md:sticky md:top-0 md:max-h-screen md:w-96 md:shrink-0 md:border-t-0 md:border-l"
    >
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
    </aside>
  );
}
