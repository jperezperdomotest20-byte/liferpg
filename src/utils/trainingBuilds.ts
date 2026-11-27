import { QUEST_RANKS, type QuestRank } from "./questBalance";

export type BuildId = "guerrero" | "runner" | "asesino" | "monje" | "paladin";

export type EquipmentMode = "con_equipo" | "cero_equipo";

export interface TrainingExercise {
  id: string;
  exercise_id?: string;
  name: string;
  prescription: string;
  restSeconds: number;
  note?: string;
}

export interface TrainingRoutine {
  id: string;
  build_id: BuildId;
  subclass_id?: string;
  required_trial_id?: string;
  equipment_mode?: EquipmentMode;
  title: string;
  focus: string;
  estimatedMinutes: number;
  rank: QuestRank;
  progressionRule?: string;
  source?: string;
  exercises: TrainingExercise[];
  isCustom?: boolean;
  user_id?: string;
  created_at?: string;
}

export interface BuildStatProfile {
  fuerza: number;
  resistencia: number;
  agilidad: number;
  movilidad: number;
}

export interface CharacterBuildSpec {
  id: BuildId;
  name: string;
  archetype: string;
  tagline: string;
  description: string;
  accentText: string;
  accentBorder: string;
  accentBg: string;
  recommendedDays: number[];
  stats: BuildStatProfile;
  defaultRoutines: TrainingRoutine[];
}

export const BUILD_IDS: BuildId[] = [
  "guerrero",
  "runner",
  "asesino",
  "monje",
  "paladin",
];

