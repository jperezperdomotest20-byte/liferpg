import type { QuestRank } from "../questBalance";
import { computeEffectiveTacticModifiers } from "./tactics";
import type {
  BossPuzzleEvaluation,
  BossSequencePuzzle,
  CombatLocationType,
  CombatRoundPlan,
  CombatTacticId,
  EncounterComposition,
  PhysicalProfile,
  RoundPrescription,
  ScaledMonsterInstance,
} from "./types";

const LOCATION_EXERCISES: Record<
  CombatLocationType,
  Record<PhysicalProfile, readonly string[]>
> = {
  hogar: {
    explosive: ["Sentadillas con salto", "Flexiones explosivas"],
    endurance: ["Plancha isométrica (reps de pulso)", "Sentadillas continuas"],
    mixed: ["Sentadillas de activación", "Flexiones inclinadas", "Zancadas en sitio"],
  },
  gimnasio: {
    explosive: ["Empuje de potencia", "Remo explosivo con carga"],
    endurance: ["Press sostenido", "Peso muerto controlado"],
    mixed: ["Press de fuerza", "Remo firme", "Sentadilla con carga"],
  },
  parque: {
    explosive: ["Sprints cortos / skipping", "Burpees dinámicos"],
    endurance: ["Zancadas caminando", "Trote estático / jumping jacks"],
    mixed: ["Zancadas alternas", "Flexiones en banco", "Escaladores"],
  },
  trabajo: {
    explosive: ["Flexiones rápidas", "Sentadillas de pausa activa"],
    endurance: ["Core anti-tensión (reps)", "Elevaciones escapulares"],
    mixed: ["Flexiones firmes", "Puente de glúteo", "Remo en mesa / banda"],
  },
  cafeteria: {
    explosive: ["Movilidad dinámica rápida", "Skipping suave"],
    endurance: ["Respiración + movilidad torácica", "Equilibrio unilateral"],
    mixed: ["Sentadilla profunda controlada", "Estiramiento activo", "Plancha suave"],
  },
};

const BLOCK_PAUSE_LINES: readonly string[] = [
  "* El aire tiembla un instante. Recupera el aliento antes del siguiente embate.",
  "* El enemigo retrocede medio paso buscando un hueco en tu ritmo.",
  "* Una pausa breve recorre la arena: ajusta tu postura para el próximo bloque.",
] as const;

function getBlockSizesForRank(rank: QuestRank, unitCount: number): number[] {
  if (rank === "E" || rank === "D") {
    return [2, 2]; // 2 bloques de 2 rondas (4 rondas)
  }
  if (rank === "C" || rank === "B") {
    return unitCount >= 4 ? [2, 3, 2] : [2, 2, 2]; // 6-7 rondas en bloques de 2-3
  }
  return unitCount >= 4 ? [3, 3, 2] : [2, 3, 2]; // 7-8 rondas en bloques de 2-3
}

function getBaseMetricsForProfile(
  profile: PhysicalProfile,
  rank: QuestRank
): { reps: number; restSeconds: number; workSeconds: number } {
  const rankBump =
    rank === "E" ? 0 : rank === "D" ? 2 : rank === "C" ? 4 : rank === "B" ? 6 : rank === "A" ? 8 : 10;

  switch (profile) {
    case "explosive":
      return {
        reps: 10 + rankBump,
        restSeconds: 40,
        workSeconds: 25,
      };
    case "endurance":
      return {
        reps: 18 + Math.round(rankBump * 1.4),
        restSeconds: 30,
        workSeconds: 45,
      };
    case "mixed":
      return {
        reps: 14 + rankBump,
        restSeconds: 35,
        workSeconds: 35,
      };
  }
}

/**
 * Genera el puzzle de secuencia para encuentros con jefe (D3).
 */
export function buildBossSequencePuzzle(totalRounds: number): BossSequencePuzzle | null {
  if (totalRounds < 4) return null;
  const r1 = 2;
  const r2 = Math.min(totalRounds - 1, 4);
  const forbidden = 3;
  return {
    id: `boss-seq-${totalRounds}`,
    instruction: `Patrón del Jefe: usa Táctica para interrumpir en las rondas ${r1} y ${r2}, y NO interrumpas en la ronda ${forbidden}.`,
    interruptRounds: [r1, r2],
    forbiddenInterruptRounds: [forbidden],
    finalRoundNumber: totalRounds,
  };
}

/**
 * Evalúa el progreso del puzzle de secuencia de un jefe según las tácticas usadas por ronda.
 */
