import { daysBetween, getLocalDateStr } from "./questBalance";

export type WorldMood = "dawn" | "day" | "dusk" | "night";

export interface WorldVoiceContext {
  hour?: number;
  streakDays: number;
  daysSinceLastVisit: number | null;
  hasPendingMissionsToday: boolean;
  playerName?: string;
}

export interface WorldGreeting {
  mood: WorldMood;
  timeLabel: string;
  line: string;
  streakTag: string;
}

const LAST_VISIT_KEY_PREFIX = "liferpg_last_visit_date_v1";

/**
 * Lee la última fecha registrada en localStorage y calcula días transcurridos
 * sin disparar efectos secundarios dentro de render. Devuelve null si es primera visita.
 */
export function readDaysSinceLastVisit(userId: string, todayStr = getLocalDateStr()): number | null {
  try {
    const key = `${LAST_VISIT_KEY_PREFIX}_${userId}`;
    const stored = localStorage.getItem(key);
    if (!stored) return null;
    const diff = daysBetween(stored, todayStr);
    return Number.isFinite(diff) && diff >= 0 ? diff : null;
  } catch {
    return null;
  }
}

export function touchLastVisitDate(userId: string, todayStr = getLocalDateStr()): void {
  try {
    localStorage.setItem(`${LAST_VISIT_KEY_PREFIX}_${userId}`, todayStr);
  } catch {
    // ignore storage errors
  }
}

function resolveMood(hour: number): { mood: WorldMood; timeLabel: string } {
  if (hour >= 5 && hour < 12) {
    return { mood: "dawn", timeLabel: "ALBA DEL DARK WORLD" };
  }
  if (hour >= 12 && hour < 18) {
    return { mood: "day", timeLabel: "JORNADA EN CURSO" };
  }
  if (hour >= 18 && hour < 22) {
    return { mood: "dusk", timeLabel: "OCASO DEL GREMIO" };
  }
  return { mood: "night", timeLabel: "GUARDIA NOCTURNA" };
}

function resolveStreakTier(streakDays: number): "zero" | "spark" | "flame" | "legend" {
  if (streakDays >= 30) return "legend";
  if (streakDays >= 7) return "flame";
  if (streakDays >= 1) return "spark";
  return "zero";
}

export function getWorldGreeting(context: WorldVoiceContext): WorldGreeting {
  const hour = context.hour ?? new Date().getHours();
  const { mood, timeLabel } = resolveMood(hour);
  const streakTier = resolveStreakTier(context.streakDays);
  const returningAfterBreak =
    context.daysSinceLastVisit !== null && context.daysSinceLastVisit >= 2;
  const firstVisit = context.daysSinceLastVisit === null && context.streakDays === 0;
  const namePrefix = context.playerName?.trim()
    ? `${context.playerName.trim()}, `
    : "";

  let line: string;

  if (firstVisit) {
    line = `* ${namePrefix}la estrella de guardado brilla por primera vez. Un paso pequeño basta para empezar hoy.`;
  } else if (returningAfterBreak) {
    line = `* Qué bueno verte de vuelta${context.playerName?.trim() ? `, ${context.playerName.trim()}` : ""}. El mundo esperó tranquilo; retomemos desde lo simple.`;
  } else if (streakTier === "legend") {
    line = context.hasPendingMissionsToday
      ? `* ${context.streakDays} días de determinación ininterrumpida. Tu leyenda se forja en lo cotidiano.`
      : `* ${context.streakDays} días de pulso constante y el tablero en paz. Guardá este instante.`;
  } else if (streakTier === "flame") {
    line = context.hasPendingMissionsToday
      ? `* La llama lleva ${context.streakDays} días encendida. Elegí un frente y avanzá a tu ritmo.`
      : `* ${context.streakDays} días seguidos firmes y todo despejado por hoy. Buen trabajo, aventurero.`;
  } else if (streakTier === "spark") {
    if (mood === "dawn") {
      line = `* Amanece en el gremio (${context.streakDays} ${context.streakDays === 1 ? "día" : "días"}). Una acción temprana enciende toda la jornada.`;
    } else if (mood === "night") {
      line = `* Las antorchas bajan su luz. Cerrá un pendiente chico o descansá sin culpas.`;
    } else {
      line = context.hasPendingMissionsToday
        ? `* La chispa está viva (${context.streakDays} ${context.streakDays === 1 ? "día" : "días"}). Tocá una tarea y sumá impulso.`
        : `* Jornada limpia por ahora. Podés registrar un movimiento o entrenar cuando quieras.`;
    }
  } else {
    // streakTier === "zero", sin culpa ni presión
    if (mood === "night") {
      line = "* La noche en el Dark World invita a descansar o anotar una victoria mínima antes de dormir.";
    } else if (mood === "dusk") {
      line = "* El sol cae tranquilo. Cualquier avance de hoy, por breve que sea, cuenta en tu bitácora.";
    } else {
      line = "* El punto de guardado sigue tibio. Hoy es un buen día para sumar tu primer punto de XP.";
    }
  }

  const streakTag =
    context.streakDays > 0
      ? `RACHA ACTIVA · ${context.streakDays} ${context.streakDays === 1 ? "DÍA" : "DÍAS"}`
      : "PUNTO DE INICIO LISTO";

  return {
    mood,
    timeLabel,
    line,
    streakTag,
  };
}
