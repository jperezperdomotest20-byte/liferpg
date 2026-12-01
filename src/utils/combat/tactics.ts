import type {
  CombatTacticId,
  EffectiveTacticModifiers,
  TacticSpec,
} from "./types";

/**
 * Táctica aplicada por defecto cuando el jugador no elige otra explícitamente.
 */
export const DEFAULT_TACTIC_ID: CombatTacticId = "brute";

/**
 * Orden canónico de las 5 tácticas disponibles en combate.
 */
export const TACTICS_ORDER: readonly CombatTacticId[] = [
  "brute",
  "speed",
  "endurance",
  "tactical",
  "defensive",
] as const;

/**
 * Catálogo completo de tácticas físicas de combate (D3).
 */
export const TACTICS_CATALOG: Record<CombatTacticId, TacticSpec> = {
  brute: {
    id: "brute",
    name: "Fuerza Bruta",
    shortTag: "BRUTA",
    description:
      "Series largas, descanso amplio, daño alto y desgaste elevado.",
    repsMultiplier: 1.25,
    restMultiplier: 1.25,
    damageMultiplier: 1.35,
    fatigueCostMultiplier: 1.3,
    incomingDamageMultiplier: 1.0,
    interruptsCounter: false,
    sessionVitalityRestore: 0,
  },
  speed: {
    id: "speed",
    name: "Velocidad",
    shortTag: "VELOZ",
    description:
      "Series cortas explosivas, descanso breve, daño y fatiga medios.",
    repsMultiplier: 0.75,
    restMultiplier: 0.7,
    damageMultiplier: 1.05,
    fatigueCostMultiplier: 1.05,
    incomingDamageMultiplier: 0.95,
    interruptsCounter: false,
    sessionVitalityRestore: 0,
  },
  endurance: {
    id: "endurance",
    name: "Resistencia",
    shortTag: "RESIST",
    description:
      "Series muy largas a ritmo sostenido, descanso medio y fatiga contenida.",
    repsMultiplier: 1.45,
    restMultiplier: 0.95,
    damageMultiplier: 0.9,
    fatigueCostMultiplier: 0.75,
    incomingDamageMultiplier: 0.9,
    interruptsCounter: false,
    sessionVitalityRestore: 0,
  },
  tactical: {
    id: "tactical",
    name: "Táctica",
    shortTag: "TÁCTICA",
    description:
      "Series cortas frecuentes, descanso mínimo, daño bajo e interrumpe al monstruo.",
    repsMultiplier: 0.8,
    restMultiplier: 0.55,
    damageMultiplier: 0.8,
    fatigueCostMultiplier: 0.85,
    incomingDamageMultiplier: 0.75,
    interruptsCounter: true,
    sessionVitalityRestore: 0,
  },
  defensive: {
    id: "defensive",
    name: "Defensa",
    shortTag: "DEFENSA",
    description:
      "No ataca directo: amortigua el golpe y recupera vitalidad de sesión.",
    repsMultiplier: 0.6,
    restMultiplier: 1.0,
    damageMultiplier: 0,
    fatigueCostMultiplier: 0.5,
    incomingDamageMultiplier: 0.35,
    interruptsCounter: false,
    sessionVitalityRestore: 14,
  },
};

/**
 * Devuelve la especificación de una táctica (o Fuerza Bruta como fallback).
 */
export function getTacticSpec(tacticId?: CombatTacticId | null): TacticSpec {
  if (!tacticId) return TACTICS_CATALOG[DEFAULT_TACTIC_ID];
  return TACTICS_CATALOG[tacticId] ?? TACTICS_CATALOG[DEFAULT_TACTIC_ID];
}

/**
 * Indica si una táctica explota la debilidad declarada del monstruo.
 */
export function isWeaknessCounter(
  tacticId: CombatTacticId,
  monsterWeakness: CombatTacticId
): boolean {
  return tacticId === monsterWeakness;
}

/**
 * Devuelve la táctica recomendada según la debilidad revelada del monstruo.
 */
export function getRecommendedTactic(
  monsterWeakness?: CombatTacticId | null
): CombatTacticId {
  return monsterWeakness ?? DEFAULT_TACTIC_ID;
}

/**
 * Calcula los modificadores efectivos de una táctica contra un monstruo.
 * Si coincide con la debilidad del monstruo, reduce la dificultad física ~20%.
 */
export function computeEffectiveTacticModifiers(
  tacticId: CombatTacticId,
  monsterWeakness: CombatTacticId
): EffectiveTacticModifiers {
  const spec = getTacticSpec(tacticId);
  const counter = isWeaknessCounter(spec.id, monsterWeakness);
  const difficultyFactor = counter ? 0.8 : 1.0;

  return {
    tacticId: spec.id,
    isCounter: counter,
    difficultyFactor,
    repsMultiplier: Number((spec.repsMultiplier * difficultyFactor).toFixed(3)),
    restMultiplier: Number((spec.restMultiplier * difficultyFactor).toFixed(3)),
    damageMultiplier: counter
      ? Number((spec.damageMultiplier * 1.15).toFixed(3))
      : spec.damageMultiplier,
    fatigueCostMultiplier: Number(
      (spec.fatigueCostMultiplier * difficultyFactor).toFixed(3)
    ),
    incomingDamageMultiplier: Number(
      (spec.incomingDamageMultiplier * difficultyFactor).toFixed(3)
    ),
    interruptsCounter: spec.interruptsCounter,
    sessionVitalityRestore: counter
      ? Math.round(spec.sessionVitalityRestore * 1.2)
      : spec.sessionVitalityRestore,
  };
}
