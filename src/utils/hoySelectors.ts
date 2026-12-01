import type { Chest } from "../hooks/useChests";
import type { InventoryItem } from "../hooks/useInventory";
import type { Mission } from "../hooks/useMissions";
import type { TrainingLog } from "../hooks/useTraining";
import { getLocalDateStr } from "./questBalance";
import {
  CHARACTER_BUILDS,
  type BuildId,
  type CharacterBuildSpec,
  type EquipmentMode,
  type TrainingRoutine,
} from "./trainingBuilds";
import {
  FATIGUE_CONSECUTIVE_DAYS_THRESHOLD,
  getConsecutiveIntenseTrainingDays,
  getWeekStartDateStr,
  SUBCLASSES,
  type SubclassId,
  type SubclassSpec,
  type TrialCompletion,
} from "./trainingDomain";

export type HoyEquipmentPreference = "all" | EquipmentMode;

const TRAINING_EQUIPMENT_FILTER_KEY = "liferpg_training_equipment_filter_v1";

export function readTrainingEquipmentPreference(): HoyEquipmentPreference {
  try {
    const saved = localStorage.getItem(TRAINING_EQUIPMENT_FILTER_KEY);
    if (saved === "con_equipo" || saved === "cero_equipo" || saved === "all") {
      return saved;
    }
  } catch {
    // ignore storage read error
  }
  return "all";
}

export type PrimaryStartAction =
  | {
      kind: "mission_timed";
      buttonLabel: string;
      subtitle: string;
      badge: string;
      mission: Mission;
    }
  | {
      kind: "training";
      buttonLabel: string;
      subtitle: string;
      badge: string;
      routine: TrainingRoutine;
      buildId: BuildId;
    }
  | {
      kind: "mission_untimed";
      buttonLabel: string;
      subtitle: string;
      badge: string;
      mission: Mission;
    }
  | {
      kind: "inventory_critical";
      buttonLabel: string;
      subtitle: string;
      badge: string;
      item: InventoryItem;
      criticalCount: number;
    }
  | {
      kind: "chest_out_of_range";
      buttonLabel: string;
      subtitle: string;
      badge: string;
      totalPercentage: number;
    }
  | {
      kind: "fallback_missions";
      buttonLabel: string;
      subtitle: string;
      badge: string;
    };

export interface SuggestedTrainingResult {
  buildSpec: CharacterBuildSpec;
  subclassSpec?: SubclassSpec;
  routine: TrainingRoutine;
  isFatigued: boolean;
  isRecoverySuggested: boolean;
  consecutiveIntenseDays: number;
  hasTrainedToday: boolean;
  weeklySessionsCount: number;
  equipmentPreference: HoyEquipmentPreference;
}

export interface HoyAlertsSummary {
  criticalItems: InventoryItem[];
  chestsOutOfRange: boolean;
  chestTotalPercentage: number;
  overdueMissions: Mission[];
  totalAlerts: number;
}

export interface StreakMilestoneInfo {
  currentStreak: number;
  nextMilestone: number;
  daysRemaining: number;
  progressPct: number;
  milestoneTitle: string;
}

const STREAK_MILESTONES: Array<{ days: number; title: string }> = [
  { days: 3, title: "Chispa Constante" },
  { days: 7, title: "Semana de Hierro" },
  { days: 14, title: "Pulso del Gremio" },
  { days: 30, title: "Determinación Lunar" },
  { days: 60, title: "Guardia Veterana" },
  { days: 100, title: "Centurión Dark World" },
  { days: 180, title: "Pilar Inquebrantable" },
  { days: 365, title: "Leyenda Anual" },
];

