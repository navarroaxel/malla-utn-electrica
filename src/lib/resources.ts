import type { Localized } from "@/data/schema";

/** A study microsite made for one subject. It is not part of the official plan data. */
export interface Resource {
  subjectId: string;
  title: string;
  description: Localized;
  url: string;
}

/** In the order of the plan (by subject number). */
export const RESOURCES: readonly Resource[] = [
  {
    subjectId: "integracion-electrica-1",
    title: "Proyecto de Instalación Eléctrica",
    description: {
      es: "Proyecto de instalación eléctrica de un edificio residencial: unifilares, tableros, cálculos y memoria técnica.",
      en: "Electrical installation project for a residential building: single-line diagrams, switchboards, calculations and technical report.",
    },
    url: "https://navarroaxel.github.io/edificio-ie1/",
  },
  {
    subjectId: "electrotecnia-1",
    title: "Resonara",
    description: {
      es: "Simulador interactivo de circuitos resistivos con KVL, KCL y análisis de mallas.",
      en: "Interactive simulator of resistive circuits with KVL, KCL and mesh analysis.",
    },
    url: "https://resonara-phi.vercel.app/",
  },
  {
    subjectId: "estabilidad",
    title: "Sagitta",
    description: {
      es: "Plataforma de estudio de Estabilidad: simuladores 2D y 3D de pórticos, guías de estudio, exámenes de práctica y glosario.",
      en: "Study platform for Estabilidad: 2D and 3D frame simulators, study guides, practice exams and a glossary.",
    },
    url: "https://sagitta-nqm.vercel.app/",
  },
  {
    subjectId: "mecanica-tecnica",
    title: "Kinelab",
    description: {
      es: "Simuladores de física en el navegador: coordenadas polares, un anillo vertical, un mecanismo de retorno rápido, mecánica orbital de Kepler y diez ejercicios de cinemática de la partícula.",
      en: "Browser-based physics simulators: polar coordinates, a vertical ring, a quick-return mechanism, Kepler orbital mechanics and ten particle kinematics exercises.",
    },
    url: "https://kinelab-theta.vercel.app/",
  },
  {
    subjectId: "teoria-de-los-campos",
    title: "Campo Eléctrico — Método de Relax",
    description: {
      es: "Simulador interactivo del campo electrostático por el método relax (SOR).",
      en: "Interactive simulator of the electrostatic field using the relaxation method (SOR).",
    },
    url: "https://relax-method-viz.vercel.app",
  },
  {
    subjectId: "maquinas-electricas-1",
    title: "LeBlanc Lab",
    description: {
      es: "Simuladores y apuntes de Máquinas Eléctricas I: transformadores, ensayos y máquinas de corriente continua.",
      en: "Simulators and notes for Máquinas Eléctricas I: transformers, tests and DC machines.",
    },
    url: "https://leblanclab.vercel.app/",
  },
];

/** The resources grouped by the level of their subject, lowest level first; empty levels are left out. */
export function resourcesByLevel(
  resources: readonly Resource[],
  levelOf: (subjectId: string) => number | undefined,
): { level: number; resources: Resource[] }[] {
  const groups = new Map<number, Resource[]>();
  for (const r of resources) {
    const level = levelOf(r.subjectId);
    if (level === undefined) continue;
    groups.set(level, [...(groups.get(level) ?? []), r]);
  }
  return [...groups]
    .sort(([a], [b]) => a - b)
    .map(([level, list]) => ({ level, resources: list }));
}
