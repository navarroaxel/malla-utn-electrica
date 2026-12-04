export const es = {
  app: {
    name: "malla-utn-electrica",
    title: "Malla curricular · Ingeniería en Energía Eléctrica",
    description:
      "Mapa interactivo de correlatividades y perfil del graduado de la carrera de Ingeniería en Energía Eléctrica, UTN FRBA.",
  },
  toolbar: {
    search: "Buscar",
    searchTitle: "Buscar materia (/ o Ctrl+K)",
    view: "Vista",
    viewGraph: "Malla",
    viewList: "Lista",
    progress: "Mi progreso",
  },
  search: {
    title: "Buscar materia",
    placeholder: "Nombre o número de materia",
    results: (n: number) => (n === 1 ? "1 materia" : `${n} materias`),
    none: "No hay materias que coincidan.",
    close: "Cerrar búsqueda",
  },
  progress: {
    region: "Mi progreso",
    summaryRegion: "Resumen de mi progreso",
    summary: (passed: number, taken: number, available: number) =>
      `${passed} aprobadas · ${taken} cursadas · ${available} disponibles ahora`,
    levelTitle: "Marcar un nivel completo",
    levelSummary: (passed: number, taken: number, total: number) =>
      `${passed} aprobadas · ${taken} cursadas · ${total} materias`,
    levelMark: "Marcar todas las materias como",
    levelEarlier: "También los niveles anteriores",
    levelSelect: (level: string) => `Marcar el nivel ${level} completo`,
    levelClose: "Cerrar nivel",
    statusLabel: "Estado de esta materia",
    status: { none: "Sin cursar", taken: "Cursada", passed: "Aprobada" },
    state: {
      available: "Disponible",
      blocked: "Bloqueada",
      taken: "Cursada",
      passed: "Aprobada",
    },
    missing: "Te falta",
    missingItem: (name: string, requirement: "taken" | "passed") =>
      `${name} (${requirement === "passed" ? "aprobada" : "cursada"})`,
    missingTitle: (items: string[]) => `Te falta: ${items.join(", ")}`,
    code: "Tu código",
    copyCode: "Copiar código",
    copyLink: "Copiar enlace",
    copied: "¡Copiado!",
    importLabel: "Importar código",
    importApply: "Aplicar",
    importInvalid: "El código no es válido para esta malla.",
    clear: "Borrar progreso",
    clearConfirm: "¿Borrar todo tu progreso?",
    incoming: "Este enlace trae un progreso guardado.",
    incomingApply: "Reemplazar el mío",
    incomingIgnore: "Ignorar",
    legendPassed: "Fondo verde y etiqueta: aprobada",
    legendTaken: "Fondo ámbar y etiqueta: cursada",
    legendBlocked: "Borde discontinuo y atenuada: te faltan correlativas",
  },
  list: {
    label: "Materias por nivel",
    caption: (level: string) => `Nivel ${level}`,
    number: "Nº",
    subject: "Materia",
    taken: "Cursadas",
    passed: "Aprobadas",
    status: "Estado",
    lens: (code: string) => `Aporte a ${code}`,
    none: "—",
  },
  page: {
    back: "Volver a la malla",
    openPage: "Abrir la página de esta materia",
    subjectsNav: "Páginas de cada materia",
  },
  notFound: {
    title: "No encontramos esta página",
    text: "El enlace puede estar mal escrito o la materia ya no existe.",
    back: "Ir a la malla",
  },
  canvas: {
    ariaLabel: "Malla curricular: materias y correlatividades",
    hint: "Hacé clic o Enter en una materia para ver su detalle. Con el teclado: ← correlativa, → materia que habilita, ↑ ↓ misma columna, Esc para salir.",
    level: (roman: string) => `Nivel ${roman}`,
    showAll: "Mostrar todas las correlativas",
    legendTitle: "Referencias",
    legendPassed: "Línea continua: tenés que tenerla aprobada",
    legendTaken: "Línea punteada: tenés que tenerla cursada",
    legendIntegrative: "Forma redonda: materia integradora",
    electiveTag: "Electiva",
    legendElective: "Etiqueta «Electiva» y abajo del mapa: materia electiva",
    nodeAria: (
      name: string,
      level: number,
      taken: string[],
      passed: string[],
    ) => {
      const parts = [`${name}, nivel ${level}`];
      if (taken.length > 0)
        parts.push(`requiere cursadas: ${taken.join(", ")}`);
      if (passed.length > 0)
        parts.push(`requiere aprobadas: ${passed.join(", ")}`);
      if (taken.length + passed.length === 0) parts.push("sin correlativas");
      return parts.join(", ");
    },
  },
  profile: {
    title: "Qué aporta a tu perfil",
    draft: "Borrador",
    draftHint: "Contenido sin validar por la cátedra ni por el departamento.",
    reviewed: "Revisado",
    reviewedBy: (who: string) => `Revisado por ${who}`,
    noSummary: "Todavía no hay un resumen para esta materia.",
    competencies: "Competencias",
    noCompetencies: "Todavía no hay competencias asignadas a esta materia.",
    activities: "Alcances del título",
    scopeLegend: "AR: actividad reservada · AL: otro alcance del título",
    noActivities:
      "Todavía no hay alcances del título vinculados a esta materia.",
    showInMap: "Ver en la malla",
    levels: {
      contributes: "Aporta",
      introduces: "Introduce",
      develops: "Desarrolla",
      consolidates: "Consolida",
    },
  },
  lens: {
    label: "Competencia",
    none: "Sin lente",
    legend: "Lente de competencia",
    empty:
      "Todavía no hay materias asignadas a esta competencia (contenido en borrador).",
    groups: {
      technological: "Genéricas · tecnológicas",
      "social-political-attitudinal":
        "Genéricas · sociales, políticas y actitudinales",
      specific: "Específicas",
    },
  },
  schedule: {
    title: "Horarios",
    reference: (year: number, plan: string, target: number) =>
      `Referencia: horarios del ciclo ${year} (${plan}). Todavía no están confirmados para ${target}.`,
    confirmed: (year: number) => `Horarios confirmados para ${year}.`,
    venue: (name: string) => `Sede: ${name}`,
    division: "Comisión",
    time: (from: string, to: string) => `${from} a ${to}`,
    timesNote:
      "Las horas salen de la tabla de horas cátedra de la UTN, válida para todas las carreras.",
    modules: (modules: string) => `módulos ${modules}`,
    moduleNote:
      "Los módulos son las franjas de la grilla del departamento (0 a 6). Si la hoja no permite saber el turno de un día, se muestran solo los módulos.",
    none: "Todavía no hay horarios cargados para esta materia.",
    shifts: { morning: "Mañana", afternoon: "Tarde", evening: "Noche" },
    modality: { annual: "Anual", semester: "Cuatrimestral" },
    days: {
      monday: "Lunes",
      tuesday: "Martes",
      wednesday: "Miércoles",
      thursday: "Jueves",
      friday: "Viernes",
      saturday: "Sábado",
    },
  },
  agenda: {
    title: "Agenda de cursada",
    link: "Agenda",
    back: "Volver a la malla",
    intro:
      "Elegí una comisión por materia y mirá cómo queda tu semana. Los choques de horario se marcan solos.",
    showPassed: "Mostrar también las aprobadas",
    hiddenPassed: (n: number) =>
      n === 1 ? "1 aprobada oculta" : `${n} aprobadas ocultas`,
    blockedNote: "Te faltan correlativas, pero podés elegirla igual.",
    subjects: "Materias",
    grid: "Grilla semanal de la agenda",
    day: "Día",
    module: (n: number) => `Módulo ${n}`,
    pick: (name: string, division: string) =>
      `Elegir la comisión ${division} de ${name}`,
    divisionLabel: (division: string) => `Comisión ${division}`,
    chosen: "Elegida",
    remove: "Sacar",
    clear: "Vaciar agenda",
    summary: (n: number) =>
      n === 0
        ? "Todavía no elegiste ninguna materia."
        : n === 1
          ? "1 materia en tu agenda"
          : `${n} materias en tu agenda`,
    conflictCell: (names: string) => `Choque de horario: ${names}`,
    conflictsTitle: "Hay choques de horario",
    conflictsText: (names: string) => `Se superponen: ${names}.`,
    overlaps: (names: string) => `Se superpone con ${names}`,
    noOverlap: "Sin choques",
    unplacedTitle: "Días que no se pueden ubicar en la grilla",
    unplacedText: (name: string, days: string) =>
      `${name}: ${days}. La hoja de horarios no indica el turno de cada día.`,
    persisted: "Tu agenda queda guardada en este navegador.",
    empty: "Todavía no hay horarios cargados.",
  },
  week: {
    title: "Horarios por nivel",
    link: "Horarios por nivel",
    back: "Volver a la malla",
    intro:
      "Cada columna es un día, con las materias del nivel más bajo arriba y las del más alto abajo, separadas por líneas. Tocá una materia para prenderla: aparece en todos los días que se cursa y se marcan los choques. En 1.º y 2.º año hay varias comisiones por materia: al prender una se apaga la otra.",
    grid: "Materias por día de la semana",
    levels: "Mostrar",
    empty: "Sin materias",
    dayCount: (n: number) => (n === 1 ? "1 prendida" : `${n} prendidas`),
    level: (n: number) => `${n}.º nivel`,
    electives: "Electivas",
    on: "Prender las visibles",
    clear: "Apagar todo",
    summary: (n: number) =>
      n === 0
        ? "No prendiste ninguna materia."
        : n === 1
          ? "1 materia prendida"
          : `${n} materias prendidas`,
    noTimetable: "Sin horario cargado",
    toggle: (name: string) => `Mostrar ${name} en la semana`,
    details: (name: string) => `Ver el detalle de ${name}`,
    conflictCell: (names: string) => `Choque de horario: ${names}`,
    conflictsTitle: "Hay choques de horario",
    conflictsText: (names: string) => `Se superponen: ${names}.`,
    unplacedTitle: "Días que no se pueden ubicar en la grilla",
    unplacedText: (name: string, days: string) =>
      `${name}: ${days}. La hoja de horarios no dice el turno de cada día.`,
    synced: "sincronizadas con tu agenda de cursada",
    toAgenda: "Armar mi agenda",
  },
  years: {
    title: "Plan por años",
    link: "Plan por años",
    back: "Volver a la malla",
    intro:
      "Repartí las materias que te faltan en los próximos 4 años. Cada fila es un año y cada columna un día. Tocá una materia y elegí el año: la etiqueta verde indica desde qué año ya podés cursarla.",
    unassigned: "Sin asignar",
    doneRow: "Ya cursadas o aprobadas",
    poolCount: (n: number) => (n === 1 ? "1 materia" : `${n} materias`),
    hours: (h: number) => `${h} h cát. por semana`,
    reliefBadge: "≤ 30 h: sin control de correlativas",
    reliefTitle:
      "Te quedan 30 horas cátedra o menos para terminar la carrera: según el Reglamento de Estudio (Ord. 908) podés inscribirte a cursar sin control de correlativas. Para rendir el final se exigen igual.",
    clashesRow: "Hay choques de horario este año",
    select: (name: string) => `Elegir ${name} para moverla de año`,
    selected: (name: string) => `Elegiste ${name}`,
    moveTo: "Moverla a",
    divisionLabel: "Comisión",
    moveMenu: (name: string) => `Mover ${name} a otro año`,
    done: "Listo",
    pickHint: "Tocá una materia para elegirle el año.",
    chipFrom: (year: number) => `Se puede cursar desde ${year}`,
    chipRelief: (year: number) =>
      `Desde ${year}, sin control de correlativas (regla de 30 h)`,
    chipWaiting: (names: string) =>
      `Depende de ${names}, que todavía no tiene año`,
    placeOk: "Está bien acá",
    placeEarly: (names: string) => `Todavía te falta: ${names}`,
    placeRelief: (names: string) =>
      `Te falta ${names}, pero la regla de 30 h deja cursarla; el final lo exige`,
    placeClash: "Choca con otra materia de ese año",
    legendPrereq: "Borde azul: correlativa de la elegida",
    legendUnlocks: "Borde punteado: se desbloquea con la elegida",
    finish: (year: number) => `Terminás de cursar en ${year}`,
    finishLate: (year: number) =>
      `Terminás de cursar en ${year}, fuera de los 4 años`,
    finishOpen: "Todavía hay materias sin año",
    electives: (hours: number, needed: number) =>
      `Electivas: ${hours} h reloj estimadas de ${needed}`,
    electivesNote:
      "Estimación por módulos del horario, sin verificar con la facultad.",
    toAgenda: "Armar mi agenda",
    toTimetable: "Horarios por nivel",
  },
  panel: {
    title: "Detalle de la materia",
    close: "Cerrar detalle",
    empty: "Elegí una materia para ver su detalle.",
    number: "Materia Nº",
    level: "Nivel",
    term: "Cursado",
    hours: "Horas cátedra semanales",
    totalHours: "Carga horaria total",
    clockHours: (h: number) => `${h} h reloj`,
    objectives: "Objetivos",
    contents: "Contenidos mínimos",
    syllabusNote: "Texto oficial del programa sintético (Ord. C.S. 1873).",
    block: "Bloque",
    noData: "Sin dato",
    integrative: "Materia integradora",
    prerequisites: "Correlativas",
    taken: "Tenés que tenerlas cursadas",
    passed: "Tenés que tenerlas aprobadas",
    none: "Ninguna",
    unlocks: "Materias que habilita",
    unlocksNone: "No habilita otras materias",
    unlocksTaken: "con cursada",
    unlocksPassed: "con aprobada",
    specialRule: "Condición especial",
    terms: {
      annual: "Anual",
      semester: "Cuatrimestral",
      annualOrSemester: "Anual o cuatrimestral",
      first: "Primer cuatrimestre",
      second: "Segundo cuatrimestre",
      either: "Cualquier cuatrimestre",
    },
    blocks: {
      "basic-sciences": "Ciencias básicas",
      "basic-technologies": "Tecnologías básicas",
      "applied-technologies": "Tecnologías aplicadas",
      complementary: "Complementarias",
    },
  },
  language: {
    label: "Idioma",
    switchTo: "Cambiar a inglés",
    es: "Español",
    en: "English",
  },
};

export type Dictionary = typeof es;
