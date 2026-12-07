"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useI18n } from "@/i18n/provider";
import { AGENDA_PATH, RESOURCES_PATH, WEEK_PATH, YEARS_PATH } from "@/lib/site";

export type NavPage = "map" | "agenda" | "week" | "years" | "resources";

interface Props {
  /** The page being shown; `null` for pages that are not one of the tabs (a subject's own page). */
  current: NavPage | null;
  /** Renders the brand as the page's `<h1>`, for the page that has no other heading above it. */
  brandAsHeading?: boolean;
}

const tabClass =
  "border-b-2 px-1 py-1 text-sm focus-visible:outline-2 focus-visible:outline-[var(--energy)]";

/** The header every page shares: the brand, the four views in the same order, and the language. */
export function SiteNav({ current, brandAsHeading = false }: Props) {
  const { dict } = useI18n();
  const tabs: { page: NavPage; href: string; label: string }[] = [
    { page: "map", href: "/", label: dict.nav.map },
    { page: "agenda", href: AGENDA_PATH, label: dict.agenda.link },
    { page: "week", href: WEEK_PATH, label: dict.week.link },
    { page: "years", href: YEARS_PATH, label: dict.years.link },
    { page: "resources", href: RESOURCES_PATH, label: dict.resources.link },
  ];
  const brandClass = "text-base font-semibold tracking-tight md:text-lg";
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-[var(--ink)] px-4 pt-2">
      {brandAsHeading ? (
        <h1 className={brandClass}>
          <Link href="/">{dict.app.title}</Link>
        </h1>
      ) : (
        <Link href="/" className={brandClass}>
          {dict.app.title}
        </Link>
      )}
      <nav
        aria-label={dict.nav.label}
        className="order-last w-full sm:order-none sm:w-auto"
      >
        <ul className="flex flex-wrap gap-x-5">
          {tabs.map((tab) => {
            const active = tab.page === current;
            return (
              <li key={tab.page}>
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={`${tabClass} ${
                    active
                      ? "border-[var(--ink)] font-semibold"
                      : "border-transparent text-[var(--ink-soft)] hover:border-[var(--ink-soft)] hover:text-[var(--ink)]"
                  }`}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mb-1 ml-auto">
        <LanguageSwitcher />
      </div>
    </header>
  );
}
