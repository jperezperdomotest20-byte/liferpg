import type {
  SessionFatigueState,
  VitalityPenaltySummary,
} from "./types";

/**
 * Crea el estado inicial de vitalidad y fatiga de sesión a partir de la vitalidad semanal.
 */
export function createInitialSessionFatigueState(
  vitalitySummary: VitalityPenaltySummary
): SessionFatigueState {
  return {
    sessionVitality: vitalitySummary.startingSessionVitality,
    maxSessionVitality: 100,
    fatigue: vitalitySummary.initialSessionFatigue,
    peakFatigue: vitalitySummary.initialSessionFatigue,
    isDefeated: false,
  };
}

/**
 * Calcula la eficiencia física actual del jugador dentro de la sesión según su fatiga acumulada.
 */
export function getFatigueEfficiencyFactor(fatigue: number): number {
  const clamped = Math.max(0, Math.min(100, fatigue));
  return Number(Math.max(0.65, 1 - (clamped / 100) * 0.35).toFixed(3));
}

/**
 * Actualiza fatiga y vitalidad de sesión tras completar una serie/ronda:
 * - Baja vitalidad por reps fallidas, descansos insuficientes o contraataque del monstruo.
 * - Sube vitalidad con táctica defensiva y recupera fatiga con descansos completos.
 * - Determina derrota si `sessionVitality` llega a 0.
 */
export function updateSessionFatigueState(
  state: SessionFatigueState,
  params: {
    targetReps: number;
    repsCompleted: number;
    targetRestSeconds: number;
    restSecondsTaken: number;
    durationSeconds: number;
    fatigueCostMultiplier: number;
    counterDamageTaken: number;
    sessionVitalityRestore: number;
  }
): {
  nextState: SessionFatigueState;
  fatigueDelta: number;
  missedRepsPenalty: number;
  insufficientRestPenalty: number;
} {
  const safeTarget = Math.max(1, params.targetReps);
  const completionRatio = Math.max(0, params.repsCompleted / safeTarget);
  const missedFraction = Math.max(0, 1 - completionRatio);

  // Penalización por reps no completadas
  const missedRepsPenalty = Math.round(missedFraction * 12);

  // Descanso insuficiente sube fatiga y resta un poco de vitalidad de sesión
  const restRatio =
    params.targetRestSeconds > 0
      ? params.restSecondsTaken / params.targetRestSeconds
      : 1;
  const insufficientRest = restRatio < 0.75;
  const insufficientRestPenalty = insufficientRest
    ? Math.round((0.75 - Math.max(0, restRatio)) * 14)
    : 0;

  // Ritmo lento (>3.5s por rep) añade desgaste leve
  const secPerRep =
    params.repsCompleted > 0
      ? params.durationSeconds / params.repsCompleted
      : params.durationSeconds;
  const slowPaceFatigue = secPerRep > 4.2 ? 4 : 0;

  // Descanso correcto mitiga parte de la fatiga generada en la serie
  const baseWorkFatigue = Math.round(8 * params.fatigueCostMultiplier);
  const restRelief = restRatio >= 1 ? 5 : restRatio >= 0.85 ? 2 : 0;

  const rawFatigueDelta =
    baseWorkFatigue +
    (insufficientRest ? 7 : 0) +
    (missedFraction > 0.2 ? 6 : 0) +
    slowPaceFatigue -
    restRelief;

  const nextFatigue = Math.max(
    0,
    Math.min(100, state.fatigue + rawFatigueDelta)
  );
  const fatigueDelta = nextFatigue - state.fatigue;
  const peakFatigue = Math.max(state.peakFatigue, nextFatigue);

  const totalSessionDamage =
    params.counterDamageTaken + missedRepsPenalty + insufficientRestPenalty;

  const nextSessionVitality = Math.max(
    0,
    Math.min(
      state.maxSessionVitality,
      state.sessionVitality - totalSessionDamage + params.sessionVitalityRestore
    )
  );

  return {
    nextState: {
      sessionVitality: nextSessionVitality,
      maxSessionVitality: state.maxSessionVitality,
      fatigue: nextFatigue,
      peakFatigue,
      isDefeated: nextSessionVitality <= 0,
    },
    fatigueDelta,
    missedRepsPenalty,
    insufficientRestPenalty,
  };
}
