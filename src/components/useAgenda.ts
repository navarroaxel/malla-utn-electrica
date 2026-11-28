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

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

/** The student's picked divisions, persisted in localStorage and shared across tabs. */
export function useAgenda(plan: Plan): [Agenda, (next: Agenda) => void] {
  const key = `malla.agenda.${plan.id}`;
  const valid = useMemo(
    () => validChoices(plan.schedule?.entries ?? []),
    [plan],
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
