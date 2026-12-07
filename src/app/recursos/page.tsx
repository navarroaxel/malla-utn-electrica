import type { Metadata } from "next";
import { ResourcesPage } from "@/components/ResourcesPage";
import { loadPlan2023 } from "@/data/load";
import { es } from "@/i18n/es";
import { RESOURCES } from "@/lib/resources";
import { SITE_TITLE } from "@/lib/seo";
import { RESOURCES_PATH, OG_IMAGE } from "@/lib/site";

const title = `${es.resources.title} · ${SITE_TITLE}`;
const description = es.resources.intro;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: RESOURCES_PATH },
  openGraph: {
    title,
    description,
    type: "website",
    url: RESOURCES_PATH,
    // A page's openGraph replaces the layout's, so the image has to be repeated.
    images: [{ ...OG_IMAGE, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  const ids = new Set(RESOURCES.map((r) => r.subjectId));
  const subjects = loadPlan2023()
    .subjects.filter((s) => ids.has(s.id))
    .map(({ id, number, name, level }) => ({ id, number, name, level }));
  return <ResourcesPage resources={RESOURCES} subjects={subjects} />;
}
