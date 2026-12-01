import {
  getFatigueEfficiencyFactor,
  updateSessionFatigueState,
} from "./fatigueModel";
import { buildRoundPrescription } from "./roundPlanner";
import { computeEffectiveTacticModifiers } from "./tactics";
import type {
  BossPuzzleEvaluation,
  CombatRoundPlan,
  CombatTacticId,
  RoundPerformanceInput,
  RoundResolution,
  ScaledMonsterInstance,
  SessionFatigueState,
  VitalityPenaltySummary,
} from "./types";

const BASE_PLAYER_ATTACK_POWER = 32;

/**
 * Resuelve una ronda individual de combate a partir del rendimiento físico en la serie.
 */
export function resolveCombatRound(params: {
  roundPlan: CombatRoundPlan;
  performance: RoundPerformanceInput;
  tacticId: CombatTacticId;
  targetUnit: ScaledMonsterInstance;
  vitalitySummary: VitalityPenaltySummary;
  fatigueState: SessionFatigueState;
  puzzleEvaluation?: BossPuzzleEvaluation | null;
}): {
  resolution: RoundResolution;
  updatedUnitHp: number;
  unitDefeated: boolean;
} {
  const prescription = buildRoundPrescription({
    roundPlan: params.roundPlan,
    tacticId: params.tacticId,
    targetUnit: params.targetUnit,
    puzzleEvaluation: params.puzzleEvaluation,
  });

  const modifiers = computeEffectiveTacticModifiers(
    prescription.tacticId,
    params.targetUnit.weaknessTactic
  );

  const safeTarget = Math.max(1, prescription.targetReps);
  const repsCompleted = Math.max(0, Math.round(params.performance.repsCompleted));
  const completionRatio = Math.min(1.35, repsCompleted / safeTarget);
  const fatigueEfficiency = getFatigueEfficiencyFactor(params.fatigueState.fatigue);

  // Cálculo de daño al monstruo
  let damageDealt = 0;
  if (modifiers.damageMultiplier > 0 && repsCompleted > 0) {
    const rawDamage =
      BASE_PLAYER_ATTACK_POWER *
      modifiers.damageMultiplier *
      completionRatio *
      params.vitalitySummary.damageMultiplier *
      fatigueEfficiency;
    const mitigation = params.targetUnit.defense * 0.45;
    damageDealt = Math.max(6, Math.round(rawDamage - mitigation));
  }

  // Determinar si el monstruo contraataca
  const interruptedMonster =
    modifiers.interruptsCounter && completionRatio >= 0.75;
  let counterDamageTaken = 0;

  if (!interruptedMonster) {
    const rawCounter =
      params.targetUnit.strength * 0.9 * modifiers.incomingDamageMultiplier;
    const speedPressure = params.targetUnit.speed >= 12 ? 3 : 0;
    counterDamageTaken = Math.max(2, Math.round(rawCounter + speedPressure));
  }

  const fatigueResult = updateSessionFatigueState(params.fatigueState, {
    targetReps: prescription.targetReps,
    repsCompleted,
    targetRestSeconds: prescription.targetRestSeconds,
    restSecondsTaken: Math.max(0, params.performance.restSecondsTaken),
    durationSeconds: Math.max(1, params.performance.durationSeconds),
    fatigueCostMultiplier: modifiers.fatigueCostMultiplier,
    counterDamageTaken,
    sessionVitalityRestore: modifiers.sessionVitalityRestore,
  });

  const updatedUnitHp = Math.max(0, params.targetUnit.currentHp - damageDealt);
  const unitDefeated = updatedUnitHp <= 0;

  const events: string[] = [];
  if (modifiers.isCounter) {
    events.push("¡Debilidad explotada! (-20% exigencia física)");
  }
  if (modifiers.tacticId === "defensive") {
    events.push(
      `Guardia activa: +${modifiers.sessionVitalityRestore} vitalidad de sesión.`
    );
  } else if (damageDealt > 0) {
    events.push(`Infligiste ${damageDealt} de daño a ${params.targetUnit.name}.`);
  }
  if (interruptedMonster) {
    events.push(`¡Interrumpiste el ataque de ${params.targetUnit.name}!`);
  } else if (!unitDefeated && counterDamageTaken > 0) {
    events.push(
      `${params.targetUnit.name} contraataca (-${counterDamageTaken} vitalidad de sesión).`
    );
  }
  if (fatigueResult.missedRepsPenalty > 0) {
    events.push(
      `Serie incompleta (-${fatigueResult.missedRepsPenalty} vitalidad de sesión).`
    );
  }
  if (fatigueResult.insufficientRestPenalty > 0) {
    events.push(
      `Descanso insuficiente (-${fatigueResult.insufficientRestPenalty} vitalidad de sesión).`
    );
  }
  if (unitDefeated) {
    events.push(`¡${params.targetUnit.name} cae derrotado!`);
  }

  return {
    updatedUnitHp,
    unitDefeated,
    resolution: {
      roundNumber: params.roundPlan.roundNumber,
      tacticUsed: modifiers.tacticId,
      isCounter: modifiers.isCounter,
      targetReps: prescription.targetReps,
      repsCompleted,
      completionRatio: Number(completionRatio.toFixed(2)),
      damageDealt,
      counterDamageTaken,
      interruptedMonster,
      sessionVitalityRestored: modifiers.sessionVitalityRestore,
      fatigueDelta: fatigueResult.fatigueDelta,
      nextFatigueState: fatigueResult.nextState,
      events,
    },
  };
}
