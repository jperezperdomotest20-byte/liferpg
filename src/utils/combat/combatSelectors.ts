import { buildRoundPrescription, evaluateBossPuzzle } from "./roundPlanner";
import type {
  CombatSessionState,
  CombatViewModel,
  ScaledMonsterInstance,
  VitalityPenaltySummary,
} from "./types";

/**
 * Devuelve la unidad enemiga viva actual dentro de una oleada/encuentro.
 */
export function getActiveMonsterUnit(
  units: readonly ScaledMonsterInstance[],
  activeUnitIndex: number
): ScaledMonsterInstance | null {
  const direct = units[activeUnitIndex];
  if (direct && direct.currentHp > 0) return direct;
  return units.find((u) => u.currentHp > 0) ?? null;
}

/**
 * Proyecta el estado de sesión de combate en un modelo listo para que Fase 2B pinte la Arena.
 */
export function buildCombatViewModel(
  session: CombatSessionState | null,
  vitalitySummary: VitalityPenaltySummary
): CombatViewModel | null {
  if (!session) return null;

  const activeUnit = getActiveMonsterUnit(session.units, session.activeUnitIndex);
  const remainingUnits = session.units.filter((u) => u.currentHp > 0).length;
  const encounterCurrentHp = session.units.reduce(
    (sum, u) => sum + Math.max(0, u.currentHp),
    0
  );
  const encounterMaxHp = session.units.reduce((sum, u) => sum + u.maxHp, 0);

  const currentRound = session.rounds[session.currentRoundIndex] ?? null;
  const puzzleEvaluation = evaluateBossPuzzle(session.puzzle, session.tacticsUsed);
  const currentPrescription =
    currentRound && activeUnit
      ? buildRoundPrescription({
          roundPlan: currentRound,
          tacticId: session.selectedTactic,
          targetUnit: activeUnit,
          puzzleEvaluation,
        })
      : null;

  return {
    status: session.status,
    missionId: session.mission.id,
    rank: session.mission.rank,
    locationType: session.mission.location_type,
    monsterName: session.monster.name,
    monsterTitle: session.monster.title,
    spriteKey: session.monster.sprite_key,
    recommendedTactic: session.encounter.recommendedTactic,
    selectedTactic: session.selectedTactic,
    weaknessTactic: session.monster.weakness_tactic,
    activeUnit,
    remainingUnits,
    totalUnits: session.units.length,
    encounterCurrentHp,
    encounterMaxHp,
    currentRound,
    currentPrescription,
    totalRounds: session.rounds.length,
    roundsCompleted: session.tacticsUsed.length,
    awaitingBlockPause: session.awaitingBlockPause,
    pauseNarrative: session.pauseNarrative,
    puzzle: session.puzzle,
    puzzleEvaluation,
    fatigueState: session.fatigueState,
    vitalitySummary,
    lastRoundResolution: session.lastRoundResolution,
    outcome: session.outcome,
  };
}
