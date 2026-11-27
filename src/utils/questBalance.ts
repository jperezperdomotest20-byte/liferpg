export type QuestRank = "E" | "D" | "C" | "B" | "A" | "S";
export type MissionType = "rutina" | "proyecto" | "epica";
export type AutoTrigger = "none" | "contable_any" | "inventory_repair" | "training_any";

export type RecurrenceRule =
  | { kind: "once" }
  | { kind: "daily" }
  | { kind: "weekdays"; days: number[] } // 0 = Dom .. 6 = Sáb
  | { kind: "interval"; everyDays: number }
  | { kind: "monthly_day"; dayOfMonth: number };

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface RankSpec {
  rank: QuestRank;
  label: string;
  effortHint: string;
  baseXp: number;
  baseGold: number;
  badgeClass: string;
}

export const QUEST_RANKS: Record<QuestRank, RankSpec> = {
  E: {
    rank: "E",
    label: "Rango E · Trivial",
    effortHint: "< 10 min · hábito mínimo",
    baseXp: 15,
    baseGold: 6,
    badgeClass: "bg-surface-container-highest text-on-surface-variant border border-outline-variant",
  },
  D: {
    rank: "D",
    label: "Rango D · Fácil",
    effortHint: "15–30 min · tarea simple",
    baseXp: 30,
    baseGold: 12,
    badgeClass: "bg-secondary/15 text-secondary border border-secondary/40",
  },
  C: {
    rank: "C",
    label: "Rango C · Media",
    effortHint: "30–60 min · esfuerzo sólido",
    baseXp: 50,
    baseGold: 22,
    badgeClass: "bg-primary/15 text-primary border border-primary/40",
  },
  B: {
    rank: "B",
    label: "Rango B · Exigente",
    effortHint: "Varios días · disciplina",
    baseXp: 90,
    baseGold: 40,
    badgeClass: "bg-primary/25 text-primary border border-primary/70",
  },
  A: {
    rank: "A",
    label: "Rango A · Difícil",
    effortHint: "Alto impacto · reto fuerte",
    baseXp: 140,
    baseGold: 65,
    badgeClass: "bg-tertiary-container/25 text-tertiary border border-tertiary/50",
  },
  S: {
    rank: "S",
    label: "Rango S · Épica",
    effortHint: "Gran hito · logro mayor",
    baseXp: 220,
    baseGold: 110,
    badgeClass: "bg-error-container/70 text-error border border-error/60",
  },
};

export interface ShopTierSpec {
  tier: "pequena" | "media" | "grande" | "epica";
  label: string;
  cost: number;
  hint: string;
}

export const SHOP_TIERS: ShopTierSpec[] = [
  { tier: "pequena", label: "Capricho Chico", cost: 50, hint: "~1–2 días de misiones (café, 1h ocio)" },
  { tier: "media", label: "Recompensa Media", cost: 110, hint: "~3–4 días (delivery, cine)" },
  { tier: "grande", label: "Premio Grande", cost: 220, hint: "~1 semana (salida, juego)" },
  { tier: "epica", label: "Tesoro Épico", cost: 450, hint: "~2+ semanas (compra especial)" },
];

export const WEEKDAY_LABELS = ["D", "L", "M", "X", "J", "V", "S"] as const;
const WEEKDAY_NAMES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