export const CHARACTER_BUILDS: Record<BuildId, CharacterBuildSpec> = {
  guerrero: {
    id: "guerrero",
    name: "Guerrero",
    archetype: "Fuerza Bruta e Hipertrofia",
    tagline: "Empuje, tracción y sobrecarga progresiva.",
    description:
      "Especializada en fuerza máxima y desarrollo muscular. Ideal si buscás levantar más peso, ganar masa muscular y construir una base sólida en tren superior e inferior.",
    accentText: "text-error",
    accentBorder: "border-error/60",
    accentBg: "bg-error-container/35",
    recommendedDays: [1, 3, 5],
    stats: {
      fuerza: 95,
      resistencia: 45,
      agilidad: 40,
      movilidad: 55,
    },
    defaultRoutines: [
      {
        id: "guerrero-empuje",
        build_id: "guerrero",
        equipment_mode: "con_equipo",
        title: "Asalto de Empuje",
        focus: "Pecho · Hombros · Tríceps",
        estimatedMinutes: 40,
        rank: "C",
        progressionRule: "Aumento semanal de 2–5% al completar el rango superior con RIR 2.",
        source: "Estudio UDCA / Fundamentos Integrados",
        exercises: [
          {
            id: "g-e-1",
            exercise_id: "press_banca",
            name: "Press de banca o flexiones lastradas",
            prescription: "4 series × 8-10 reps",
            restSeconds: 90,
            note: "Bajada controlada de 2 segundos",
          },
          {
            id: "g-e-2",
            exercise_id: "press_militar",
            name: "Press militar con mancuernas o barra",
            prescription: "3 series × 8-10 reps",
            restSeconds: 90,
            note: "Abdomen firme sin arquear la espalda",
          },
          {
            id: "g-e-3",
            exercise_id: "fondos",
            name: "Fondos en paralelas o entre bancos",
            prescription: "3 series × 10-12 reps",
            restSeconds: 75,
          },
          {
            id: "g-e-4",
            exercise_id: "plancha_frontal",
            name: "Plancha frontal con peso o tensión máxima",
            prescription: "3 series × 45 seg",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "guerrero-traccion",
        build_id: "guerrero",
        equipment_mode: "con_equipo",
        title: "Forja de Hierro y Pierna",
        focus: "Espalda · Cuádriceps · Isquios",
        estimatedMinutes: 50,
        rank: "B",
        progressionRule: "Subir +2.5 kg en compuestos cuando RPE promedio ≤ 7.",
        source: "Fundamentos Integrados",
        exercises: [
          {
            id: "g-t-1",
            exercise_id: "sentadilla_trasera",
            name: "Sentadilla profunda o búlgara",
            prescription: "4 series × 8-10 reps",
            restSeconds: 120,
            note: "Rango completo cuidando rodillas",
          },
          {
            id: "g-t-2",
            exercise_id: "dominadas",
            name: "Dominadas o remo con barra/mancuerna",
            prescription: "4 series × 6-10 reps",
            restSeconds: 90,
          },
          {
            id: "g-t-3",
            exercise_id: "peso_muerto",
            name: "Peso muerto rumano o puente femoral a 1 pierna",
            prescription: "3 series × 10 reps",
            restSeconds: 90,
          },
          {
            id: "g-t-4",
            exercise_id: "paseo_granjero",
            name: "Paseo del granjero / agarre pesado",
            prescription: "3 series × 40 seg",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "guerrero-base-con-equipo",
        build_id: "guerrero",
        equipment_mode: "con_equipo",
        title: "Guerrero Base · Fuerza Combinada",
        focus: "Fuerza básica articular y acondicionamiento con pesos libres",
        estimatedMinutes: 40,
        rank: "C",
        progressionRule: "Sobrecarga progresiva: aumento semanal de carga del 2–5% al mantener Borg ≤ 7 / RIR 2.",
        source: "Estudio UDCA / Tornyn Serious Fitness; Fundamentos Integrados",
        exercises: [
          {
            id: "gb-ce-1",
            exercise_id: "press_pecho_plano_barra",
            name: "Press de Pecho Plano con Barra",
            prescription: "3 series × 10 reps (70% 1RM)",
            restSeconds: 90,
            note: "Tempo 2010 (2s excéntrico, 1s concéntrico) tocando esternón",
          },
          {
            id: "gb-ce-2",
            exercise_id: "jalon_al_pecho_maquina",
            name: "Jalón al Pecho Agarre Pronado",
            prescription: "3 series × 10 reps",
            restSeconds: 90,
            note: "Retracción escapular completa y control excéntrico de 2s",
          },
          {
            id: "gb-ce-3",
            exercise_id: "sentadilla_libre_barra",
            name: "Sentadilla Libre con Barra",
            prescription: "3 series × 10 reps (70% 1RM)",
            restSeconds: 90,
            note: "Flexión de rodilla >90° con tempo excéntrico de 2s",
          },
          {
            id: "gb-ce-4",
            exercise_id: "plancha_abdominal_isometrica",
            name: "Plancha Abdominal Isométrica",
            prescription: "3 series × 45s",
            restSeconds: 60,
            note: "Co-activación del core manteniendo alineación neutra",
          },
        ],
      },
      {
        id: "guerrero-base-cero-equipo",
        build_id: "guerrero",
        equipment_mode: "cero_equipo",
        title: "Guerrero Base · Suelo y Pared",
        focus: "Fuerza y resistencia muscular usando únicamente cuerpo, suelo y pared",
        estimatedMinutes: 40,
        rank: "C",
        progressionRule: "Sobrecarga progresiva: incrementar 1 rep por serie o avanzar a variante con menor ventaja mecánica.",
        source: "Fundamentos Integrados; NerdFitness Bodyweight Routine",
        exercises: [
          {
            id: "gb-0e-1",
            exercise_id: "flexiones_suelo",
            name: "Flexiones de Pecho en Suelo",
            prescription: "3 series × 12-15 reps",
            restSeconds: 90,
            note: "Dos tercios del peso corporal como carga; mantener torso rígido",
          },
          {
            id: "gb-0e-2",
            exercise_id: "traccion_deslizamiento_suelo",
            name: "Tracción por Deslizamiento en Suelo (Floor Pull)",
            prescription: "3 series × 10-12 reps",
            restSeconds: 90,
            note: "En decúbito prono sobre suelo liso, traccionar el cuerpo con extensión/aducción de hombro",
          },
          {
            id: "gb-0e-3",
            exercise_id: "sentadilla_libre_peso_corporal",
            name: "Sentadilla Peso Corporal",
            prescription: "3 series × 20 reps",
            restSeconds: 60,
            note: "Descenso profundo y tempo excéntrico controlado",
          },
          {
            id: "gb-0e-4",
            exercise_id: "plancha_abdominal_suelo",
            name: "Plancha Abdominal en Suelo",
            prescription: "3 series × 30s",
            restSeconds: 60,
            note: "Mantenimiento isométrico de tensión de core",
          },
        ],
      },
    ],
  },
  runner: {
    id: "runner",
    name: "Runner",
    archetype: "Resistencia Cardiovascular",
    tagline: "Fondo aeróbico, cadencia y velocidad sostenida.",
    description:
      "Diseñada para expandir tu capacidad pulmonar, sostener ritmos altos sin fatigarte y blindar tobillos, gemelos y rodillas frente al impacto continuo.",
    accentText: "text-secondary",
    accentBorder: "border-secondary/60",
    accentBg: "bg-secondary/15",
    recommendedDays: [2, 4, 6],
    stats: {
      fuerza: 45,
      resistencia: 95,
      agilidad: 75,
      movilidad: 70,
    },
    defaultRoutines: [
      {
        id: "runner-zona2",
        build_id: "runner",
        equipment_mode: "cero_equipo",
        title: "Travesía de Fondo (Zona 2)",
        focus: "Base Aeróbica · Tendones",
        estimatedMinutes: 40,
        rank: "D",
        progressionRule: "Aumentar +10% volumen aeróbico semanal manteniendo respiración fluida.",
        source: "Physical Activity Guidelines ACSM",
        exercises: [
          {
            id: "r-z-1",
            exercise_id: "activacion_tobillo",
            name: "Activación de tobillo, cadera y skipping suave",
            prescription: "5 min continuos",
            restSeconds: 30,
          },
          {
            id: "r-z-2",
            exercise_id: "trote_zona2",
            name: "Trote continuo a ritmo conversacional",
            prescription: "30 min en Zona 2",
            restSeconds: 60,
            note: "Respiración nasal o fluida sin jadear",
          },
          {
            id: "r-z-3",
            exercise_id: "gemelos_excentrico",
            name: "Elevaciones excéntricas de gemelos en escalón",
            prescription: "3 series × 15 reps",
            restSeconds: 45,
          },
          {
            id: "r-z-4",
            exercise_id: "estiramiento_runner",
            name: "Estiramiento de psoas, isquios y sóleo",
            prescription: "5 min finales",
            restSeconds: 30,
          },
        ],
      },
      {
        id: "runner-intervalos",
        build_id: "runner",
        equipment_mode: "cero_equipo",
        title: "Asalto de Intervalos VO2",
        focus: "Velocidad · Umbral · Core",
        estimatedMinutes: 35,
        rank: "C",
        progressionRule: "Reducir pausas o sostener cadencia uniforme en las 6 pasadas.",
        source: "Fundamentos Integrados",
        exercises: [
          {
            id: "r-i-1",
            exercise_id: "activacion_tobillo",
            name: "Trote de calentamiento + progresiones",
            prescription: "8 min suaves",
            restSeconds: 45,
          },
          {
            id: "r-i-2",
            exercise_id: "intervalos_vo2",
            name: "Pasadas rápidas 2 min / trote suave 90 seg",
            prescription: "6 rondas completas",
            restSeconds: 90,
            note: "Mantener técnica de braceo alta",
          },
          {
            id: "r-i-3",
            exercise_id: "plancha_lateral",
            name: "Plancha lateral anti-rotación",
            prescription: "3 series × 30 seg por lado",
            restSeconds: 45,
          },
        ],
      },
      {
        id: "runner-base-con-equipo",
        build_id: "runner",
        equipment_mode: "con_equipo",
        title: "Runner Base · Aeróbico en Cinta/Bici",
        focus: "Adaptación cardiorrespiratoria progresiva y refuerzo de sóleo",
        estimatedMinutes: 30,
        rank: "D",
        progressionRule: "Aumento de 2–3 minutos de tiempo continuo semanales en Zona 2.",
        source: "Physical Activity Guidelines ACSM; Fundamentos Integrados",
        exercises: [
          {
            id: "rb-ce-1",
            exercise_id: "carrera_continua_cinta",
            name: "Carrera Continua Suave o Bici Estacionaria",
            prescription: "25 min en Zona 2 (60-70% FCmáx)",
            restSeconds: 30,
            note: "Ritmo conversacional por debajo del primer umbral ventilatorio VT1",
          },
          {
            id: "rb-ce-2",
            exercise_id: "elevacion_talon_maquina",
            name: "Elevación de Talón para Sóleo en Máquina",
            prescription: "3 series × 15 reps",
            restSeconds: 60,
            note: "Refuerzo del complejo gastroc-sóleo para impacto",
          },
        ],
      },
      {
        id: "runner-base-cero-equipo",
        build_id: "runner",
        equipment_mode: "cero_equipo",
        title: "Runner Base · Suelo y Pared",
        focus: "Acondicionamiento aeróbico continuo y fuerza del tríceps sural contra pared",
        estimatedMinutes: 30,
        rank: "D",
        progressionRule: "Mantener la frecuencia cardíaca continua en Zona 2 durante 25–30 minutos.",
        source: "Physical Activity Guidelines ACSM; Fundamentos Integrados",
        exercises: [
          {
            id: "rb-0e-1",
            exercise_id: "carrera_continua_al_aire_libre",
            name: "Trote Continuo al Aire Libre",
            prescription: "25 min continuos (Zona 2)",
            restSeconds: 30,
            note: "Respiración nasal exclusiva controlando el ritmo aeróbico",
          },
          {
            id: "rb-0e-2",
            exercise_id: "isometria_triceps_sural_pared",
            name: "Isometría Tríceps Sural Unilateral en Pared",
            prescription: "3 series × 35s por pierna",
            restSeconds: 45,
            note: "Elevación de talón con rodilla flexionada apoyando manos en pared",
          },
        ],
      },
    ],
  },
  asesino: {
    id: "asesino",
    name: "Asesino",
    archetype: "Calistenia, Agilidad y Core",
    tagline: "Fuerza relativa, control corporal y explosividad.",
    description:
      "Enfocada en dominar tu propio peso corporal sin depender de máquinas. Desarrolla core de acero, potencia reactiva y control limpio en barra y suelo.",
    accentText: "text-tertiary",
    accentBorder: "border-tertiary/60",
    accentBg: "bg-tertiary-container/20",
    recommendedDays: [1, 3, 5],
    stats: {
      fuerza: 70,
      resistencia: 65,
      agilidad: 95,
      movilidad: 80,
    },
    defaultRoutines: [
      {
        id: "asesino-sombra",
        build_id: "asesino",
        equipment_mode: "cero_equipo",
        title: "Senda de Sombra",
        focus: "Explosividad · Core · Piernas",
        estimatedMinutes: 35,
        rank: "C",
        progressionRule: "Agregar +1 rep explosiva o +5s de hollow hold por semana.",
        source: "Fundamentos Integrados",
        exercises: [
          {
            id: "a-s-1",
            exercise_id: "flexiones_explosivas",
            name: "Flexiones explosivas o con despegue",
            prescription: "4 series × 6-8 reps",
            restSeconds: 75,
          },
          {
            id: "a-s-2",
            exercise_id: "zancadas_salto",
            name: "Zancadas alternas con salto controlado",
            prescription: "3 series × 12 reps",
            restSeconds: 75,
          },
          {
            id: "a-s-3",
            exercise_id: "elevacion_piernas",
            name: "Elevaciones de piernas colgado o en suelo",
            prescription: "4 series × 10-12 reps",
            restSeconds: 60,
          },
          {
            id: "a-s-4",
            exercise_id: "hollow_body",
            name: "Hollow body hold (lumbar pegada)",
            prescription: "3 series × 40 seg",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "asesino-escalada",
        build_id: "asesino",
        equipment_mode: "con_equipo",
        title: "Escalada Ágil",
        focus: "Control Dorsal · Hombros · Equilibrio",
        estimatedMinutes: 45,
        rank: "B",
        progressionRule: "Aumentar repeticiones estrictas en barra hasta dominar 4×8 limpias.",
        source: "Fundamentos Integrados",
        exercises: [
          {
            id: "a-e-1",
            exercise_id: "dominadas_estrictas",
            name: "Dominadas estrictas o australianas",
            prescription: "4 series × 8 reps",
            restSeconds: 90,
          },
          {
            id: "a-e-2",
            exercise_id: "flexiones_pica",
            name: "Flexiones en pica (pike push-ups)",
            prescription: "3 series × 8-10 reps",
            restSeconds: 75,
          },
          {
            id: "a-e-3",
            exercise_id: "pistol_squat",
            name: "Sentadilla pistol asistida o cajón",
            prescription: "3 series × 6 por pierna",
            restSeconds: 75,
          },
          {
            id: "a-e-4",
            exercise_id: "dead_hang",
            name: "Cuelgue pasivo/activo en barra (dead hang)",
            prescription: "3 series × 40 seg",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "asesino-base-con-equipo",
        build_id: "asesino",
        equipment_mode: "con_equipo",
        title: "Asesino Base · Agilidad Funcional",
        focus: "Fuerza funcional, equilibrio muscular y coordinación multiarticular",
        estimatedMinutes: 40,
        rank: "C",
        progressionRule: "Disminución de tiempos de descanso o mayor fluidez técnica en el circuito.",
        source: "NerdFitness Bodyweight Workout",
        exercises: [
          {
            id: "ab-ce-1",
            exercise_id: "circuito_zancadas_mancuernas",
            name: "Zancadas Caminando con Mancuernas",
            prescription: "3 series × 10 reps por pierna",
            restSeconds: 60,
            note: "Estabilidad unipodal y control dinámico de cadera",
          },
          {
            id: "ab-ce-2",
            exercise_id: "flexiones_elevadas_banco",
            name: "Flexiones Elevadas en Banco",
            prescription: "3 series × 12 reps",
            restSeconds: 60,
            note: "Preparación articular y control de escápulas",
          },
          {
            id: "ab-ce-3",
            exercise_id: "jumping_jacks_cardio",
            name: "Jumping Jacks de Alta Cadencia",
            prescription: "3 series × 45s",
            restSeconds: 30,
            note: "Elevación de frecuencia cardíaca e impacto ligero",
          },
        ],
      },
      {
        id: "asesino-base-cero-equipo",
        build_id: "asesino",
        equipment_mode: "cero_equipo",
        title: "Asesino Base · Suelo y Pared",
        focus: "Circuito calisténico continuo sin equipamiento",
        estimatedMinutes: 40,
        rank: "C",
        progressionRule: "Completar las 3 vueltas del circuito con técnica pulcra sin pausas intermedias.",
        source: "NerdFitness Bodyweight Workout; Fundamentos Integrados",
        exercises: [
          {
            id: "ab-0e-1",
            exercise_id: "zancadas_frontales_suelo",
            name: "Zancadas Frontales y Reversas en Suelo",
            prescription: "3 series × 10 reps por pierna",
            restSeconds: 45,
            note: "Alternar piernas manteniendo torso erguido",
          },
          {
            id: "ab-0e-2",
            exercise_id: "flexiones_pared_suelo",
            name: "Flexiones Inclinadas en Pared / Suelo",
            prescription: "3 series × 12-15 reps",
            restSeconds: 45,
            note: "Ajuste de inclinación según nivel de fuerza",
          },
          {
            id: "ab-0e-3",
            exercise_id: "mountain_climbers_suelo",
            name: "Mountain Climbers en Suelo",
            prescription: "3 series × 30s",
            restSeconds: 30,
            note: "Cadencia rápida manteniendo estabilidad lumbar",
          },
        ],
      },
    ],
  },
  monje: {
    id: "monje",
    name: "Monje",
    archetype: "Movilidad, Postura y Recuperación",
    tagline: "Rango articular, equilibrio y control respiratorio.",
    description:
      "Ideal para días de descarga, trabajo postural después de muchas horas sentado o construir articulaciones resistentes que multipliquen tu longevidad física.",
    accentText: "text-primary",
    accentBorder: "border-primary/60",
    accentBg: "bg-primary/15",
    recommendedDays: [0, 3, 6],
    stats: {
      fuerza: 35,
      resistencia: 55,
      agilidad: 65,
      movilidad: 98,
    },
    defaultRoutines: [
      {
        id: "monje-flujo",
        build_id: "monje",
        equipment_mode: "cero_equipo",
        title: "Templo del Flujo",
        focus: "Columna · Cadera · Respiración",
        estimatedMinutes: 20,
        rank: "E",
        progressionRule: "Sostener respiración nasal fluida y ganar profundidad sin dolor.",
        source: "Fundamentos Integrados",
        exercises: [
          {
            id: "m-f-1",
            exercise_id: "cat_cow",
            name: "Cat-Cow y rotaciones torácicas en cuadrupedia",
            prescription: "3 min fluidos",
            restSeconds: 30,
          },
          {
            id: "m-f-2",
            exercise_id: "sentadilla_profunda_hold",
            name: "Sentadilla profunda sostenida (malasana)",
            prescription: "3 series × 45 seg",
            restSeconds: 45,
          },
          {
            id: "m-f-3",
            exercise_id: "worlds_greatest_stretch",
            name: "Estiramiento integral (World's Greatest Stretch)",
            prescription: "2 series × 6 por lado",
            restSeconds: 30,
          },
          {
            id: "m-f-4",
            exercise_id: "respiracion_478",
            name: "Respiración diafragmática 4-7-8",
            prescription: "4 min sentado",
            restSeconds: 30,
          },
        ],
      },
      {
        id: "monje-equilibrio",
        build_id: "monje",
        equipment_mode: "con_equipo",
        title: "Equilibrio de Acero",
        focus: "Estabilidad · Glúteo Medio · Hombros",
        estimatedMinutes: 30,
        rank: "D",
        progressionRule: "Aumentar +5s de estabilidad unipodal sin compensación lumbar.",
        source: "Fundamentos Integrados",
        exercises: [
          {
            id: "m-e-1",
            exercise_id: "equilibrio_unipodal",
            name: "Equilibrio unipodal / avión controlado",
            prescription: "3 series × 40 seg por lado",
            restSeconds: 45,
          },
          {
            id: "m-e-2",
            exercise_id: "puente_gluteo",
            name: "Puente de glúteo con pausa arriba (3s)",
            prescription: "3 series × 12 reps",
            restSeconds: 45,
          },
          {
            id: "m-e-3",
            exercise_id: "rotacion_hombro",
            name: "Rotaciones externas de hombro con banda o toalla",
            prescription: "3 series × 15 reps",
            restSeconds: 45,
          },
          {
            id: "m-e-4",
            exercise_id: "descompresion_lumbar",
            name: "Descompresión lumbar y estiramiento de cuello",
            prescription: "4 min finales",
            restSeconds: 30,
          },
        ],
      },
      {
        id: "monje-base-con-equipo",
        build_id: "monje",
        equipment_mode: "con_equipo",
        title: "Monje Base · Reacondicionamiento Suave",
        focus: "Activación parasimpática básica y reacondicionamiento físico suave",
        estimatedMinutes: 20,
        rank: "E",
        progressionRule: "Aumentar progresivamente la duración del estado de calma post-sesión.",
        source: "Physiological Sigh / Harvard Health",
        exercises: [
          {
            id: "mb-ce-1",
            exercise_id: "caminata_suave_calentamiento",
            name: "Caminata Suave de Activación",
            prescription: "10 min a paso cómodo",
            restSeconds: 30,
            note: "Aumento leve de temperatura corporal",
          },
          {
            id: "mb-ce-2",
            exercise_id: "suspiro_fisiologico_guiado",
            name: "Suspiro Fisiológico (Physiological Sigh)",
            prescription: "3 ciclos × 1 min (2 inh nasales + exh larga 6-8s)",
            restSeconds: 30,
            note: "Reapertura alveolar y freno vagal ultra-rápido sobre el pulso",
          },
        ],
      },
      {
        id: "monje-base-cero-equipo",
        build_id: "monje",
        equipment_mode: "cero_equipo",
        title: "Monje Base · Respiración y Movilidad en Suelo",
        focus: "Restauración autonómica y movilidad pasiva en suelo",
        estimatedMinutes: 20,
        rank: "E",
        progressionRule: "Mantener la atención respiratoria continua durante toda la sesión.",
        source: "Physiological Sigh / Harvard Health",
        exercises: [
          {
            id: "mb-0e-1",
            exercise_id: "estiramiento_isquiotibiales_suelo",
            name: "Estiramiento Pasivo de Isquiotibiales en Suelo",
            prescription: "2 series × 30s por pierna",
            restSeconds: 20,
            note: "Deslizar manos sin rebotar sintiendo tensión sin dolor",
          },
          {
            id: "mb-0e-2",
            exercise_id: "suspiro_fisiologico_suelo",
            name: "Suspiro Fisiológico Acostado en Suelo",
            prescription: "3 ciclos (doble inhalación nasal + exhalación oral 7s)",
            restSeconds: 30,
            note: "Descarga de adrenalina y reducción rápida del tono simpático",
          },
        ],
      },
    ],
  },
  paladin: {
    id: "paladin",
    name: "Paladín",
    archetype: "Acondicionamiento Híbrido",
    tagline: "Fuerza funcional combinada con resistencia metabólica.",
    description:
      "La clase todoterreno: combina potencia muscular con pulsaciones altas mediante circuitos estructurados para rendir bien tanto cargando peso como corriendo.",
    accentText: "text-primary",
    accentBorder: "border-primary/80",
    accentBg: "bg-primary/20",
    recommendedDays: [1, 2, 4, 5],
    stats: {
      fuerza: 80,
      resistencia: 80,
      agilidad: 70,
      movilidad: 65,
    },
    defaultRoutines: [
      {
        id: "paladin-bastion",
        build_id: "paladin",
        equipment_mode: "con_equipo",
        title: "Prueba del Bastión",
        focus: "Circuito Metabólico Full-Body",
        estimatedMinutes: 40,
        rank: "B",
        progressionRule: "Aumentar carga de kettlebell o reducir pausas entre rondas.",
        source: "Fundamentos Integrados",
        exercises: [
          {
            id: "p-b-1",
            exercise_id: "kettlebell_swings",
            name: "Kettlebell swings o saltos horizontales",
            prescription: "4 rondas × 15 reps",
            restSeconds: 60,
          },
          {
            id: "p-b-2",
            exercise_id: "flexiones_estrictas",
            name: "Flexiones estrictas con toque de pecho",
            prescription: "4 rondas × 12 reps",
            restSeconds: 60,
          },
          {
            id: "p-b-3",
            exercise_id: "sentadilla_goblet",
            name: "Sentadilla goblet o con ritmo 3-1-1",
            prescription: "4 rondas × 15 reps",
            restSeconds: 60,
          },
          {
            id: "p-b-4",
            exercise_id: "burpees",
            name: "Burpees limpios sin perder postura",
            prescription: "4 rondas × 10 reps",
            restSeconds: 90,
          },
        ],
      },
      {
        id: "paladin-marcha",
        build_id: "paladin",
        equipment_mode: "con_equipo",
        title: "Marcha con Escudo",
        focus: "Resistencia Muscular · Core",
        estimatedMinutes: 35,
        rank: "C",
        progressionRule: "Mantener densidad constante aumentando pasos/reps por bloque.",
        source: "Fundamentos Integrados",
        exercises: [
          {
            id: "p-m-1",
            exercise_id: "zancadas_caminando",
            name: "Zancadas caminando o en el sitio",
            prescription: "3 series × 20 pasos",
            restSeconds: 60,
          },
          {
            id: "p-m-2",
            exercise_id: "remo_alterno",
            name: "Remo alterno o tirón sostenido",
            prescription: "3 series × 12 por brazo",
            restSeconds: 60,
          },
          {
            id: "p-m-3",
            exercise_id: "bear_crawl",
            name: "Desplazamiento oso (bear crawl lento)",
            prescription: "3 series × 30 seg",
            restSeconds: 60,
          },
          {
            id: "p-m-4",
            exercise_id: "mountain_climbers",
            name: "Mountain climbers controlados",
            prescription: "3 series × 40 seg",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "paladin-base-con-equipo",
        build_id: "paladin",
        equipment_mode: "con_equipo",
        title: "Paladín Base · Fuerza y Estabilidad",
        focus: "Acondicionamiento físico general combinando empujes, tracciones y estabilidad",
        estimatedMinutes: 40,
        rank: "C",
        progressionRule: "Sobrecarga lineal o incremento de series totales de 3 a 4 por grupo.",
        source: "Fundamentos Integrados; Estudio UDCA",
        exercises: [
          {
            id: "pb-ce-1",
            exercise_id: "sentadilla_libre_paladin",
            name: "Sentadilla Libre con Barra",
            prescription: "3 series × 10 reps",
            restSeconds: 90,
            note: "Activación en cadena de cuádriceps, glúteos y estabilizadores",
          },
          {
            id: "pb-ce-2",
            exercise_id: "press_pecho_plano_mancuernas",
            name: "Press Pecho Plano con Mancuernas",
            prescription: "3 series × 10 reps",
            restSeconds: 90,
            note: "Trabajo de estabilizadores escapulares",
          },
          {
            id: "pb-ce-3",
            exercise_id: "remo_maquina_neutral",
            name: "Remo en Máquina Agarre Neutral",
            prescription: "3 series × 10 reps",
            restSeconds: 90,
            note: "Equilibrio entre empuje y tracción muscular",
          },
        ],
      },
      {
        id: "paladin-base-cero-equipo",
        build_id: "paladin",
        equipment_mode: "cero_equipo",
        title: "Paladín Base · Suelo y Pared",
        focus: "Acondicionamiento corporal integrado con ejercicios en cadena cerrada",
        estimatedMinutes: 40,
        rank: "C",
        progressionRule: "Aumentar 2 repeticiones por serie manteniendo control técnico.",
        source: "Fundamentos Integrados; NerdFitness",
        exercises: [
          {
            id: "pb-0e-1",
            exercise_id: "flexiones_suelo_paladin",
            name: "Flexiones Convencionales en Suelo",
            prescription: "3 series × 12 reps",
            restSeconds: 75,
            note: "Co-activación de core y cintura escapular",
          },
          {
            id: "pb-0e-2",
            exercise_id: "floor_pull_isometria_suelo",
            name: "Floor Pull / Isometría de Tracción en Suelo",
            prescription: "3 series × 25s de empuje activo",
            restSeconds: 75,
            note: "Presionar codos en suelo arrastrando torso",
          },
          {
            id: "pb-0e-3",
            exercise_id: "sentadilla_bulgara_pared",
            name: "Sentadilla Búlgara Apoyando Empeine en Pared",
            prescription: "3 series × 10 reps por pierna",
            restSeconds: 75,
            note: "Estabilidad unipodal apoyando pie trasero verticalmente en pared",
          },
        ],
      },
    ],
  },
};

export function getBuildMastery(sessionsCount: number): {
  title: string;
  nextThreshold: number | null;
} {
  if (sessionsCount >= 15) return { title: "Maestro de Clase", nextThreshold: null };
  if (sessionsCount >= 8) return { title: "Veterano", nextThreshold: 15 };
  if (sessionsCount >= 3) return { title: "Adepto", nextThreshold: 8 };
  return { title: "Iniciado", nextThreshold: 3 };
}

export function getRoutineReward(rank: QuestRank): { xp: number; gold: number } {
  const spec = QUEST_RANKS[rank] ?? QUEST_RANKS.C;
  return { xp: spec.baseXp, gold: spec.baseGold };
}

export function formatDurationSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
