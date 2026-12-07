import { describe, expect, it } from "vitest";
import { loadPlan2023 } from "@/data/load";
import { RESOURCES, resourcesByLevel } from "@/lib/resources";

describe("RESOURCES", () => {
  const ids = new Set(loadPlan2023().subjects.map((s) => s.id));

  it("belong to subjects of the plan", () => {
    for (const r of RESOURCES) expect(ids.has(r.subjectId)).toBe(true);
  });

  it("have unique https links and a description in Spanish and English", () => {
    const urls = RESOURCES.map((r) => r.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const r of RESOURCES) {
      expect(r.url.startsWith("https://")).toBe(true);
      expect(r.description.es).not.toBe("");
      expect(r.description.en).toBeTruthy();
    }
  });
});

describe("resourcesByLevel", () => {
  const level = new Map(loadPlan2023().subjects.map((s) => [s.id, s.level]));

  it("groups by the level of the subject, lowest first", () => {
    const groups = resourcesByLevel(RESOURCES, (id) => level.get(id));
    const levels = groups.map((g) => g.level);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(groups.flatMap((g) => g.resources)).toHaveLength(RESOURCES.length);
    for (const g of groups)
      for (const r of g.resources) expect(level.get(r.subjectId)).toBe(g.level);
  });

  it("leaves out resources whose subject is unknown", () => {
    expect(resourcesByLevel(RESOURCES, () => undefined)).toEqual([]);
  });
});
