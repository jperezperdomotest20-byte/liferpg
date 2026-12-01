import type { QuestRank } from "../questBalance";
import type {
  CombatLocationType,
  LootResolutionResult,
  MaterialDrop,
  MaterialKey,
  MaterialSpec,
} from "./types";

export const PITY_RARE_THRESHOLD = 10;
export const SECONDARY_DROP_CHANCE = 0.2;
export const RARE_DROP_CHANCE = 0.05;

/**
 * Catálogo maestro de materiales recolectables en combate (D5).
 */
export const MATERIAL_CATALOG: Record<MaterialKey, MaterialSpec> = {
  fibra: {
    key: "fibra",
    name: "Fibra Tejida",
    rarity: "primary",
    locationType: "hogar",
    description: "Hilo resistente recuperado en encuentros del Hogar.",
  },
  acero: {
    key: "acero",
    name: "Acero Frío",
    rarity: "primary",
    locationType: "gimnasio",
    description: "Fragmento metálico forjado bajo carga en el Gimnasio.",
  },
  madera: {
    key: "madera",
    name: "Madera Viva",
    rarity: "primary",
    locationType: "parque",
    description: "Rama endurecida recogida en los senderos del Parque.",
  },
  papel: {
    key: "papel",
    name: "Papel Rúnico",
    rarity: "primary",
    locationType: "trabajo",
    description: "Pliego sellado rescatado de la Ciudadela del Trabajo.",
  },
  esencia: {
    key: "esencia",
    name: "Esencia Tostada",
    rarity: "primary",
    locationType: "cafeteria",
    description: "Condensado aromático de vigilia obtenido en Cafetería.",
  },
  fibra_fina: {
    key: "fibra_fina",
    name: "Seda del Santuario",
    rarity: "rare",
    locationType: "hogar",
    description: "Tejido raro capaz de estabilizar equipamiento ligero.",
  },
  acero_templado: {
    key: "acero_templado",
    name: "Lingote Templado",
    rarity: "rare",
    locationType: "gimnasio",
    description: "Aleación rara de alta pureza de la Forja.",
  },
  madera_ancestral: {
    key: "madera_ancestral",
    name: "Corazón de Roble",
    rarity: "rare",
    locationType: "parque",
    description: "Núcleo vegetal raro impregnado de brisa del Dark World.",
  },
  pergamino_antiguo: {
    key: "pergamino_antiguo",
    name: "Códice Sellado",
    rarity: "rare",
    locationType: "trabajo",
    description: "Documento arcano raro del Archivo Central.",
  },
  esencia_pura: {
    key: "esencia_pura",
    name: "Gota de Éter",
    rarity: "rare",
    locationType: "cafeteria",
    description: "Destilado raro que concentra energía pura de calma.",
  },
};

interface LocationMaterialTable {
  primary: MaterialKey;
  secondary: MaterialKey;
  rare: MaterialKey;
}

const LOCATION_MATERIAL_MAP: Record<CombatLocationType, LocationMaterialTable> = {
  hogar: { primary: "fibra", secondary: "madera", rare: "fibra_fina" },
  gimnasio: { primary: "acero", secondary: "fibra", rare: "acero_templado" },
  parque: { primary: "madera", secondary: "fibra", rare: "madera_ancestral" },
  trabajo: { primary: "papel", secondary: "esencia", rare: "pergamino_antiguo" },
  cafeteria: { primary: "esencia", secondary: "papel", rare: "esencia_pura" },
};

const RANK_BASE_PRIMARY_QTY: Record<QuestRank, number> = {
  E: 2,
  D: 2,
  C: 3,
  B: 4,
  A: 5,
  S: 6,
};

/**
 * Devuelve el `material_key` principal asociado a un tipo de localidad.
 */
export function getPrimaryMaterialForLocation(
  locationType: CombatLocationType
): MaterialKey {
  return LOCATION_MATERIAL_MAP[locationType].primary;
}

function applyVariance(baseQty: number, roll: number): number {
  const safeRoll = Math.max(0, Math.min(1, roll));
  const multiplier = 0.8 + safeRoll * 0.4; // ±20% sobre la base
  return Math.max(1, Math.round(baseQty * multiplier));
}

/**
 * Resuelve los drops híbridos tras una victoria según D5:
 * - Material principal determinista (±20% cantidad variable).
 * - 20% bonus material secundario.
 * - 5% bonus material raro o garantizado tras 10 victorias sin raro (pity system).
 */
export function resolveCombatLoot(params: {
  locationType: CombatLocationType;
  rank: QuestRank;
  currentMissesSinceRare: number;
  rolls?: {
    primaryVariance?: number;
    secondaryChance?: number;
    secondaryVariance?: number;
    rareChance?: number;
  };
}): LootResolutionResult {
  const table = LOCATION_MATERIAL_MAP[params.locationType];
  const primarySpec = MATERIAL_CATALOG[table.primary];
  const secondarySpec = MATERIAL_CATALOG[table.secondary];
  const rareSpec = MATERIAL_CATALOG[table.rare];

  const rolls = params.rolls ?? {};
  const primaryBase = RANK_BASE_PRIMARY_QTY[params.rank];
  const primaryQty = applyVariance(primaryBase, rolls.primaryVariance ?? 0.5);

  const drops: MaterialDrop[] = [
    {
      materialKey: primarySpec.key,
      materialName: primarySpec.name,
      rarity: "primary",
      quantity: primaryQty,
      fromPity: false,
    },
  ];

  // Bonus 20% material secundario
  if ((rolls.secondaryChance ?? 1) < SECONDARY_DROP_CHANCE) {
    const secondaryBase = params.rank === "A" || params.rank === "S" ? 2 : 1;
    drops.push({
      materialKey: secondarySpec.key,
      materialName: secondarySpec.name,
      rarity: "secondary",
      quantity: applyVariance(secondaryBase, rolls.secondaryVariance ?? 0.5),
      fromPity: false,
    });
  }

  // Bonus 5% material raro o pity garantizado tras 10 victorias sin raro
  const pityTriggered = params.currentMissesSinceRare >= PITY_RARE_THRESHOLD;
  const naturalRare = (rolls.rareChance ?? 1) < RARE_DROP_CHANCE;
  const rareDropped = pityTriggered || naturalRare;

  if (rareDropped) {
    drops.push({
      materialKey: rareSpec.key,
      materialName: rareSpec.name,
      rarity: "rare",
      quantity: 1,
      fromPity: pityTriggered && !naturalRare,
    });
  }

  const nextMissesSinceRare = rareDropped
    ? 0
    : params.currentMissesSinceRare + 1;

  return {
    drops,
    nextMissesSinceRare,
    rareDropped,
    pityTriggered: pityTriggered && !naturalRare,
    primaryMaterialKey: primarySpec.key,
  };
}
