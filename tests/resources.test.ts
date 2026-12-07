import { describe, expect, it } from "vitest";
import { loadPlan2023 } from "@/data/load";
import { RESOURCES } from "@/lib/resources";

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
