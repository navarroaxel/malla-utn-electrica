import type { Dictionary } from "./es";

export const en: Dictionary = {
  app: {
    name: "malla-utn-electrica",
    title: "Curriculum map · Electrical Energy Engineering",
    description:
      "Interactive prerequisite map and graduate profile for the Electrical Energy Engineering degree at UTN FRBA.",
  },
  toolbar: {
    search: "Search",
    searchTitle: "Search subjects (/ or Ctrl+K)",
    view: "View",
    viewGraph: "Map",
    viewList: "List",
    progress: "My progress",
  },
  search: {
    title: "Search subjects",
    placeholder: "Subject name or number",
    results: (n: number) => (n === 1 ? "1 subject" : `${n} subjects`),
    none: "No subjects match.",
    close: "Close search",
  },
  progress: {
    region: "My progress",
    summaryRegion: "My progress summary",
    summary: (passed: number, taken: number, available: number) =>
      `${passed} passed · ${taken} taken · ${available} available now`,
    levelTitle: "Mark a whole level",
    levelSummary: (passed: number, taken: number, total: number) =>
      `${passed} passed · ${taken} taken · ${total} subjects`,
    levelMark: "Mark every subject as",
    levelEarlier: "Earlier levels too",
    levelSelect: (level: string) => `Mark level ${level} as a whole`,
    levelClose: "Close level",
    statusLabel: "Status of this subject",
    status: { none: "Not taken", taken: "Course taken", passed: "Passed" },
    state: {
      available: "Available",
      blocked: "Blocked",
      taken: "Course taken",
      passed: "Passed",
    },
    missing: "You are missing",
    missingItem: (name: string, requirement: "taken" | "passed") =>
      `${name} (${requirement === "passed" ? "passed" : "course taken"})`,
    missingTitle: (items: string[]) => `You are missing: ${items.join(", ")}`,
    code: "Your code",
    copyCode: "Copy code",
    copyLink: "Copy link",
    copied: "Copied!",
    importLabel: "Import code",
    importApply: "Apply",
    importInvalid: "The code is not valid for this curriculum.",
    clear: "Clear progress",
    clearConfirm: "Clear all your progress?",
    incoming: "This link carries saved progress.",
    incomingApply: "Replace mine",
    incomingIgnore: "Ignore",
    legendPassed: "Green fill and tag: passed",
    legendTaken: "Amber fill and tag: course taken",
    legendBlocked: "Dashed border and faded: prerequisites missing",
  },
  list: {
    label: "Subjects by level",
    caption: (level: string) => `Level ${level}`,
    number: "No.",
    subject: "Subject",
    taken: "Courses taken",
    passed: "Passed",
    status: "Status",
    lens: (code: string) => `Contribution to ${code}`,
    none: "—",
  },
  page: {
    back: "Back to the map",
    openPage: "Open this subject's page",
    subjectsNav: "Page of each subject",
  },
  notFound: {
    title: "We could not find this page",
    text: "The link may be misspelled or the subject no longer exists.",
    back: "Go to the map",
  },
  canvas: {
    ariaLabel: "Curriculum map: subjects and prerequisites",
    hint: "Click or press Enter on a subject to see its details. Keyboard: ← prerequisite, → subject it unlocks, ↑ ↓ same column, Esc to leave.",
    level: (roman: string) => `Level ${roman}`,
    showAll: "Show all prerequisites",
    legendTitle: "Legend",
    legendPassed: "Solid line: must be passed",
    legendTaken: "Dashed line: must be taken (course completed)",
    legendIntegrative: "Round shape: integrative subject",
    electiveTag: "Elective",
    legendElective: "«Elective» tag, below the map: elective subject",
    nodeAria: (
      name: string,
      level: number,
      taken: string[],
      passed: string[],
    ) => {
      const parts = [`${name}, level ${level}`];
      if (taken.length > 0)
        parts.push(`requires courses taken: ${taken.join(", ")}`);
      if (passed.length > 0)
        parts.push(`requires passed: ${passed.join(", ")}`);
      if (taken.length + passed.length === 0) parts.push("no prerequisites");
      return parts.join(", ");
    },
  },
  profile: {
    title: "What it adds to your profile",
    draft: "Draft",
    draftHint: "Content not yet validated by the faculty or the department.",
    reviewed: "Reviewed",
    reviewedBy: (who: string) => `Reviewed by ${who}`,
    noSummary: "There is no summary for this subject yet.",
    competencies: "Competencies",
    noCompetencies: "No competencies have been assigned to this subject yet.",
    activities: "Scope of the degree",
    scopeLegend:
      "AR: reserved professional activity · AL: other scope of the degree",
    noActivities: "No scope of the degree is linked to this subject yet.",
    showInMap: "Show on the map",
    levels: {
      contributes: "Contributes",
      introduces: "Introduces",
      develops: "Develops",
      consolidates: "Consolidates",
    },
  },
  lens: {
    label: "Competency",
    none: "No lens",
    legend: "Competency lens",
    empty: "No subjects are assigned to this competency yet (draft content).",
    groups: {
      technological: "Generic · technological",
      "social-political-attitudinal":
        "Generic · social, political and attitudinal",
      specific: "Specific",
    },
  },
  schedule: {
    title: "Timetable",
    reference: (year: number, plan: string, target: number) =>
      `Reference: ${year} timetable (${plan}). Not yet confirmed for ${target}.`,
    confirmed: (year: number) => `Timetable confirmed for ${year}.`,
    venue: (name: string) => `Venue: ${name}`,
    division: "Division",
    time: (from: string, to: string) => `${from} to ${to}`,
    timesNote:
      "Times come from the UTN class-hour table, which applies to every degree.",
    modules: (modules: string) => `modules ${modules}`,
    moduleNote:
      "Modules are the slots of the department's grid (0 to 6). When the sheet does not make a day's shift clear, only the modules are shown.",
    none: "No timetable has been loaded for this subject yet.",
    shifts: { morning: "Morning", afternoon: "Afternoon", evening: "Evening" },
    modality: { annual: "Annual", semester: "Semester" },
    days: {
      monday: "Monday",
      tuesday: "Tuesday",
      wednesday: "Wednesday",
      thursday: "Thursday",
      friday: "Friday",
      saturday: "Saturday",
    },
  },
  agenda: {
    title: "Class planner",
    link: "Planner",
    back: "Back to the curriculum",
    intro:
      "Pick a division per subject and see how your week looks. Time clashes are flagged automatically.",
    showPassed: "Also show passed subjects",
    hiddenPassed: (n: number) =>
      n === 1 ? "1 passed subject hidden" : `${n} passed subjects hidden`,
    blockedNote: "You are missing prerequisites, but you can still pick it.",
    subjects: "Subjects",
    grid: "Weekly planner grid",
    day: "Day",
    module: (n: number) => `Module ${n}`,
    pick: (name: string, division: string) =>
      `Pick division ${division} of ${name}`,
    divisionLabel: (division: string) => `Division ${division}`,
    chosen: "Picked",
    remove: "Remove",
    clear: "Clear planner",
    summary: (n: number) =>
      n === 0
        ? "You have not picked any subject yet."
        : n === 1
          ? "1 subject in your planner"
          : `${n} subjects in your planner`,
    conflictCell: (names: string) => `Time clash: ${names}`,
    conflictsTitle: "There are time clashes",
    conflictsText: (names: string) => `These overlap: ${names}.`,
    overlaps: (names: string) => `Overlaps with ${names}`,
    noOverlap: "No clashes",
    unplacedTitle: "Days that cannot be placed on the grid",
    unplacedText: (name: string, days: string) =>
      `${name}: ${days}. The timetable sheet does not say the shift of each day.`,
    persisted: "Your planner is saved in this browser.",
    empty: "No timetable has been loaded yet.",
  },
  week: {
    title: "Timetable by level",
    link: "Timetable by level",
    back: "Back to the curriculum",
    intro:
      "Each column is a weekday, with the lowest-level subjects at the top and the highest at the bottom, separated by lines. Tap a subject to switch it on: it shows on every day it meets and clashes are flagged. In levels 1 and 2 a subject has several divisions: switching one on switches the other off.",
    grid: "Subjects by weekday",
    levels: "Show",
    empty: "No subjects",
    dayCount: (n: number) => `${n} on`,
    level: (n: number) => `Level ${n}`,
    electives: "Electives",
    on: "Switch the visible ones on",
    clear: "Switch everything off",
    summary: (n: number) =>
      n === 0
        ? "No subject is switched on."
        : n === 1
          ? "1 subject switched on"
          : `${n} subjects switched on`,
    noTimetable: "No timetable loaded",
    toggle: (name: string) => `Show ${name} in the week`,
    details: (name: string) => `Show the details of ${name}`,
    conflictCell: (names: string) => `Time clash: ${names}`,
    conflictsTitle: "There are time clashes",
    conflictsText: (names: string) => `These overlap: ${names}.`,
    unplacedTitle: "Days that cannot be placed on the grid",
    unplacedText: (name: string, days: string) =>
      `${name}: ${days}. The timetable sheet does not say the shift of each day.`,
    synced: "synced with your class planner",
    toAgenda: "Build my planner",
  },
  years: {
    title: "Plan by year",
    link: "Plan by year",
    back: "Back to the curriculum",
    intro:
      "Spread the subjects you still need over the next 4 years. Each row is a year and each column a weekday. Tap a subject and pick its year: the green chip tells you from which year you can already take it.",
    unassigned: "Unassigned",
    doneRow: "Already taken or passed",
    poolCount: (n: number) => (n === 1 ? "1 subject" : `${n} subjects`),
    hours: (h: number) => `${h} class h per week`,
    reliefBadge: "≤ 30 h: no prerequisite check",
    reliefTitle:
      "You have 30 class hours or fewer left to finish the degree: under the Reglamento de Estudio (Ord. 908) you can enroll to take courses without the prerequisite check. Finals still require them.",
    clashesRow: "There are time clashes this year",
    select: (name: string) => `Pick ${name} to move it to another year`,
    selected: (name: string) => `You picked ${name}`,
    moveTo: "Move it to",
    divisionLabel: "Division",
    moveMenu: (name: string) => `Move ${name} to another year`,
    done: "Done",
    pickHint: "Tap a subject to pick its year.",
    chipFrom: (year: number) => `Can be taken from ${year}`,
    chipRelief: (year: number) =>
      `From ${year}, with no prerequisite check (30-hour rule)`,
    chipWaiting: (names: string) =>
      `Depends on ${names}, which has no year yet`,
    placeOk: "Fine here",
    placeEarly: (names: string) => `Still missing: ${names}`,
    placeRelief: (names: string) =>
      `Missing ${names}, but the 30-hour rule lets you take it; the final requires it`,
    placeClash: "Clashes with another subject that year",
    legendPrereq: "Blue border: prerequisite of the picked subject",
    legendUnlocks: "Dotted border: unlocked by the picked subject",
    finish: (year: number) => `You finish taking courses in ${year}`,
    finishLate: (year: number) =>
      `You finish taking courses in ${year}, beyond the 4 years`,
    finishOpen: "Some subjects have no year yet",
    electives: (hours: number, needed: number) =>
      `Electives: ${hours} estimated clock hours of ${needed}`,
    electivesNote:
      "Estimated from the timetable modules, not checked with the faculty.",
    toAgenda: "Build my planner",
    toTimetable: "Timetable by level",
  },
  panel: {
    title: "Subject details",
    close: "Close details",
    empty: "Pick a subject to see its details.",
    number: "Subject no.",
    level: "Level",
    term: "Delivery",
    hours: "Class hours per week",
    totalHours: "Total hours",
    clockHours: (h: number) => `${h} clock hours`,
    objectives: "Objectives",
    contents: "Minimum contents",
    syllabusNote:
      "Official text of the summary syllabus (Ord. C.S. 1873), in Spanish.",
    block: "Block",
    noData: "No data",
    integrative: "Integrative subject",
    prerequisites: "Prerequisites",
    taken: "Must have taken the course",
    passed: "Must have passed the final",
    none: "None",
    unlocks: "Subjects it unlocks",
    unlocksNone: "Does not unlock other subjects",
    unlocksTaken: "course taken",
    unlocksPassed: "passed",
    specialRule: "Special condition",
    terms: {
      annual: "Annual",
      semester: "Semester",
      annualOrSemester: "Annual or semester",
      first: "First semester",
      second: "Second semester",
      either: "Either semester",
    },
    blocks: {
      "basic-sciences": "Basic sciences",
      "basic-technologies": "Basic technologies",
      "applied-technologies": "Applied technologies",
      complementary: "Complementary",
    },
  },
  language: {
    label: "Language",
    switchTo: "Switch to Spanish",
    es: "Español",
    en: "English",
  },
};
