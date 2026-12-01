import { useEffect, useState } from "react";
import { useNavigation } from "../context/navigationStore";
import type { Chest } from "../hooks/useChests";
import type { InventoryItem } from "../hooks/useInventory";
import type { Mission } from "../hooks/useMissions";
import type { PlayerStats } from "../hooks/usePlayerStats";
import type { TrainingLog } from "../hooks/useTraining";
import type {
  BuildId,
  TrainingRoutine,
} from "../utils/trainingBuilds";
import type { SubclassId, TrialCompletion } from "../utils/trainingDomain";
import type { VitalityPenaltySummary } from "../utils/combat/types";
import {
  getLocationSpritePath,
  LOCATION_TYPE_SPECS,
  type MapLocation,
} from "../utils/mapSelectors";
import { QUEST_RANKS, calculateMissionRewards } from "../utils/questBalance";
import {
  getHoyAlerts,
  getPrimaryStartAction,
  getStreakMilestoneInfo,
  getSuggestedTraining,
  getTodayMissionsTop5,
} from "../utils/hoySelectors";
import {
  getWorldGreeting,
  readDaysSinceLastVisit,
  touchLastVisitDate,
} from "../utils/worldVoice";
import { BuildPixelEmblem } from "./BuildPixelEmblem";

interface HoyViewProps {
  userId: string;
  playerName?: string;
  stats: PlayerStats;
  dueTodayMissions: Mission[];
  missionsLoading: boolean;
  onCompleteMission: (id: string) => Promise<void>;
  onAdvanceMission: (id: string) => Promise<void>;
  activeBuild: BuildId;
  equippedSubclasses: Partial<Record<BuildId, SubclassId>>;
  customRoutines: TrainingRoutine[];
  trainingLogs: TrainingLog[];
  trialCompletions: TrialCompletion[];
  inventoryItems: InventoryItem[];
  chests: Chest[];
  availablePercentage: number;
  activeLocation: MapLocation | null;
  worldLogCount: number;
  onOpenWorldLog: () => void;
  guildAvailableCount: number;
  vitalitySummary: VitalityPenaltySummary;
  stagedEncounterMonsterName?: string | null;
}

