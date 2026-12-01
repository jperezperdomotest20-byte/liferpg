export type WorldLogEventType =
  | "mission"
  | "training"
  | "finance"
  | "travel"
  | "location"
  | "system"
  | "guild_mission_accepted"
  | "guild_mission_completed"
  | "guild_mission_failed"
  | "guild_mission_expired"
  | "combat_victory"
  | "combat_defeat"
  | "combat_abandon"
  | "material_dropped"
  | "vitality_spent";

export type WorldLogFilter =
  | "all"
  | "combat"
  | "mission"
  | "training"
  | "finance"
  | "travel"
  | "location";

export interface WorldLogEntry {
  id: string;
  user_id: string;
  event_type: WorldLogEventType;
  title: string;
  narrative: string;
  location_id: string | null;
  location_name: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface NewWorldLogInput {
  event_type: WorldLogEventType;
  title: string;
  narrative: string;
  location_id?: string | null;
  location_name?: string | null;
  metadata?: Record<string, unknown>;
}

export const WORLD_LOG_MAX_ENTRIES = 200;
export const RELEVANT_FINANCE_THRESHOLD = 50;

export const WORLD_LOG_EVENT_LABELS: Record<WorldLogEventType, string> = {
  mission: "Misión",
  training: "Entrenamiento",
  finance: "Finanzas",
  travel: "Viaje",
  location: "Localidad",
  system: "Sistema",
  guild_mission_accepted: "Gremio",
  guild_mission_completed: "Gremio ✓",
  guild_mission_failed: "Gremio ✕",
  guild_mission_expired: "Gremio",
  combat_victory: "Victoria",
  combat_defeat: "Derrota",
  combat_abandon: "Retirada",
  material_dropped: "Botín",
  vitality_spent: "Vitalidad",
};

export const WORLD_LOG_FILTER_OPTIONS: readonly {
  id: WorldLogFilter;
  label: string;
}[] = [
  { id: "all", label: "Todos" },
  { id: "combat", label: "Combate" },
  { id: "mission", label: "Misiones" },
  { id: "training", label: "Entreno" },
  { id: "finance", label: "Finanzas" },
  { id: "travel", label: "Viajes" },
  { id: "location", label: "Localidades" },
] as const;

const COMBAT_EVENT_TYPES = new Set<WorldLogEventType>([
  "guild_mission_accepted",
  "guild_mission_completed",
  "guild_mission_failed",
  "guild_mission_expired",
  "combat_victory",
  "combat_defeat",
  "combat_abandon",
  "material_dropped",
  "vitality_spent",
]);

export function buildMissionLogInput(params: {
  missionTitle: string;
  rank: string;
  xpAwarded: number;
  goldAwarded: number;
  locationId?: string | null;
  locationName?: string | null;
}): NewWorldLogInput {
  return {
    event_type: "mission",
    title: `Misión completada: ${params.missionTitle}`,
    narrative: `Cerraste "${params.missionTitle}" (Rango ${params.rank}) y sumaste +${params.xpAwarded} XP y +${params.goldAwarded} G.`,
    location_id: params.locationId ?? null,
    location_name: params.locationName ?? null,
    metadata: {
      rank: params.rank,
      xpAwarded: params.xpAwarded,
      goldAwarded: params.goldAwarded,
    },
  };
}

export function buildTrainingLogInput(params: {
  routineTitle: string;
  buildName: string;
  xpAwarded: number;
  durationSeconds: number;
  locationId?: string | null;
  locationName?: string | null;
}): NewWorldLogInput {
  const mins = Math.max(1, Math.round(params.durationSeconds / 60));
  return {
    event_type: "training",
    title: `Entreno completado: ${params.routineTitle}`,
    narrative: `Completaste "${params.routineTitle}" con la build ${params.buildName} en ~${mins} min (+${params.xpAwarded} XP).`,
    location_id: params.locationId ?? null,
    location_name: params.locationName ?? null,
    metadata: {
      buildName: params.buildName,
      xpAwarded: params.xpAwarded,
      durationSeconds: params.durationSeconds,
    },
  };
}

export function buildDebtSettledLogInput(params: {
  personName: string;
  direction: "they_owe_me" | "i_owe_them";
  amountTotal: number;
  locationId?: string | null;
  locationName?: string | null;
}): NewWorldLogInput {
  const directionText =
    params.direction === "they_owe_me"
      ? `${params.personName} saldó su deuda de $${params.amountTotal.toFixed(0)} contigo`
      : `Saldaste por completo tu pacto de $${params.amountTotal.toFixed(0)} con ${params.personName}`;
  return {
    event_type: "finance",
    title: `Pacto saldado: ${params.personName}`,
    narrative: `${directionText}. El libro mayor registra paz financiera.`,
    location_id: params.locationId ?? null,
    location_name: params.locationName ?? null,
    metadata: {
      kind: "debt_settled",
      amountTotal: params.amountTotal,
      direction: params.direction,
    },
  };
}

export function buildTransactionLogInput(params: {
  type: "income" | "expense";
  amount: number;
  description: string;
  threshold?: number;
  locationId?: string | null;
  locationName?: string | null;
}): NewWorldLogInput | null {
  const minAmount = params.threshold ?? RELEVANT_FINANCE_THRESHOLD;
  if (!Number.isFinite(params.amount) || params.amount < minAmount) {
    return null;
  }
  const formatted = `$${params.amount.toFixed(params.amount % 1 === 0 ? 0 : 2)}`;
  const verb =
    params.type === "income"
      ? `Ingreso destacado de ${formatted}`
      : `Gasto relevante de ${formatted}`;
  return {
    event_type: "finance",
    title: `${verb}: ${params.description}`,
    narrative: `${verb} registrado en tus cofres bajo "${params.description}".`,
    location_id: params.locationId ?? null,
    location_name: params.locationName ?? null,
    metadata: {
      kind: params.type,
      amount: params.amount,
    },
  };
}

export function buildTravelLogInput(params: {
  fromName?: string | null;
  toName: string;
  locationId: string;
}): NewWorldLogInput {
  const originText = params.fromName ? `desde ${params.fromName} ` : "";
  return {
    event_type: "travel",
    title: `Viaje a ${params.toName}`,
    narrative: `Cruzaste el mapa ${originText}hasta anclar tu posición en ${params.toName}.`,
    location_id: params.locationId,
    location_name: params.toName,
    metadata: {
      fromName: params.fromName ?? null,
      toName: params.toName,
    },
  };
}

export function buildLocationCreatedLogInput(params: {
  locationId: string;
  locationName: string;
  locationTypeLabel: string;
}): NewWorldLogInput {
  return {
    event_type: "location",
    title: `Nueva localidad: ${params.locationName}`,
    narrative: `Cartografiaste "${params.locationName}" (${params.locationTypeLabel}) dentro de tu mapa vivo.`,
    location_id: params.locationId,
    location_name: params.locationName,
    metadata: {
      locationTypeLabel: params.locationTypeLabel,
    },
  };
}

export function buildGuildMissionAcceptedLogInput(params: {
  monsterName: string;
  rank: string;
  locationType: string;
  missionId: string;
}): NewWorldLogInput {
  return {
    event_type: "guild_mission_accepted",
    title: `Encargo aceptado: ${params.monsterName} (Rango ${params.rank})`,
    narrative: `Sellaste el contrato del Gremio contra ${params.monsterName} en zona ${params.locationType}.`,
    metadata: {
      missionId: params.missionId,
      rank: params.rank,
      locationType: params.locationType,
    },
  };
}

export function buildCombatOutcomeLogInput(params: {
  result: "victory" | "defeat" | "abandon";
  monsterName: string;
  rank: string;
  roundsCompleted: number;
  vitalitySpent: number;
  missionId: string;
}): NewWorldLogInput {
  if (params.result === "victory") {
    return {
      event_type: "combat_victory",
      title: `Victoria ante ${params.monsterName} (Rango ${params.rank})`,
      narrative: `Derrotaste a ${params.monsterName} tras ${params.roundsCompleted} rondas. Vitalidad invertida: -${params.vitalitySpent}.`,
      metadata: {
        missionId: params.missionId,
        roundsCompleted: params.roundsCompleted,
        vitalitySpent: params.vitalitySpent,
      },
    };
  }
  if (params.result === "defeat") {
    return {
      event_type: "combat_defeat",
      title: `Derrota en el frente: ${params.monsterName}`,
      narrative: `${params.monsterName} superó tus defensas tras ${params.roundsCompleted} rondas. El encargo se perdió y sufriste desgaste (-${params.vitalitySpent} vitalidad).`,
      metadata: {
        missionId: params.missionId,
        roundsCompleted: params.roundsCompleted,
        vitalitySpent: params.vitalitySpent,
      },
    };
  }
  return {
    event_type: "combat_abandon",
    title: `Retirada táctica: ${params.monsterName}`,
    narrative: `Detuviste el combate y ${params.monsterName} huyó entre las sombras. Tu vitalidad real permanece intacta.`,
    metadata: {
      missionId: params.missionId,
      roundsCompleted: params.roundsCompleted,
    },
  };
}

export function buildMaterialDropLogInput(params: {
  dropsSummary: string;
  monsterName: string;
  hasRare: boolean;
}): NewWorldLogInput {
  return {
    event_type: "material_dropped",
    title: params.hasRare ? `Botín raro obtenido` : `Materiales recolectados`,
    narrative: `Tras vencer a ${params.monsterName} guardaste: ${params.dropsSummary}.`,
    metadata: {
      hasRare: params.hasRare,
      dropsSummary: params.dropsSummary,
    },
  };
}

export function filterWorldLogEntries(
  entries: WorldLogEntry[],
  filter: WorldLogFilter
): WorldLogEntry[] {
  if (filter === "all") return entries;
  if (filter === "combat") {
    return entries.filter((entry) => COMBAT_EVENT_TYPES.has(entry.event_type));
  }
  return entries.filter((entry) => entry.event_type === filter);
}

export function formatWorldLogTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso.slice(0, 16);
  const dd = String(parsed.getDate()).padStart(2, "0");
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const hh = String(parsed.getHours()).padStart(2, "0");
  const min = String(parsed.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} · ${hh}:${min}`;
}