export function evaluateBossPuzzle(
  puzzle: BossSequencePuzzle | null,
  tacticsUsed: readonly CombatTacticId[]
): BossPuzzleEvaluation | null {
  if (!puzzle) return null;

  const requiredReached = tacticsUsed.length >= puzzle.finalRoundNumber - 1;
  const allInterruptsMatched = puzzle.interruptRounds.every((roundNum) => {
    const idx = roundNum - 1;
    return idx < tacticsUsed.length && tacticsUsed[idx] === "tactical";
  });
  const anyForbiddenViolated = puzzle.forbiddenInterruptRounds.some((roundNum) => {
    const idx = roundNum - 1;
    return idx < tacticsUsed.length && tacticsUsed[idx] === "tactical";
  });

  if (!requiredReached) {
    if (anyForbiddenViolated) {
      return {
        resolved: false,
        succeeded: false,
        finalRoundDifficultyFactor: 1.25,
        statusNote: "Rompiste la secuencia prohibida: la ronda final será más dura.",
      };
    }
    return {
      resolved: false,
      succeeded: false,
      finalRoundDifficultyFactor: 1.0,
      statusNote: puzzle.instruction,
    };
  }

  const succeeded = allInterruptsMatched && !anyForbiddenViolated;
  return {
    resolved: true,
    succeeded,
    finalRoundDifficultyFactor: succeeded ? 0.75 : 1.25,
    statusNote: succeeded
      ? "¡Secuencia perfecta! La ronda final reduce su dificultad un 25%."
      : "Secuencia fallida: el jefe enfurece y endurece la ronda final.",
  };
}

/**
 * Planifica todas las rondas de un encuentro en bloques de 2-3 rondas con pausas narrativas (D1).
 */
export function planEncounterRounds(encounter: EncounterComposition): {
  rounds: CombatRoundPlan[];
  puzzle: BossSequencePuzzle | null;
} {
  const blockSizes = getBlockSizesForRank(encounter.rank, encounter.units.length);
  const totalRounds = blockSizes.reduce((sum, n) => sum + n, 0);
  const rounds: CombatRoundPlan[] = [];
  let globalRound = 1;

  for (let bIdx = 0; bIdx < blockSizes.length; bIdx++) {
    const blockSize = blockSizes[bIdx];
    for (let rInBlock = 0; rInBlock < blockSize; rInBlock++) {
      const targetUnitIndex = Math.min(
        encounter.units.length - 1,
        Math.floor(((globalRound - 1) / totalRounds) * encounter.units.length)
      );
      const unit = encounter.units[targetUnitIndex] ?? encounter.units[0];
      const base = getBaseMetricsForProfile(unit.physicalProfile, encounter.rank);
      const exercisePool =
        LOCATION_EXERCISES[encounter.locationType][unit.physicalProfile];
      const exerciseLabel =
        exercisePool[(globalRound - 1) % exercisePool.length] ?? "Serie física";

      const isBlockEnd = rInBlock === blockSize - 1 && bIdx < blockSizes.length - 1;
      const pauseNarrativeAfter = isBlockEnd
        ? BLOCK_PAUSE_LINES[bIdx % BLOCK_PAUSE_LINES.length]
        : null;

      rounds.push({
        roundNumber: globalRound,
        blockIndex: bIdx,
        blockRoundIndex: rInBlock,
        blockSize,
        targetUnitIndex,
        exerciseLabel,
        baseTargetReps: base.reps,
        baseRestSeconds: base.restSeconds,
        baseWorkSeconds: base.workSeconds,
        suggestedTactic: unit.weaknessTactic,
        isBlockEnd,
        pauseNarrativeAfter,
      });

      globalRound += 1;
    }
  }

  const puzzle = encounter.hasBoss ? buildBossSequencePuzzle(rounds.length) : null;
  return { rounds, puzzle };
}

/**
 * Calcula la prescripción exacta de reps y descanso para una ronda dada la táctica elegida.
 */
export function buildRoundPrescription(params: {
  roundPlan: CombatRoundPlan;
  tacticId: CombatTacticId;
  targetUnit: ScaledMonsterInstance;
  puzzleEvaluation?: BossPuzzleEvaluation | null;
}): RoundPrescription {
  const modifiers = computeEffectiveTacticModifiers(
    params.tacticId,
    params.targetUnit.weaknessTactic
  );

  const isFinalPuzzleRound =
    Boolean(params.puzzleEvaluation?.resolved) &&
    params.roundPlan.pauseNarrativeAfter === null;
  const puzzleFactor =
    isFinalPuzzleRound && params.puzzleEvaluation
      ? params.puzzleEvaluation.finalRoundDifficultyFactor
      : 1.0;

  const targetReps = Math.max(
    4,
    Math.round(params.roundPlan.baseTargetReps * modifiers.repsMultiplier * puzzleFactor)
  );
  const targetRestSeconds = Math.max(
    10,
    Math.round(
      params.roundPlan.baseRestSeconds * modifiers.restMultiplier * puzzleFactor
    )
  );
  const estimatedWorkSeconds = Math.max(
    12,
    Math.round(params.roundPlan.baseWorkSeconds * modifiers.repsMultiplier)
  );

  return {
    roundNumber: params.roundPlan.roundNumber,
    tacticId: modifiers.tacticId,
    isCounter: modifiers.isCounter,
    exerciseLabel: params.roundPlan.exerciseLabel,
    targetReps,
    targetRestSeconds,
    estimatedWorkSeconds,
    interruptsCounter: modifiers.interruptsCounter,
    restoresSessionVitality: modifiers.sessionVitalityRestore,
  };
}