function HoyView({
  userId,
  playerName,
  stats,
  dueTodayMissions,
  missionsLoading,
  onCompleteMission,
  onAdvanceMission,
  activeBuild,
  equippedSubclasses,
  customRoutines,
  trainingLogs,
  trialCompletions,
  inventoryItems,
  chests,
  availablePercentage,
  activeLocation,
  worldLogCount,
  onOpenWorldLog,
  guildAvailableCount,
  vitalitySummary,
  stagedEncounterMonsterName,
}: HoyViewProps) {
  const { navigateTo } = useNavigation();
  const [daysSinceLastVisit] = useState<number | null>(() =>
    readDaysSinceLastVisit(userId)
  );
  const [busyMissionId, setBusyMissionId] = useState<string | null>(null);

  useEffect(() => {
    touchLastVisitDate(userId);
  }, [userId]);

  const greeting = getWorldGreeting({
    streakDays: stats.streak_days,
    daysSinceLastVisit,
    hasPendingMissionsToday: dueTodayMissions.length > 0,
    playerName,
  });

  const topMissions = getTodayMissionsTop5(dueTodayMissions);
  const suggestedTraining = getSuggestedTraining({
    activeBuild,
    equippedSubclasses,
    customRoutines,
    logs: trainingLogs,
    trialCompletions,
    currentLocationType: activeLocation?.location_type ?? null,
  });
  const alerts = getHoyAlerts({
    inventoryItems,
    chests,
    availablePercentage,
    dueTodayMissions,
  });
  const primaryAction = getPrimaryStartAction({
    dueTodayMissions,
    suggestedTraining,
    alerts,
  });
  const milestone = getStreakMilestoneInfo(stats.streak_days);

  async function handlePrimaryStart() {
    switch (primaryAction.kind) {
      case "mission_timed":
      case "mission_untimed": {
        const m = primaryAction.mission;
        if (m.subtasks.length === 0 && m.target <= 1) {
          setBusyMissionId(m.id);
          await onCompleteMission(m.id);
          setBusyMissionId(null);
        } else {
          navigateTo("misiones");
        }
        break;
      }
      case "training":
        navigateTo("entrenamiento", {
          routineId: primaryAction.routine.id,
          buildId: primaryAction.buildId,
          autoStage: true,
        });
        break;
      case "inventory_critical":
        navigateTo("inventario");
        break;
      case "chest_out_of_range":
        navigateTo("contable", { highlightChestAlert: true });
        break;
      case "fallback_missions":
        navigateTo("misiones");
        break;
    }
  }

  async function handleInlineMissionComplete(missionId: string) {
    setBusyMissionId(missionId);
    await onCompleteMission(missionId);
    setBusyMissionId(null);
  }

  async function handleInlineMissionAdvance(missionId: string) {
    setBusyMissionId(missionId);
    await onAdvanceMission(missionId);
    setBusyMissionId(null);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Saludo del Mundo */}
      <section className="bg-surface-container-low border border-outline-variant/60 p-4 lg:p-5 shadow-xl relative">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 bg-secondary shadow-[0_0_8px_#5de6ff] rotate-45" />
            <span className="font-space font-bold text-[10px] tracking-widest text-secondary">
              {greeting.timeLabel}
            </span>
          </div>
          <span className="font-space font-bold text-[10px] tracking-widest text-primary bg-surface-container-lowest border border-primary/40 px-2 py-0.5">
            {greeting.streakTag}
          </span>
        </div>

        <p className="font-space text-sm sm:text-base text-on-surface leading-relaxed">
          {greeting.line}
        </p>
      </section>

      {/* 2. Botón Principal "EMPEZAR" */}
      <section className="bg-surface-container-lowest border-2 border-primary/70 p-4 lg:p-6 shadow-[0_0_24px_rgba(255,226,133,0.16)] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-space font-bold text-[10px] tracking-widest text-outline uppercase">
            PRÓXIMA ACCIÓN RECOMENDADA
          </span>
          <span className="font-space font-bold text-[10px] tracking-widest px-2 py-0.5 bg-surface-container border border-primary/40 text-primary">
            {primaryAction.badge}
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-space font-bold text-base sm:text-lg text-primary tracking-wide truncate">
              {primaryAction.buttonLabel}
            </h2>
            <p className="font-geist text-xs sm:text-sm text-on-surface-variant mt-1">
              {primaryAction.subtitle}
            </p>
          </div>

          <button
            type="button"
            disabled={busyMissionId !== null}
            onClick={() => {
              void handlePrimaryStart();
            }}
            className="w-full md:w-auto shrink-0 px-7 py-3.5 bg-primary text-on-primary font-space font-bold text-sm sm:text-base tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,226,133,0.35)] hover:brightness-110 active:translate-y-0.5 disabled:opacity-60 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              play_arrow
            </span>
            <span>EMPEZAR</span>
          </button>
        </div>
      </section>

      {/* 3. Misiones de Hoy (máx. 5) */}
      <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-5 shadow-xl flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/40">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">
              swords
            </span>
            <h3 className="font-space font-bold text-sm sm:text-base text-primary tracking-wide">
              MISIONES DE HOY
            </h3>
            <span className="font-space font-bold text-[10px] px-2 py-0.5 bg-surface-container border border-outline-variant/50 text-secondary tabular-nums">
              {dueTodayMissions.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigateTo("misiones")}
            className="font-space font-bold text-[10px] tracking-widest text-secondary hover:text-primary transition-colors cursor-pointer"
          >
            VER TABLERO →
          </button>
        </div>

        {missionsLoading ? (
          <div className="font-space text-xs text-on-surface-variant py-4 text-center animate-pulse">
            Cargando misiones del día...
          </div>
        ) : topMissions.length === 0 ? (
          <div className="bg-surface-container border border-outline-variant/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="font-space text-xs text-on-surface-variant">
              ✨ No tenés misiones pendientes para hoy. Podés crear una cuando quieras.
            </p>
            <button
              type="button"
              onClick={() => navigateTo("misiones", { openNewMission: true })}
              className="self-start sm:self-auto px-3 py-1.5 bg-surface-container-high border border-secondary/50 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-[10px] tracking-wider transition-colors cursor-pointer shrink-0"
            >
              + NUEVA MISIÓN
            </button>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {topMissions.map((m) => {
              const rankSpec = QUEST_RANKS[m.rank] ?? QUEST_RANKS.D;
              const rewards = calculateMissionRewards(m.rank, m.routine_streak);
              const isBusy = busyMissionId === m.id;
              const canStep =
                m.subtasks.length === 0 &&
                m.target > 1 &&
                m.progress + 1 < m.target;

              return (
                <li
                  key={m.id}
                  className="bg-surface-container border border-outline-variant/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span
                        className={`font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 ${rankSpec.badgeClass}`}
                      >
                        {m.rank}
                      </span>
                      {m.reminder_time && (
                        <span className="font-space font-bold text-[10px] px-1.5 py-0.5 bg-surface-container-lowest border border-secondary/40 text-secondary">
                          ⏰ {m.reminder_time}
                        </span>
                      )}
                      {m.target > 1 && (
                        <span className="font-space font-bold text-[10px] px-1.5 py-0.5 bg-surface-container-lowest border border-outline-variant/50 text-on-surface-variant tabular-nums">
                          {m.progress}/{m.target}
                        </span>
                      )}
                      <span className="font-space font-bold text-[10px] text-primary">
                        +{rewards.xp} XP · +{rewards.gold} G
                      </span>
                    </div>
                    <p className="font-space font-bold text-xs sm:text-sm text-on-surface truncate">
                      {m.title}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canStep && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          void handleInlineMissionAdvance(m.id);
                        }}
                        className="px-2.5 py-1.5 bg-surface-container-lowest border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-[10px] tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        +1
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        void handleInlineMissionComplete(m.id);
                      }}
                      className="px-3 py-1.5 bg-primary text-on-primary font-space font-bold text-[10px] tracking-wider hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
                    >
                      {isBusy ? "..." : "✓ COMPLETAR"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {dueTodayMissions.length > 5 && (
          <p className="font-space text-[10px] text-outline text-right">
            Mostrando 5 de {dueTodayMissions.length} misiones activas hoy.
          </p>
        )}
      </section>

      {/* 3b. Bloque TU MUNDO (Localidad Activa + Mapa + Bitácora) */}
      <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-2 bg-surface-container border border-outline-variant/60 shrink-0">
            <img
              src={
                activeLocation
                  ? getLocationSpritePath(
                      activeLocation.sprite_key,
                      activeLocation.location_type
                    )
                  : "/locations/loc-hogar.png"
              }
              alt={activeLocation?.name ?? "Mapa del mundo"}
              className={`w-11 h-11 ${activeLocation ? "" : "opacity-60"}`}
              style={{ imageRendering: "pixelated" }}
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-space">
              <span className="font-bold tracking-widest text-secondary">
                TU MUNDO
              </span>
              {activeLocation && (
                <>
                  <span className="text-outline-variant">·</span>
                  <span className="text-primary font-bold">
                    {LOCATION_TYPE_SPECS[activeLocation.location_type].shortTag}
                  </span>
                </>
              )}
            </div>
            <h3 className="font-space font-bold text-sm sm:text-base text-on-surface truncate mt-0.5">
              {activeLocation
                ? `Estás en: ${activeLocation.name}`
                : "Sin localidad activa en el mapa"}
            </h3>
            <p className="font-geist text-xs text-on-surface-variant truncate">
              {activeLocation
                ? `Loseta (${activeLocation.grid_x}, ${activeLocation.grid_y}) · ${activeLocation.visits_count} ${
                    activeLocation.visits_count === 1 ? "visita" : "visitas"
                  }`
                : "Anclá tus lugares reales para contextualizar tus entrenamientos y bitácora."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenWorldLog}
            className="min-h-[44px] px-3.5 py-2 bg-surface-container border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-xs tracking-wider transition-colors cursor-pointer"
          >
            BITÁCORA ({worldLogCount})
          </button>
          <button
            type="button"
            onClick={() => navigateTo("mapa")}
            className="min-h-[44px] px-4 py-2 bg-primary text-on-primary font-space font-bold text-xs tracking-wider hover:brightness-110 transition-all cursor-pointer"
          >
            IR AL MAPA
          </button>
        </div>
      </section>

      {/* 3c. Tablón del Gremio y Vitalidad (Fase 2A) */}
      {(guildAvailableCount > 0 || stagedEncounterMonsterName) && (
        <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-space text-on-surface-variant">
              <span className="font-bold tracking-wider text-primary">
                TABLÓN DEL GREMIO
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Vitalidad {vitalitySummary.currentVitality}/{vitalitySummary.maxVitality}
              </span>
            </div>
            <h3 className="font-space font-bold text-sm sm:text-base text-on-surface truncate mt-0.5">
              {stagedEncounterMonsterName
                ? `Encuentro preparado: ${stagedEncounterMonsterName}`
                : `${guildAvailableCount} ${
                    guildAvailableCount === 1
                      ? "contrato disponible hoy"
                      : "contratos disponibles hoy"
                  }`}
            </h3>
            <p className="font-geist text-xs text-on-surface-variant">
              {stagedEncounterMonsterName
                ? "Contrato sellado y listo en el mapa (Arena visual en Fase 2B)."
                : "Acepta contratos diarios sin penalización por dejarlos pasar."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigateTo("mapa", { openGuildBoard: true })}
            className="min-h-[44px] px-4 py-2 bg-surface-container border border-primary/70 text-primary hover:bg-primary hover:text-on-primary font-space font-bold text-xs tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            VER TABLÓN ({guildAvailableCount})
          </button>
        </section>
      )}

      {/* Grid inferior: Entrenamiento Sugerido + Alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 4. Entrenamiento Sugerido */}
        <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-5 shadow-xl flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/40">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">
                  fitness_center
                </span>
                <h3 className="font-space font-bold text-sm sm:text-base text-on-surface tracking-wide">
                  ENTRENAMIENTO SUGERIDO
                </h3>
              </div>
              <span className="font-space font-bold text-[10px] px-2 py-0.5 bg-surface-container border border-outline-variant/50 text-on-surface-variant">
                {suggestedTraining.equipmentPreference === "cero_equipo"
                  ? "CERO EQUIPO"
                  : suggestedTraining.equipmentPreference === "con_equipo"
                  ? "CON EQUIPO"
                  : "TODO EQUIPO"}
              </span>
            </div>

            <div className="flex items-start gap-3 bg-surface-container border border-outline-variant/40 p-3">
              <div className="p-1.5 bg-surface-container-lowest border border-outline-variant/60 shrink-0">
                <BuildPixelEmblem
                  buildId={suggestedTraining.buildSpec.id}
                  className="w-10 h-10"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span
                    className={`font-space font-bold text-[10px] tracking-widest ${suggestedTraining.buildSpec.accentText}`}
                  >
                    {suggestedTraining.buildSpec.name.toUpperCase()}
                    {suggestedTraining.subclassSpec
                      ? ` · ${suggestedTraining.subclassSpec.name.toUpperCase()}`
                      : ""}
                  </span>
                  {suggestedTraining.isRecoverySuggested && (
                    <span className="font-space font-bold text-[9px] px-1.5 py-0.5 bg-secondary/20 border border-secondary/40 text-secondary">
                      DESCARGA POR FATIGA ({suggestedTraining.consecutiveIntenseDays}D)
                    </span>
                  )}
                  {suggestedTraining.hasTrainedToday && (
                    <span className="font-space font-bold text-[9px] px-1.5 py-0.5 bg-primary/20 border border-primary/40 text-primary">
                      ✓ SESIÓN HOY REGISTRADA
                    </span>
                  )}
                </div>

                <h4 className="font-space font-bold text-sm text-primary truncate">
                  {suggestedTraining.routine.title}
                </h4>
                <p className="font-geist text-xs text-on-surface-variant mt-0.5">
                  {suggestedTraining.routine.focus} · ~
                  {suggestedTraining.routine.estimatedMinutes} min ·{" "}
                  {suggestedTraining.routine.exercises.length} ejercicios
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigateTo("entrenamiento", {
                routineId: suggestedTraining.routine.id,
                buildId: suggestedTraining.buildSpec.id,
                autoStage: true,
              })
            }
            className="w-full py-2.5 px-4 bg-secondary text-on-secondary font-space font-bold text-xs tracking-wider flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              play_arrow
            </span>
            <span>INICIAR</span>
          </button>
        </section>

        {/* 5. Alertas */}
        <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-5 shadow-xl flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/40">
            <div className="flex items-center gap-2">
              <span
                className={`material-symbols-outlined text-[20px] ${
                  alerts.totalAlerts > 0 ? "text-error" : "text-secondary"
                }`}
              >
                {alerts.totalAlerts > 0 ? "warning" : "verified"}
              </span>
              <h3 className="font-space font-bold text-sm sm:text-base text-on-surface tracking-wide">
                ALERTAS DEL REINO
              </h3>
            </div>
            <span
              className={`font-space font-bold text-[10px] px-2 py-0.5 border tabular-nums ${
                alerts.totalAlerts > 0
                  ? "bg-error-container/60 border-error/50 text-error"
                  : "bg-surface-container border-secondary/40 text-secondary"
              }`}
            >
              {alerts.totalAlerts}
            </span>
          </div>

          {alerts.totalAlerts === 0 ? (
            <div className="flex-1 flex items-center justify-center bg-surface-container border border-outline-variant/40 p-4 text-center">
              <p className="font-space text-xs text-on-surface-variant">
                🛡️ Todo en orden: cofres calibrados, equipo sano y sin horas vencidas.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {alerts.overdueMissions.map((m) => (
                <li
                  key={`overdue-${m.id}`}
                  className="bg-error-container/25 border border-error/50 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-space font-bold text-[10px] text-error block">
                      ⏰ HORA VENCIDA ({m.reminder_time})
                    </span>
                    <span className="font-geist text-xs text-on-surface truncate block">
                      {m.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={busyMissionId === m.id}
                    onClick={() => {
                      void handleInlineMissionComplete(m.id);
                    }}
                    className="px-2.5 py-1 bg-primary text-on-primary font-space font-bold text-[10px] shrink-0 hover:brightness-110 cursor-pointer"
                  >
                    COMPLETAR
                  </button>
                </li>
              ))}

              {alerts.criticalItems.map((item) => (
                <li
                  key={`crit-${item.id}`}
                  className="bg-error-container/25 border border-error/50 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-space font-bold text-[10px] text-error block">
                      🎒 DURABILIDAD CRÍTICA ({item.durability}%)
                    </span>
                    <span className="font-geist text-xs text-on-surface truncate block">
                      {item.name} · {item.location}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo("inventario")}
                    className="px-2.5 py-1 bg-surface-container-lowest border border-error/60 text-error font-space font-bold text-[10px] shrink-0 hover:bg-error hover:text-on-error transition-colors cursor-pointer"
                  >
                    REPARAR
                  </button>
                </li>
              ))}

              {alerts.chestsOutOfRange && (
                <li className="bg-surface-container border border-primary/60 px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-space font-bold text-[10px] text-primary block">
                      💰 COFRES FUERA DE RANGO ({alerts.chestTotalPercentage}%)
                    </span>
                    <span className="font-geist text-xs text-on-surface">
                      {alerts.chestTotalPercentage === 0
                        ? "Todavía no creaste cofres de reparto."
                        : "Ajustá los porcentajes para sumar 100%."}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo("contable", { highlightChestAlert: true })
                    }
                    className="px-2.5 py-1 bg-primary text-on-primary font-space font-bold text-[10px] shrink-0 hover:brightness-110 cursor-pointer"
                  >
                    AJUSTAR
                  </button>
                </li>
              )}
            </ul>
          )}
        </section>
      </div>

      {/* 6. Racha y Próxima Recompensa */}
      <section className="bg-surface-container-low border border-outline-variant/60 p-4 lg:p-5 shadow-xl flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="material-symbols-outlined text-secondary text-[20px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              local_fire_department
            </span>
            <div>
              <h3 className="font-space font-bold text-sm text-on-surface tracking-wide">
                RACHA Y PRÓXIMA RECOMPENSA
              </h3>
              <p className="font-geist text-xs text-on-surface-variant">
                Hito actual hacia:{" "}
                <span className="text-primary font-medium">
                  {milestone.milestoneTitle} ({milestone.nextMilestone} días)
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-space font-bold text-xs px-2.5 py-1 bg-surface-container border border-secondary/40 text-secondary tabular-nums">
              {milestone.currentStreak}{" "}
              {milestone.currentStreak === 1 ? "DÍA" : "DÍAS"}
            </span>
            <span className="font-space font-bold text-xs px-2.5 py-1 bg-surface-container border border-primary/40 text-primary tabular-nums">
              FALTAN {milestone.daysRemaining}D
            </span>
          </div>
        </div>

        <div className="w-full h-3 bg-surface-container-lowest border border-outline-variant/50 p-0.5 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-secondary to-primary transition-all duration-500"
            style={{ width: `${milestone.progressPct}%` }}
          />
        </div>
      </section>
    </div>
  );
}

export default HoyView;