export function getCurrentLocalHHMM(now = new Date()): string {
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

/**
 * Ordena las misiones de hoy poniendo primero las que tienen reminder_time
 * (de más próxima/temprana a más tardía) y luego las sin hora, limitando a 5.
 */
export function getTodayMissionsTop5(dueTodayMissions: Mission[]): Mission[] {
  return [...dueTodayMissions]
    .sort((a, b) => {
      if (a.reminder_time && b.reminder_time) {
        return a.reminder_time.localeCompare(b.reminder_time);
      }
      if (a.reminder_time) return -1;
      if (b.reminder_time) return 1;
      return 0;
    })
    .slice(0, 5);
}

function pickNearestTimedMission(
  dueTodayMissions: Mission[],
  now = new Date()
): Mission | null {
  const timed = dueTodayMissions.filter((m) => Boolean(m.reminder_time));
  if (timed.length === 0) return null;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const sorted = [...timed].sort((a, b) => {
    const aMin = hhmmToMinutes(a.reminder_time!);
    const bMin = hhmmToMinutes(b.reminder_time!);
    const aDist = Math.abs(aMin - nowMinutes);
    const bDist = Math.abs(bMin - nowMinutes);
    if (aDist !== bDist) return aDist - bDist;
    return aMin - bMin;
  });

  return sorted[0] ?? null;
}

export function getSuggestedTraining(params: {
  activeBuild: BuildId;
  equippedSubclasses: Partial<Record<BuildId, SubclassId>>;
  customRoutines: TrainingRoutine[];
  logs: TrainingLog[];
  trialCompletions: TrialCompletion[];
  equipmentPreference?: HoyEquipmentPreference;
  now?: Date;
}): SuggestedTrainingResult {
  const now = params.now ?? new Date();
  const todayStr = getLocalDateStr(now);
  const weekStartStr = getWeekStartDateStr(now);
  const equipmentPreference =
    params.equipmentPreference ?? readTrainingEquipmentPreference();

  const consecutiveIntenseDays = getConsecutiveIntenseTrainingDays(
    params.logs,
    now
  );
  const isFatigued =
    consecutiveIntenseDays >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD;

  const hasTrainedToday = params.logs.some(
    (log) => getLocalDateStr(new Date(log.completed_at)) === todayStr
  );
  const weeklySessionsCount = params.logs.filter(
    (log) => getLocalDateStr(new Date(log.completed_at)) >= weekStartStr
  ).length;

  const completedTrialIds = new Set(
    params.trialCompletions.map((tc) => tc.trial_id)
  );

  const targetBuildId: BuildId = isFatigued ? "monje" : params.activeBuild;
  const buildSpec = CHARACTER_BUILDS[targetBuildId];
  const equippedSubclassId = params.equippedSubclasses[targetBuildId];
  const subclassSpec = equippedSubclassId
    ? SUBCLASSES[equippedSubclassId]
    : undefined;

  const candidatePool: TrainingRoutine[] = [
    ...(subclassSpec?.routines ?? []),
    ...buildSpec.defaultRoutines,
    ...params.customRoutines.filter((r) => r.build_id === targetBuildId),
  ].filter(
    (routine) =>
      !routine.required_trial_id ||
      completedTrialIds.has(routine.required_trial_id)
  );

  const matchingEquipment =
    equipmentPreference === "all"
      ? candidatePool
      : candidatePool.filter(
          (r) => (r.equipment_mode ?? "con_equipo") === equipmentPreference
        );

  const effectivePool =
    matchingEquipment.length > 0 ? matchingEquipment : candidatePool;

  const todayRoutineIds = new Set(
    params.logs
      .filter((l) => getLocalDateStr(new Date(l.completed_at)) === todayStr)
      .map((l) => l.routine_id)
  );

  const freshRoutine = effectivePool.find((r) => !todayRoutineIds.has(r.id));
  const fallbackRoutine =
    effectivePool[0] ??
    CHARACTER_BUILDS[params.activeBuild].defaultRoutines[0] ??
    CHARACTER_BUILDS.guerrero.defaultRoutines[0];

  return {
    buildSpec,
    subclassSpec,
    routine: freshRoutine ?? fallbackRoutine,
    isFatigued,
    isRecoverySuggested: isFatigued,
    consecutiveIntenseDays,
    hasTrainedToday,
    weeklySessionsCount,
    equipmentPreference,
  };
}

export function getHoyAlerts(params: {
  inventoryItems: InventoryItem[];
  chests: Chest[];
  availablePercentage: number;
  dueTodayMissions: Mission[];
  now?: Date;
}): HoyAlertsSummary {
  const criticalItems = params.inventoryItems.filter(
    (item) => item.durability <= 30
  );
  const chestTotalPercentage = params.chests.reduce(
    (acc, chest) => acc + chest.percentage,
    0
  );
  const chestsOutOfRange =
    params.chests.length === 0 || Math.abs(params.availablePercentage) >= 0.01;

  const currentHHMM = getCurrentLocalHHMM(params.now);
  const overdueMissions = params.dueTodayMissions.filter(
    (m) => Boolean(m.reminder_time) && m.reminder_time! < currentHHMM
  );

  const totalAlerts =
    criticalItems.length +
    (chestsOutOfRange ? 1 : 0) +
    overdueMissions.length;

  return {
    criticalItems,
    chestsOutOfRange,
    chestTotalPercentage,
    overdueMissions,
    totalAlerts,
  };
}

export function getPrimaryStartAction(params: {
  dueTodayMissions: Mission[];
  suggestedTraining: SuggestedTrainingResult;
  alerts: HoyAlertsSummary;
  now?: Date;
}): PrimaryStartAction {
  const nearestTimedMission = pickNearestTimedMission(
    params.dueTodayMissions,
    params.now
  );
  if (nearestTimedMission) {
    return {
      kind: "mission_timed",
      buttonLabel: `COMPLETAR: ${nearestTimedMission.title}`,
      subtitle: `Misión programada a las ${nearestTimedMission.reminder_time} · Rango ${nearestTimedMission.rank}`,
      badge: `⏰ ${nearestTimedMission.reminder_time}`,
      mission: nearestTimedMission,
    };
  }

  if (
    !params.suggestedTraining.hasTrainedToday &&
    !params.suggestedTraining.isFatigued
  ) {
    return {
      kind: "training",
      buttonLabel: `ENTRENAR: ${params.suggestedTraining.routine.title}`,
      subtitle: `${params.suggestedTraining.buildSpec.name} · ~${params.suggestedTraining.routine.estimatedMinutes} min · Sin sesión hoy`,
      badge: `⚔️ ${params.suggestedTraining.buildSpec.name.toUpperCase()}`,
      routine: params.suggestedTraining.routine,
      buildId: params.suggestedTraining.buildSpec.id,
    };
  }

  const untimedMission = params.dueTodayMissions.find((m) => !m.reminder_time);
  if (untimedMission) {
    return {
      kind: "mission_untimed",
      buttonLabel: `COMPLETAR: ${untimedMission.title}`,
      subtitle: `Misión pendiente de hoy · Rango ${untimedMission.rank}`,
      badge: `RANGO ${untimedMission.rank}`,
      mission: untimedMission,
    };
  }

  if (params.alerts.criticalItems.length > 0) {
    const worstItem = [...params.alerts.criticalItems].sort(
      (a, b) => a.durability - b.durability
    )[0];
    return {
      kind: "inventory_critical",
      buttonLabel: `REVISAR INVENTARIO: ${worstItem.name}`,
      subtitle: `Durabilidad crítica al ${worstItem.durability}% (${params.alerts.criticalItems.length} ${params.alerts.criticalItems.length === 1 ? "ítem crítico" : "ítems críticos"})`,
      badge: `⚠ ${worstItem.durability}%`,
      item: worstItem,
      criticalCount: params.alerts.criticalItems.length,
    };
  }

  if (params.alerts.chestsOutOfRange) {
    return {
      kind: "chest_out_of_range",
      buttonLabel: "CALIBRAR COFRES DEL TESORO",
      subtitle:
        params.alerts.chestTotalPercentage === 0
          ? "Creá tus cofres para repartir tus ingresos automáticamente"
          : `Los cofres suman ${params.alerts.chestTotalPercentage}% (deben sumar 100%)`,
      badge: `📊 ${params.alerts.chestTotalPercentage}%`,
      totalPercentage: params.alerts.chestTotalPercentage,
    };
  }

  return {
    kind: "fallback_missions",
    buttonLabel: "EXPLORAR TABLERO DE MISIONES",
    subtitle:
      "Todo al día por ahora. Podés sumar una nueva misión o planificar la semana.",
    badge: "✦ AL DÍA",
  };
}

export function getStreakMilestoneInfo(streakDays: number): StreakMilestoneInfo {
  const safeStreak = Math.max(0, streakDays);
  const found = STREAK_MILESTONES.find((m) => safeStreak < m.days);

  let nextMilestone: number;
  let milestoneTitle: string;
  let prevAnchor = 0;

  if (found) {
    const idx = STREAK_MILESTONES.indexOf(found);
    prevAnchor = idx > 0 ? STREAK_MILESTONES[idx - 1].days : 0;
    nextMilestone = found.days;
    milestoneTitle = found.title;
  } else {
    const step = 100;
    const base = Math.floor(safeStreak / step) * step;
    prevAnchor = base;
    nextMilestone = base + step;
    milestoneTitle = `Hito ${nextMilestone} Días`;
  }

  const span = Math.max(1, nextMilestone - prevAnchor);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((safeStreak - prevAnchor) / span) * 100))
  );

  return {
    currentStreak: safeStreak,
    nextMilestone,
    daysRemaining: Math.max(0, nextMilestone - safeStreak),
    progressPct,
    milestoneTitle,
  };
}
