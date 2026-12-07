import { describe, expect, it } from "vitest";
import { loadPlan2023 } from "@/data/load";
import type { ScheduleEntry } from "@/data/schema";
import {
  cellKey,
  chosenEntries,
  conflictingCells,
  conflictingSubjects,
  listedSubjectIds,
  occupancy,
  overlapsWith,
  parseAgenda,
  placeEntry,
  serializeAgenda,
  toggleDivision,
  validChoices,
} from "@/lib/agenda";
import { sliceForTimetable } from "@/lib/plan-slice";

function entry(
  subjectId: string,
  division: string,
  slots: ScheduleEntry["slots"],
  shifts: ScheduleEntry["shifts"] = ["evening"],
): ScheduleEntry {
  return {
    subjectId,
    division,
    shifts,
    modality: "annual",
    slots,
    sheetCode: null,
    sheetName: subjectId,
  };
}

const a1 = entry("a", "A1", [{ day: "monday", modules: [0, 1, 2] }]);
const a2 = entry("a", "A2", [{ day: "tuesday", modules: [0, 1] }]);
const b1 = entry("b", "B1", [{ day: "monday", modules: [2, 3] }]);
const c1 = entry("c", "C1", [{ day: "friday", modules: [4] }]);
const all = [a1, a2, b1, c1];

describe("placeEntry", () => {
  it("places every module of every slot in the entry's shift", () => {
    const { cells, unplacedDays } = placeEntry(a1);
    expect(cells.map(cellKey)).toEqual([
      "monday:evening:0",
      "monday:evening:1",
      "monday:evening:2",
    ]);
    expect(unplacedDays).toEqual([]);
  });

  it("does not guess the shift of entries that span two shifts", () => {
    const two = entry(
      "m",
      "M1",
      [
        { day: "wednesday", modules: [3, 4] },
        { day: "saturday", modules: [1, 2] },
      ],
      ["evening", "morning"],
    );
    expect(placeEntry(two)).toEqual({
      cells: [],
      unplacedDays: ["wednesday", "saturday"],
    });
  });
});

describe("conflicts", () => {
  it("flags cells and subjects that overlap", () => {
    const occ = occupancy([a1, b1, c1]);
    expect(conflictingCells(occ)).toEqual(["monday:evening:2"]);
    expect([...conflictingSubjects(occ)].sort()).toEqual(["a", "b"]);
  });

  it("is empty without overlaps", () => {
    expect(conflictingCells(occupancy([a2, b1, c1]))).toEqual([]);
  });

  it("tells which subjects a candidate division would overlap, ignoring its own subject", () => {
    expect(overlapsWith(a1, all, { a: "A2", b: "B1" })).toEqual(["b"]);
    expect(overlapsWith(a2, all, { a: "A1", b: "B1" })).toEqual([]);
    expect(overlapsWith(a1, all, { a: "A1" })).toEqual([]);
  });
});

describe("choices", () => {
  it("keeps one division per subject and toggles it off", () => {
    let agenda = toggleDivision({}, "a", "A1");
    agenda = toggleDivision(agenda, "a", "A2");
    expect(agenda).toEqual({ a: "A2" });
    expect(toggleDivision(agenda, "a", "A2")).toEqual({});
    expect(toggleDivision(agenda, "a", null)).toEqual({});
  });

  it("selects only the picked entries", () => {
    expect(chosenEntries(all, { a: "A2", c: "C1" })).toEqual([a2, c1]);
  });
});

describe("persistence", () => {
  const valid = validChoices(all);

  it("round-trips", () => {
    const agenda = { a: "A2", c: "C1" };
    expect(parseAgenda(serializeAgenda(agenda), valid)).toEqual(agenda);
  });

  it("drops unknown subjects, unknown divisions and malformed data", () => {
    expect(parseAgenda('{"a":"A9","zzz":"A1","b":"B1","c":3}', valid)).toEqual({
      b: "B1",
    });
    expect(parseAgenda("not json", valid)).toEqual({});
    expect(parseAgenda("[1]", valid)).toEqual({});
    expect(parseAgenda(null, valid)).toEqual({});
  });
});

describe("real schedule", () => {
  const plan = loadPlan2023();

  it("only offers divisions that fit the 6 days and modules of the grid", () => {
    for (const e of plan.schedule?.entries ?? []) {
      const { cells, unplacedDays } = placeEntry(e);
      expect(cells.length + unplacedDays.length).toBeGreaterThan(0);
    }
  });

  it("slices the plan keeping every subject (for the graph and the progress)", () => {
    const slice = sliceForTimetable(plan);
    expect(slice.subjects.map((s) => s.id)).toEqual(
      plan.subjects.map((s) => s.id),
    );
    expect(slice.subjects.every((s) => s.syllabus === undefined)).toBe(true);
    expect(slice.schedule).toEqual(plan.schedule);
  });
});

describe("listedSubjectIds", () => {
  const ids = ["a", "b", "c"];

  it("hides passed subjects by default but not taken ones", () => {
    expect(
      listedSubjectIds(ids, { a: "passed", b: "taken" }, false, {}),
    ).toEqual(["b", "c"]);
  });

  it("shows everything on request", () => {
    expect(listedSubjectIds(ids, { a: "passed" }, true, {})).toEqual(ids);
  });

  it("keeps a passed subject that is already in the agenda", () => {
    expect(listedSubjectIds(ids, { a: "passed" }, false, { a: "A1" })).toEqual(
      ids,
    );
  });
});
