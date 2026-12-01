import type {
  CombatLocationType,
  MonsterDefinition,
} from "./types";

/**
 * Orden canónico de tipos de localidad con monstruos del gremio.
 */
export const ALL_COMBAT_LOCATION_TYPES: readonly CombatLocationType[] = [
  "hogar",
  "gimnasio",
  "parque",
  "trabajo",
  "cafeteria",
] as const;

/**
 * Catálogo maestro de los 5 monstruos base de LifeRPG (fuente compartida con SQL 005).
 */
export const MONSTER_CATALOG: readonly MonsterDefinition[] = [
  {
    id: "11111111-1111-4111-8111-000000000001",
    key: "polvo_sedentario",
    name: "Espectro de Sofá",
    title: "Sombra del Estancamiento",
    location_type: "hogar",
    sprite_key: "mon-hogar",
    base_hp: 90,
    base_strength: 11,
    base_speed: 6,
    base_defense: 7,
    physical_profile: "mixed",
    weakness_tactic: "speed",
    is_boss: false,
    variant_of: null,
    phase_count: 1,
    exercise_theme: "Sentadillas y planchas de activación",
    dialogue_entry: [
      "* El cojín del salón cruje sin que nadie se siente.",
      "* \"Solo cinco minutos más de inercia...\" susurra el Espectro.",
    ],
    dialogue_attack: [
      "* El Espectro proyecta una ola de pesadez sobre tus hombros.",
      "* El aire tibio intenta convencerte de postergar la siguiente serie.",
    ],
    dialogue_defeat: [
      "* La bruma del salón se disipa bajo el ritmo de tu respiración.",
      "* Recuperaste el dominio del santuario.",
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000002",
    key: "golem_hierro",
    name: "Gólem de Hierro Frío",
    title: "Coloso de la Forja",
    location_type: "gimnasio",
    sprite_key: "mon-gimnasio",
    base_hp: 145,
    base_strength: 19,
    base_speed: 6,
    base_defense: 15,
    physical_profile: "explosive",
    weakness_tactic: "tactical",
    is_boss: false,
    variant_of: null,
    phase_count: 1,
    exercise_theme: "Empujes de potencia y tracción pesada",
    dialogue_entry: [
      "* Placas de acero oxidado chocan con eco metálico en la sala.",
      "* El Gólem levanta una barra imposible y te desafía sin palabras.",
    ],
    dialogue_attack: [
      "* El Gólem descarga un impacto sísmico contra el suelo.",
      "* Su coraza de hierro cruje buscando romper tu postura.",
    ],
    dialogue_defeat: [
      "* Las placas del Gólem caen ordenadas en el rack.",
      "* El acero respondió a tu técnica.",
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000003",
    key: "ciervo_bruma",
    name: "Ciervo de Bruma",
    title: "Corredor del Sendero",
    location_type: "parque",
    sprite_key: "mon-parque",
    base_hp: 115,
    base_strength: 13,
    base_speed: 15,
    base_defense: 8,
    physical_profile: "endurance",
    weakness_tactic: "endurance",
    is_boss: false,
    variant_of: null,
    phase_count: 1,
    exercise_theme: "Zancadas, burpees suaves y resistencia continua",
    dialogue_entry: [
      "* Entre los árboles del Dark World brillan astas color cian.",
      "* El Ciervo golpea el sendero con una pezuña antes de acelerar.",
    ],
    dialogue_attack: [
      "* Una ráfaga de viento helado corta tu aliento en plena zancada.",
      "* El Ciervo cambia de ritmo buscando agotarte antes del final.",
    ],
    dialogue_defeat: [
      "* El Ciervo inclina la cornamenta y se desvanece entre las hojas.",
      "* El sendero entero late a tu paso.",
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000004",
    key: "escriba_burocracia",
    name: "Escriba del Plazo",
    title: "Archivero de la Ciudadela",
    location_type: "trabajo",
    sprite_key: "mon-trabajo",
    base_hp: 110,
    base_strength: 14,
    base_speed: 10,
    base_defense: 12,
    physical_profile: "mixed",
    weakness_tactic: "brute",
    is_boss: false,
    variant_of: null,
    phase_count: 1,
    exercise_theme: "Flexiones firmes y core anti-tensión",
    dialogue_entry: [
      "* Hojas suspendidas en el aire forman un muro frente al escritorio.",
      "* \"Falta un sello más\", anuncia el Escriba sin levantar la vista.",
    ],
    dialogue_attack: [
      "* Una cascada de pendientes intenta doblar tu espalda.",
      "* El reloj del archivo marca segundos con golpes secos.",
    ],
    dialogue_defeat: [
      "* Los expedientes caen sellados y en silencio.",
      "* La torre vuelve a ser espacio limpio para pensar.",
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000005",
    key: "sirena_cafeina",
    name: "Autómata de Vigilia",
    title: "Vigilante de la Posada",
    location_type: "cafeteria",
    sprite_key: "mon-cafeteria",
    base_hp: 95,
    base_strength: 12,
    base_speed: 13,
    base_defense: 9,
    physical_profile: "explosive",
    weakness_tactic: "defensive",
    is_boss: false,
    variant_of: null,
    phase_count: 1,
    exercise_theme: "Movilidad controlada y pausas respiratorias",
    dialogue_entry: [
      "* La máquina de vapor silba en la esquina más silenciosa de la posada.",
      "* Sus engranajes giran demasiado rápido: pide calma o precisión.",
    ],
    dialogue_attack: [
      "* Un chispazo eléctrico acelera el pulso del aire a tu alrededor.",
      "* El Autómata libera presión intentando desordenar tu respiración.",
    ],
    dialogue_defeat: [
      "* El vapor se asienta en una nube tibia e inofensiva.",
      "* La calma regresa a la mesa.",
    ],
  },
] as const;

/**
 * Busca un monstruo por su `key` única; devuelve null si no existe.
 */
export function getMonsterByKey(key: string): MonsterDefinition | null {
  return MONSTER_CATALOG.find((m) => m.key === key) ?? null;
}

/**
 * Devuelve todos los monstruos asociados a un tipo de localidad.
 */
export function getMonstersForLocation(
  locationType: CombatLocationType
): MonsterDefinition[] {
  return MONSTER_CATALOG.filter((m) => m.location_type === locationType);
}

/**
 * Devuelve el monstruo base principal para un tipo de localidad.
 */
export function getPrimaryMonsterForLocation(
  locationType: CombatLocationType
): MonsterDefinition {
  return (
    MONSTER_CATALOG.find((m) => m.location_type === locationType) ??
    MONSTER_CATALOG[0]
  );
}
