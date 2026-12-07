import type { MetadataRoute } from "next";
import { loadPlan2023 } from "@/data/load";
import {
  AGENDA_PATH,
  RESOURCES_PATH,
  WEEK_PATH,
  YEARS_PATH,
  absoluteUrl,
  subjectPath,
} from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    {
      url: absoluteUrl(AGENDA_PATH),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: absoluteUrl(WEEK_PATH),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl(YEARS_PATH),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl(RESOURCES_PATH),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    ...loadPlan2023().subjects.map((s) => ({
      url: absoluteUrl(subjectPath(s.id)),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
