import { useState } from "react";
import type { NotificationPermissionState } from "../hooks/useMissionReminders";
import type { Mission, NewMission } from "../hooks/useMissions";
import {
  missionMatchesLocation,
  type MapLocation,
} from "../utils/mapSelectors";
import {
  calculateMissionRewards,
  formatRecurrenceLabel,
  getNextDueLabel,
  QUEST_RANKS,
  type MissionType,
} from "../utils/questBalance";
import MissionForm from "./MissionForm";

export interface MissionRemindersControl {
  supported: boolean;
  permission: NotificationPermissionState;
  enabled: boolean;
  scheduledTodayCount: number;
  lastNotifiedInfo: string | null;
  onToggle: () => Promise<void>;
  onTest: () => boolean;
}

interface MisionesViewProps {
  dueTodayMissions: Mission[];
  upcomingMissions: Mission[];
  pausedMissions: Mission[];
  completedMissions: Mission[];
  loading: boolean;
  error: string | null;
  reminders?: MissionRemindersControl;
  onAddMission: (input: NewMission) => Promise<{ error: string | null }>;
  onAdvanceMission: (id: string) => Promise<void>;
  onCompleteMission: (id: string) => Promise<void>;
  onToggleSubtask: (missionId: string, subtaskId: string) => Promise<void>;
  onTogglePause: (id: string) => Promise<void>;
  onDeleteMission: (id: string) => Promise<void>;
  openNewMissionSignal?: boolean;
  onConsumeOpenNewMission?: () => void;
  activeLocation?: MapLocation | null;
}

type MissionViewFilter = "today" | "upcoming" | "paused" | "completed";

const TYPE_STYLES: Record<
  MissionType,
  { label: string; badgeClass: string; barClass: string }
> = {
  rutina: {
    label: "RUTINA",
    badgeClass: "bg-secondary/20 text-secondary border border-secondary/40",
    barClass:
      "bg-gradient-to-r from-secondary-container to-secondary shadow-[0_0_8px_#5de6ff]",
  },
  proyecto: {
    label: "PROYECTO",
    badgeClass: "bg-primary/20 text-primary border border-primary/40",
    barClass: "bg-primary shadow-[0_0_8px_#ffe285]",
  },
  epica: {
    label: "ÉPICA",
    badgeClass:
      "bg-tertiary-container/25 text-tertiary border border-tertiary/40",
    barClass: "bg-tertiary-container shadow-[0_0_8px_#cfbeff]",
  },
};

