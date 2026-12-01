import type { QuestRank } from "../questBalance";
import { getMonsterByKey } from "./monstersCatalog";
import { getRecommendedTactic } from "./tactics";
import type {
  EncounterComposition,
  MonsterDefinition,
  MonsterTier,
  ScaledMonsterInstance,
} from "./types";

interface TierMultiplierSpec {
  hp: number;
  strength: number;
  speed: number;
  defense: number;
}

const TIER_MULTIPLIERS: Record<MonsterTier, TierMultiplierSpec> = {
  low: { hp: 0.85, strength: 0.85, speed: 0.9, defense: 0.85 },
  medium: { hp: 1.25, strength: 1.2, speed: 1.1, defense: 1.2 },
  high: { hp: 1.65, strength: 1.55, speed: 1.25, defense: 1.5 },
};

const RANK_FINE_FACTOR: Record<QuestRank, number> = {
  E: 0.9,
  D: 1.0,
  C: 1.0,
  B: 1.12,
  A: 1.05,
  S: 1.22,
};

/**
 * Coste base de vitalidad semanal por iniciar/completar un encuentro según rango.
 */
export const RANK_VITALITY_COST: Record<QuestRank, number> = {
  E: 8,
  D: 10,
  C: 14,
  B: 18,
  A: 22,
  S: 26,
};

/**
 * Determina la lista de tiers de monstruos que componen un encuentro según D4:
 * - E/D: 1 monstruo con stats bajos.
 * - C/B: 2-3 monstruos con stats bajos + 1 con stats medios.
 * - A/S: 2-3 monstruos con stats medios + 1 con stats altos.
 */
export function getEncounterTierRoster(
  rank: QuestRank,
  supportRoll = 0.5
): MonsterTier[] {
  const extraCount = supportRoll >= 0.5 ? 3 : 2;
  switch (rank) {
    case "E":
    case "D":
      return ["low"];
    case "C":
    case "B":
      return [
        ...Array.from({ length: extraCount }, (): MonsterTier => "low"),
        "medium",
      ];
    case "A":
    case "S":
      return [
        ...Array.from({ length: extraCount }, (): MonsterTier => "medium"),
        "high",
      ];
  }
}

/**
 * Escala un monstruo base según tier de oleada y rango de misión (independiente de la build).
 */
export function scaleMonsterInstance(
  monster: MonsterDefinition,
  tier: MonsterTier,
  rank: QuestRank,
  index: number,
  isLastInRoster: boolean
): ScaledMonsterInstance {
  const tierMul = TIER_MULTIPLIERS[tier];
  const rankFine = RANK_FINE_FACTOR[rank];
  const maxHp = Math.max(20, Math.round(monster.base_hp * tierMul.hp * rankFine));
  const strength = Math.max(
    4,
    Math.round(monster.base_strength * tierMul.strength * rankFine)
  );
  const speed = Math.max(
    3,
    Math.round(monster.base_speed * tierMul.speed * rankFine)
  );
  const defense = Math.max(
    2,
    Math.round(monster.base_defense * tierMul.defense * rankFine)
  );

  const tierSuffix =
    tier === "high"
      ? "Alfa"
      : tier === "medium" && isLastInRoster
      ? "Veterano"
      : index > 0
      ? `#${index + 1}`
      : "";

  const displayName = tierSuffix ? `${monster.name} ${tierSuffix}` : monster.name;

  return {
    instanceId: `${monster.key}-${rank}-${index + 1}`,
    monsterKey: monster.key,
    name: displayName,
    tier,
    maxHp,
    currentHp: maxHp,
    strength,
    speed,
    defense,
    physicalProfile: monster.physical_profile,
    weaknessTactic: monster.weakness_tactic,
    isBoss: monster.is_boss || (rank === "S" && isLastInRoster),
  };
}

/**
 * Construye la composición completa de un encuentro a partir del rango del gremio y la clave del monstruo.
 */
export function buildEncounterForRank(
  rank: QuestRank,
  monsterKey: string,
  supportRoll = 0.5
): EncounterComposition {
  const monster = getMonsterByKey(monsterKey);
  if (!monster) {
    throw new Error(`Monstruo desconocido en catálogo: ${monsterKey}`);
  }

  const roster = getEncounterTierRoster(rank, supportRoll);
  const units = roster.map((tier, idx) =>
    scaleMonsterInstance(monster, tier, rank, idx, idx === roster.length - 1)
  );
  const totalHp = units.reduce((sum, u) => sum + u.maxHp, 0);

  return {
    rank,
    locationType: monster.location_type,
    primaryMonsterKey: monster.key,
    units,
    totalHp,
    unitCount: units.length,
    hasBoss: units.some((u) => u.isBoss),
    recommendedTactic: getRecommendedTactic(monster.weakness_tactic),
    vitalityCost: RANK_VITALITY_COST[rank],
  };
}