export function getLocalDateStr(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function daysBetween(startStr: string, endStr: string): number {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  const diffMs = end.getTime() - start.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function getStreakMultiplier(streak: number): number {
  const bonusSteps = Math.floor(Math.max(0, streak) / 3);
  return Math.min(1.5, 1 + bonusSteps * 0.1);
}

export function calculateMissionRewards(
  rank: QuestRank,
  routineStreak = 0
): { xp: number; gold: number; streakBonusPct: number } {
  const spec = QUEST_RANKS[rank] ?? QUEST_RANKS.D;
  const multiplier = getStreakMultiplier(routineStreak);
  return {
    xp: Math.round(spec.baseXp * multiplier),
    gold: spec.baseGold,
    streakBonusPct: Math.round((multiplier - 1) * 100),
  };
}

export function calculateStepXp(rank: QuestRank, target: number): number {
  if (target <= 1) return 0;
  const spec = QUEST_RANKS[rank] ?? QUEST_RANKS.D;
  return Math.max(4, Math.round((spec.baseXp * 0.2) / Math.max(1, target - 1)));
}

export function formatRecurrenceLabel(rule: RecurrenceRule): string {
  switch (rule.kind) {
    case "once":
      return "UNA VEZ";
    case "daily":
      return "DIARIA";
    case "weekdays": {
      if (rule.days.length === 0) return "SIN DÍAS";
      const sorted = [...rule.days].sort((a, b) => a - b);
      return sorted.map((d) => WEEKDAY_LABELS[d]).join(" · ");
    }
    case "interval":
      return `CADA ${rule.everyDays} DÍAS`;
    case "monthly_day":
      return `DÍA ${rule.dayOfMonth} DEL MES`;
  }
}

export function isMissionCompletedToday(
  mission: {
    status: "active" | "completed";
    recurrence: RecurrenceRule;
    last_completed_date: string | null;
  },
  todayStr = getLocalDateStr()
): boolean {
  if (mission.recurrence.kind === "once") {
    return mission.status === "completed";
  }
  return mission.last_completed_date === todayStr;
}

export function isMissionDueToday(
  mission: {
    status: "active" | "completed";
    recurrence: RecurrenceRule;
    last_completed_date: string | null;
    is_paused: boolean;
  },
  todayStr = getLocalDateStr()
): boolean {
  if (mission.is_paused) return false;
  if (mission.recurrence.kind === "once") {
    return mission.status === "active";
  }
  if (mission.last_completed_date === todayStr) {
    return false;
  }

  const today = parseLocalDate(todayStr);
  const dow = today.getDay();
  const dom = today.getDate();

  switch (mission.recurrence.kind) {
    case "daily":
      return true;
    case "weekdays":
      return mission.recurrence.days.includes(dow);
    case "interval": {
      if (!mission.last_completed_date) return true;
      return daysBetween(mission.last_completed_date, todayStr) >= mission.recurrence.everyDays;
    }
    case "monthly_day":
      return dom === mission.recurrence.dayOfMonth;
  }
}

export function getNextDueLabel(
  mission: {
    status: "active" | "completed";
    recurrence: RecurrenceRule;
    last_completed_date: string | null;
    is_paused: boolean;
  },
  todayStr = getLocalDateStr()
): string {
  if (mission.is_paused) return "EN POSADA (PAUSADA)";
  if (mission.recurrence.kind === "once") {
    return mission.status === "completed" ? "COMPLETADA" : "DISPONIBLE";
  }
  if (isMissionDueToday(mission, todayStr)) {
    return "PARA HOY";
  }

  const today = parseLocalDate(todayStr);

  if (mission.recurrence.kind === "daily") {
    return "PRÓXIMA: MAÑANA";
  }

  if (mission.recurrence.kind === "interval") {
    if (!mission.last_completed_date) return "PARA HOY";
    const elapsed = daysBetween(mission.last_completed_date, todayStr);
    const remaining = Math.max(1, mission.recurrence.everyDays - elapsed);
    return remaining === 1 ? "PRÓXIMA: MAÑANA" : `PRÓXIMA: EN ${remaining} DÍAS`;
  }

  if (mission.recurrence.kind === "weekdays") {
    const days = mission.recurrence.days;
    if (days.length === 0) return "SIN DÍAS CONFIGURADOS";
    for (let offset = 1; offset <= 7; offset++) {
      const check = new Date(today);
      check.setDate(today.getDate() + offset);
      if (days.includes(check.getDay())) {
        if (offset === 1) return "PRÓXIMA: MAÑANA";
        return `PRÓXIMA: ${WEEKDAY_NAMES[check.getDay()].toUpperCase()}`;
      }
    }
  }

  if (mission.recurrence.kind === "monthly_day") {
    return `PRÓXIMA: DÍA ${mission.recurrence.dayOfMonth}`;
  }

  return "EN ESPERA";
}
