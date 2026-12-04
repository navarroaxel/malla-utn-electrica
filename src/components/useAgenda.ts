"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Plan } from "@/data/schema";
import {
  parseAgenda,
  serializeAgenda,
  validChoices,
  type Agenda,
} from "@/lib/agenda";
import { readStored, writeStored } from "@/lib/progress/progress";

const listeners = new Set<() => void>();
/** Keeps the choice in memory when localStorage is unavailable (private windows…). */
const memory = new Map<string, string>();

/** The student's planner: the division picked for each subject, saved in this browser. */
export const useAgenda = (plan: Plan) => usePicks(plan, "malla.agenda");

/**
 * The division the student prefers for each subject in the year plan, whatever the year. It is
 * separate from the planner, which only holds what is being taken now.
 */
export const useDivisionPicks = (plan: Plan) =>
  usePicks(plan, "malla.divisions");

/** Picked divisions, persisted in localStorage under `prefix` and shared across tabs. */
function usePicks(
  plan: Plan,
  prefix: string,
): [Agenda, (next: Agenda) => void] {
  const key = `${prefix}.${plan.id}`;
  const valid = useMemo(
    () => validChoices(plan.schedule?.entries ?? []),
    [plan],
  );
  // Another tab changed (or cleared) the stored value: drop the in-memory copy so the new
  // value is read, instead of overwriting it with this tab's stale one on the next edit.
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
  const agenda = useMemo(() => parseAgenda(raw || null, valid), [raw, valid]);
  const update = useCallback(
    (next: Agenda) => {
      const json = serializeAgenda(next);
      memory.set(key, json);
      writeStored(key, json);
      listeners.forEach((listener) => listener());
    },
    [key],
  );
  return [agenda, update];
}
