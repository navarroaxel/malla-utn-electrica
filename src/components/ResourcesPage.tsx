"use client";

import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";
import { linkClass } from "@/components/styles";
import type { Localized } from "@/data/schema";
import { localize } from "@/i18n";
import { useDocumentTitle, useI18n } from "@/i18n/provider";
import { resourcesByLevel, type Resource } from "@/lib/resources";
import { subjectPath } from "@/lib/site";

export interface ResourceSubject {
  id: string;
  number: number;
  level: number;
  name: Localized;
}

interface Props {
  resources: readonly Resource[];
  /** The subjects the resources belong to. */
  subjects: readonly ResourceSubject[];
}

/** Study microsites made for the subjects, one card each. */
export function ResourcesPage({ resources, subjects }: Props) {
  const { locale, dict } = useI18n();
  const t = dict.resources;
  useDocumentTitle(`${t.title} · ${dict.app.title}`);
  const byId = new Map(subjects.map((s) => [s.id, s]));
  return (
    <>
      <SiteNav current="resources" />
      <main className="mx-auto w-full max-w-5xl px-4 py-6">
        <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
        <p className="mt-1 max-w-3xl text-[var(--ink-soft)]">{t.intro}</p>
        {resourcesByLevel(resources, (id) => byId.get(id)?.level).map(
          (group) => (
            <section key={group.level} className="mt-8">
              <h2 className="border-b-2 border-[var(--ink)] pb-1 text-lg font-semibold">
                {dict.week.level(group.level)}
              </h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {group.resources.map((r) => {
                  const subject = byId.get(r.subjectId);
                  return (
                    <li
                      key={r.url}
                      className="flex flex-col gap-2 border border-[var(--ink)] bg-white p-4"
                    >
                      {subject && (
                        <Link
                          href={subjectPath(subject.id)}
                          className={`text-sm ${linkClass}`}
                        >
                          {subject.number} · {localize(subject.name, locale)}
                        </Link>
                      )}
                      <h3 className="text-lg font-semibold">
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={linkClass}
                        >
                          {r.title}
                          <span className="sr-only"> ({t.opensInNewTab})</span>
                          <span aria-hidden> ↗</span>
                        </a>
                      </h3>
                      <p className="text-sm text-[var(--ink-soft)]">
                        {localize(r.description, locale)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          ),
        )}
      </main>
    </>
  );
}
