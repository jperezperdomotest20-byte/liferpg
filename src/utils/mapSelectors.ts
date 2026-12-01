import type { Mission } from "../hooks/useMissions";
import type { EquipmentMode } from "./trainingBuilds";
import { MAP_GRID_SIZE } from "./mapGeometry";

export type LocationType =
  | "hogar"
  | "gimnasio"
  | "parque"
  | "trabajo"
  | "cafeteria"
  | "custom";

export interface MapLocation {
  id: string;
  user_id: string;
  name: string;
  location_type: LocationType;
  grid_x: number;
  grid_y: number;
  sprite_key: string;
  description: string | null;
  is_discovered: boolean;
  visits_count: number;
  last_visited_at: string | null;
  deleted_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface LocationTile {
  id: string;
  user_id: string;
  location_id: string;
  grid_x: number;
  grid_y: number;
  tile_type: string;
  metadata: Record<string, unknown>;
}

export interface PlayerWorldState {
  user_id: string;
  current_location_id: string | null;
  avatar_grid_x: number;
  avatar_grid_y: number;
  active_encounter_id: string | null;
  last_travel_at: string | null;
  onboarding_completed: boolean;
  updated_at?: string;
}

export interface LocationTypeSpec {
  id: LocationType;
  label: string;
  shortTag: string;
  defaultSpriteKey: string;
  icon: string;
  accentText: string;
  borderClass: string;
  tileGlowColor: string;
  defaultDescription: string;
  preferredEquipmentMode: EquipmentMode | null;
  missionKeywords: readonly string[];
}

export const LOCATION_TYPE_SPECS: Record<LocationType, LocationTypeSpec> = {
  hogar: {
    id: "hogar",
    label: "Hogar",
    shortTag: "SANTUARIO",
    defaultSpriteKey: "loc-hogar",
    icon: "home",
    accentText: "text-primary",
    borderClass: "border-primary/70",
    tileGlowColor: "#ffe285",
    defaultDescription:
      "Tu punto de guardado principal. Ideal para ordenar inventario, planificar y descansar.",
    preferredEquipmentMode: null,
    missionKeywords: [
      "hogar",
      "casa",
      "orden",
      "limpiar",
      "inventario",
      "reparar",
      "cocinar",
      "dormir",
      "descanso",
      "cuarto",
    ],
  },
  gimnasio: {
    id: "gimnasio",
    label: "Gimnasio",
    shortTag: "FORJA FÍSICA",
    defaultSpriteKey: "loc-gimnasio",
    icon: "fitness_center",
    accentText: "text-error",
    borderClass: "border-error/70",
    tileGlowColor: "#ffb4ab",
    defaultDescription:
      "Arena de hierro y sobrecarga progresiva. Prioriza rutinas con equipo y marcas personales.",
    preferredEquipmentMode: "con_equipo",
    missionKeywords: [
      "entrenar",
      "entreno",
      "entrenamiento",
      "gimnasio",
      "gym",
      "fuerza",
      "pesas",
      "rutina",
      "barra",
      "mancuerna",
    ],
  },
  parque: {
    id: "parque",
    label: "Parque",
    shortTag: "SENDERO",
    defaultSpriteKey: "loc-parque",
    icon: "park",
    accentText: "text-secondary",
    borderClass: "border-secondary/70",
    tileGlowColor: "#5de6ff",
    defaultDescription:
      "Sendero abierto bajo el cielo del Dark World. Favorece rutinas cero equipo y aire libre.",
    preferredEquipmentMode: "cero_equipo",
    missionKeywords: [
      "correr",
      "caminar",
      "parque",
      "aire libre",
      "movilidad",
      "cardio",
      "calistenia",
      "entrenar",
      "pasos",
      "estirar",
    ],
  },
  trabajo: {
    id: "trabajo",
    label: "Trabajo / Estudio",
    shortTag: "CIUDADELA",
    defaultSpriteKey: "loc-trabajo",
    icon: "work",
    accentText: "text-tertiary",
    borderClass: "border-tertiary/70",
    tileGlowColor: "#cfbeff",
    defaultDescription:
      "Torre de enfoque, cuentas y proyectos profundos.",
    preferredEquipmentMode: null,
    missionKeywords: [
      "trabajo",
      "estudio",
      "estudiar",
      "proyecto",
      "ahorro",
      "contable",
      "finanzas",
      "correo",
      "informe",
      "reunión",
      "leer",
    ],
  },
  cafeteria: {
    id: "cafeteria",
    label: "Cafetería",
    shortTag: "POSADA",
    defaultSpriteKey: "loc-cafeteria",
    icon: "local_cafe",
    accentText: "text-primary",
    borderClass: "border-primary/60",
    tileGlowColor: "#e8c547",
    defaultDescription:
      "Refugio tranquilo para leer, escribir o recargar maná lejos de la rutina.",
    preferredEquipmentMode: null,
    missionKeywords: [
      "café",
      "cafeteria",
      "leer",
      "escribir",
      "diario",
      "descanso",
      "social",
      "amigos",
      "lectura",
    ],
  },
  custom: {
    id: "custom",
    label: "Personalizada",
    shortTag: "TERRITORIO",
    defaultSpriteKey: "loc-hogar",
    icon: "explore",
    accentText: "text-secondary",
    borderClass: "border-secondary/60",
    tileGlowColor: "#5de6ff",
    defaultDescription:
      "Localidad personalizada dentro de tu mapa vivo.",
    preferredEquipmentMode: null,
    missionKeywords: [],
  },
};

export const LOCATION_TYPES_ORDER: readonly LocationType[] = [
  "hogar",
  "gimnasio",
  "parque",
  "trabajo",
  "cafeteria",
  "custom",
] as const;

export interface LocationSpriteOption {
  key: string;
  label: string;
  path: string;
}

export const LOCATION_SPRITE_OPTIONS: readonly LocationSpriteOption[] = [
  { key: "loc-hogar", label: "Santuario / Hogar", path: "/locations/loc-hogar.png" },
  { key: "loc-gimnasio", label: "Forja / Gimnasio", path: "/locations/loc-gimnasio.png" },
  { key: "loc-parque", label: "Bosque / Parque", path: "/locations/loc-parque.png" },
  { key: "loc-trabajo", label: "Ciudadela / Estudio", path: "/locations/loc-trabajo.png" },
  { key: "loc-cafeteria", label: "Posada / Cafetería", path: "/locations/loc-cafeteria.png" },
] as const;

export const AVATAR_SPRITE_PATH = "/locations/avatar.png";

export interface OnboardingPresetLocation {
  key: string;
  name: string;
  location_type: LocationType;
  grid_x: number;
  grid_y: number;
  sprite_key: string;
  description: string;
}

export const DEFAULT_ONBOARDING_LOCATIONS: readonly OnboardingPresetLocation[] = [
  {
    key: "preset-hogar",
    name: "Hogar",
    location_type: "hogar",
    grid_x: 2,
    grid_y: 2,
    sprite_key: "loc-hogar",
    description: LOCATION_TYPE_SPECS.hogar.defaultDescription,
  },
  {
    key: "preset-gimnasio",
    name: "Gimnasio",
    location_type: "gimnasio",
    grid_x: 5,
    grid_y: 2,
    sprite_key: "loc-gimnasio",
    description: LOCATION_TYPE_SPECS.gimnasio.defaultDescription,
  },
  {
    key: "preset-parque",
    name: "Parque",
    location_type: "parque",
    grid_x: 3,
    grid_y: 5,
    sprite_key: "loc-parque",
    description: LOCATION_TYPE_SPECS.parque.defaultDescription,
  },
] as const;

export function getLocationSpritePath(
  spriteKey: string | null | undefined,
  locationType: LocationType = "custom"
): string {
  const found = LOCATION_SPRITE_OPTIONS.find((opt) => opt.key === spriteKey);
  if (found) return found.path;
  const fallbackKey = LOCATION_TYPE_SPECS[locationType]?.defaultSpriteKey ?? "loc-hogar";
  return `/locations/${fallbackKey}.png`;
}

export function getActiveLocation(
  locations: MapLocation[],
  worldState: PlayerWorldState | null
): MapLocation | null {
  if (!worldState?.current_location_id) return null;
  return (
    locations.find(
      (loc) => loc.id === worldState.current_location_id && !loc.deleted_at
    ) ?? null
  );
}

export function isTileOccupied(
  locations: MapLocation[],
  gridX: number,
  gridY: number,
  excludeLocationId?: string
): boolean {
  return locations.some(
    (loc) =>
      !loc.deleted_at &&
      loc.id !== excludeLocationId &&
      loc.grid_x === gridX &&
      loc.grid_y === gridY
  );
}

export function findFirstFreeTile(
  locations: MapLocation[]
): { grid_x: number; grid_y: number } | null {
  for (let y = 0; y < MAP_GRID_SIZE; y++) {
    for (let x = 0; x < MAP_GRID_SIZE; x++) {
      if (!isTileOccupied(locations, x, y)) {
        return { grid_x: x, grid_y: y };
      }
    }
  }
  return null;
}

export function getPreferredEquipmentModeForLocation(
  locationType: LocationType | null | undefined
): EquipmentMode | null {
  if (!locationType) return null;
  return LOCATION_TYPE_SPECS[locationType]?.preferredEquipmentMode ?? null;
}

export function missionMatchesLocation(
  mission: Mission,
  location: MapLocation | null
): boolean {
  if (!location) return false;
  const spec = LOCATION_TYPE_SPECS[location.location_type];
  const haystack = `${mission.title} ${mission.description ?? ""}`.toLowerCase();

  if (
    (location.location_type === "gimnasio" || location.location_type === "parque") &&
    mission.auto_trigger === "training_any"
  ) {
    return true;
  }
  if (location.location_type === "hogar" && mission.auto_trigger === "inventory_repair") {
    return true;
  }
  if (location.location_type === "trabajo" && mission.auto_trigger === "contable_any") {
    return true;
  }

  if (spec.missionKeywords.some((kw) => haystack.includes(kw))) {
    return true;
  }

  const nameTokens = location.name
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);

  return nameTokens.some((token) => haystack.includes(token));
}

export function sortMissionsByLocationRelevance(
  missions: Mission[],
  location: MapLocation | null
): Mission[] {
  if (!location) return missions;
  return [...missions].sort((a, b) => {
    const aMatch = missionMatchesLocation(a, location) ? 1 : 0;
    const bMatch = missionMatchesLocation(b, location) ? 1 : 0;
    return bMatch - aMatch;
  });
}
