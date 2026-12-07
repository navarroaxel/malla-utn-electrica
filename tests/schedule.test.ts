import { describe, expect, it } from "vitest";
import { loadPlan2023 } from "@/data/load";
import {
  formatModules,
  scheduleFor,
  slotRuns,
  slotsLabel,
} from "@/lib/schedule";
import { validatePlan } from "@/lib/graph";

describe("formatModules", () => {
  it("collapses consecutive modules", () => {
    expect(formatModules([3, 4, 5])).toBe("3–5");
    expect(formatModules([0, 1, 2, 3, 4, 5])).toBe("0–5");
    expect(formatModules([2])).toBe("2");
  });
  it("keeps gaps and ignores order and duplicates", () => {
    expect(formatModules([5, 1, 3, 4, 1])).toBe("1, 3–5");
  });
});

describe("reference schedule", () => {
  const plan = loadPlan2023();

  it("is the official 2026 timetable, confirmed for 2026", () => {
    expect(plan.schedule?.reference).toMatchObject({
      year: 2026,
      plan: "Plan 95A",
      confirmedFor: 2026,
    });
  });

  it("only references subjects of the plan", () => {
    expect(
      validatePlan(plan).filter((e) => e.code === "unknown-schedule-subject"),
    ).toEqual([]);
  });

  // Regression: rows checked against the rendered PDF.
  it.each([
    [
      "control-automatico",
      "Q4051",
      [{ day: "monday", modules: [1, 2, 3, 4, 5] }],
    ],
    [
      "electrotecnia-1",
      "Q2051",
      [{ day: "thursday", modules: [0, 1, 2, 3, 4, 5] }],
    ],
    ["teoria-de-los-campos", "Q3051", [{ day: "monday", modules: [3, 4, 5] }]],
    [
      "maquinas-electricas-2",
      "Q4051",
      [
        { day: "wednesday", modules: [3, 4] },
        { day: "friday", modules: [1, 2, 3, 4] },
      ],
    ],
    [
      "integracion-electrica-1",
      "Q1094",
      [{ day: "monday", modules: [0, 1, 2] }],
    ],
  ])("%s %s", (subjectId, division, slots) => {
    const entry = scheduleFor(plan, subjectId).find(
      (e) => e.division === division,
    );
    expect(entry?.slots).toEqual(slots);
  });

  it("keeps several divisions per subject and flags the semester one", () => {
    expect(
      scheduleFor(plan, "integracion-electrica-1")
        .map((e) => e.division)
        .sort(),
    ).toEqual(["Q1091", "Q1092", "Q1093", "Q1094"]);
    expect(scheduleFor(plan, "ingenieria-y-sociedad")[0].modality).toBe(
      "semester",
    );
    expect(scheduleFor(plan, "sistemas-de-potencia")[0].shifts).toEqual([
      "morning",
    ]);
  });

  it("has no schedule for subjects the sheet does not cover", () => {
    expect(scheduleFor(plan, "fisica-1")).toEqual([]);
  });
});

describe("slotRuns", () => {
  const plan = loadPlan2023();
  const times = plan.schedule?.moduleTimes;
  const runs = (subjectId: string, division: string, day: string) => {
    const entry = scheduleFor(plan, subjectId).find(
      (e) => e.division === division,
    )!;
    const slot = entry.slots.find((s) => s.day === day)!;
    return slotRuns(entry, slot, times);
  };

  it("converts evening modules into clock times, across the break", () => {
    expect(runs("control-automatico", "Q4051", "monday")).toEqual([
      { modules: "1–5", from: "19:00", to: "23:00" },
    ]);
    expect(runs("integracion-electrica-1", "Q1094", "monday")).toEqual([
      { modules: "0–2", from: "18:15", to: "20:30" },
    ]);
  });

  it("shows Máquinas Eléctricas II on Wednesday and Friday evenings", () => {
    expect(runs("maquinas-electricas-2", "Q4051", "wednesday")).toEqual([
      { modules: "3–4", from: "20:45", to: "22:15" },
    ]);
    expect(runs("maquinas-electricas-2", "Q4051", "friday")).toEqual([
      { modules: "1–4", from: "19:00", to: "22:15" },
    ]);
    expect(scheduleFor(plan, "maquinas-electricas-2")[0].note).toBeUndefined();
  });

  it("has the evening timetable of four electives, from the official sheet", () => {
    const expected: Record<string, [string, string, string]> = {
      instrumentacion: ["wednesday", "20:45", "23:00"],
      "energias-renovables-1": ["monday", "20:45", "23:00"],
      "proteccion-y-control-de-sistemas-electricos": [
        "monday",
        "18:15",
        "20:30",
      ],
      "redes-electricas-inteligentes": ["wednesday", "20:45", "23:00"],
    };
    for (const [id, [day, from, to]] of Object.entries(expected)) {
      const [entry] = scheduleFor(plan, id);
      expect(entry.division, id).toBe("Q5051");
      expect(entry.shifts, id).toEqual(["evening"]);
      expect(entry.note, id).toBeUndefined();
      expect(runs(id, "Q5051", day)[0], id).toMatchObject({ from, to });
    }
  });

  it("uses the shift of the entry", () => {
    expect(runs("termodinamica", "Q3051", "saturday")).toEqual([
      { modules: "0–2", from: "13:30", to: "15:45" },
    ]);
    expect(runs("sistemas-de-representacion", "Q1091", "saturday")).toEqual([
      { modules: "3–5", from: "10:15", to: "12:30" },
    ]);
  });

  it("does not guess when the sheet is ambiguous", () => {
    // Two shifts and no way to tell which day is which.
    const twoShifts = {
      shifts: ["evening", "morning"] as ("evening" | "morning")[],
    };
    const slot = { day: "wednesday" as const, modules: [3, 4] };
    expect(slotRuns(twoShifts, slot, plan.schedule?.moduleTimes)).toEqual([
      { modules: "3–4" },
    ]);
    // Evening shift with Saturday classes: Saturday has no evening times.
    const evening = { shifts: ["evening"] as ("evening" | "morning")[] };
    expect(
      slotRuns(
        evening,
        { day: "saturday", modules: [0, 1, 2, 3] },
        plan.schedule?.moduleTimes,
      ),
    ).toEqual([{ modules: "0–3" }]);
    expect(runs("sistemas-de-representacion", "Q1093", "thursday")).toEqual([
      { modules: "1–3", from: "19:00", to: "21:30" },
    ]);
  });

  it("returns modules only when no time table is available", () => {
    const entry = scheduleFor(plan, "control-automatico")[0];
    expect(slotRuns(entry, entry.slots[0], undefined)).toEqual([
      { modules: "1–5" },
    ]);
  });

  it("knows the venue of the reference timetable", () => {
    expect(plan.schedule?.reference.venue).toBe("Campus");
  });
});

