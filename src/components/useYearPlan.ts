"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Plan } from "@/data/schema";
import {
  FALLBACK_FIRST_YEAR,
  PLAN_YEARS,
  parseYearPlan,
  planFirstYear,
  planYears,
  serializeYearPlan,
  type YearPlan,
} from "@/lib/plan-years";
import { readStored, writeStored } from "@/lib/progress/progress";

const listeners = new Set<() => void>();
/** Keeps the plan in memory when localStorage is unavailable (private windows…). */
const memory = new Map<string, string>();

const noSubscribe = () => () => {};

/** First year of the plan from today's date. The static page cannot know it, so it renders the fallback first. */
export function useFirstYear(): number {
  return useSyncExternalStore(
    noSubscribe,
    () => planFirstYear(),
    () => FALLBACK_FIRST_YEAR,
  );
}

/** The year each subject is planned for, persisted in localStorage and shared across tabs. */
export function useYearPlan(plan: Plan): [YearPlan, (next: YearPlan) => void] {
  const key = `malla.years.${plan.id}`;
  const valid = useMemo(() => new Set(plan.subjects.map((s) => s.id)), [plan]);
  const firstYear = useFirstYear();
  const years = useMemo(() => planYears(firstYear, PLAN_YEARS), [firstYear]);
  const subscribe = useCallback(
    (callback: () => void) => {
      const onStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === key) memory.delete(key);
        callback();
      };
      listeners.add(callback);
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(callback);
        window.removeEventListener("storage", onStorage);
      };
    },
    [key],
  );
  const raw = useSyncExternalStore(
    subscribe,
    () => memory.get(key) ?? readStored(key) ?? "",
    () => "",
  );
  const yearPlan = useMemo(
    () => parseYearPlan(raw || null, valid, years),
    [raw, valid, years],
  );
  const update = useCallback(
    (next: YearPlan) => {
      const json = serializeYearPlan(next);
      memory.set(key, json);
      writeStored(key, json);
      listeners.forEach((listener) => listener());
    },
    [key],
  );
  return [yearPlan, update];
}