function MisionesView({
  dueTodayMissions,
  upcomingMissions,
  pausedMissions,
  completedMissions,
  loading,
  error,
  reminders,
  onAddMission,
  onAdvanceMission,
  onCompleteMission,
  onToggleSubtask,
  onTogglePause,
  onDeleteMission,
  openNewMissionSignal = false,
  onConsumeOpenNewMission,
  activeLocation = null,
}: MisionesViewProps) {
  const [filter, setFilter] = useState<MissionViewFilter>("today");
  const [onlyLocationSuggested, setOnlyLocationSuggested] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [reminderFeedback, setReminderFeedback] = useState<string | null>(null);
  const isFormOpen = showForm || openNewMissionSignal;

  const baseList =
    filter === "today"
      ? dueTodayMissions
      : filter === "upcoming"
      ? upcomingMissions
      : filter === "paused"
      ? pausedMissions
      : completedMissions;

  const locationMatchingCount = activeLocation
    ? baseList.filter((m) => missionMatchesLocation(m, activeLocation)).length
    : 0;

  const visibleList =
    activeLocation && onlyLocationSuggested
      ? baseList.filter((m) => missionMatchesLocation(m, activeLocation))
      : baseList;

  return (
    <>
      <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-6 shadow-xl flex flex-col gap-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-primary text-[22px]">
              swords
            </span>
            <div>
              <h2 className="font-space font-bold text-lg text-primary tracking-wide">
                TABLERO DEL GREMIO (MISIONES)
              </h2>
              <p className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
                PARA HOY:{" "}
                <span className="text-secondary">{dueTodayMissions.length}</span>{" "}
                · PRÓXIMAS:{" "}
                <span className="text-on-surface">{upcomingMissions.length}</span>{" "}
                · COMPLETADAS:{" "}
                <span className="text-primary">{completedMissions.length}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 bg-surface-container border border-secondary/50 text-secondary hover:bg-surface-container-high hover:border-secondary transition-colors font-space font-bold text-xs tracking-wider cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            NUEVA MISIÓN
          </button>
        </div>

        {/* View Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "today", label: `PARA HOY (${dueTodayMissions.length})` },
              {
                id: "upcoming",
                label: `PRÓXIMAS (${upcomingMissions.length})`,
              },
              { id: "paused", label: `POSADA (${pausedMissions.length})` },
              {
                id: "completed",
                label: `COMPLETADAS (${completedMissions.length})`,
              },
            ] as const
          ).map((f) => {
            const selected = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1 font-space font-bold text-[10px] tracking-widest transition-colors cursor-pointer ${
                  selected
                    ? "bg-surface-container-high text-primary border border-primary/50"
                    : "bg-surface-container text-outline hover:text-on-surface"
                }`}
              >
                {selected ? `[ ${f.label} ]` : f.label}
              </button>
            );
          })}

          {activeLocation && (
            <button
              type="button"
              onClick={() => setOnlyLocationSuggested((v) => !v)}
              className={`ml-auto px-3 py-1 font-space font-bold text-[10px] tracking-wider border transition-colors cursor-pointer ${
                onlyLocationSuggested
                  ? "bg-secondary/20 border-secondary text-secondary"
                  : "bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant hover:border-secondary hover:text-secondary"
              }`}
            >
              📍 Sugeridas para: {activeLocation.name} ({locationMatchingCount})
            </button>
          )}
        </div>

        {/* Local Reminder Notifications Bar */}
        {reminders && (
          <div className="bg-surface-container border border-outline-variant/50 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <span
                className={`material-symbols-outlined text-[18px] shrink-0 ${
                  reminders.enabled
                    ? "text-secondary"
                    : reminders.permission === "denied" || !reminders.supported
                    ? "text-error"
                    : "text-primary"
                }`}
              >
                {reminders.enabled ? "notifications_active" : "notifications_off"}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-space font-bold text-[10px] tracking-widest text-on-surface">
                    ALERTAS DE HORA (REMINDER)
                  </span>
                  <span
                    className={`font-space font-bold text-[9px] tracking-widest px-1.5 py-0.5 border ${
                      !reminders.supported
                        ? "bg-error-container/60 border-error/50 text-error"
                        : reminders.permission === "denied"
                        ? "bg-error-container/60 border-error/50 text-error"
                        : reminders.enabled
                        ? "bg-secondary/15 border-secondary/50 text-secondary"
                        : "bg-surface-container-lowest border-outline-variant text-on-surface-variant"
                    }`}
                  >
                    {!reminders.supported
                      ? "NO SOPORTADO"
                      : reminders.permission === "denied"
                      ? "PERMISO DENEGADO"
                      : reminders.enabled
                      ? "ACTIVAS"
                      : reminders.permission === "granted"
                      ? "PAUSADAS"
                      : "PERMISO PENDIENTE"}
                  </span>
                  {reminders.scheduledTodayCount > 0 && (
                    <span className="font-space font-bold text-[9px] tracking-widest px-1.5 py-0.5 bg-surface-container-lowest border border-primary/40 text-primary">
                      ⏰ {reminders.scheduledTodayCount}{" "}
                      {reminders.scheduledTodayCount === 1 ? "HOY" : "HOY"}
                    </span>
                  )}
                </div>
                <p className="font-geist text-[11px] text-on-surface-variant mt-0.5">
                  {!reminders.supported
                    ? "Tu navegador actual no soporta la API local de notificaciones."
                    : reminders.permission === "denied"
                    ? "Las notificaciones están bloqueadas en este navegador. Habilitalas desde el ícono del candado en la barra de dirección."
                    : reminders.enabled
                    ? "Revisamos tus misiones cada 60 s mientras la app está abierta para avisarte sin duplicados."
                    : "Activá los avisos locales para recibir notificaciones a la hora programada en cada misión."}
                </p>
                {(reminders.lastNotifiedInfo || reminderFeedback) && (
                  <p className="font-space text-[10px] text-secondary mt-0.5">
                    {reminderFeedback ?? `Último aviso: ${reminders.lastNotifiedInfo}`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {reminders.enabled && (
                <button
                  type="button"
                  onClick={() => {
                    const ok = reminders.onTest();
                    setReminderFeedback(
                      ok
                        ? "✓ Notificación de prueba disparada."
                        : "No se pudo emitir la notificación de prueba."
                    );
                  }}
                  className="px-2.5 py-1 bg-surface-container-lowest border border-secondary/50 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-[10px] tracking-wider transition-colors cursor-pointer"
                >
                  PROBAR AVISO
                </button>
              )}

              {reminders.supported && reminders.permission !== "denied" && (
                <button
                  type="button"
                  onClick={() => {
                    setReminderFeedback(null);
                    void reminders.onToggle();
                  }}
                  className={`px-3 py-1 border font-space font-bold text-[10px] tracking-wider transition-colors cursor-pointer ${
                    reminders.enabled
                      ? "bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:border-error hover:text-error"
                      : "bg-primary text-on-primary border-primary hover:brightness-110"
                  }`}
                >
                  {reminders.enabled
                    ? "SILENCIAR ALERTAS"
                    : "ACTIVAR RECORDATORIOS"}
                </button>
              )}
            </div>
          </div>
        )}

        {loading && (
          <div className="font-space text-xs text-on-surface-variant text-center py-6 animate-pulse">
            Consultando pergaminos del gremio...
          </div>
        )}

        {error && (
          <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
            ⚠ {error}
          </div>
        )}

        {!loading && visibleList.length === 0 && (
          <div className="text-on-surface-variant text-sm text-center py-8 font-space bg-surface-container border border-outline-variant/30">
            {filter === "today"
              ? "✨ ¡Todo despejado por hoy! No tenés misiones pendientes para hoy."
              : filter === "upcoming"
              ? "📅 No hay rutinas programadas en espera para otros días."
              : filter === "paused"
              ? "☕ Ninguna misión está descansando en la posada."
              : "🏅 Todavía no completaste misiones hoy."}
          </div>
        )}

        <ul className="space-y-3">
          {visibleList.map((m) => {
            const typeStyle = TYPE_STYLES[m.mission_type];
            const rankSpec = QUEST_RANKS[m.rank] ?? QUEST_RANKS.D;
            const rewards = calculateMissionRewards(m.rank, m.routine_streak);
            const scheduleLabel = formatRecurrenceLabel(m.recurrence);
            const nextDueLabel = getNextDueLabel(m);
            const isTodayTab = filter === "today";
            const isCompletedTab = filter === "completed";
            const isLockedUpcoming = filter === "upcoming";
            const porcentaje = Math.min(
              100,
              Math.round((m.progress / m.target) * 100)
            );

            return (
              <li
                key={m.id}
                className={`border p-4 transition-colors ${
                  isCompletedTab || isLockedUpcoming
                    ? "bg-surface-container-low border-outline-variant/30 opacity-85"
                    : "bg-surface-container border-outline-variant/50 hover:bg-surface-container-high"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                      <span
                        className={`font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 ${rankSpec.badgeClass}`}
                      >
                        RANGO {m.rank}
                      </span>
                      <span
                        className={`font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 ${typeStyle.badgeClass}`}
                      >
                        {typeStyle.label}
                      </span>
                      <span className="font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 bg-surface-container-lowest text-on-surface-variant border border-outline-variant/40">
                        {m.reminder_time
                          ? `⏰ ${m.reminder_time} · ${scheduleLabel}`
                          : scheduleLabel}
                      </span>
                      {m.routine_streak > 0 && m.recurrence.kind !== "once" && (
                        <span className="font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 bg-surface-container-lowest text-secondary border border-secondary/40">
                          🔥 {m.routine_streak} SEGUIDAS
                          {rewards.streakBonusPct > 0 &&
                            ` (+${rewards.streakBonusPct}% XP)`}
                        </span>
                      )}
                      {m.auto_trigger !== "none" && (
                        <span className="font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 bg-primary/15 text-primary border border-primary/30">
                          ⚡ AUTO
                        </span>
                      )}
                      {isLockedUpcoming && (
                        <span className="font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 bg-surface-container-highest text-outline">
                          🔒 {nextDueLabel}
                        </span>
                      )}
                      {isCompletedTab && (
                        <span className="font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 bg-secondary text-on-secondary">
                          ✓ HECHA HOY
                        </span>
                      )}
                    </div>

                    <h3 className="font-space font-bold text-sm text-on-surface">
                      {m.title}
                    </h3>
                    {m.description && (
                      <p className="text-xs text-on-surface-variant mt-1">
                        {m.description}
                      </p>
                    )}
                  </div>

                  {/* Rewards + Pause + Delete */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="bg-surface-container-lowest border border-secondary/40 text-secondary px-2 py-1 text-[10px] font-space font-bold tracking-wider">
                      +{rewards.xp} XP
                    </span>
                    <span className="bg-primary text-on-primary px-2 py-1 text-[10px] font-space font-bold tracking-wider">
                      +{rewards.gold} G
                    </span>
                    {m.recurrence.kind !== "once" && (
                      <button
                        type="button"
                        onClick={() => onTogglePause(m.id)}
                        className={`px-2 py-1 border font-space text-[10px] transition-colors cursor-pointer ${
                          m.is_paused
                            ? "bg-primary text-on-primary border-primary"
                            : "bg-surface-container-lowest border-outline-variant/50 text-on-surface-variant hover:border-primary"
                        }`}
                        title={
                          m.is_paused
                            ? "Sacar de la posada"
                            : "Enviar a la posada (pausar sin romper racha)"
                        }
                      >
                        ☕
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteMission(m.id)}
                      className="text-outline hover:text-error transition-colors text-sm font-space px-1.5 py-1 cursor-pointer"
                      title="Eliminar misión"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* Subtasks List (when present) */}
                {m.subtasks.length > 0 && (
                  <div className="mb-3 bg-surface-container-lowest border border-outline-variant/40 p-2.5 space-y-1.5">
                    {m.subtasks.map((st) => (
                      <label
                        key={st.id}
                        className={`flex items-center gap-2.5 text-xs select-none ${
                          isTodayTab ? "cursor-pointer" : "opacity-75"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={st.done}
                          disabled={!isTodayTab}
                          onChange={() => onToggleSubtask(m.id, st.id)}
                          className="sr-only"
                        />
                        <span
                          className={`w-4 h-4 border flex items-center justify-center font-space font-bold text-[10px] shrink-0 ${
                            st.done
                              ? "bg-secondary border-secondary text-on-secondary"
                              : "bg-surface-container border-outline-variant text-transparent"
                          }`}
                        >
                          ✓
                        </span>
                        <span
                          className={
                            st.done
                              ? "line-through text-outline"
                              : "text-on-surface"
                          }
                        >
                          {st.title}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                {/* Progress Bar (for multi-step quests) */}
                {m.target > 1 && (
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-1 h-2.5 bg-surface-container-lowest border border-outline-variant/40 overflow-hidden p-0.5">
                      <div
                        className={`h-full transition-all duration-300 ${typeStyle.barClass}`}
                        style={{ width: `${porcentaje}%` }}
                      />
                    </div>
                    <span className="text-xs text-secondary font-space font-bold shrink-0">
                      {m.progress}/{m.target}
                    </span>
                  </div>
                )}

                {/* Action Buttons (only active on PARA HOY!) */}
                {isTodayTab && (
                  <div className="flex flex-wrap gap-2">
                    {m.subtasks.length === 0 &&
                      m.target > 1 &&
                      m.progress + 1 < m.target && (
                        <button
                          type="button"
                          onClick={() => onAdvanceMission(m.id)}
                          className="px-3 py-1.5 bg-surface-container-lowest border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-[11px] tracking-wider transition-colors cursor-pointer"
                        >
                          +1 AVANCE
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => onCompleteMission(m.id)}
                      className="px-3.5 py-1.5 bg-primary text-on-primary font-space font-bold text-[11px] tracking-wider hover:brightness-110 transition-all cursor-pointer"
                    >
                      ✓ COMPLETAR Y COBRAR
                    </button>
                  </div>
                )}

                {m.is_paused && (
                  <button
                    type="button"
                    onClick={() => onTogglePause(m.id)}
                    className="px-3 py-1.5 bg-surface-container-lowest border border-primary/60 text-primary hover:bg-primary hover:text-on-primary font-space font-bold text-[11px] tracking-wider transition-colors cursor-pointer"
                  >
                    ▶ REANUDAR RUTINA
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {isFormOpen && (
        <MissionForm
          onSubmit={onAddMission}
          onCancel={() => {
            setShowForm(false);
            onConsumeOpenNewMission?.();
          }}
        />
      )}
    </>
  );
}

export default MisionesView;