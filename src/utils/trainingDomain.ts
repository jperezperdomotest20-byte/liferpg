import { getLocalDateStr, parseLocalDate } from "./questBalance";
import type {
  BuildId,
  BuildStatProfile,
  TrainingRoutine,
} from "./trainingBuilds";

export type ExerciseCategory =
  | "push"
  | "pull"
  | "legs"
  | "core"
  | "cardio"
  | "mobility";

export type MetricType =
  | "reps_weight"
  | "reps_only"
  | "time"
  | "distance_time"
  | "distance";

export type PrimaryUnit = "kg" | "reps" | "s" | "m" | "km";

export type MarksBonusTier = "none" | "first_time" | "progress" | "pr";

export interface ExerciseDefinition {
  id: string;
  name: string;
  category: ExerciseCategory;
  metric_type: MetricType;
  primary_unit: PrimaryUnit;
  is_unilateral: boolean;
}

export interface SetLog {
  reps?: number;
  weight_kg?: number;
  time_s?: number;
  distance_m?: number;
  rpe?: number;
  completed?: boolean;
}

export interface ExerciseLog {
  exercise_id: string;
  exercise_name: string;
  sets: SetLog[];
  notes?: string;
}

export interface HistoryPoint {
  date: string;
  set: SetLog;
  volume_kg: number;
  total_reps: number;
}

export interface PersonalRecord {
  exercise_id: string;
  exercise_name: string;
  best_set: SetLog;
  best_volume: {
    date: string;
    total_reps: number;
    total_kg: number;
  };
  last_10: HistoryPoint[];
}

export type TrialRequirementType =
  | "single_lift"
  | "total_volume"
  | "distance"
  | "consecutive_days"
  | "time_hold"
  | "reps_in_time";

export interface RankTrial {
  id: string;
  build_id: BuildId;
  subclass_id: string;
  subclass_name: string;
  tier: "A" | "S";
  name: string;
  description: string;
  type: TrialRequirementType;
  requirement: {
    exercise_id?: string;
    alt_exercise_id?: string;
    target_kg?: number;
    relative_to_bodyweight?: number;
    target_reps?: number;
    target_sets?: number;
    target_distance_m?: number;
    target_days?: number;
    target_time_s?: number;
    max_time_s?: number;
    category?: ExerciseCategory;
  };
  xp_reward: number;
  gold_reward: number;
  unlocks_routine_id: string;
  unlocks_routine_name: string;
  title: string;
  verifiable: boolean;
  zeroEquipmentAlt?: string;
  sourceCitation?: string;
}

export interface TrialCompletion {
  id: string;
  trial_id: string;
  completed_at: string;
  evidence_note?: string;
  verified: boolean;
}

