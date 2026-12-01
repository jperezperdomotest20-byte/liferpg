import type { QuestRank } from "../questBalance";
import { RANK_VITALITY_COST } from "./rankScaling";
import type {
  CombatResultType,
  PlayerVitalityRecord,
  VitalityPenaltySummary,
} from "./types";

export const DEFAULT_MAX_VITALITY = 100;
export const DEFAULT_DAILY_RECOVERY = 15;
export const DEFAULT_MIN_VITALITY_TO_FIGHT = 20;
export const FAILURE_EXTRA_VITALITY_PENALTY = 10;

function parseDateDays(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return 0;
  return Math.floor(Date.UTC(y, m - 1, d) / (1000 * 60 * 60 * 24));
}

/**
 * Crea el registro inicial de vitalidad semanal para un usuario.
 */
export function createDefaultVitalityState(
  userId: string,
  todayDateStr: string
): PlayerVitalityRecord {
  return {
    user_id: userId,
    current_vitality: DEFAULT_MAX_VITALITY,
    max_vitality: DEFAULT_MAX_VITALITY,
    daily_recovery: DEFAULT_DAILY_RECOVERY,
    min_vitality_to_fight: DEFAULT_MIN_VITALITY_TO_FIGHT,
    last_vitality_update: todayDateStr,
    total_combats: 0,
    total_victories: 0,
    total_defeats: 0,
  };
}

/**
 * Aplica recuperación diaria fija al cambiar de día comparando `last_vitality_update` con `todayDateStr`.
 */
export function applyDailyVitalityRecovery(
  state: PlayerVitalityRecord,
  todayDateStr: string
): { nextState: PlayerVitalityRecord; recoveredAmount: number } {
  const prevDays = parseDateDays(state.last_vitality_update);
  const currDays = parseDateDays(todayDateStr);
  const daysElapsed = Math.max(0, currDays - prevDays);

  if (daysElapsed === 0) {
    return { nextState: state, recoveredAmount: 0 };
  }

  const maxCap = Math.max(1, state.max_vitality);
  const potentialRecovery = daysElapsed * Math.max(0, state.daily_recovery);
  const nextVitality = Math.min(maxCap, state.current_vitality + potentialRecovery);
  const recoveredAmount = Math.max(0, nextVitality - state.current_vitality);

  return {
    nextState: {
      ...state,
      current_vitality: nextVitality,
      last_vitality_update: todayDateStr,
    },
    recoveredAmount,
  };
}

/**
 * Calcula el resumen de déficit acumulable, tope duro y penalizaciones de combate (D2).
 */
export function summarizeVitalityForCombat(
  state: PlayerVitalityRecord
): VitalityPenaltySummary {
  const maxVitality = Math.max(1, state.max_vitality);
  const currentVitality = Math.max(0, Math.min(maxVitality, state.current_vitality));
  const deficit = Math.max(0, maxVitality - currentVitality);
  const deficitRatio = Number((deficit / maxVitality).toFixed(3));

  const minRequired = Math.max(1, state.min_vitality_to_fight);
  const canFight = currentVitality > 0 && currentVitality >= minRequired;
  const blockReason = canFight
    ? null
    : currentVitality <= 0
    ? `Vitalidad agotada (0/${maxVitality}). Descansa hasta recuperar al menos ${minRequired}.`
    : `Vitalidad insuficiente (${currentVitality}/${maxVitality}). Necesitas ${minRequired} para iniciar un nuevo combate.`;

  // Déficit acumulable: fatiga inicial hasta +30 y daño reducido hasta -30%
  const initialSessionFatigue = Math.round(deficitRatio * 30);
  const startingSessionVitality = Math.max(
    55,
    100 - Math.round(deficitRatio * 20)
  );
  const damageMultiplier = Number(Math.max(0.7, 1 - deficitRatio * 0.3).toFixed(3));

  return {
    currentVitality,
    maxVitality,
    deficit,
    deficitRatio,
    canFight,
    blockReason,
    initialSessionFatigue,
    startingSessionVitality,
    damageMultiplier,
  };
}

/**
 * Calcula cuánta vitalidad real cuesta un combate según su resultado (D2 y D8):
 * - victoria: coste base por rango.
 * - derrota: coste base + penalización extra (-10).
 * - abandono voluntario: sin castigo de vida real (0).
 */
export function computeCombatVitalitySpent(
  rank: QuestRank,
  result: CombatResultType
): number {
  const baseCost = RANK_VITALITY_COST[rank];
  switch (result) {
    case "victory":
      return baseCost;
    case "defeat":
      return baseCost + FAILURE_EXTRA_VITALITY_PENALTY;
    case "abandon":
      return 0;
  }
}

/**
 * Aplica el resultado de un combate sobre el estado persistido de vitalidad del jugador.
 */
export function applyCombatOutcomeToVitality(
  state: PlayerVitalityRecord,
  rank: QuestRank,
  result: CombatResultType,
  todayDateStr: string
): { nextState: PlayerVitalityRecord; vitalitySpent: number } {
  const vitalitySpent = computeCombatVitalitySpent(rank, result);
  const nextCurrent = Math.max(0, state.current_vitality - vitalitySpent);

  return {
    vitalitySpent,
    nextState: {
      ...state,
      current_vitality: nextCurrent,
      last_vitality_update: todayDateStr,
      total_combats: state.total_combats + 1,
      total_victories: state.total_victories + (result === "victory" ? 1 : 0),
      total_defeats: state.total_defeats + (result === "defeat" ? 1 : 0),
    },
  };
}

/**
 * Gasta vitalidad de forma explícita (clamped a 0).
 */
export function spendVitalityAmount(
  state: PlayerVitalityRecord,
  amount: number
): PlayerVitalityRecord {
  const safe = Math.max(0, Math.round(amount));
  return {
    ...state,
    current_vitality: Math.max(0, state.current_vitality - safe),
  };
}

/**
 * Restaura vitalidad de forma explícita (clamped a `max_vitality`).
 */
export function restoreVitalityAmount(
  state: PlayerVitalityRecord,
  amount: number
): PlayerVitalityRecord {
  const safe = Math.max(0, Math.round(amount));
  return {
    ...state,
    current_vitality: Math.min(state.max_vitality, state.current_vitality + safe),
  };
}
