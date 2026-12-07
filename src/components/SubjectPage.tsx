"use client";

import Link from "next/link";
import { useMemo } from "react";
import { SiteNav } from "@/components/SiteNav";
import {
  SubjectDetail,
  type DetailNavigation,
} from "@/components/panel/SubjectDetail";
import type { Plan } from "@/data/schema";
import { localize } from "@/i18n";
import { useDocumentTitle, useI18n } from "@/i18n/provider";
import { buildGraph } from "@/lib/graph";
import { subjectPath } from "@/lib/site";

const linkClass =
  "underline decoration-dotted underline-offset-2 hover:decoration-solid focus-visible:outline-2 focus-visible:outline-[var(--energy)]";

/** A subject on a page of its own: indexable, shareable, and linked to its neighbours. */
export function SubjectPage({
  plan,
  subjectId,
}: {
  plan: Plan;
  subjectId: string;
}) {
  const { locale, dict } = useI18n();
  const graph = useMemo(() => buildGraph(plan), [plan]);
  const subject = plan.subjects.find((s) => s.id === subjectId);
  useDocumentTitle(
    subject
      ? `${localize(subject.name, locale)} · ${dict.app.title}`
      : dict.app.title,
  );
  if (!subject) return null;

  const navigation: DetailNavigation = {
    subjectLink: (id, content) => (
      <Link href={subjectPath(id)} className={linkClass}>
        {content}
      </Link>
    ),
    competencyLink: (id, content) => (
      <Link href={`/?lens=${id}`} className={linkClass}>
        {content}
      </Link>
    ),
  };

  return (
    <>
      <SiteNav current={null} />
      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        <Link
          href={`/?s=${subject.id}`}
          className={`mb-4 inline-block text-sm ${linkClass}`}
        >
          ← {dict.page.back}
        </Link>
        <SubjectDetail
          plan={plan}
          graph={graph}
          subject={subject}
          headingLevel={1}
          navigation={navigation}
        />
      </main>
    </>
  );
}