describe("Ciencias Básicas timetables", () => {
  const entries = loadPlan2023().schedule?.entries ?? [];
  const of = (id: string) => entries.filter((e) => e.subjectId === id);
  const block = [1, 2, 3, 4, 5];

  it("loads the divisions of Química, Álgebra and Análisis I and II, each once", () => {
    expect(of("quimica-general")).toHaveLength(44);
    expect(of("algebra-y-geometria-analitica")).toHaveLength(71);
    expect(of("analisis-matematico-1")).toHaveLength(71);
    expect(of("analisis-matematico-2")).toHaveLength(36);
    const keys = entries.map((e) => `${e.subjectId}/${e.division}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("holds every class day in the whole shift block, modules 1 to 5", () => {
    for (const id of [
      "quimica-general",
      "algebra-y-geometria-analitica",
      "analisis-matematico-1",
      "analisis-matematico-2",
    ])
      for (const e of of(id))
        for (const slot of e.slots) expect(slot.modules).toEqual(block);
  });

  it("reads the régimen from the days: annual is one day, semester is two", () => {
    for (const id of [
      "algebra-y-geometria-analitica",
      "analisis-matematico-1",
      "analisis-matematico-2",
    ])
      for (const e of of(id)) {
        expect(e.slots).toHaveLength(e.modality === "annual" ? 1 : 2);
        expect(e.note?.es).toMatch(/régimen de cursada/);
      }
  });

  it("keeps Química's cycle and marks its virtual courses", () => {
    const q = (division: string) =>
      of("quimica-general").find((e) => e.division === division)!;
    expect(q("A1021")).toMatchObject({
      modality: "annual",
      shifts: ["morning"],
    });
    expect(q("A1021").slots).toEqual([{ day: "monday", modules: block }]);
    expect(q("Z1012").modality).toBe("semester");
    expect(q("Z1012").slots.map((s) => s.day)).toEqual(["tuesday", "friday"]);
    expect(q("Z1001").note?.es).toMatch(/virtual/i);
    expect(q("A1021").note).toBeUndefined();
    expect(q("A1091").shifts).toEqual(["evening"]);
  });

  it("does not load Probabilidad y Estadística, whose sheet has no modules", () => {
    expect(of("probabilidad-y-estadistica")).toHaveLength(0);
  });
});

describe("slotsLabel", () => {
  const plan = loadPlan2023();
  const labels = {
    time: (from: string, to: string) => `${from} a ${to}`,
    modules: (modules: string) => `módulos ${modules}`,
  };
  const entry = scheduleFor(plan, "maquinas-electricas-1")[0];

  it("joins the times of each day with a dot", () => {
    expect(
      slotsLabel(entry, entry.slots, plan.schedule?.moduleTimes, labels),
    ).toMatch(/^\d\d:\d\d a \d\d:\d\d · \d\d:\d\d a \d\d:\d\d$/);
  });

  it("falls back to the module numbers without clock times", () => {
    expect(slotsLabel(entry, entry.slots, undefined, labels)).toMatch(
      /^módulos .+ · módulos .+$/,
    );
  });
});
