const ROMAN = ["I", "II", "III", "IV", "V", "VI"];

/** Roman numeral of a plan level (1 → "I"); falls back to the number. */
export function romanLevel(level: number): string {
  return ROMAN[level - 1] ?? String(level);
}
