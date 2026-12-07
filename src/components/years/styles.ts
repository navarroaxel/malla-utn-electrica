import { colorFor } from "@/lib/agenda";
import type { WeekGroup } from "@/lib/week";

const GROUP_ORDER: readonly WeekGroup["key"][] = [1, 2, 3, 4, 5, "elective"];
export const groupColor = (key: WeekGroup["key"]) =>
  colorFor(GROUP_ORDER.map(String), String(key));

/** Chip colors: green = fine, amber = only by the 30-hour rule, red = too early, gray = unknown. */
export const CHIP = {
  ok: "border-[#1f6b3a] bg-[#e6f3ea] text-[#1f6b3a]",
  relief: "border-[#8a5a00] bg-[#fff4d6] text-[#6b4500]",
  early: "border-[#b00020] bg-[#fdecef] text-[#8a0019]",
  waiting: "border-[var(--ink-soft)] bg-zinc-100 text-[var(--ink-soft)]",
} as const;
