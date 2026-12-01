import type { QuestRank } from "../questBalance";
import { getPrimaryMaterialForLocation } from "./lootResolver";
import {
  ALL_COMBAT_LOCATION_TYPES,
  getPrimaryMonsterForLocation,
} from "./monstersCatalog";
import { buildEncounterForRank } from "./rankScaling";
import type { CombatLocationType, GuildMissionRecord } from "./types";

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Extrae `YYYY-MM-DD` (UTC) de un timestamp ISO para comparar fechas de tablón.
 */
export function extractBoardDate(iso: string): string {
  return iso.slice(0, 10);
}

/**
 * Determina si corresponde generar un nuevo lote diario de misiones del gremio.
 */
export function shouldRegenerateBoard(
  lastGeneratedDate: string | null | undefined,
  todayDateStr: string
): boolean {
  if (!lastGeneratedDate) return true;
  return lastGeneratedDate < todayDateStr;
}

/**
 * Elige un rango ponderado según D7: E/D 50%, C/B 35%, A/S 15%.
 */
export function pickWeightedMissionRank(roll: number): QuestRank {
  const safe = Math.max(0, Math.min(0.999999, roll));
  if (safe < 0.25) return "E";
  if (safe < 0.5) return "D";
  if (safe < 0.7) return "C";
  if (safe < 0.85) return "B";
  if (safe < 0.95) return "A";
  return "S";
}

function isMissionActiveOnBoard(
  mission: GuildMissionRecord,
  nowIso: string
): boolean {
  if (mission.completed_at || mission.failed_at) return false;
  if (mission.accepted_at) return true; // aceptadas no expiran
  return mission.expires_at > nowIso;
}

/**
 * Genera entre 3 y 5 misiones diarias del gremio sin duplicar `monster_key + rank` activos (D7).
 * Función pura: recibe `nowIso` y `rng` opcional como parámetros.
 */
export function generateDailyMissions(
  userId: string,
  nowIso: string,
  existingMissions: readonly GuildMissionRecord[],
  rng: () => number = Math.random,
  idFactory: () => string = () => crypto.randomUUID()
): GuildMissionRecord[] {
  const todayDate = extractBoardDate(nowIso);
  const nowMs = Date.parse(nowIso);
  const expiresAtIso = new Date(
    (Number.isFinite(nowMs) ? nowMs : 0) + THREE_DAYS_MS
  ).toISOString();

  const targetCount = 3 + Math.floor(Math.max(0, Math.min(0.9999, rng())) * 3); // 3..5

  const occupiedPairs = new Set<string>(
    existingMissions
      .filter((m) => isMissionActiveOnBoard(m, nowIso))
      .map((m) => `${m.monster_key}:${m.rank}`)
  );

  const generated: GuildMissionRecord[] = [];
  const maxAttempts = 40;

  for (let attempt = 0; attempt < maxAttempts && generated.length < targetCount; attempt++) {
    const locIdx = Math.floor(
      Math.max(0, Math.min(0.9999, rng())) * ALL_COMBAT_LOCATION_TYPES.length
    );
    const locationType: CombatLocationType = ALL_COMBAT_LOCATION_TYPES[locIdx];
    const monster = getPrimaryMonsterForLocation(locationType);
    const rank = pickWeightedMissionRank(rng());
    const pairKey = `${monster.key}:${rank}`;

    if (occupiedPairs.has(pairKey)) {
      continue;
    }
    occupiedPairs.add(pairKey);

    const composition = buildEncounterForRank(rank, monster.key, rng());
    const primaryMaterialKey = getPrimaryMaterialForLocation(locationType);

    generated.push({
      id: idFactory(),
      user_id: userId,
      rank,
      location_type: locationType,
      monster_key: monster.key,
      encounter_config: {
        composition,
        recommendedTactic: composition.recommendedTactic,
        generatedDate: todayDate,
        primaryMaterialKey,
      },
      expires_at: expiresAtIso,
      accepted_at: null,
      completed_at: null,
      failed_at: null,
      created_at: nowIso,
    });
  }

  return generated;
}

/**
 * Filtra las misiones visibles en el tablón (excluye completadas, falladas o expiradas sin aceptar).
 */
export function filterActiveBoardMissions(
  missions: readonly GuildMissionRecord[],
  nowIso: string
): GuildMissionRecord[] {
  return missions.filter((m) => isMissionActiveOnBoard(m, nowIso));
}

/**
 * Devuelve las misiones no aceptadas que expiraron con corte en `nowIso`.
 */
export function findExpiredUnacceptedMissions(
  missions: readonly GuildMissionRecord[],
  nowIso: string
): GuildMissionRecord[] {
  return missions.filter(
    (m) =>
      !m.accepted_at &&
      !m.completed_at &&
      !m.failed_at &&
      m.expires_at <= nowIso
  );
}

/**
 * Transición pura: marca una misión del gremio como aceptada.
 */
export function acceptMission(
  mission: GuildMissionRecord,
  nowIso: string
): GuildMissionRecord {
  return {
    ...mission,
    accepted_at: mission.accepted_at ?? nowIso,
  };
}

/**
 * Transición pura: marca una misión del gremio como completada.
 */
export function completeMission(
  mission: GuildMissionRecord,
  nowIso: string
): GuildMissionRecord {
  return {
    ...mission,
    completed_at: nowIso,
  };
}

/**
 * Transición pura: marca una misión del gremio como fallada (sale del tablón).
 */
export function failMission(
  mission: GuildMissionRecord,
  nowIso: string
): GuildMissionRecord {
  return {
    ...mission,
    failed_at: nowIso,
  };
}

/**
 * Transición pura: libera una misión aceptada tras abandono voluntario sin castigo.
 */
export function abandonMission(mission: GuildMissionRecord): GuildMissionRecord {
  return {
    ...mission,
    accepted_at: null,
  };
}
