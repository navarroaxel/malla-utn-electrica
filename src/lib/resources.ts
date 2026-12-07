import type { Localized } from "@/data/schema";

/** A study microsite made for one subject. It is not part of the official plan data. */
export interface Resource {
  subjectId: string;
  title: string;
  description: Localized;
  url: string;
}

export const RESOURCES: readonly Resource[] = [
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
    subjectId: "estabilidad",
    title: "Sagitta",
    description: {
      es: "Plataforma de estudio de Estabilidad: simuladores 2D y 3D de pórticos, guías de estudio, exámenes de práctica y glosario.",
      en: "Study platform for Estabilidad: 2D and 3D frame simulators, study guides, practice exams and a glossary.",
    },
    url: "https://sagitta-nqm.vercel.app/",
  },
  {
    subjectId: "electrotecnia-1",
    title: "Resonara — Kirchhoff CC",
    description: {
      es: "Simulador interactivo de circuitos resistivos con KVL, KCL y análisis de mallas.",
      en: "Interactive simulator of resistive circuits with KVL, KCL and mesh analysis.",
    },
    url: "https://resonara-phi.vercel.app/",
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
