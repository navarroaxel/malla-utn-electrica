import type { Metadata } from "next";
import { WeekPage } from "@/components/WeekPage";
import { loadPlan2023 } from "@/data/load";
import { es } from "@/i18n/es";
import { sliceForTimetable } from "@/lib/plan-slice";
import { SITE_TITLE } from "@/lib/seo";
import { WEEK_PATH, OG_IMAGE } from "@/lib/site";

const title = `${es.week.title} · ${SITE_TITLE}`;
const description = es.week.intro;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: WEEK_PATH },
  openGraph: {
    title,
    description,
    type: "website",
    url: WEEK_PATH,
    // A page's openGraph replaces the layout's, so the image has to be repeated.
    images: [{ ...OG_IMAGE, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return <WeekPage plan={sliceForTimetable(loadPlan2023())} />;
}