export const EXERCISE_CATALOG: ExerciseDefinition[] = [
  // Push
  {
    id: "press_banca",
    name: "Press de banca o flexiones lastradas",
    category: "push",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  },
  {
    id: "press_militar",
    name: "Press militar con mancuernas o barra",
    category: "push",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  },
  {
    id: "fondos",
    name: "Fondos en paralelas o entre bancos",
    category: "push",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  },
  {
    id: "flexiones_explosivas",
    name: "Flexiones explosivas o con despegue",
    category: "push",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: false,
  },
  {
    id: "flexiones_pica",
    name: "Flexiones en pica (pike push-ups)",
    category: "push",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: false,
  },
  {
    id: "flexiones_estrictas",
    name: "Flexiones estrictas con toque de pecho",
    category: "push",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: false,
  },
  // Pull
  {
    id: "dominadas",
    name: "Dominadas o remo con barra/mancuerna",
    category: "pull",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  },
  {
    id: "dominadas_estrictas",
    name: "Dominadas estrictas o australianas",
    category: "pull",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: false,
  },
  {
    id: "muscle_ups",
    name: "Muscle-ups estrictos",
    category: "pull",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: false,
  },
  {
    id: "dead_hang",
    name: "Cuelgue en barra (dead hang)",
    category: "pull",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "remo_alterno",
    name: "Remo alterno o tirón sostenido",
    category: "pull",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: true,
  },
  // Legs
  {
    id: "sentadilla_trasera",
    name: "Sentadilla trasera / profunda",
    category: "legs",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  },
  {
    id: "sentadilla_bulgara",
    name: "Sentadilla búlgara",
    category: "legs",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: true,
  },
  {
    id: "peso_muerto",
    name: "Peso muerto / rumano",
    category: "legs",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  },
  {
    id: "pistol_squat",
    name: "Sentadilla pistol asistida o libre",
    category: "legs",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: true,
  },
  {
    id: "gemelos_excentrico",
    name: "Elevaciones excéntricas de gemelos",
    category: "legs",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: false,
  },
  {
    id: "zancadas_salto",
    name: "Zancadas alternas con salto controlado",
    category: "legs",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: true,
  },
  {
    id: "sentadilla_goblet",
    name: "Sentadilla goblet o con ritmo 3-1-1",
    category: "legs",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  },
  {
    id: "zancadas_caminando",
    name: "Zancadas caminando o en el sitio",
    category: "legs",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: true,
  },
  {
    id: "puente_gluteo",
    name: "Puente de glúteo con pausa arriba (3s)",
    category: "legs",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  },
  // Core
  {
    id: "plancha_frontal",
    name: "Plancha frontal con carga o tensión máxima",
    category: "core",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "plancha_lateral",
    name: "Plancha lateral anti-rotación",
    category: "core",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: true,
  },
  {
    id: "elevacion_piernas",
    name: "Elevaciones de piernas colgado o en suelo",
    category: "core",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: false,
  },
  {
    id: "hollow_body",
    name: "Hollow body hold (lumbar pegada)",
    category: "core",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "pino_libre",
    name: "Pino libre / Handstand hold",
    category: "core",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "paseo_granjero",
    name: "Paseo del granjero (Farmer Carry)",
    category: "core",
    metric_type: "distance_time",
    primary_unit: "m",
    is_unilateral: false,
  },
  // Cardio & Hybrid
  {
    id: "trote_zona2",
    name: "Trote continuo en Zona 2",
    category: "cardio",
    metric_type: "distance_time",
    primary_unit: "m",
    is_unilateral: false,
  },
  {
    id: "intervalos_vo2",
    name: "Pasadas rápidas VO2 / intervalos",
    category: "cardio",
    metric_type: "distance_time",
    primary_unit: "m",
    is_unilateral: false,
  },
  {
    id: "sprint_200m",
    name: "Sprint 200 m",
    category: "cardio",
    metric_type: "distance_time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "sprint_60m",
    name: "Sprint 60 m",
    category: "cardio",
    metric_type: "distance_time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "kettlebell_swings",
    name: "Kettlebell swings",
    category: "cardio",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  },
  {
    id: "burpees",
    name: "Burpees controlados",
    category: "cardio",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: false,
  },
  {
    id: "bear_crawl",
    name: "Desplazamiento oso (bear crawl)",
    category: "cardio",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "mountain_climbers",
    name: "Mountain climbers controlados",
    category: "cardio",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  // Mobility
  {
    id: "activacion_tobillo",
    name: "Activación de tobillo, cadera y skipping suave",
    category: "mobility",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "estiramiento_runner",
    name: "Estiramiento de psoas, isquios y sóleo",
    category: "mobility",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "cat_cow",
    name: "Cat-Cow y rotaciones torácicas",
    category: "mobility",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "sentadilla_profunda_hold",
    name: "Sentadilla profunda sostenida (malasana)",
    category: "mobility",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "worlds_greatest_stretch",
    name: "Estiramiento integral (World's Greatest Stretch)",
    category: "mobility",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: true,
  },
  {
    id: "respiracion_478",
    name: "Respiración diafragmática 4-7-8 / meditación",
    category: "mobility",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  {
    id: "equilibrio_unipodal",
    name: "Equilibrio unipodal / avión controlado",
    category: "mobility",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: true,
  },
  {
    id: "rotacion_hombro",
    name: "Rotaciones externas de hombro",
    category: "mobility",
    metric_type: "reps_only",
    primary_unit: "reps",
    is_unilateral: true,
  },
  {
    id: "descompresion_lumbar",
    name: "Descompresión lumbar y estiramiento cervical",
    category: "mobility",
    metric_type: "time",
    primary_unit: "s",
    is_unilateral: false,
  },
  // Catálogo extendido NotebookLM (Con equipo y Cero equipo suelo/pared)
  { id: "press_pecho_plano_barra", name: "Press de Pecho Plano con Barra", category: "push", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "jalon_al_pecho_maquina", name: "Jalón al Pecho Agarre Pronado", category: "pull", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "sentadilla_libre_barra", name: "Sentadilla Libre con Barra", category: "legs", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "plancha_abdominal_isometrica", name: "Plancha Abdominal Isométrica", category: "core", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "flexiones_suelo", name: "Flexiones de Pecho en Suelo", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "traccion_deslizamiento_suelo", name: "Tracción por Deslizamiento en Suelo (Floor Pull)", category: "pull", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "sentadilla_libre_peso_corporal", name: "Sentadilla Peso Corporal", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "plancha_abdominal_suelo", name: "Plancha Abdominal en Suelo", category: "core", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "press_banca_pesado", name: "Press de Pecho Plano con Barra Pesado", category: "push", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "remo_con_barra_pesado", name: "Remo Pesado con Barra", category: "pull", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "sentadilla_pesada_barra", name: "Sentadilla Libre Pesada con Barra", category: "legs", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "press_militar_barra", name: "Press Militar de Pie con Barra", category: "push", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "flexiones_en_pino_pared", name: "Flexiones en Pino contra Pared (Handstand Push-Ups)", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "empuje_posterior_pared", name: "Reverse Plank / Wall Press Posterior contra Pared", category: "pull", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "pistol_squat_deslizamiento_pared", name: "Pistol Squat Asistida en Pared", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "flexiones_arqueras_suelo", name: "Flexiones Arqueras en Suelo", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "press_inclinado_mancuernas", name: "Press Inclinado con Mancuernas", category: "push", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "remo_maquina_cerrado", name: "Remo en Máquina Agarre Neutral", category: "pull", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "prensa_cuadriceps_45", name: "Prensa de Cuádriceps a 45°", category: "legs", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "pec_deck_maquina", name: "Pec Deck / Aperturas en Máquina", category: "push", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "flexiones_diamante_suelo", name: "Flexiones Diamante en Suelo", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "pull_over_isometrico_suelo", name: "Pull-Over Isométrico contra Suelo (Superman Retracción)", category: "pull", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "sentadilla_sissy_suelo", name: "Sentadilla Sissy en Suelo", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "puente_gluteo_elevado_pared", name: "Puente de Glúteo Unilateral con Pies en Pared", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "carrera_continua_cinta", name: "Carrera Continua Suave o Bici Estacionaria", category: "cardio", metric_type: "distance_time", primary_unit: "m", is_unilateral: false },
  { id: "elevacion_talon_maquina", name: "Elevación de Talón para Sóleo en Máquina", category: "legs", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "carrera_continua_al_aire_libre", name: "Trote Continuo al Aire Libre", category: "cardio", metric_type: "distance_time", primary_unit: "m", is_unilateral: false },
  { id: "isometria_triceps_sural_pared", name: "Isometría Tríceps Sural Unilateral en Pared", category: "legs", metric_type: "time", primary_unit: "s", is_unilateral: true },
  { id: "sprint_repeticiones_pista", name: "Sprints de Repetición (100m - 400m)", category: "cardio", metric_type: "distance_time", primary_unit: "m", is_unilateral: false },
  { id: "squat_jump_barra", name: "Squat Jump / Salto con Carga Ligera", category: "legs", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "wall_sprints_inclinado", name: "Wall Sprints Estacionarios (Manos en Pared 45°)", category: "cardio", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "saltos_verticales_cmj", name: "Saltos Verticales con Contramovimiento (CMJ)", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "carrera_fondo_zona2", name: "Carrera de Fondo Progresiva Zona 2", category: "cardio", metric_type: "distance_time", primary_unit: "m", is_unilateral: false },
  { id: "entrenamiento_fuerza_resistencia", name: "Prensa de Piernas / Zancadas con Mancuernas", category: "legs", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: true },
  { id: "carrera_larga_respiracion_nasal", name: "Carrera de Fondo al Aire Libre con Respiración Nasal", category: "cardio", metric_type: "distance_time", primary_unit: "m", is_unilateral: false },
  { id: "apnea_dinamica_carrera", name: "Bloques de Apnea Dinámica en Carrera Suave", category: "cardio", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "circuito_zancadas_mancuernas", name: "Zancadas Caminando con Mancuernas", category: "legs", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: true },
  { id: "flexiones_elevadas_banco", name: "Flexiones Elevadas en Banco", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "jumping_jacks_cardio", name: "Jumping Jacks de Alta Cadencia", category: "cardio", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "zancadas_frontales_suelo", name: "Zancadas Frontales y Reversas en Suelo", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "flexiones_pared_suelo", name: "Flexiones Inclinadas en Pared / Suelo", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "mountain_climbers_suelo", name: "Mountain Climbers en Suelo", category: "core", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "dominadas_anillas_unilateral", name: "Dominadas en Anillas / Asistida a Un Brazo", category: "pull", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "pistol_squats_pesp_libre", name: "Pistol Squat Libre", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "flexiones_en_pino_libres", name: "Flexiones en Pino en Paralelas", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "flexiones_pseudo_planche_suelo", name: "Flexiones Pseudo-Planche en Suelo", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "isometria_pino_pared_unilateral", name: "Pino Estático contra Pared con Apoyo Unilateral", category: "core", metric_type: "time", primary_unit: "s", is_unilateral: true },
  { id: "sentadilla_sissy_unilateral_suelo", name: "Sentadilla Unilateral Deslizante en Pared", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "drop_jump_cajon", name: "Drop Jump desde Cajón (30-45 cm)", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "hiit_remo_concept2", name: "Intervalos HIIT en Remo Ergómetro", category: "cardio", metric_type: "distance_time", primary_unit: "m", is_unilateral: false },
  { id: "rechazo_pliometrico_pared", name: "Rechazo Pliométrico con Manos contra Pared", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "skaters_laterales_explosivos", name: "Skaters Laterales Explosivos en Suelo", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "burpees_estrictos_suelo", name: "Burpees Estrictos a Alta Cadencia", category: "cardio", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "caminata_suave_calentamiento", name: "Caminata Suave de Activación", category: "cardio", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "suspiro_fisiologico_guiado", name: "Suspiro Fisiológico (Physiological Sigh)", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "estiramiento_isquiotibiales_suelo", name: "Estiramiento Pasivo de Isquiotibiales en Suelo", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "suspiro_fisiologico_suelo", name: "Suspiro Fisiológico Acostado en Suelo", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "coherencia_cardiaca_respirelax", name: "Respiración de Resonancia / Coherencia Cardíaca 5.5s/5.5s", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "respiracion_cuadrada_box", name: "Respiración Cuadrada (Box Breathing 4-4-4-4)", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "hipoventilacion_reposo_suelo", name: "Reducción de Volumen Respiratorio en Reposo", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "suspiro_fisiologico_postura_pared", name: "Suspiro Fisiológico Sentado contra Pared", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "flexibilidad_dinamica_secuencia", name: "Protocolo Dinámico de Flexibilidad (DYN 2s/1s)", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: true },
  { id: "fnp_contraccion_relajacion", name: "Facilitación Neuromuscular Propioceptiva (FNP)", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: true },
  { id: "couch_stretch_angulo_pared", name: "Couch Stretch en Ángulo Suelo-Pared", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: true },
  { id: "pancake_apertura_aductores_pared", name: "Pancake / Apertura de Aductores Vertical en Pared", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "apertura_pectoral_contra_pared", name: "Apertura Pectoral Unilateral en Pared", category: "mobility", metric_type: "time", primary_unit: "s", is_unilateral: true },
  { id: "sentadilla_libre_paladin", name: "Sentadilla Libre con Barra (Paladín)", category: "legs", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "press_pecho_plano_mancuernas", name: "Press Pecho Plano con Mancuernas", category: "push", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "remo_maquina_neutral", name: "Remo en Máquina Agarre Neutral (Paladín)", category: "pull", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "flexiones_suelo_paladin", name: "Flexiones Convencionales en Suelo", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
  { id: "floor_pull_isometria_suelo", name: "Floor Pull / Isometría de Tracción en Suelo", category: "pull", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "sentadilla_bulgara_pared", name: "Sentadilla Búlgara Apoyando Empeine en Pared", category: "legs", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "circuito_hibrido_fuerza_cardio", name: "Circuito Híbrido: Sentadilla + Press + Bici", category: "cardio", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "peso_muerto_barra", name: "Peso Muerto con Barra", category: "legs", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: false },
  { id: "circuito_metabolico_suelo", name: "Circuito Metabólico: Burpees + Wall Sprints + Skaters", category: "cardio", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "flexiones_arqueras_suelo_cruzado", name: "Flexiones Arqueras en Suelo (Cruzado)", category: "push", metric_type: "reps_only", primary_unit: "reps", is_unilateral: true },
  { id: "press_pallof_polea", name: "Press Pallof en Polea (Anti-Rotación)", category: "core", metric_type: "reps_weight", primary_unit: "kg", is_unilateral: true },
  { id: "paseo_del_granjero_unilateral", name: "Paseo del Granjero Unilateral (Suitcase Carry)", category: "core", metric_type: "distance_time", primary_unit: "m", is_unilateral: true },
  { id: "wall_sit_pesado_disco", name: "Sentadilla Isométrica (Wall Sit) con Disco", category: "legs", metric_type: "time", primary_unit: "s", is_unilateral: false },
  { id: "plancha_lateral_unilateral_suelo", name: "Plancha Lateral en Suelo con Elevación de Pierna", category: "core", metric_type: "time", primary_unit: "s", is_unilateral: true },
  { id: "wall_sit_unilateral_pared", name: "Sentadilla Isométrica Unilateral en Pared (Wall Sit)", category: "legs", metric_type: "time", primary_unit: "s", is_unilateral: true },
  { id: "plancha_caminata_manos_suelo", name: "Plancha con Caminata de Manos (Anti-Extensión)", category: "core", metric_type: "reps_only", primary_unit: "reps", is_unilateral: false },
];

export const RANK_TRIALS: RankTrial[] = [
  // Pruebas A (10 subclases)
  {
    id: "trial-guerrero-hierro",
    build_id: "guerrero",
    subclass_id: "berserker",
    subclass_name: "Berserker",
    tier: "A",
    name: "Guerrero de Hierro",
    description: "Sentadilla trasera con 1.5× tu peso corporal (al menos 1 rep).",
    type: "single_lift",
    requirement: {
      exercise_id: "sentadilla_trasera",
      relative_to_bodyweight: 1.5,
      target_reps: 1,
    },
    xp_reward: 500,
    gold_reward: 200,
    unlocks_routine_id: "berserker-furia",
    unlocks_routine_name: "Furia Imparable / Berserker Cero Equipo",
    title: "Guerrero de Hierro",
    verifiable: true,
    zeroEquipmentAlt: "5+ flexiones en pino contra pared (Handstand Push-Ups) o 5+ Pistol Squats estrictas por pierna.",
    sourceCitation: "Estudio UDCA / Tornyn; Fundamentos Integrados",
  },
  {
    id: "trial-coloso-volumen",
    build_id: "guerrero",
    subclass_id: "coloso",
    subclass_name: "Coloso",
    tier: "A",
    name: "Coloso de Volumen",
    description: "Completar 20 series totales de un mismo grupo muscular en una sesión.",
    type: "total_volume",
    requirement: {
      target_sets: 20,
    },
    xp_reward: 500,
    gold_reward: 200,
    unlocks_routine_id: "coloso-muro",
    unlocks_routine_name: "Muro de Músculo",
    title: "Coloso de Volumen",
    verifiable: true,
    zeroEquipmentAlt: "Completar 20 series totales de empuje o pierna en suelo/pared (flexiones diamante, sissy squat, puente pared).",
    sourceCitation: "Estudio UDCA; Anes 2026 / BFIT",
  },
  {
    id: "trial-piernas-rayo",
    build_id: "runner",
    subclass_id: "velocista",
    subclass_name: "Velocista",
    tier: "A",
    name: "Piernas de Rayo",
    description: "Completar 200 m en menos de 30 s o 60 m en menos de 8.5 s.",
    type: "distance",
    requirement: {
      exercise_id: "sprint_200m",
      target_distance_m: 200,
      max_time_s: 30,
      alt_exercise_id: "sprint_60m",
    },
    xp_reward: 500,
    gold_reward: 200,
    unlocks_routine_id: "velocista-relampago",
    unlocks_routine_name: "Relámpago",
    title: "Piernas de Rayo",
    verifiable: true,
    zeroEquipmentAlt: "6 series de 15s de Wall Sprints a máxima cadencia con recuperación completa y 5×6 saltos CMJ máximos.",
    sourceCitation: "Revue de littérature INSEP 400m; Fundamentos Integrados",
  },
  {
    id: "trial-corazon-maraton",
    build_id: "runner",
    subclass_id: "maratonista",
    subclass_name: "Maratonista",
    tier: "A",
    name: "Corazón de Maratón",
    description: "Completar 21 km (media maratón) continuos sin detenerte.",
    type: "distance",
    requirement: {
      exercise_id: "trote_zona2",
      target_distance_m: 21000,
    },
    xp_reward: 800,
    gold_reward: 350,
    unlocks_routine_id: "maratonista-sendero",
    unlocks_routine_name: "Sendero Eterno / Maratonista Fondo",
    title: "Corazón de Maratón",
    verifiable: false,
    zeroEquipmentAlt: "Carrera continua 55+ min con respiración nasal y apneas hipercápnicas de 40-60 pasos en exhalación.",
    sourceCitation: "Thèse INSEP 3000m; Hipoventilación Controlada",
  },
  {
    id: "trial-cuerpo-sombra",
    build_id: "asesino",
    subclass_id: "acrobata",
    subclass_name: "Acróbata",
    tier: "A",
    name: "Cuerpo de Sombra",
    description: "Lograr 5 muscle-ups estrictos en una serie o 60 s de pino libre.",
    type: "single_lift",
    requirement: {
      exercise_id: "muscle_ups",
      target_reps: 5,
      alt_exercise_id: "pino_libre",
      target_time_s: 60,
    },
    xp_reward: 700,
    gold_reward: 300,
    unlocks_routine_id: "acrobata-salto",
    unlocks_routine_name: "Salto Acrobático",
    title: "Cuerpo de Sombra",
    verifiable: true,
    zeroEquipmentAlt: "60 s de pino estático contra pared con transferencia unilateral o 8+ flexiones pseudo-planche estrictas en suelo.",
    sourceCitation: "Fundamentos Integrados; Apunts Flexibilidad",
  },
  {
    id: "trial-reflejos-sombra",
    build_id: "asesino",
    subclass_id: "sombrio",
    subclass_name: "Sombrío",
    tier: "A",
    name: "Reflejos de Sombra",
    description: "Completar 50 burpees en menos de 5 minutos.",
    type: "reps_in_time",
    requirement: {
      exercise_id: "burpees",
      target_reps: 50,
      max_time_s: 300,
    },
    xp_reward: 500,
    gold_reward: 200,
    unlocks_routine_id: "sombrio-danza",
    unlocks_routine_name: "Danza de Filos / Sombrío Cero Equipo",
    title: "Reflejos de Sombra",
    verifiable: true,
    zeroEquipmentAlt: "50+ burpees estrictos en <5 min + rechazos pliométricos contra pared (<200 ms contacto) y skaters laterales.",
    sourceCitation: "Estudio Apunts RSI; Fundamentos Integrados",
  },
  {
    id: "trial-mente-serrana",
    build_id: "monje",
    subclass_id: "meditador",
    subclass_name: "Meditador",
    tier: "A",
    name: "Mente Serrana",
    description: "Completar 30 días consecutivos de al menos 10 min de meditación o respiración.",
    type: "consecutive_days",
    requirement: {
      exercise_id: "respiracion_478",
      target_days: 30,
    },
    xp_reward: 600,
    gold_reward: 250,
    unlocks_routine_id: "meditador-sueno",
    unlocks_routine_name: "Sueño del Sabio",
    title: "Mente Serrana",
    verifiable: false,
    zeroEquipmentAlt: "Coherencia Cardíaca 365 (6 resp/min, 5 min × 3/día) o hipoventilación en reposo 15–20% durante 30 días.",
    sourceCitation: "RespiRelax INSEP 400m; Hipoventilación / Suspiro",
  },
  {
    id: "trial-cuerpo-junco",
    build_id: "monje",
    subclass_id: "articulador",
    subclass_name: "Articulador",
    tier: "A",
    name: "Cuerpo de Junco",
    description: "Lograr splits frontales completos (ángulo ≥ 180°).",
    type: "time_hold",
    requirement: {
      target_time_s: 15,
    },
    xp_reward: 600,
    gold_reward: 250,
    unlocks_routine_id: "articulador-loto",
    unlocks_routine_name: "Flor de Loto / Articulador Cero Equipo",
    title: "Cuerpo de Junco",
    verifiable: false,
    zeroEquipmentAlt: "Pancake vertical en pared 60s + Couch Stretch en esquina suelo-pared 45s por lado sin dolor.",
    sourceCitation: "Apunts Flexibilidad DYN vs STA; Fundamentos Integrados",
  },
  {
    id: "trial-corazon-cruzado",
    build_id: "paladin",
    subclass_id: "cruzado",
    subclass_name: "Cruzado",
    tier: "A",
    name: "Corazón de Cruzado",
    description: "1 km de farmer carry continuo o 100 kettlebell swings en menos de 10 minutos.",
    type: "reps_in_time",
    requirement: {
      exercise_id: "kettlebell_swings",
      target_reps: 100,
      max_time_s: 600,
      alt_exercise_id: "paseo_granjero",
      target_distance_m: 1000,
    },
    xp_reward: 600,
    gold_reward: 250,
    unlocks_routine_id: "cruzado-batalla",
    unlocks_routine_name: "Batalla del Bastión",
    title: "Corazón de Cruzado",
    verifiable: true,
    zeroEquipmentAlt: "4 rondas continuas de circuito metabólico (10 burpees + 20s wall sprints + 10 skaters/lado) sin pausas intra-ronda.",
    sourceCitation: "Fundamentos Integrados; Thèse 400m",
  },
  {
    id: "trial-muro-escudos",
    build_id: "paladin",
    subclass_id: "guardian",
    subclass_name: "Guardián",
    tier: "A",
    name: "Muro de Escudos",
    description: "Sostener 90 s de plancha frontal con carga ≥ 25% de tu peso corporal.",
    type: "time_hold",
    requirement: {
      exercise_id: "plancha_frontal",
      target_time_s: 90,
      relative_to_bodyweight: 0.25,
    },
    xp_reward: 500,
    gold_reward: 200,
    unlocks_routine_id: "guardian-bastion",
    unlocks_routine_name: "Bastión de Acero / Guardián Cero Equipo",
    title: "Muro de Escudos",
    verifiable: true,
    zeroEquipmentAlt: "Wall Sit unilateral a 90° en pared durante 45s por pierna (70-85% MVC) + plancha lateral 45s/lado con elevación de pierna.",
    sourceCitation: "Fundamentos Integrados; Anes 2026 / McGill",
  },
  // Pruebas S (Endgame)
  {
    id: "trial-s-titan",
    build_id: "guerrero",
    subclass_id: "guerrero-endgame",
    subclass_name: "Guerrero (Élite S)",
    tier: "S",
    name: "Titán",
    description: "Peso muerto con 2× tu peso corporal (al menos 1 repetición limpia).",
    type: "single_lift",
    requirement: {
      exercise_id: "peso_muerto",
      relative_to_bodyweight: 2.0,
      target_reps: 1,
    },
    xp_reward: 1000,
    gold_reward: 450,
    unlocks_routine_id: "guerrero-s",
    unlocks_routine_name: "Variantes Rango S de Guerrero",
    title: "Titán",
    verifiable: true,
    zeroEquipmentAlt: "10+ flexiones en pino estrictas contra pared + 8+ pistol squats profundas por pierna en tempo 4010.",
    sourceCitation: "Estudio UDCA / Tornyn; Fundamentos Integrados",
  },
  {
    id: "trial-s-maraton",
    build_id: "runner",
    subclass_id: "runner-endgame",
    subclass_name: "Runner (Élite S)",
    tier: "S",
    name: "Maratón Completo",
    description: "Completar una distancia oficial de 42.195 km.",
    type: "distance",
    requirement: {
      exercise_id: "trote_zona2",
      target_distance_m: 42195,
    },
    xp_reward: 1200,
    gold_reward: 550,
    unlocks_routine_id: "runner-s",
    unlocks_routine_name: "Variantes Rango S de Runner",
    title: "Maratonista Legendario",
    verifiable: false,
    zeroEquipmentAlt: "Fondo largo continuo 42.195 km (equivalente de élite VO₂máx ~67 mL·kg⁻¹·min⁻¹ / 75–85 km/sem).",
    sourceCitation: "Thèse INSEP 3000m Steeple",
  },
  {
    id: "trial-s-sombra-perfecta",
    build_id: "asesino",
    subclass_id: "asesino-endgame",
    subclass_name: "Asesino (Élite S)",
    tier: "S",
    name: "Sombra Perfecta",
    description: "Lograr 20 dominadas estrictas en una serie o 90 s de pino libre.",
    type: "single_lift",
    requirement: {
      exercise_id: "dominadas_estrictas",
      target_reps: 20,
      alt_exercise_id: "pino_libre",
      target_time_s: 90,
    },
    xp_reward: 1100,
    gold_reward: 500,
    unlocks_routine_id: "asesino-s",
    unlocks_routine_name: "Variantes Rango S de Asesino",
    title: "Sombra Perfecta",
    verifiable: true,
    zeroEquipmentAlt: "90 s de pino sostenido contra pared con transferencia unilateral + 15+ flexiones arqueras limpias por lado.",
    sourceCitation: "Apunts RSI / Fundamentos Integrados",
  },
  {
    id: "trial-s-iluminacion",
    build_id: "monje",
    subclass_id: "monje-endgame",
    subclass_name: "Monje (Élite S)",
    tier: "S",
    name: "Iluminación",
    description: "Completar 90 días consecutivos de práctica consciente.",
    type: "consecutive_days",
    requirement: {
      target_days: 90,
    },
    xp_reward: 1000,
    gold_reward: 450,
    unlocks_routine_id: "monje-s",
    unlocks_routine_name: "Variantes Rango S de Monje",
    title: "Iluminado",
    verifiable: false,
    zeroEquipmentAlt: "90 días seguidos combinando Coherencia Cardíaca 365 + protocolo dinámico/FNP en suelo y pared.",
    sourceCitation: "RespiRelax INSEP; Hipoventilación / Suspiro",
  },
  {
    id: "trial-s-paladin-hierro",
    build_id: "paladin",
    subclass_id: "paladin-endgame",
    subclass_name: "Paladín (Élite S)",
    tier: "S",
    name: "Paladín de Hierro",
    description: "Completar un circuito Hyrox completo (8 estaciones + carrera).",
    type: "distance",
    requirement: {
      target_distance_m: 8000,
    },
    xp_reward: 1200,
    gold_reward: 550,
    unlocks_routine_id: "paladin-s",
    unlocks_routine_name: "Variantes Rango S de Paladín",
    title: "Paladín de Hierro",
    verifiable: false,
    zeroEquipmentAlt: "8 rondas continuas de circuito híbrido suelo/pared (burpees + wall sprints + skaters + wall sit 45s/lado).",
    sourceCitation: "Fundamentos Integrados; Anes 2026 / BFIT",
  },
];

export const MARKS_BONUS_RATES: Record<MarksBonusTier, { pct: number; label: string }> = {
  none: { pct: 0, label: "Base" },
  first_time: { pct: 5, label: "Primera marca (+5%)" },
  progress: { pct: 10, label: "Progreso (+10%)" },
  pr: { pct: 25, label: "¡Nuevo PR! (+25%)" },
};

export function findExerciseDefinition(exerciseId?: string, fallbackName?: string): ExerciseDefinition {
  if (exerciseId) {
    const exact = EXERCISE_CATALOG.find((e) => e.id === exerciseId);
    if (exact) return exact;
  }
  if (fallbackName) {
    const lower = fallbackName.toLowerCase();
    const match = EXERCISE_CATALOG.find(
      (e) =>
        lower.includes(e.name.toLowerCase()) ||
        e.name.toLowerCase().includes(lower) ||
        e.id.replace(/_/g, " ") === lower
    );
    if (match) return match;
  }
  return {
    id: exerciseId || `custom_${(fallbackName ?? "ejercicio").toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
    name: fallbackName || "Ejercicio personalizado",
    category: "core",
    metric_type: "reps_weight",
    primary_unit: "kg",
    is_unilateral: false,
  };
}

export function getSetScore(set: SetLog, metricType: MetricType, bodyWeightKg = 70): number {
  switch (metricType) {
    case "reps_weight": {
      const weight = set.weight_kg ?? 0;
      const reps = set.reps ?? 0;
      if (weight > 0) return weight * 1000 + reps;
      return reps;
    }
    case "reps_only":
      return (set.reps ?? 0) * (bodyWeightKg > 0 ? 1 : 1);
    case "time":
      return (set.time_s ?? 0) + (set.weight_kg ?? 0) * 10;
    case "distance_time": {
      const dist = set.distance_m ?? 0;
      const secs = set.time_s ?? 0;
      if (dist > 0 && secs > 0) {
        // Favor higher distance, and faster speed for equal distance
        return dist * 100 + Math.round((dist / secs) * 100);
      }
      return dist * 100 - secs;
    }
    case "distance":
      return set.distance_m ?? 0;
  }
}

export function isSetGreaterOrEqual(
  current: SetLog,
  previous: SetLog,
  metricType: MetricType
): boolean {
  switch (metricType) {
    case "reps_weight":
      return (
        (current.weight_kg ?? 0) >= (previous.weight_kg ?? 0) &&
        (current.reps ?? 0) >= (previous.reps ?? 0)
      );
    case "reps_only":
      return (current.reps ?? 0) >= (previous.reps ?? 0);
    case "time":
      return (
        (current.time_s ?? 0) >= (previous.time_s ?? 0) &&
        (current.weight_kg ?? 0) >= (previous.weight_kg ?? 0)
      );
    case "distance_time":
      return (
        (current.distance_m ?? 0) >= (previous.distance_m ?? 0) &&
        ((previous.time_s ?? 0) === 0 ||
          (current.time_s ?? 0) <= (previous.time_s ?? 0))
      );
    case "distance":
      return (current.distance_m ?? 0) >= (previous.distance_m ?? 0);
  }
}

export function evaluateExerciseMark(params: {
  metricType: MetricType;
  sets: SetLog[];
  previousSets?: SetLog[];
  personalRecord?: PersonalRecord;
  bodyWeightKg?: number;
}): MarksBonusTier {
  const { metricType, sets, previousSets, personalRecord, bodyWeightKg = 70 } = params;
  const validSets = sets.filter(
    (s) =>
      (s.reps ?? 0) > 0 ||
      (s.weight_kg ?? 0) > 0 ||
      (s.time_s ?? 0) > 0 ||
      (s.distance_m ?? 0) > 0
  );

  if (validSets.length === 0) return "none";
  if (!personalRecord && (!previousSets || previousSets.length === 0)) {
    return "first_time";
  }

  // Check if ANY set beats the Personal Record
  if (personalRecord) {
    const prScore = getSetScore(personalRecord.best_set, metricType, bodyWeightKg);
    const beatPr = validSets.some(
      (s) => getSetScore(s, metricType, bodyWeightKg) > prScore
    );
    if (beatPr) return "pr";
  }

  // Check if ALL logged sets are >= last session sets
  if (previousSets && previousSets.length > 0 && validSets.length >= previousSets.length) {
    const allMatchedOrBetter = previousSets.every((prevSet, idx) =>
      isSetGreaterOrEqual(validSets[idx] ?? {}, prevSet, metricType)
    );
    if (allMatchedOrBetter) return "progress";
  }

  return "none";
}

export function combineSessionMarksTier(tiers: MarksBonusTier[]): MarksBonusTier {
  if (tiers.includes("pr")) return "pr";
  if (tiers.includes("progress")) return "progress";
  if (tiers.includes("first_time")) return "first_time";
  return "none";
}

export function applyMarksBonusToXp(baseXp: number, tier: MarksBonusTier): {
  totalXp: number;
  bonusXp: number;
} {
  const pct = MARKS_BONUS_RATES[tier].pct;
  const bonusXp = Math.round((baseXp * pct) / 100);
  return {
    totalXp: baseXp + bonusXp,
    bonusXp,
  };
}

export function suggestProgressiveOverload(
  lastSets: SetLog[],
  metricType: MetricType
): { sets: SetLog[]; reason: string } {
  if (lastSets.length === 0) {
    return {
      sets: [{ reps: 8, weight_kg: 20, rpe: 7 }],
      reason: "Sin historial: arrancá con carga cómoda para registrar tu primera marca.",
    };
  }

  const rpes = lastSets
    .map((s) => s.rpe)
    .filter((r): r is number => typeof r === "number" && r >= 1 && r <= 10);
  const avgRpe =
    rpes.length > 0 ? rpes.reduce((a, b) => a + b, 0) / rpes.length : 8;

  if (avgRpe <= 7) {
    const next = lastSets.map((s) => {
      if (metricType === "reps_weight") {
        const currentW = s.weight_kg ?? 0;
        return {
          ...s,
          weight_kg: currentW > 0 ? currentW + 2.5 : 2.5,
          rpe: 8,
        };
      }
      if (metricType === "time") {
        return { ...s, time_s: (s.time_s ?? 30) + 5, rpe: 8 };
      }
      if (metricType === "distance" || metricType === "distance_time") {
        return { ...s, distance_m: Math.round((s.distance_m ?? 1000) * 1.05), rpe: 8 };
      }
      return { ...s, reps: (s.reps ?? 8) + 1, rpe: 8 };
    });
    return {
      sets: next,
      reason:
        metricType === "reps_weight"
          ? "RPE promedio ≤ 7: +2.5 kg en cada serie."
          : "RPE promedio ≤ 7: incremento suave de volumen/tiempo.",
    };
  }

  if (avgRpe < 10) {
    const next = lastSets.map((s) => {
      if (metricType === "time") {
        return { ...s, time_s: (s.time_s ?? 30) + 5 };
      }
      if (metricType === "distance" || metricType === "distance_time") {
        return { ...s, distance_m: Math.round((s.distance_m ?? 1000) * 1.03) };
      }
      return { ...s, reps: (s.reps ?? 8) + 1 };
    });
    return {
      sets: next,
      reason: "RPE 8–9: mantener carga e intentar +1 rep (o +5s).",
    };
  }

  // RPE >= 10: deload -5% or 1 fewer set
  const trimmed = lastSets.length > 1 ? lastSets.slice(0, -1) : lastSets;
  const next = trimmed.map((s) => {
    if (metricType === "reps_weight" && (s.weight_kg ?? 0) > 0) {
      const reduced = Math.max(2.5, Math.round(((s.weight_kg ?? 0) * 0.95) / 2.5) * 2.5);
      return { ...s, weight_kg: reduced, rpe: 8 };
    }
    return { ...s, rpe: 8 };
  });
  return {
    sets: next,
    reason: "RPE 10 en la última sesión: descarga de -5% o 1 serie menos para consolidar.",
  };
}

export function formatSetSummary(set: SetLog, metricType: MetricType): string {
  switch (metricType) {
    case "reps_weight":
      return (set.weight_kg ?? 0) > 0
        ? `${set.reps ?? 0} reps × ${set.weight_kg} kg`
        : `${set.reps ?? 0} reps`;
    case "reps_only":
      return `${set.reps ?? 0} reps`;
    case "time":
      return (set.weight_kg ?? 0) > 0
        ? `${set.time_s ?? 0} s (+${set.weight_kg} kg)`
        : `${set.time_s ?? 0} s`;
    case "distance_time":
      return set.time_s
        ? `${set.distance_m ?? 0} m en ${set.time_s} s`
        : `${set.distance_m ?? 0} m`;
    case "distance":
      return `${set.distance_m ?? 0} m`;
  }
}

export function mergePersonalRecords(params: {
  currentRecords: Record<string, PersonalRecord>;
  exerciseLogs: ExerciseLog[];
  sessionDate: string;
  bodyWeightKg?: number;
}): {
  nextRecords: Record<string, PersonalRecord>;
  brokenPrNames: string[];
} {
  const { currentRecords, exerciseLogs, sessionDate, bodyWeightKg = 70 } = params;
  const nextRecords: Record<string, PersonalRecord> = { ...currentRecords };
  const brokenPrNames: string[] = [];

  for (const log of exerciseLogs) {
    const validSets = log.sets.filter(
      (s) =>
        (s.reps ?? 0) > 0 ||
        (s.weight_kg ?? 0) > 0 ||
        (s.time_s ?? 0) > 0 ||
        (s.distance_m ?? 0) > 0
    );
    if (validSets.length === 0) continue;

    const def = findExerciseDefinition(log.exercise_id, log.exercise_name);
    let bestInSession = validSets[0];
    for (const s of validSets) {
      if (
        getSetScore(s, def.metric_type, bodyWeightKg) >
        getSetScore(bestInSession, def.metric_type, bodyWeightKg)
      ) {
        bestInSession = s;
      }
    }

    const unilateralFactor = def.is_unilateral ? 2 : 1;
    const totalReps = validSets.reduce((acc, s) => acc + (s.reps ?? 0) * unilateralFactor, 0);
    const totalKg = validSets.reduce(
      (acc, s) => acc + (s.reps ?? 0) * (s.weight_kg ?? 0) * unilateralFactor,
      0
    );

    const prev = nextRecords[def.id];
    const point: HistoryPoint = {
      date: sessionDate,
      set: bestInSession,
      volume_kg: totalKg,
      total_reps: totalReps,
    };

    if (!prev) {
      nextRecords[def.id] = {
        exercise_id: def.id,
        exercise_name: def.name,
        best_set: bestInSession,
        best_volume: {
          date: sessionDate,
          total_reps: totalReps,
          total_kg: totalKg,
        },
        last_10: [point],
      };
      continue;
    }

    const prevBestScore = getSetScore(prev.best_set, def.metric_type, bodyWeightKg);
    const currentBestScore = getSetScore(bestInSession, def.metric_type, bodyWeightKg);
    const isNewPr = currentBestScore > prevBestScore;
    if (isNewPr) {
      brokenPrNames.push(def.name);
    }

    const nextBestVolume =
      totalKg > prev.best_volume.total_kg ||
      (totalKg === 0 && totalReps > prev.best_volume.total_reps)
        ? { date: sessionDate, total_reps: totalReps, total_kg: totalKg }
        : prev.best_volume;

    nextRecords[def.id] = {
      exercise_id: def.id,
      exercise_name: def.name,
      best_set: isNewPr ? bestInSession : prev.best_set,
      best_volume: nextBestVolume,
      last_10: [point, ...prev.last_10].slice(0, 10),
    };
  }

  return { nextRecords, brokenPrNames };
}

const TRIAL_EXERCISE_ALIASES: Record<string, string[]> = {
  sentadilla_trasera: [
    "sentadilla_trasera",
    "sentadilla_pesada_barra",
    "sentadilla_libre_barra",
    "sentadilla_libre_paladin",
  ],
  peso_muerto: ["peso_muerto", "peso_muerto_barra"],
  burpees: ["burpees", "burpees_estrictos_suelo"],
  paseo_granjero: ["paseo_granjero", "paseo_del_granjero_unilateral"],
  trote_zona2: [
    "trote_zona2",
    "carrera_fondo_zona2",
    "carrera_larga_respiracion_nasal",
    "carrera_continua_cinta",
    "carrera_continua_al_aire_libre",
  ],
  sprint_200m: ["sprint_200m", "sprint_repeticiones_pista"],
};

function matchesTrialExercise(loggedId: string, requiredId?: string): boolean {
  if (!requiredId) return false;
  if (loggedId === requiredId) return true;
  const aliases = TRIAL_EXERCISE_ALIASES[requiredId];
  return aliases ? aliases.includes(loggedId) : false;
}

export function evaluateVerifiableTrials(params: {
  completedTrialIds: string[];
  exerciseLogs: ExerciseLog[];
  bodyWeightKg?: number;
}): RankTrial[] {
  const { completedTrialIds, exerciseLogs, bodyWeightKg } = params;
  const completedSet = new Set(completedTrialIds);
  const newlyCompleted: RankTrial[] = [];

  for (const trial of RANK_TRIALS) {
    if (!trial.verifiable || completedSet.has(trial.id)) continue;

    const req = trial.requirement;
    let passed = false;

    if (trial.type === "single_lift") {
      for (const exLog of exerciseLogs) {
        const isPrimary = matchesTrialExercise(exLog.exercise_id, req.exercise_id);
        const isAlt = matchesTrialExercise(exLog.exercise_id, req.alt_exercise_id);
        if (!isPrimary && !isAlt) continue;

        if (isPrimary) {
          const neededKg =
            req.relative_to_bodyweight && bodyWeightKg && bodyWeightKg > 0
              ? req.relative_to_bodyweight * bodyWeightKg
              : req.target_kg ?? 0;
          const neededReps = req.target_reps ?? 1;
          passed = exLog.sets.some(
            (s) => (s.weight_kg ?? 0) >= neededKg && (s.reps ?? 0) >= neededReps
          );
        } else if (isAlt && req.target_time_s) {
          passed = exLog.sets.some((s) => (s.time_s ?? 0) >= req.target_time_s!);
        }
        if (passed) break;
      }
    } else if (trial.type === "total_volume" && req.target_sets) {
      const setsByCategory: Record<string, number> = {};
      for (const exLog of exerciseLogs) {
        const def = findExerciseDefinition(exLog.exercise_id, exLog.exercise_name);
        setsByCategory[def.category] =
          (setsByCategory[def.category] ?? 0) + exLog.sets.length;
      }
      passed = Object.values(setsByCategory).some((cnt) => cnt >= req.target_sets!);
    } else if (trial.type === "distance") {
      for (const exLog of exerciseLogs) {
        if (
          req.exercise_id &&
          !matchesTrialExercise(exLog.exercise_id, req.exercise_id) &&
          !matchesTrialExercise(exLog.exercise_id, req.alt_exercise_id)
        ) {
          continue;
        }
        passed = exLog.sets.some((s) => {
          const dist = s.distance_m ?? 0;
          const time = s.time_s ?? 0;
          if (req.max_time_s) {
            const targetDist =
              exLog.exercise_id === "sprint_60m" ? 60 : req.target_distance_m ?? 200;
            const maxT = exLog.exercise_id === "sprint_60m" ? 8.5 : req.max_time_s;
            return dist >= targetDist && time > 0 && time <= maxT;
          }
          return dist >= (req.target_distance_m ?? 0);
        });
        if (passed) break;
      }
    } else if (trial.type === "reps_in_time") {
      for (const exLog of exerciseLogs) {
        if (matchesTrialExercise(exLog.exercise_id, req.exercise_id) && req.target_reps) {
          const totalReps = exLog.sets.reduce((acc, s) => acc + (s.reps ?? 0), 0);
          const totalTime = exLog.sets.reduce((acc, s) => acc + (s.time_s ?? 0), 0);
          if (
            totalReps >= req.target_reps &&
            (!req.max_time_s || totalTime === 0 || totalTime <= req.max_time_s)
          ) {
            passed = true;
            break;
          }
        }
        if (
          req.alt_exercise_id &&
          matchesTrialExercise(exLog.exercise_id, req.alt_exercise_id) &&
          req.target_distance_m
        ) {
          const totalDist = exLog.sets.reduce(
            (acc, s) => acc + (s.distance_m ?? 0),
            0
          );
          if (totalDist >= req.target_distance_m) {
            passed = true;
            break;
          }
        }
      }
    } else if (trial.type === "time_hold" && req.exercise_id && req.target_time_s) {
      const neededKg =
        req.relative_to_bodyweight && bodyWeightKg && bodyWeightKg > 0
          ? req.relative_to_bodyweight * bodyWeightKg
          : 0;
      for (const exLog of exerciseLogs) {
        if (!matchesTrialExercise(exLog.exercise_id, req.exercise_id)) continue;
        passed = exLog.sets.some(
          (s) => (s.time_s ?? 0) >= req.target_time_s! && (s.weight_kg ?? 0) >= neededKg
        );
        if (passed) break;
      }
    }

    if (passed) {
      newlyCompleted.push(trial);
    }
  }

  return newlyCompleted;
}

export type SubclassId =
  | "berserker"
  | "coloso"
  | "velocista"
  | "maratonista"
  | "acrobata"
  | "sombrio"
  | "meditador"
  | "articulador"
  | "cruzado"
  | "guardian";

export interface SubclassSpec {
  id: SubclassId;
  parentBuildId: BuildId;
  name: string;
  tagline: string;
  identity: string;
  recommendedDays: number[];
  restHint: string;
  stats: BuildStatProfile;
  trialId: string;
  routines: TrainingRoutine[];
}

export const SUBCLASS_UNLOCK_SESSIONS = 8;

export const SUBCLASS_IDS: SubclassId[] = [
  "berserker",
  "coloso",
  "velocista",
  "maratonista",
  "acrobata",
  "sombrio",
  "meditador",
  "articulador",
  "cruzado",
  "guardian",
];

export const SUBCLASSES: Record<SubclassId, SubclassSpec> = {
  berserker: {
    id: "berserker",
    parentBuildId: "guerrero",
    name: "Berserker",
    tagline: "Fuerza máxima, bajas reps y descansos largos",
    identity:
      "Pico de fuerza absoluta. Todo se mide en % de 1RM, intensidad neural y marcas máximas.",
    recommendedDays: [1, 3, 5],
    restHint: "Descansos 3–5 min · RPE 8–10",
    stats: { fuerza: 100, movilidad: 55, resistencia: 55, agilidad: 55 },
    trialId: "trial-guerrero-hierro",
    routines: [
      {
        id: "berserker-grito",
        build_id: "guerrero",
        subclass_id: "berserker",
        equipment_mode: "con_equipo",
        title: "Grito de Guerra",
        focus: "Fuerza Máxima · 1RM · Básicos Pesados",
        estimatedMinutes: 45,
        rank: "B",
        progressionRule: "Aumentar +2.5 kg en básicos cuando completes todas las series con RIR 1–2.",
        source: "Fundamentos Integrados · Fuerza Máxima",
        exercises: [
          {
            id: "bk-g-1",
            exercise_id: "sentadilla_trasera",
            name: "Sentadilla trasera al 85% 1RM",
            prescription: "5 series × 3 reps",
            restSeconds: 180,
            note: "Pausa firme y subida explosiva",
          },
          {
            id: "bk-g-2",
            exercise_id: "press_banca",
            name: "Press de banca al 85% 1RM",
            prescription: "5 series × 3 reps",
            restSeconds: 180,
          },
          {
            id: "bk-g-3",
            exercise_id: "peso_muerto",
            name: "Peso muerto al 87% 1RM",
            prescription: "4 series × 2 reps",
            restSeconds: 210,
          },
          {
            id: "bk-g-4",
            exercise_id: "dominadas",
            name: "Dominadas lastradas pesadas",
            prescription: "4 series × 3 reps",
            restSeconds: 180,
          },
        ],
      },
      {
        id: "berserker-furia",
        build_id: "guerrero",
        subclass_id: "berserker",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-guerrero-hierro",
        title: "Furia Imparable",
        focus: "Cluster Sets 90% · Rest-Pause · Fuerza Élite",
        estimatedMinutes: 50,
        rank: "A",
        progressionRule: "Registrar nuevo 1RM estimado o completar clusters al 90% sin perder velocidad.",
        source: "Fundamentos Integrados · Fuerza Élite",
        exercises: [
          {
            id: "bk-f-1",
            exercise_id: "sentadilla_trasera",
            name: "Sentadilla trasera (Cluster sets al 90%)",
            prescription: "4 × (2+1+1) reps",
            restSeconds: 240,
            note: "20s intra-serie entre miniseries",
          },
          {
            id: "bk-f-2",
            exercise_id: "press_banca",
            name: "Press de banca rest-pause pesado",
            prescription: "4 series × 3-5 reps",
            restSeconds: 210,
          },
          {
            id: "bk-f-3",
            exercise_id: "sentadilla_bulgara",
            name: "Sentadilla búlgara pesada",
            prescription: "4 series × 6 por pierna",
            restSeconds: 120,
          },
          {
            id: "bk-f-4",
            exercise_id: "press_militar",
            name: "Press militar estricto pesado",
            prescription: "5 series × 3 reps",
            restSeconds: 180,
          },
        ],
      },
      {
        id: "berserker-nlm-con-equipo",
        build_id: "guerrero",
        subclass_id: "berserker",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-guerrero-hierro",
        title: "Berserker - Fuerza Máxima y Neuromuscular",
        focus: "Desarrollo de fuerza máxima (1-5 reps) mediante tensión mecánica alta y reclutamiento sincrónico",
        estimatedMinutes: 60,
        rank: "A",
        progressionRule: "Incremento progresivo de kg manteniendo RIR 1-2 o logro de nuevo 1RM estimado",
        source: "Estudio UDCA; Fundamentos Integrados; Anes 2026",
        exercises: [
          {
            id: "bk-nc-1",
            exercise_id: "press_banca_pesado",
            name: "Press de Pecho Plano con Barra Pesado",
            prescription: "5 series x 3-5 reps (>85% 1RM)",
            restSeconds: 180,
            note: "Tempo 4010 (4s excéntrico para maximizar TUT y adaptaciones neurales)",
          },
          {
            id: "bk-nc-2",
            exercise_id: "remo_con_barra_pesado",
            name: "Remo Pesado con Barra",
            prescription: "5 series x 5 reps (>80% 1RM)",
            restSeconds: 180,
            note: "Tracción pura torso inclinado 45° sin impulso",
          },
          {
            id: "bk-nc-3",
            exercise_id: "sentadilla_pesada_barra",
            name: "Sentadilla Libre Pesada con Barra",
            prescription: "5 series x 3-5 reps (>85% 1RM)",
            restSeconds: 180,
            note: "Tempo 4010, control excéntrico de 4 segundos",
          },
          {
            id: "bk-nc-4",
            exercise_id: "press_militar_barra",
            name: "Press Militar de Pie con Barra",
            prescription: "4 series x 5 reps",
            restSeconds: 150,
            note: "Empuje vertical con máxima tensión mecánica del deltoides",
          },
        ],
      },
      {
        id: "berserker-nlm-cero-equipo",
        build_id: "guerrero",
        subclass_id: "berserker",
        equipment_mode: "cero_equipo",
        required_trial_id: "trial-guerrero-hierro",
        title: "Berserker Cero Equipo - Fuerza Máxima Calisténica",
        focus: "Superación de ventaja mecánica y unilateralidad para fuerza máxima en suelo/pared",
        estimatedMinutes: 60,
        rank: "A",
        progressionRule: "Progresión por reducción de ventaja mecánica (ángulos más verticales/unilateralidad extrema)",
        source: "Fundamentos Integrados; Anes 2026",
        exercises: [
          {
            id: "bk-nz-1",
            exercise_id: "flexiones_en_pino_pared",
            name: "Flexiones en Pino contra Pared (Handstand Push-Ups)",
            prescription: "5 series x 3-5 reps",
            restSeconds: 180,
            note: "Carga vertical casi 100% peso corporal; apoyar pies en pared",
          },
          {
            id: "bk-nz-2",
            exercise_id: "empuje_posterior_pared",
            name: "Reverse Plank / Wall Press Posterior contra Pared",
            prescription: "5 series x 5 reps (sostén 5s en máxima contracción)",
            restSeconds: 150,
            note: "Presionar codos contra pared para descolgar espalda alta",
          },
          {
            id: "bk-nz-3",
            exercise_id: "pistol_squat_deslizamiento_pared",
            name: "Pistol Squat Asistida en Pared",
            prescription: "4 series x 3-5 reps por pierna",
            restSeconds: 180,
            note: "Unilateralidad estricta deslizando espalda en pared para máxima carga en cuádriceps",
          },
          {
            id: "bk-nz-4",
            exercise_id: "flexiones_arqueras_suelo",
            name: "Flexiones Arqueras en Suelo",
            prescription: "4 series x 5 reps por lado",
            restSeconds: 150,
            note: "Carga asimétrica aumentando el brazo de palanca",
          },
        ],
      },
    ],
  },
  coloso: {
    id: "coloso",
    parentBuildId: "guerrero",
    name: "Coloso",
    tagline: "Hipertrofia, superseries y alto volumen",
    identity:
      "Volumen semanal alto en rangos de 8–12 reps con superseries y drop sets para masa muscular total.",
    recommendedDays: [1, 2, 4, 5],
    restHint: "Descansos 60–90 s · RPE 8–9",
    stats: { fuerza: 92, movilidad: 60, resistencia: 65, agilidad: 50 },
    trialId: "trial-coloso-volumen",
    routines: [
      {
        id: "coloso-titan",
        build_id: "guerrero",
        subclass_id: "coloso",
        equipment_mode: "con_equipo",
        title: "Titán en Construcción",
        focus: "Hipertrofia Full · Volumen Controlado",
        estimatedMinutes: 55,
        rank: "B",
        progressionRule: "Sumar +1 rep por serie hasta alcanzar el tope de rango manteniendo tempo 3-1-1.",
        source: "Fundamentos Integrados · Hipertrofia",
        exercises: [
          {
            id: "cl-t-1",
            exercise_id: "press_banca",
            name: "Press de banca hipertrofia",
            prescription: "4 series × 10 reps",
            restSeconds: 90,
          },
          {
            id: "cl-t-2",
            exercise_id: "remo_alterno",
            name: "Remo con mancuerna / barra controlado",
            prescription: "4 series × 10 por lado",
            restSeconds: 90,
          },
          {
            id: "cl-t-3",
            exercise_id: "sentadilla_trasera",
            name: "Sentadilla trasera en tempo 3-1-1",
            prescription: "4 series × 10 reps",
            restSeconds: 120,
          },
          {
            id: "cl-t-4",
            exercise_id: "fondos",
            name: "Fondos en paralelas al fallo técnico",
            prescription: "4 series × 12 reps",
            restSeconds: 75,
          },
        ],
      },
      {
        id: "coloso-muro",
        build_id: "guerrero",
        subclass_id: "coloso",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-coloso-volumen",
        title: "Muro de Músculo",
        focus: "Alto Volumen (20+ series) · Drop Sets",
        estimatedMinutes: 65,
        rank: "A",
        progressionRule: "Aumentar tonelaje acumulado semanal manteniendo RIR 0–1 en la serie final.",
        source: "Estudio UDCA · Alto Volumen",
        exercises: [
          {
            id: "cl-m-1",
            exercise_id: "sentadilla_trasera",
            name: "Sentadilla trasera con drop-set final",
            prescription: "5 series × 10-12 reps",
            restSeconds: 90,
          },
          {
            id: "cl-m-2",
            exercise_id: "press_banca",
            name: "Press de banca en superserie de empuje",
            prescription: "5 series × 10 reps",
            restSeconds: 90,
          },
          {
            id: "cl-m-3",
            exercise_id: "dominadas",
            name: "Dominadas / jalón volumen dorsal",
            prescription: "5 series × 10 reps",
            restSeconds: 90,
          },
          {
            id: "cl-m-4",
            exercise_id: "press_militar",
            name: "Press militar de alto volumen",
            prescription: "5 series × 12 reps",
            restSeconds: 75,
          },
        ],
      },
      {
        id: "coloso-nlm-con-equipo",
        build_id: "guerrero",
        subclass_id: "coloso",
        equipment_mode: "con_equipo",
        title: "Coloso - Hipertrofia de Alto Volumen",
        focus: "Estudio de hipertrofia sarcomérica y sarcoplasmática con volumen acumulado y estrés metabólico",
        estimatedMinutes: 50,
        rank: "B",
        progressionRule: "Aumento de volumen (series) o carga progresiva dentro de rango RIR 0-1 en ejercicios de aislamiento",
        source: "Estudio UDCA; Anes 2026 / BFIT",
        exercises: [
          {
            id: "cl-nc-1",
            exercise_id: "press_inclinado_mancuernas",
            name: "Press Inclinado con Mancuernas",
            prescription: "4 series x 10-12 reps",
            restSeconds: 90,
            note: "Énfasis en posición alargada y estiramiento de pectorales",
          },
          {
            id: "cl-nc-2",
            exercise_id: "remo_maquina_cerrado",
            name: "Remo en Máquina Agarre Neutral",
            prescription: "4 series x 10-12 reps",
            restSeconds: 90,
            note: "Pausa isométrica de 1s en contracción y tempo 2010",
          },
          {
            id: "cl-nc-3",
            exercise_id: "prensa_cuadriceps_45",
            name: "Prensa de Cuádriceps a 45°",
            prescription: "4 series x 12-15 reps",
            restSeconds: 90,
            note: "Alto volumen sin fatiga sistémica limitante",
          },
          {
            id: "cl-nc-4",
            exercise_id: "pec_deck_maquina",
            name: "Pec Deck / Aperturas en Máquina",
            prescription: "3 series x 15 reps (al fallo RIR 0)",
            restSeconds: 60,
            note: "Aislamiento muscular con acumulación de metabolitos",
          },
        ],
      },
      {
        id: "coloso-nlm-cero-equipo",
        build_id: "guerrero",
        subclass_id: "coloso",
        equipment_mode: "cero_equipo",
        title: "Coloso Cero Equipo - Hipertrofia en Suelo y Pared",
        focus: "Alto volumen calisténico acumulando repeticiones y estrés metabólico en rango alargado",
        estimatedMinutes: 50,
        rank: "B",
        progressionRule: "Incremento del número total de repeticiones o reducción de descansos a 60s",
        source: "Fundamentos Integrados; Anes 2026",
        exercises: [
          {
            id: "cl-nz-1",
            exercise_id: "flexiones_diamante_suelo",
            name: "Flexiones Diamante en Suelo",
            prescription: "4 series x 15-20 reps",
            restSeconds: 75,
            note: "Mayor activación tríceps y pectoral en volumen alto",
          },
          {
            id: "cl-nz-2",
            exercise_id: "pull_over_isometrico_suelo",
            name: "Pull-Over Isométrico contra Suelo (Superman Retracción)",
            prescription: "4 series x 30s de máxima tensión",
            restSeconds: 60,
            note: "Presión continua de codos contra suelo activando dorsal ancho",
          },
          {
            id: "cl-nz-3",
            exercise_id: "sentadilla_sissy_suelo",
            name: "Sentadilla Sissy en Suelo",
            prescription: "4 series x 12-15 reps",
            restSeconds: 75,
            note: "Carga excéntrica en longitud alargada de rectofemoral",
          },
          {
            id: "cl-nz-4",
            exercise_id: "puente_gluteo_elevado_pared",
            name: "Puente de Glúteo Unilateral con Pies en Pared",
            prescription: "3 series x 15 reps por pierna",
            restSeconds: 60,
            note: "Aumento del rango de extensión de cadera con pie alto en pared",
          },
        ],
      },
    ],
  },
  velocista: {
    id: "velocista",
    parentBuildId: "runner",
    name: "Velocista",
    tagline: "Sprints máximos y potencia anaeróbica",
    identity:
      "Aceleración pura, mecánica de zancada explosiva y recuperación completa entre pasadas máximas.",
    recommendedDays: [2, 4, 6],
    restHint: "Descansos 2–3 min · Esfuerzo máximo",
    stats: { fuerza: 60, movilidad: 75, resistencia: 85, agilidad: 95 },
    trialId: "trial-piernas-rayo",
    routines: [
      {
        id: "velocista-impulso",
        build_id: "runner",
        subclass_id: "velocista",
        equipment_mode: "cero_equipo",
        title: "Impulso Eléctrico",
        focus: "Aceleración 60 m · Pliometría de Pierna",
        estimatedMinutes: 40,
        rank: "B",
        progressionRule: "Reducir tiempo en pasadas de 60 m manteniendo recuperación completa de 150 s.",
        source: "Fundamentos Integrados · Aceleración",
        exercises: [
          {
            id: "vl-i-1",
            exercise_id: "activacion_tobillo",
            name: "Drills de técnica, skipping y tobillo",
            prescription: "8 min progresivos",
            restSeconds: 45,
          },
          {
            id: "vl-i-2",
            exercise_id: "sprint_60m",
            name: "Sprints 60 m máxima aceleración",
            prescription: "6 series × 60 m",
            restSeconds: 150,
            note: "Recuperación completa entre sprints",
          },
          {
            id: "vl-i-3",
            exercise_id: "zancadas_salto",
            name: "Zancadas reactivas con salto",
            prescription: "4 series × 10 reps",
            restSeconds: 90,
          },
          {
            id: "vl-i-4",
            exercise_id: "plancha_lateral",
            name: "Plancha lateral estabilidad de cadera",
            prescription: "3 series × 35 s por lado",
            restSeconds: 45,
          },
        ],
      },
      {
        id: "velocista-relampago",
        build_id: "runner",
        subclass_id: "velocista",
        equipment_mode: "cero_equipo",
        required_trial_id: "trial-piernas-rayo",
        title: "Relámpago",
        focus: "Velocidad Máxima 200 m · Potencia Anaeróbica",
        estimatedMinutes: 45,
        rank: "A",
        progressionRule: "Sostener velocidad al 95% en las 5 repeticiones de 200 m sin pérdida técnica.",
        source: "Revue de littérature INSEP 400m",
        exercises: [
          {
            id: "vl-r-1",
            exercise_id: "activacion_tobillo",
            name: "Calentamiento balístico y progresivos",
            prescription: "10 min",
            restSeconds: 45,
          },
          {
            id: "vl-r-2",
            exercise_id: "sprint_200m",
            name: "Sprints 200 m al 95%",
            prescription: "5 series × 200 m",
            restSeconds: 180,
          },
          {
            id: "vl-r-3",
            exercise_id: "sprint_60m",
            name: "Salidas explosivas 60 m",
            prescription: "4 series × 60 m",
            restSeconds: 150,
          },
          {
            id: "vl-r-4",
            exercise_id: "gemelos_excentrico",
            name: "Gemelos excéntricos y reactividad de tendón",
            prescription: "4 series × 15 reps",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "velocista-nlm-con-equipo",
        build_id: "runner",
        subclass_id: "velocista",
        equipment_mode: "con_equipo",
        title: "Velocista - Potencia Anaeróbica y Sprints",
        focus: "Capacidad anaeróbica láctica, sprints de alta intensidad y fuerza explosiva del tren inferior",
        estimatedMinutes: 45,
        rank: "B",
        progressionRule: "Disminución del tiempo en sprints o aumento del pico de potencia W/kg",
        source: "Revue de littérature INSEP 400m; Fundamentos Integrados",
        exercises: [
          {
            id: "vl-nc-1",
            exercise_id: "sprint_repeticiones_pista",
            name: "Sprints de Repetición (100m - 400m)",
            prescription: "4 repeticiones x 400m al 90-95% velocidad máx",
            restSeconds: 300,
            note: "Recuperación incompleta o completa para mantener potencia anaeróbica",
          },
          {
            id: "vl-nc-2",
            exercise_id: "squat_jump_barra",
            name: "Squat Jump / Salto con Carga Ligera",
            prescription: "4 series x 5 reps (30-50% 1RM)",
            restSeconds: 180,
            note: "Máxima tasa de desarrollo de fuerza (RFD) y tiempo de contacto mínimo",
          },
        ],
      },
      {
        id: "velocista-nlm-cero-equipo",
        build_id: "runner",
        subclass_id: "velocista",
        equipment_mode: "cero_equipo",
        title: "Velocista Cero Equipo - Wall Sprints y Pliometría Reactiva",
        focus: "Desarrollo de frecuencia de zancada y potencia explosiva en pared y suelo",
        estimatedMinutes: 45,
        rank: "B",
        progressionRule: "Mayor frecuencia de cambios de pierna por segundo en Wall Sprints",
        source: "Fundamentos Integrados; Apunts Flexibilidad",
        exercises: [
          {
            id: "vl-nz-1",
            exercise_id: "wall_sprints_inclinado",
            name: "Wall Sprints Estacionarios (Manos en Pared 45°)",
            prescription: "6 series x 15s a máxima cadencia",
            restSeconds: 120,
            note: "Aplicación de fuerza horizontal y recobro rápido de pierna libre",
          },
          {
            id: "vl-nz-2",
            exercise_id: "saltos_verticales_cmj",
            name: "Saltos Verticales con Contramovimiento (CMJ)",
            prescription: "5 series x 6 saltos máximos",
            restSeconds: 120,
            note: "Ciclo estiramiento-acortamiento rápido (<250ms)",
          },
        ],
      },
    ],
  },
  maratonista: {
    id: "maratonista",
    parentBuildId: "runner",
    name: "Maratonista",
    tagline: "Fondo largo y economía aeróbica sostenida",
    identity:
      "Motor aeróbico inagotable, eficiencia metabólica de larga distancia y resistencia articular.",
    recommendedDays: [2, 3, 5, 0],
    restHint: "Ritmo constante · Zona 2 y Umbral",
    stats: { fuerza: 50, movilidad: 80, resistencia: 100, agilidad: 80 },
    trialId: "trial-corazon-maraton",
    routines: [
      {
        id: "maratonista-paso",
        build_id: "runner",
        subclass_id: "maratonista",
        equipment_mode: "cero_equipo",
        title: "Paso Constante",
        focus: "Fondo Sostenido · Eficiencia Aeróbica",
        estimatedMinutes: 55,
        rank: "B",
        progressionRule: "Aumentar +5% el kilometraje en Zona 2 sin elevar pulso por encima de VT1.",
        source: "Physical Activity Guidelines ACSM",
        exercises: [
          {
            id: "mr-p-1",
            exercise_id: "activacion_tobillo",
            name: "Movilidad pre-rodaje",
            prescription: "5 min",
            restSeconds: 30,
          },
          {
            id: "mr-p-2",
            exercise_id: "trote_zona2",
            name: "Rodaje continuo en Zona 2 (8–12 km)",
            prescription: "45 min fluidos",
            restSeconds: 60,
          },
          {
            id: "mr-p-3",
            exercise_id: "gemelos_excentrico",
            name: "Fortalecimiento excéntrico de gemelos",
            prescription: "3 series × 15 reps",
            restSeconds: 45,
          },
          {
            id: "mr-p-4",
            exercise_id: "estiramiento_runner",
            name: "Estiramiento post-fondo",
            prescription: "6 min",
            restSeconds: 30,
          },
        ],
      },
      {
        id: "maratonista-sendero",
        build_id: "runner",
        subclass_id: "maratonista",
        equipment_mode: "cero_equipo",
        required_trial_id: "trial-corazon-maraton",
        title: "Sendero Eterno",
        focus: "Tirada Larga (16–24 km) · Ritmo de Carrera",
        estimatedMinutes: 90,
        rank: "A",
        progressionRule: "Mantener ritmo de umbral estable en los bloques finales de 1000 m tras fondo largo.",
        source: "Thèse INSEP 3000m Steeple",
        exercises: [
          {
            id: "mr-s-1",
            exercise_id: "activacion_tobillo",
            name: "Activación de cadera y tobillos",
            prescription: "8 min",
            restSeconds: 30,
          },
          {
            id: "mr-s-2",
            exercise_id: "trote_zona2",
            name: "Tirada larga de fondo continuo",
            prescription: "16–24 km",
            restSeconds: 60,
          },
          {
            id: "mr-s-3",
            exercise_id: "intervalos_vo2",
            name: "Bloques finales a ritmo de umbral",
            prescription: "4 × 1000 m",
            restSeconds: 90,
          },
          {
            id: "mr-s-4",
            exercise_id: "estiramiento_runner",
            name: "Recuperación muscular de piernas",
            prescription: "8 min",
            restSeconds: 30,
          },
        ],
      },
      {
        id: "maratonista-nlm-con-equipo",
        build_id: "runner",
        subclass_id: "maratonista",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-corazon-maraton",
        title: "Maratonista - Fondo Zona 2 y Tolerancia Láctica",
        focus: "Capacidad aeróbica de larga duración, biogénesis mitocondrial y eficiencia neuromuscular",
        estimatedMinutes: 65,
        rank: "A",
        progressionRule: "Incremento progresivo de volumen km/semana manteniendo lactato bajo",
        source: "Thèse INSEP 3000m Steeple; Fundamentos Integrados",
        exercises: [
          {
            id: "mr-nc-1",
            exercise_id: "carrera_fondo_zona2",
            name: "Carrera de Fondo Progresiva Zona 2",
            prescription: "55 min a 60-70% FCmáx",
            restSeconds: 0,
            note: "Oxidación de ácidos grasos y biogénesis mitocondrial mediada por PGC-1α",
          },
          {
            id: "mr-nc-2",
            exercise_id: "entrenamiento_fuerza_resistencia",
            name: "Prensa de Piernas / Zancadas con Mancuernas",
            prescription: "3 series x 20 reps por pierna",
            restSeconds: 60,
            note: "Mejora de la economía de carrera sin generar hipertrofia excesiva",
          },
        ],
      },
      {
        id: "maratonista-nlm-cero-equipo",
        build_id: "runner",
        subclass_id: "maratonista",
        equipment_mode: "cero_equipo",
        required_trial_id: "trial-corazon-maraton",
        title: "Maratonista Cero Equipo - Fondo con Apnea Dinámica y Suelo",
        focus: "Fondo aeróbico de larga duración combinado con protocolos de respiración hipercápnica",
        estimatedMinutes: 65,
        rank: "A",
        progressionRule: "Aumento del número de zancadas en apnea espiratoria (de 20 a 40-60 pasos)",
        source: "Fundamentos Integrados; Hipoventilación Controlada",
        exercises: [
          {
            id: "mr-nz-1",
            exercise_id: "carrera_larga_respiracion_nasal",
            name: "Carrera de Fondo al Aire Libre con Respiración Nasal",
            prescription: "55 min continuos Zona 2",
            restSeconds: 0,
            note: "Inhalación/exhalación nasal estricta para eficiencia oxigenativa",
          },
          {
            id: "mr-nz-2",
            exercise_id: "apnea_dinamica_carrera",
            name: "Bloques de Apnea Dinámica en Carrera Suave",
            prescription: "4 bloques x 4 min (retener 4-6s pulmones vacíos cada 3 respiraciones)",
            restSeconds: 120,
            note: "Estrés hipercápnico controlado para tolerancia de quimiorreceptores",
          },
        ],
      },
    ],
  },
  acrobata: {
    id: "acrobata",
    parentBuildId: "asesino",
    name: "Acróbata",
    tagline: "Skills de calistenia, muscle-up y pino",
    identity:
      "Dominio total del cuerpo en el espacio: fuerza relativa limpia, equilibrio invertido y barra estricta.",
    recommendedDays: [1, 3, 5],
    restHint: "Descansos 2 min · Técnica perfecta",
    stats: { fuerza: 80, movilidad: 90, resistencia: 70, agilidad: 100 },
    trialId: "trial-cuerpo-sombra",
    routines: [
      {
        id: "acrobata-barra",
        build_id: "asesino",
        subclass_id: "acrobata",
        equipment_mode: "con_equipo",
        title: "Dominio de Barra",
        focus: "Fuerza Relativa · Equilibrio Invertido",
        estimatedMinutes: 45,
        rank: "B",
        progressionRule: "Aumentar +1 rep estricta al pecho o +5 s de pino limpio antes de progresar.",
        source: "Fundamentos Integrados · Calistenia",
        exercises: [
          {
            id: "ac-b-1",
            exercise_id: "dominadas_estrictas",
            name: "Dominadas estrictas explosivas al pecho",
            prescription: "5 series × 6 reps",
            restSeconds: 120,
          },
          {
            id: "ac-b-2",
            exercise_id: "pino_libre",
            name: "Práctica de pino libre o en pared",
            prescription: "5 series × 30-40 s",
            restSeconds: 90,
          },
          {
            id: "ac-b-3",
            exercise_id: "flexiones_pica",
            name: "Flexiones en pica elevadas",
            prescription: "4 series × 8-10 reps",
            restSeconds: 90,
          },
          {
            id: "ac-b-4",
            exercise_id: "hollow_body",
            name: "Hollow body hold estricto",
            prescription: "4 series × 45 s",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "acrobata-salto",
        build_id: "asesino",
        subclass_id: "acrobata",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-cuerpo-sombra",
        title: "Salto Acrobático",
        focus: "Muscle-Ups · Pino Libre · Pistol Squat",
        estimatedMinutes: 55,
        rank: "A",
        progressionRule: "Eliminar impulso en muscle-ups y extender sostén en pino libre a 60 s.",
        source: "Fundamentos Integrados · Skills Élite",
        exercises: [
          {
            id: "ac-s-1",
            exercise_id: "muscle_ups",
            name: "Muscle-ups estrictos en barra",
            prescription: "4 series × 3-5 reps",
            restSeconds: 150,
          },
          {
            id: "ac-s-2",
            exercise_id: "pino_libre",
            name: "Pino libre sostenido",
            prescription: "5 series × 45-60 s",
            restSeconds: 120,
          },
          {
            id: "ac-s-3",
            exercise_id: "pistol_squat",
            name: "Sentadilla pistol completa",
            prescription: "4 series × 6 por pierna",
            restSeconds: 90,
          },
          {
            id: "ac-s-4",
            exercise_id: "elevacion_piernas",
            name: "Elevaciones de piernas a la barra",
            prescription: "4 series × 12 reps",
            restSeconds: 75,
          },
        ],
      },
      {
        id: "acrobata-nlm-con-equipo",
        build_id: "asesino",
        subclass_id: "acrobata",
        equipment_mode: "con_equipo",
        title: "Acróbata - Calistenia Avanzada con Anillas/Paralelas",
        focus: "Skills de peso corporal, fuerza unilateral extrema y equilibrio neuromuscular",
        estimatedMinutes: 55,
        rank: "B",
        progressionRule: "Logro de variaciones de menor asistencia o mayor tiempo de sostén en skills",
        source: "Fundamentos Integrados; Anes 2026",
        exercises: [
          {
            id: "ac-nc-1",
            exercise_id: "dominadas_anillas_unilateral",
            name: "Dominadas en Anillas / Asistida a Un Brazo",
            prescription: "4 series x 4-6 reps por brazo",
            restSeconds: 120,
            note: "Tensión en cadena cinética cerrada con inestabilidad de anillas",
          },
          {
            id: "ac-nc-2",
            exercise_id: "pistol_squats_pesp_libre",
            name: "Pistol Squat Libre",
            prescription: "4 series x 6-8 reps por pierna",
            restSeconds: 120,
            note: "Equilibrio unipodal, movilidad de tobillo y fuerza en cuádriceps",
          },
          {
            id: "ac-nc-3",
            exercise_id: "flexiones_en_pino_libres",
            name: "Flexiones en Pino en Paralelas",
            prescription: "4 series x 5-8 reps",
            restSeconds: 150,
            note: "Control del centro de gravedad e inversión espacial",
          },
        ],
      },
      {
        id: "acrobata-nlm-cero-equipo",
        build_id: "asesino",
        subclass_id: "acrobata",
        equipment_mode: "cero_equipo",
        title: "Acróbata Cero Equipo - Equilibrio Unilateral Suelo y Pared",
        focus: "Control corporal extremo, apoyos unilaterales y alineación estricta en suelo/pared",
        estimatedMinutes: 55,
        rank: "B",
        progressionRule: "Mantener la postura sin tocar la pared o aumentar reps unilaterales",
        source: "Fundamentos Integrados; Apunts Flexibilidad",
        exercises: [
          {
            id: "ac-nz-1",
            exercise_id: "flexiones_pseudo_planche_suelo",
            name: "Flexiones Pseudo-Planche en Suelo",
            prescription: "4 series x 8-10 reps",
            restSeconds: 120,
            note: "Inclinación del cuerpo hacia adelante cargando muñecas y deltoides",
          },
          {
            id: "ac-nz-2",
            exercise_id: "isometria_pino_pared_unilateral",
            name: "Pino Estático contra Pared con Apoyo Unilateral",
            prescription: "4 series x 20s por lado",
            restSeconds: 120,
            note: "Transferencia de peso de una mano a otra contra pared",
          },
          {
            id: "ac-nz-3",
            exercise_id: "sentadilla_sissy_unilateral_suelo",
            name: "Sentadilla Unilateral Deslizante en Pared",
            prescription: "4 series x 6-8 reps por pierna",
            restSeconds: 90,
            note: "Deslizar espalda en pared bajando a una sola pierna con control excéntrico",
          },
        ],
      },
    ],
  },
  sombrio: {
    id: "sombrio",
    parentBuildId: "asesino",
    name: "Sombrío",
    tagline: "HIIT explosivo, reflejos y agilidad reactiva",
    identity:
      "Transiciones ultrarrápidas, alta densidad metabólica y explosividad en cada movimiento.",
    recommendedDays: [1, 4, 6],
    restHint: "Intervalos cortos · Máxima intensidad",
    stats: { fuerza: 72, movilidad: 85, resistencia: 80, agilidad: 98 },
    trialId: "trial-reflejos-sombra",
    routines: [
      {
        id: "sombrio-rafaga",
        build_id: "asesino",
        subclass_id: "sombrio",
        equipment_mode: "cero_equipo",
        title: "Ráfaga Silenciosa",
        focus: "HIIT Pliométrico · Agilidad Reactiva",
        estimatedMinutes: 35,
        rank: "B",
        progressionRule: "Aumentar cadencia en cada bloque manteniendo amortiguación limpia y sin ruido.",
        source: "Fundamentos Integrados · HIIT",
        exercises: [
          {
            id: "sm-r-1",
            exercise_id: "flexiones_explosivas",
            name: "Flexiones explosivas con despegue",
            prescription: "5 series × 8 reps",
            restSeconds: 60,
          },
          {
            id: "sm-r-2",
            exercise_id: "burpees",
            name: "Burpees en bloques de velocidad",
            prescription: "4 series × 15 reps",
            restSeconds: 60,
          },
          {
            id: "sm-r-3",
            exercise_id: "zancadas_salto",
            name: "Zancadas alternas con salto",
            prescription: "4 series × 14 reps",
            restSeconds: 60,
          },
          {
            id: "sm-r-4",
            exercise_id: "mountain_climbers",
            name: "Mountain climbers a máxima cadencia",
            prescription: "4 series × 45 s",
            restSeconds: 45,
          },
        ],
      },
      {
        id: "sombrio-danza",
        build_id: "asesino",
        subclass_id: "sombrio",
        equipment_mode: "cero_equipo",
        required_trial_id: "trial-reflejos-sombra",
        title: "Danza de Filos",
        focus: "Velocidad Contrarreloj · Potencia Letal",
        estimatedMinutes: 45,
        rank: "A",
        progressionRule: "Recortar el tiempo total del bloque de burpees o aumentar repeticiones en 5 min.",
        source: "Estudio Apunts RSI · Potencia",
        exercises: [
          {
            id: "sm-d-1",
            exercise_id: "burpees",
            name: "Bloque contrarreloj de burpees",
            prescription: "50–75 reps en < 5 min",
            restSeconds: 90,
          },
          {
            id: "sm-d-2",
            exercise_id: "sprint_60m",
            name: "Aceleraciones cortas reactivas",
            prescription: "6 series × 60 m",
            restSeconds: 90,
          },
          {
            id: "sm-d-3",
            exercise_id: "flexiones_explosivas",
            name: "Flexiones con palmada / despegue",
            prescription: "4 series × 10 reps",
            restSeconds: 60,
          },
          {
            id: "sm-d-4",
            exercise_id: "elevacion_piernas",
            name: "Elevaciones de piernas dinámicas",
            prescription: "4 series × 15 reps",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "sombrio-nlm-con-equipo",
        build_id: "asesino",
        subclass_id: "sombrio",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-reflejos-sombra",
        title: "Sombrío - Pliometría Reactiva y HIIT Explosivo",
        focus: "Entrenamiento de potencia máxima reactiva, saltos en profundidad y HIIT metabólico",
        estimatedMinutes: 60,
        rank: "A",
        progressionRule: "Reducción del tiempo de contacto en suelo (RSI) o incremento de altura de salto",
        source: "Estudio Apunts RSI; Fundamentos Integrados",
        exercises: [
          {
            id: "sm-nc-1",
            exercise_id: "drop_jump_cajon",
            name: "Drop Jump desde Cajón (30-45 cm)",
            prescription: "5 series x 5 saltos",
            restSeconds: 150,
            note: "Buscar tiempo de contacto mínimo (<200ms) e índice RSI máximo",
          },
          {
            id: "sm-nc-2",
            exercise_id: "hiit_remo_concept2",
            name: "Intervalos HIIT en Remo ergómetro",
            prescription: "6 intervalos x 30s all-out / 60s descanso",
            restSeconds: 60,
            note: "Saturación glucolítica y llenado diastólico cardíaco máximo",
          },
        ],
      },
      {
        id: "sombrio-nlm-cero-equipo",
        build_id: "asesino",
        subclass_id: "sombrio",
        equipment_mode: "cero_equipo",
        required_trial_id: "trial-reflejos-sombra",
        title: "Sombrío Cero Equipo - Pliometría Reactiva Pared y Skaters",
        focus: "Rechazos explosivos contra pared, saltos laterales y burpees en espacio reducido",
        estimatedMinutes: 60,
        rank: "A",
        progressionRule: "Aumento de la distancia de salto lateral o velocidad de rechazo en pared",
        source: "Fundamentos Integrados; Apunts Flexibilidad",
        exercises: [
          {
            id: "sm-nz-1",
            exercise_id: "rechazo_pliometrico_pared",
            name: "Rechazo Pliométrico con Manos contra Pared",
            prescription: "5 series x 8 rechazos explosivos",
            restSeconds: 120,
            note: "Dejarse caer hacia pared y empujar explosivamente con contacto mínimo",
          },
          {
            id: "sm-nz-2",
            exercise_id: "skaters_laterales_explosivos",
            name: "Skaters Laterales Explosivos en Suelo",
            prescription: "5 series x 10 saltos por lado",
            restSeconds: 90,
            note: "Salto lateral unipodal con absorción excéntrica y amortiguación rápida",
          },
          {
            id: "sm-nz-3",
            exercise_id: "burpees_estrictos_suelo",
            name: "Burpees Estrictos a Alta Cadencia",
            prescription: "4 series x 15 reps",
            restSeconds: 60,
            note: "Circuito metabólico en suelo de máxima densidad",
          },
        ],
      },
    ],
  },
  meditador: {
    id: "meditador",
    parentBuildId: "monje",
    name: "Meditador",
    tagline: "Respiración profunda, calma y recuperación",
    identity:
      "Regulación del sistema nervioso, foco mental sostenido y descarga consciente para rendir mejor.",
    recommendedDays: [0, 2, 4, 6],
    restHint: "Ritmo lento · Respiración nasal",
    stats: { fuerza: 38, movilidad: 98, resistencia: 70, agilidad: 72 },
    trialId: "trial-mente-serrana",
    routines: [
      {
        id: "meditador-voz",
        build_id: "monje",
        subclass_id: "meditador",
        equipment_mode: "cero_equipo",
        title: "Voz del Silencio",
        focus: "Respiración Guiada · Descarga Neural",
        estimatedMinutes: 30,
        rank: "B",
        progressionRule: "Prolongar la fase exhalatoria sin tensión ni sensación de ahogo.",
        source: "RespiRelax INSEP · Tono Vagal",
        exercises: [
          {
            id: "md-v-1",
            exercise_id: "respiracion_478",
            name: "Respiración diafragmática 4-7-8",
            prescription: "10 min continuos",
            restSeconds: 30,
          },
          {
            id: "md-v-2",
            exercise_id: "cat_cow",
            name: "Flujo torácico y columna lenta",
            prescription: "5 min fluidos",
            restSeconds: 30,
          },
          {
            id: "md-v-3",
            exercise_id: "descompresion_lumbar",
            name: "Descompresión lumbar consciente",
            prescription: "6 min",
            restSeconds: 30,
          },
          {
            id: "md-v-4",
            exercise_id: "sentadilla_profunda_hold",
            name: "Sentadilla profunda respirada",
            prescription: "3 series × 60 s",
            restSeconds: 45,
          },
        ],
      },
      {
        id: "meditador-sueno",
        build_id: "monje",
        subclass_id: "meditador",
        equipment_mode: "cero_equipo",
        required_trial_id: "trial-mente-serrana",
        title: "Sueño del Sabio",
        focus: "Enfoque Profundo · Recuperación Total",
        estimatedMinutes: 40,
        rank: "A",
        progressionRule: "Sostener 20 min de respiración nasal silenciosa + equilibrio unipodal estable.",
        source: "A52 Breath Review · Recuperación",
        exercises: [
          {
            id: "md-s-1",
            exercise_id: "respiracion_478",
            name: "Práctica extendida de meditación y respiración",
            prescription: "20 min continuos",
            restSeconds: 30,
          },
          {
            id: "md-s-2",
            exercise_id: "equilibrio_unipodal",
            name: "Equilibrio consciente unipodal",
            prescription: "4 series × 45 s por lado",
            restSeconds: 45,
          },
          {
            id: "md-s-3",
            exercise_id: "cat_cow",
            name: "Movilidad articular suave",
            prescription: "6 min",
            restSeconds: 30,
          },
          {
            id: "md-s-4",
            exercise_id: "descompresion_lumbar",
            name: "Relajación cervical y lumbar",
            prescription: "8 min",
            restSeconds: 30,
          },
        ],
      },
      {
        id: "meditador-nlm-con-equipo",
        build_id: "monje",
        subclass_id: "meditador",
        equipment_mode: "con_equipo",
        title: "Meditador - Descarga Neural y Coherencia Cardíaca",
        focus: "Modulación del sistema nervioso autónomo, maximización de HRV y modulación de cortisol",
        estimatedMinutes: 45,
        rank: "B",
        progressionRule: "Incremento del índice de variabilidad de la frecuencia cardíaca (HRV / LnRMSSD)",
        source: "RespiRelax / Coherencia Cardíaca INSEP; A52 Breath Review",
        exercises: [
          {
            id: "md-nc-1",
            exercise_id: "coherencia_cardiaca_respirelax",
            name: "Respiración de Resonancia / Coherencia Cardíaca 5.5s/5.5s",
            prescription: "3 sesiones diarias x 5 min (6 resp/min)",
            restSeconds: 0,
            note: "Regulación del tono vagal y preservación del eje neuroendocrino post-esfuerzo",
          },
          {
            id: "md-nc-2",
            exercise_id: "respiracion_cuadrada_box",
            name: "Respiración Cuadrada (Box Breathing 4-4-4-4)",
            prescription: "5 min (4s inh - 4s ret - 4s exh - 4s ret)",
            restSeconds: 0,
            note: "Estabilización de noradrenalina en corteza prefrontal manteniendo alerta calma",
          },
        ],
      },
      {
        id: "meditador-nlm-cero-equipo",
        build_id: "monje",
        subclass_id: "meditador",
        equipment_mode: "cero_equipo",
        title: "Meditador Cero Equipo - Control Respiratorio en Pared/Suelo",
        focus: "Técnicas de desaceleración del flujo nasal y retención en reposo sobre suelo/pared",
        estimatedMinutes: 45,
        rank: "B",
        progressionRule: "Sensación sostenida de hambre de aire suave con vasodilatación periférica",
        source: "Hipoventilación en Reposo; Suspiro Fisiológico",
        exercises: [
          {
            id: "md-nz-1",
            exercise_id: "hipoventilacion_reposo_suelo",
            name: "Reducción de Volumen Respiratorio en Reposo",
            prescription: "2 bloques x 5 min",
            restSeconds: 60,
            note: "Ralentizar entrada nasal reduciendo volumen 15-20% para generar suave hambre de aire",
          },
          {
            id: "md-nz-2",
            exercise_id: "suspiro_fisiologico_postura_pared",
            name: "Suspiro Fisiológico Sentado contra Pared",
            prescription: "5 min intermitentes (doble inhalación nasal + exhalación oral larga)",
            restSeconds: 30,
            note: "Corte agudo de picos de catecolaminas y relajación muscular",
          },
        ],
      },
    ],
  },
  articulador: {
    id: "articulador",
    parentBuildId: "monje",
    name: "Articulador",
    tagline: "Movilidad extrema, splits y rango articular",
    identity:
      "Fuerza en ángulos extremos, apertura profunda de cadera/hombros y articulaciones invencibles.",
    recommendedDays: [1, 3, 5, 0],
    restHint: "Pausas en rango final · Control activo",
    stats: { fuerza: 45, movilidad: 100, resistencia: 60, agilidad: 80 },
    trialId: "trial-cuerpo-junco",
    routines: [
      {
        id: "articulador-senda",
        build_id: "monje",
        subclass_id: "articulador",
        equipment_mode: "con_equipo",
        title: "Senda Flexible",
        focus: "Cadera · Hombros · Movilidad Activa",
        estimatedMinutes: 40,
        rank: "B",
        progressionRule: "Aumentar +5 s en ángulos finales manteniendo control activo y respiración calma.",
        source: "Apunts Flexibilidad · Movilidad Activa",
        exercises: [
          {
            id: "ar-s-1",
            exercise_id: "worlds_greatest_stretch",
            name: "World's Greatest Stretch con rotación",
            prescription: "4 series × 6 por lado",
            restSeconds: 45,
          },
          {
            id: "ar-s-2",
            exercise_id: "sentadilla_profunda_hold",
            name: "Malasana profunda con apertura",
            prescription: "4 series × 60 s",
            restSeconds: 45,
          },
          {
            id: "ar-s-3",
            exercise_id: "rotacion_hombro",
            name: "Rotaciones externas de hombro",
            prescription: "4 series × 15 por lado",
            restSeconds: 45,
          },
          {
            id: "ar-s-4",
            exercise_id: "dead_hang",
            name: "Cuelgue escapular de apertura torácica",
            prescription: "3 series × 45 s",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "articulador-loto",
        build_id: "monje",
        subclass_id: "articulador",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-cuerpo-junco",
        title: "Flor de Loto",
        focus: "Splits · Rango Completo de Élite",
        estimatedMinutes: 50,
        rank: "A",
        progressionRule: "Profundizar la apertura de cadera y sostener 75 s sin compensación lumbar.",
        source: "Apunts Flexibilidad · Rango Extremo",
        exercises: [
          {
            id: "ar-l-1",
            exercise_id: "sentadilla_profunda_hold",
            name: "Progresión profunda de splits y cadera",
            prescription: "4 series × 75 s",
            restSeconds: 60,
          },
          {
            id: "ar-l-2",
            exercise_id: "worlds_greatest_stretch",
            name: "Secuencia integral profunda",
            prescription: "4 series × 8 por lado",
            restSeconds: 45,
          },
          {
            id: "ar-l-3",
            exercise_id: "puente_gluteo",
            name: "Extensión de cadera y puente completo",
            prescription: "4 series × 12 reps",
            restSeconds: 45,
          },
          {
            id: "ar-l-4",
            exercise_id: "dead_hang",
            name: "Cuelgue activo y descompresión",
            prescription: "4 series × 50 s",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "articulador-nlm-con-equipo",
        build_id: "monje",
        subclass_id: "articulador",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-cuerpo-junco",
        title: "Articulador - Movilidad Activa y Rango Extremo",
        focus: "Facilitación neuromuscular propioceptiva (FNP), elongación dinámica y flexibilidad activa",
        estimatedMinutes: 60,
        rank: "A",
        progressionRule: "Incremento del rango de movimiento articular (ROM) medido en cm o grados",
        source: "Apunts Flexibilidad DYN vs STA; Fundamentos Integrados",
        exercises: [
          {
            id: "ar-nc-1",
            exercise_id: "flexibilidad_dinamica_secuencia",
            name: "Protocolo Dinámico de Flexibilidad (DYN 2s/1s)",
            prescription: "8 posiciones x 30s efectivos (2s elongación / 1s cese)",
            restSeconds: 20,
            note: "Aumento del índice de fuerza reactiva (RSI) e inhibición del reflejo miotático sin pérdida de potencia",
          },
          {
            id: "ar-nc-2",
            exercise_id: "fnp_contraccion_relajacion",
            name: "Facilitación Neuromuscular Propioceptiva (FNP)",
            prescription: "4 series x (6s isometría + 30s estiramiento pasivo)",
            restSeconds: 45,
            note: "Inhibición autógena mediante contracción del agonista/antagonista",
          },
        ],
      },
      {
        id: "articulador-nlm-cero-equipo",
        build_id: "monje",
        subclass_id: "articulador",
        equipment_mode: "cero_equipo",
        required_trial_id: "trial-cuerpo-junco",
        title: "Articulador Cero Equipo - Movilidad Extrema en Pared",
        focus: "Aperturas y elongación profunda usando la gravedad y la pared como tope mecánico",
        estimatedMinutes: 60,
        rank: "A",
        progressionRule: "Mayor apertura de cadera o acercamiento de pelvis a la pared",
        source: "Fundamentos Integrados; Apunts Flexibilidad",
        exercises: [
          {
            id: "ar-nz-1",
            exercise_id: "couch_stretch_angulo_pared",
            name: "Couch Stretch en Ángulo Suelo-Pared",
            prescription: "3 series x 45s por pierna",
            restSeconds: 30,
            note: "Estiramiento profundo de psoas-ilíaco y cuádriceps apoyando rodilla en esquina",
          },
          {
            id: "ar-nz-2",
            exercise_id: "pancake_apertura_aductores_pared",
            name: "Pancake / Apertura de Aductores Vertical en Pared",
            prescription: "4 series x 60s",
            restSeconds: 30,
            note: "Tumbado boca arriba con piernas extendidas en pared dejando caer peso por gravedad",
          },
          {
            id: "ar-nz-3",
            exercise_id: "apertura_pectoral_contra_pared",
            name: "Apertura Pectoral Unilateral en Pared",
            prescription: "3 series x 45s por brazo",
            restSeconds: 30,
            note: "Brazo extendido a 90° apoyado en pared rotando torso paulatinamente",
          },
        ],
      },
    ],
  },
  cruzado: {
    id: "cruzado",
    parentBuildId: "paladin",
    name: "Cruzado",
    tagline: "Circuitos tipo CrossFit / Hyrox de alta densidad",
    identity:
      "Motor híbrido imparable: transiciones entre carrera, swings, acarreos pesados y potencia funcional.",
    recommendedDays: [1, 2, 4, 5],
    restHint: "Alta densidad · Descansos cortos",
    stats: { fuerza: 88, movilidad: 68, resistencia: 92, agilidad: 77 },
    trialId: "trial-corazon-cruzado",
    routines: [
      {
        id: "cruzado-forja",
        build_id: "paladin",
        subclass_id: "cruzado",
        equipment_mode: "con_equipo",
        title: "Forja del Cruzado",
        focus: "Swings · Farmer Carry · Circuito Híbrido",
        estimatedMinutes: 45,
        rank: "B",
        progressionRule: "Aumentar carga en acarreos o reducir tiempo total de las rondas.",
        source: "Fundamentos Integrados · Híbrido",
        exercises: [
          {
            id: "cr-f-1",
            exercise_id: "kettlebell_swings",
            name: "Kettlebell swings potentes",
            prescription: "5 rondas × 20 reps",
            restSeconds: 60,
          },
          {
            id: "cr-f-2",
            exercise_id: "paseo_granjero",
            name: "Paseo del granjero pesado",
            prescription: "4 rondas × 50 m",
            restSeconds: 75,
          },
          {
            id: "cr-f-3",
            exercise_id: "sentadilla_goblet",
            name: "Sentadilla goblet en circuito",
            prescription: "4 rondas × 15 reps",
            restSeconds: 60,
          },
          {
            id: "cr-f-4",
            exercise_id: "burpees",
            name: "Burpees de cierre metabólico",
            prescription: "4 rondas × 12 reps",
            restSeconds: 75,
          },
        ],
      },
      {
        id: "cruzado-batalla",
        build_id: "paladin",
        subclass_id: "cruzado",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-corazon-cruzado",
        title: "Batalla del Bastión",
        focus: "Simulación Hyrox · Carrera + Carga",
        estimatedMinutes: 55,
        rank: "A",
        progressionRule: "Sostener transiciones de 60 s entre estaciones sin bajar el ritmo de carrera.",
        source: "Fundamentos Integrados · Hyrox",
        exercises: [
          {
            id: "cr-b-1",
            exercise_id: "trote_zona2",
            name: "Intervalos de carrera entre estaciones",
            prescription: "4 × 1000 m",
            restSeconds: 60,
          },
          {
            id: "cr-b-2",
            exercise_id: "kettlebell_swings",
            name: "Kettlebell swings de umbral",
            prescription: "4 × 25 reps",
            restSeconds: 60,
          },
          {
            id: "cr-b-3",
            exercise_id: "paseo_granjero",
            name: "Farmer carry largo continuo",
            prescription: "4 × 100 m",
            restSeconds: 90,
          },
          {
            id: "cr-b-4",
            exercise_id: "zancadas_caminando",
            name: "Zancadas caminando con carga",
            prescription: "4 × 24 pasos",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "cruzado-nlm-con-equipo",
        build_id: "paladin",
        subclass_id: "cruzado",
        equipment_mode: "con_equipo",
        title: "Cruzado - Circuitos Híbridos Fuerza y Cardio",
        focus: "Acondicionamiento metabólico concurrente, alta demanda cardiopulmonar y fuerza",
        estimatedMinutes: 55,
        rank: "B",
        progressionRule: "Reducción del tiempo total en completar las 4 vueltas del circuito",
        source: "Fundamentos Integrados; Thèse 400m",
        exercises: [
          {
            id: "cr-nc-1",
            exercise_id: "circuito_hibrido_fuerza_cardio",
            name: "Circuito Híbrido: Sentadilla + Press + Bici",
            prescription: "4 series x (10 sentadillas + 10 press + 1 min bici alta intensidad)",
            restSeconds: 90,
            note: "Combinación de fuerza y estímulo hemodinámico sostenido",
          },
          {
            id: "cr-nc-2",
            exercise_id: "peso_muerto_barra",
            name: "Peso Muerto con Barra",
            prescription: "4 series x 8 reps (75% 1RM)",
            restSeconds: 120,
            note: "Reclutamiento masivo de cadena posterior",
          },
        ],
      },
      {
        id: "cruzado-nlm-cero-equipo",
        build_id: "paladin",
        subclass_id: "cruzado",
        equipment_mode: "cero_equipo",
        title: "Cruzado Cero Equipo - Circuito Metabólico Suelo/Pared",
        focus: "Circuito de alta densidad combinando empuje, tracción, salto y carrera estacionaria",
        estimatedMinutes: 55,
        rank: "B",
        progressionRule: "Completar 4 rondas sin pausas intra-circuito",
        source: "Fundamentos Integrados; NerdFitness",
        exercises: [
          {
            id: "cr-nz-1",
            exercise_id: "circuito_metabolico_suelo",
            name: "Circuito Metabólico: Burpees + Wall Sprints + Skaters",
            prescription: "4 rondas de (10 burpees + 20s Wall Sprints + 10 Skaters por lado)",
            restSeconds: 90,
            note: "Elevación extrema de frecuencia cardíaca e intercambio de CO2",
          },
          {
            id: "cr-nz-2",
            exercise_id: "flexiones_arqueras_suelo_cruzado",
            name: "Flexiones Arqueras en Suelo",
            prescription: "3 series x 8 reps por lado",
            restSeconds: 60,
            note: "Fuerza de empuje asimétrica",
          },
        ],
      },
    ],
  },
  guardian: {
    id: "guardian",
    parentBuildId: "paladin",
    name: "Guardián",
    tagline: "Core pesado, estabilidad y blindaje articular",
    identity:
      "Estabilidad inquebrantable bajo carga: planchas lastradas, antirotación y prevención total de lesiones.",
    recommendedDays: [1, 3, 5, 6],
    restHint: "Control postural · Tensión constante",
    stats: { fuerza: 85, movilidad: 78, resistencia: 85, agilidad: 72 },
    trialId: "trial-muro-escudos",
    routines: [
      {
        id: "guardian-vanguardia",
        build_id: "paladin",
        subclass_id: "guardian",
        equipment_mode: "con_equipo",
        title: "Vanguardia Sólida",
        focus: "Core Lastrado · Anti-Rotación",
        estimatedMinutes: 45,
        rank: "B",
        progressionRule: "Incrementar lastre en plancha +2.5 kg manteniendo pelvis neutra.",
        source: "Fundamentos Integrados · McGill",
        exercises: [
          {
            id: "gd-v-1",
            exercise_id: "plancha_frontal",
            name: "Plancha frontal con lastre",
            prescription: "4 series × 60 s",
            restSeconds: 60,
          },
          {
            id: "gd-v-2",
            exercise_id: "plancha_lateral",
            name: "Plancha lateral anti-rotación",
            prescription: "4 series × 40 s por lado",
            restSeconds: 45,
          },
          {
            id: "gd-v-3",
            exercise_id: "bear_crawl",
            name: "Bear crawl lento controlado",
            prescription: "4 series × 40 s",
            restSeconds: 60,
          },
          {
            id: "gd-v-4",
            exercise_id: "remo_alterno",
            name: "Remo unilateral estable",
            prescription: "4 series × 12 por lado",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "guardian-bastion",
        build_id: "paladin",
        subclass_id: "guardian",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-muro-escudos",
        title: "Bastión de Acero",
        focus: "Resistencia de Core Élite · Acarreos",
        estimatedMinutes: 55,
        rank: "A",
        progressionRule: "Sostener 90 s con ≥25% PC y acarreos asimétricos sin inclinación de tronco.",
        source: "Anes 2026 / McGill",
        exercises: [
          {
            id: "gd-b-1",
            exercise_id: "plancha_frontal",
            name: "Plancha frontal pesada de resistencia",
            prescription: "4 series × 90 s",
            restSeconds: 90,
          },
          {
            id: "gd-b-2",
            exercise_id: "paseo_granjero",
            name: "Acarreo asimétrico / farmer carry pesado",
            prescription: "5 series × 60 m",
            restSeconds: 75,
          },
          {
            id: "gd-b-3",
            exercise_id: "puente_gluteo",
            name: "Puente de glúteo con carga y pausa",
            prescription: "4 series × 15 reps",
            restSeconds: 60,
          },
          {
            id: "gd-b-4",
            exercise_id: "flexiones_estrictas",
            name: "Flexiones estrictas en tempo lento",
            prescription: "4 series × 15 reps",
            restSeconds: 60,
          },
        ],
      },
      {
        id: "guardian-nlm-con-equipo",
        build_id: "paladin",
        subclass_id: "guardian",
        equipment_mode: "con_equipo",
        required_trial_id: "trial-muro-escudos",
        title: "Guardián - Core Pesado y Estabilidad Anti-Rotación",
        focus: "Rigidez del core, resistencia a fuerzas cortantes y rigidez tendinosa extrema",
        estimatedMinutes: 60,
        rank: "A",
        progressionRule: "Aumento del tiempo de sostén en cargas isométricas o resistencia de polea",
        source: "Fundamentos Integrados; Anes 2026 / McGill",
        exercises: [
          {
            id: "gd-nc-1",
            exercise_id: "press_pallof_polea",
            name: "Press Pallof en Polea (Anti-Rotación)",
            prescription: "4 series x 10 reps por lado (sostén 3s)",
            restSeconds: 90,
            note: "Resistencia activa a la rotación del tronco",
          },
          {
            id: "gd-nc-2",
            exercise_id: "paseo_del_granjero_unilateral",
            name: "Paseo del Granjero Unilateral (Suitcase Carry)",
            prescription: "4 series x 30 metros por lado",
            restSeconds: 90,
            note: "Anti-flexión lateral del tronco bajo carga asimétrica pesada",
          },
          {
            id: "gd-nc-3",
            exercise_id: "wall_sit_pesado_disco",
            name: "Sentadilla Isométrica (Wall Sit) con Disco",
            prescription: "4 series x 45s (rodillas a 90°)",
            restSeconds: 90,
            note: "Isometría pesada de larga duración para rigidez del tendón rotuliano",
          },
        ],
      },
      {
        id: "guardian-nlm-cero-equipo",
        build_id: "paladin",
        subclass_id: "guardian",
        equipment_mode: "cero_equipo",
        required_trial_id: "trial-muro-escudos",
        title: "Guardián Cero Equipo - Estabilidad Estricta Suelo y Pared",
        focus: "Anti-rotación, anti-extensión y fortalecimiento tendinoso exclusivo en suelo/pared",
        estimatedMinutes: 60,
        rank: "A",
        progressionRule: "Mayor tiempo de sostén isométrico sin pérdida de alineación",
        source: "Fundamentos Integrados; Anes 2026",
        exercises: [
          {
            id: "gd-nz-1",
            exercise_id: "plancha_lateral_unilateral_suelo",
            name: "Plancha Lateral en Suelo con Elevación de Pierna",
            prescription: "4 series x 45s por lado",
            restSeconds: 75,
            note: "Resistencia a la flexión lateral e integración de oblicuos",
          },
          {
            id: "gd-nz-2",
            exercise_id: "wall_sit_unilateral_pared",
            name: "Sentadilla Isométrica Unilateral en Pared (Wall Sit)",
            prescription: "4 series x 45s por pierna",
            restSeconds: 90,
            note: "70-85% MVC en tendón rotuliano al sostener peso en una sola pierna",
          },
          {
            id: "gd-nz-3",
            exercise_id: "plancha_caminata_manos_suelo",
            name: "Plancha con Caminata de Manos (Anti-Extensión)",
            prescription: "4 series x 8-10 reps",
            restSeconds: 75,
            note: "Alejar manos en suelo aumentando la palanca sobre la pared abdominal",
          },
        ],
      },
    ],
  },
};

export function getSubclassesForBuild(buildId: BuildId): SubclassSpec[] {
  return SUBCLASS_IDS.map((id) => SUBCLASSES[id]).filter(
    (s) => s.parentBuildId === buildId
  );
}

export function getSubclassMastery(sessionsCount: number): {
  title: string;
  nextThreshold: number | null;
} {
  if (sessionsCount >= 15) return { title: "Maestro de Subclase", nextThreshold: null };
  if (sessionsCount >= 8) return { title: "Veterano", nextThreshold: 15 };
  if (sessionsCount >= 3) return { title: "Adepto", nextThreshold: 8 };
  return { title: "Iniciado", nextThreshold: 3 };
}

// ============================================================
// FASE 3: Economía semanal, multiplicador de maestría y Combate
// ============================================================

export const EQUIPPED_MASTERY_MULTIPLIER = 1.5;
export const CROSS_TRAINING_MASTERY_MULTIPLIER = 1.0;
export const WEEKLY_FULL_SESSIONS_CAP = 3;
export const WEEKLY_SOFT_CAP_SESSIONS = 5;
export const FATIGUE_CONSECUTIVE_DAYS_THRESHOLD = 6;

export interface SessionEconomyEvaluation {
  weekStartStr: string;
  weeklySessionsCount: number;
  weeklyXpEarned: number;
  sameRoutineToday: boolean;
  consecutiveIntenseDays: number;
  isFatigued: boolean;
  xpMultiplier: number;
  goldMultiplier: number;
  adjustedBaseXp: number;
  adjustedBaseGold: number;
  tierLabel: string;
  masteryMultiplier: number;
}

export interface CombatPowerProfile {
  primaryLabel: string;
  primaryValue: number;
  baseMultiplier: number;
  masteryBonusPct: number;
  combatPower: number;
  passiveNote: string;
}

export function getWeekStartDateStr(date = new Date()): string {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffToMonday = (local.getDay() + 6) % 7;
  local.setDate(local.getDate() - diffToMonday);
  return getLocalDateStr(local);
}

export function getConsecutiveIntenseTrainingDays(
  logs: Array<{ build_id: BuildId; completed_at: string }>,
  now = new Date()
): number {
  const intenseDateSet = new Set(
    logs
      .filter((l) => l.build_id !== "monje")
      .map((l) => getLocalDateStr(new Date(l.completed_at)))
  );

  if (intenseDateSet.size === 0) return 0;

  const todayStr = getLocalDateStr(now);
  const cursor = parseLocalDate(todayStr);

  // If user hasn't logged today yet, check streak ending yesterday
  if (!intenseDateSet.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (intenseDateSet.has(getLocalDateStr(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function evaluateSessionEconomy(params: {
  logs: Array<{
    build_id: BuildId;
    routine_id: string;
    xp_awarded: number;
    completed_at: string;
  }>;
  activeBuild: BuildId;
  routineBuildId: BuildId;
  routineId: string;
  baseXp: number;
  baseGold: number;
  now?: Date;
}): SessionEconomyEvaluation {
  const now = params.now ?? new Date();
  const todayStr = getLocalDateStr(now);
  const weekStartStr = getWeekStartDateStr(now);

  const weeklyLogs = params.logs.filter(
    (l) => getLocalDateStr(new Date(l.completed_at)) >= weekStartStr
  );

  const weeklySessionsCount = weeklyLogs.length;
  const weeklyXpEarned = weeklyLogs.reduce((acc, l) => acc + (l.xp_awarded ?? 0), 0);

  const sameRoutineToday = weeklyLogs.some(
    (l) =>
      l.routine_id === params.routineId &&
      getLocalDateStr(new Date(l.completed_at)) === todayStr
  );

  const consecutiveIntenseDays = getConsecutiveIntenseTrainingDays(params.logs, now);
  const isFatigued =
    consecutiveIntenseDays >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD &&
    params.routineBuildId !== "monje";

  let xpMultiplier = 1;
  let goldMultiplier = 1;
  let tierLabel = "Semana óptima (100%)";

  if (weeklySessionsCount >= WEEKLY_SOFT_CAP_SESSIONS) {
    xpMultiplier = 0.25;
    goldMultiplier = 0;
    tierLabel = "Tope semanal alcanzado (25% XP · 0 G)";
  } else if (sameRoutineToday) {
    xpMultiplier = 0.25;
    goldMultiplier = 0.25;
    tierLabel = "Rutina repetida hoy (25%)";
  } else if (weeklySessionsCount >= WEEKLY_FULL_SESSIONS_CAP) {
    xpMultiplier = 0.5;
    goldMultiplier = 0.5;
    tierLabel = "Rendimiento decreciente (50%)";
  }

  if (isFatigued) {
    xpMultiplier = Math.max(0.15, Math.round(xpMultiplier * 0.8 * 100) / 100);
    tierLabel = `${tierLabel} · Fatiga (-20% XP)`;
  }

  const adjustedBaseXp = Math.max(1, Math.round(params.baseXp * xpMultiplier));
  const adjustedBaseGold = Math.round(params.baseGold * goldMultiplier);
  const masteryMultiplier =
    params.routineBuildId === params.activeBuild
      ? EQUIPPED_MASTERY_MULTIPLIER
      : CROSS_TRAINING_MASTERY_MULTIPLIER;

  return {
    weekStartStr,
    weeklySessionsCount,
    weeklyXpEarned,
    sameRoutineToday,
    consecutiveIntenseDays,
    isFatigued,
    xpMultiplier,
    goldMultiplier,
    adjustedBaseXp,
    adjustedBaseGold,
    tierLabel,
    masteryMultiplier,
  };
}

export function getCombatPowerProfile(params: {
  buildId: BuildId;
  stats: BuildStatProfile;
  masteryPoints: number;
}): CombatPowerProfile {
  const { buildId, stats, masteryPoints } = params;

  const masteryBonusPct =
    masteryPoints >= 15
      ? 20
      : masteryPoints >= 8
        ? 12
        : masteryPoints >= 3
          ? 5
          : 0;
  const masteryScale = 1 + masteryBonusPct / 100;

  switch (buildId) {
    case "guerrero":
      return {
        primaryLabel: "Fuerza",
        primaryValue: stats.fuerza,
        baseMultiplier: 1.25,
        masteryBonusPct,
        combatPower: Math.round(stats.fuerza * 1.25 * masteryScale),
        passiveNote: "Especialización pura: máximo pico de daño en rondas de fuerza.",
      };
    case "runner":
      return {
        primaryLabel: "Resistencia",
        primaryValue: stats.resistencia,
        baseMultiplier: 1.2,
        masteryBonusPct,
        combatPower: Math.round(stats.resistencia * 1.2 * masteryScale),
        passiveNote: "Motor aeróbico: menor pérdida de HP en encuentros largos.",
      };
    case "asesino":
      return {
        primaryLabel: "Agilidad",
        primaryValue: stats.agilidad,
        baseMultiplier: 1.2,
        masteryBonusPct,
        combatPower: Math.round(stats.agilidad * 1.2 * masteryScale),
        passiveNote: "Precisión reactiva: ventaja en rondas contrarreloj.",
      };
    case "monje":
      return {
        primaryLabel: "Movilidad",
        primaryValue: stats.movilidad,
        baseMultiplier: 1.15,
        masteryBonusPct,
        combatPower: Math.round(stats.movilidad * 1.15 * masteryScale),
        passiveNote: "Recuperación consciente: no acumula fatiga diaria.",
      };
    case "paladin": {
      const hybridPeak = Math.max(stats.fuerza, stats.resistencia);
      return {
        primaryLabel: "Fuerza / Resist.",
        primaryValue: hybridPeak,
        baseMultiplier: 1.2,
        masteryBonusPct,
        combatPower: Math.round(hybridPeak * 1.2 * masteryScale),
        passiveNote: "Todoterreno: equilibra rondas físicas y metabólicas.",
      };
    }
  }
}
