import { useEffect, useState } from "react";
import type { NewMission } from "../hooks/useMissions";
import type {
  NewTrainingRoutine,
  TrainingLog,
  WorkoutCompletionResult,
} from "../hooks/useTraining";
import { QUEST_RANKS, WEEKDAY_LABELS } from "../utils/questBalance";
import {
  BUILD_IDS,
  CHARACTER_BUILDS,
  formatDurationSeconds,
  getBuildMastery,
  getRoutineReward,
  type BuildId,
  type EquipmentMode,
  type TrainingExercise,
  type TrainingRoutine,
} from "../utils/trainingBuilds";
import {
  applyMarksBonusToXp,
  combineSessionMarksTier,
  EQUIPPED_MASTERY_MULTIPLIER,
  evaluateExerciseMark,
  evaluateSessionEconomy,
  EXERCISE_CATALOG,
  FATIGUE_CONSECUTIVE_DAYS_THRESHOLD,
  findExerciseDefinition,
  formatSetSummary,
  getCombatPowerProfile,
  getConsecutiveIntenseTrainingDays,
  getSubclassMastery,
  getWeekStartDateStr,
  MARKS_BONUS_RATES,
  RANK_TRIALS,
  SUBCLASSES,
  WEEKLY_FULL_SESSIONS_CAP,
  type ExerciseLog,
  type MarksBonusTier,
  type PersonalRecord,
  type SetLog,
  type SubclassId,
  type TrialCompletion,
} from "../utils/trainingDomain";
import { getLocalDateStr } from "../utils/questBalance";
import ExerciseHistoryModal from "./ExerciseHistoryModal";
import ExerciseSessionCard from "./ExerciseSessionCard";
import RankTrialsPanel from "./RankTrialsPanel";
import SubclassPanel from "./SubclassPanel";
import TrainingRoutineForm from "./TrainingRoutineForm";

interface EntrenamientoViewProps {
  activeBuild: BuildId;
  equippedSubclasses: Partial<Record<BuildId, SubclassId>>;
  subclassSessions: Partial<Record<SubclassId, number>>;
  bodyWeightKg: number;
  customRoutines: TrainingRoutine[];
  logs: TrainingLog[];
  personalRecords: Record<string, PersonalRecord>;
  trialCompletions: TrialCompletion[];
  unlockedTitles: string[];
  sessionsByBuild: Record<BuildId, number>;
  masteryPointsByBuild: Record<BuildId, number>;
  loading: boolean;
  onSelectBuild: (buildId: BuildId) => Promise<void>;
  onSelectSubclass: (
    buildId: BuildId,
    subclassId: SubclassId | null
  ) => Promise<{ error: string | null }>;
  onUpdateBodyWeight: (weightKg: number) => Promise<void>;
  onAddRoutine: (input: NewTrainingRoutine) => Promise<{ error: string | null }>;
  onDeleteRoutine: (id: string) => Promise<void>;
  getLastExerciseSession: (
    exerciseId: string
  ) => { date: string; sets: SetLog[] } | null;
  onCompleteWorkout: (params: {
    routine: TrainingRoutine;
    durationSeconds: number;
    exercisesCompleted: number;
    exerciseLogs?: ExerciseLog[];
    bodyWeightKg?: number;
  }) => Promise<WorkoutCompletionResult>;
  onDeclareTrialCompleted: (
    trialId: string,
    evidenceNote?: string
  ) => Promise<{ error: string | null }>;
  onSendRoutineToMissions: (
    mission: NewMission
  ) => Promise<{ error: string | null }>;
}

type TrainingSubView = "builds" | "trials" | "prs";
type EquipmentFilter = "all" | EquipmentMode;

const EQUIPMENT_FILTER_STORAGE_KEY = "liferpg_training_equipment_filter_v1";

function loadInitialEquipmentFilter(): EquipmentFilter {
  try {
    const saved = localStorage.getItem(EQUIPMENT_FILTER_STORAGE_KEY);
    if (saved === "con_equipo" || saved === "cero_equipo" || saved === "all") {
      return saved;
    }
  } catch {
    // ignore storage read errors
  }
  return "all";
}

function BuildPixelEmblem({
  buildId,
  className = "w-7 h-7",
}: {
  buildId: BuildId;
  className?: string;
}) {
  switch (buildId) {
    case "guerrero":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="11" y="2" width="3" height="3" fill="#ffe285" />
          <rect x="9" y="4" width="3" height="3" fill="#e8def9" />
          <rect x="7" y="6" width="3" height="3" fill="#e8def9" />
          <rect x="5" y="8" width="3" height="3" fill="#cfc6af" />
          <rect x="3" y="7" width="2" height="2" fill="#ffb4ab" />
          <rect x="7" y="11" width="2" height="2" fill="#ffb4ab" />
          <rect x="4" y="9" width="3" height="3" fill="#e8c547" />
          <rect x="2" y="12" width="2" height="2" fill="#98907b" />
        </svg>
      );
    case "runner":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="2" y="4" width="4" height="2" fill="#5de6ff" />
          <rect x="1" y="7" width="5" height="2" fill="#00cbe6" />
          <rect x="6" y="4" width="4" height="6" fill="#e8def9" />
          <rect x="8" y="8" width="6" height="3" fill="#5de6ff" />
          <rect x="5" y="11" width="10" height="2" fill="#ffe285" />
        </svg>
      );
    case "asesino":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="3" y="2" width="2" height="7" fill="#e9dfff" />
          <rect x="2" y="9" width="4" height="2" fill="#cfbeff" />
          <rect x="3" y="11" width="2" height="3" fill="#98907b" />
          <rect x="11" y="2" width="2" height="7" fill="#e9dfff" />
          <rect x="10" y="9" width="4" height="2" fill="#cfbeff" />
          <rect x="11" y="11" width="2" height="3" fill="#98907b" />
        </svg>
      );
    case "monje":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="7" y="2" width="2" height="4" fill="#ffe285" />
          <rect x="4" y="5" width="3" height="4" fill="#e8c547" />
          <rect x="9" y="5" width="3" height="4" fill="#e8c547" />
          <rect x="2" y="8" width="4" height="3" fill="#5de6ff" />
          <rect x="10" y="8" width="4" height="3" fill="#5de6ff" />
          <rect x="5" y="10" width="6" height="3" fill="#ffe285" />
        </svg>
      );
    case "paladin":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="3" y="2" width="10" height="2" fill="#ffe285" />
          <rect x="3" y="4" width="10" height="6" fill="#2d273b" />
          <rect x="7" y="4" width="2" height="8" fill="#ffe285" />
          <rect x="5" y="6" width="6" height="2" fill="#5de6ff" />
          <rect x="4" y="10" width="8" height="2" fill="#e8c547" />
          <rect x="6" y="12" width="4" height="2" fill="#e8c547" />
        </svg>
      );
  }
}

interface ActiveSessionState {
  routine: TrainingRoutine;
  exercises: TrainingExercise[];
  checkedExerciseIds: string[];
  setsByExerciseKey: Record<string, SetLog[]>;
  sessionBodyWeight: number;
  elapsedSeconds: number;
  running: boolean;
  restRemaining: number;
  restTotal: number;
}

function EntrenamientoView({
  activeBuild,
  equippedSubclasses,
  subclassSessions,
  bodyWeightKg,
  customRoutines,
  logs,
  personalRecords,
  trialCompletions,
  unlockedTitles,
  sessionsByBuild,
  masteryPointsByBuild,
  loading,
  onSelectBuild,
  onSelectSubclass,
  onUpdateBodyWeight,
  onAddRoutine,
  onDeleteRoutine,
  getLastExerciseSession,
  onCompleteWorkout,
  onDeclareTrialCompleted,
  onSendRoutineToMissions,
}: EntrenamientoViewProps) {
  const [subView, setSubView] = useState<TrainingSubView>("builds");
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilter>(() =>
    loadInitialEquipmentFilter()
  );
  const [selectedBuildOverride, setSelectedBuildOverride] =
    useState<BuildId | null>(null);
  const viewedBuild = selectedBuildOverride ?? activeBuild;
  const [weightDraft, setWeightDraft] = useState(String(bodyWeightKg));
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeSession, setActiveSession] = useState<ActiveSessionState | null>(
    null
  );
  const [extraExerciseId, setExtraExerciseId] = useState(EXERCISE_CATALOG[0].id);
  const [historyTarget, setHistoryTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [sessionSummary, setSessionSummary] =
    useState<WorkoutCompletionResult | null>(null);
  const [showSummaryDetails, setShowSummaryDetails] = useState(false);
  const [confirmCancelSession, setConfirmCancelSession] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSessionRunning = activeSession?.running ?? false;

  useEffect(() => {
    if (!isSessionRunning) return;
    const interval = setInterval(() => {
      setActiveSession((prev) => {
        if (!prev || !prev.running) return prev;
        return {
          ...prev,
          elapsedSeconds: prev.elapsedSeconds + 1,
          restRemaining: prev.restRemaining > 0 ? prev.restRemaining - 1 : 0,
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isSessionRunning]);

  const buildSpec = CHARACTER_BUILDS[viewedBuild];
  const equippedSubclassId = equippedSubclasses[viewedBuild];
  const equippedSubclassSpec = equippedSubclassId
    ? SUBCLASSES[equippedSubclassId]
    : undefined;
  const buildSessions = sessionsByBuild[viewedBuild] ?? 0;
  const buildMasteryPoints = masteryPointsByBuild[viewedBuild] ?? buildSessions;
  const mastery = getBuildMastery(buildMasteryPoints);
  const activeSubclassCount = equippedSubclassId
    ? subclassSessions[equippedSubclassId] ?? 0
    : 0;
  const activeSubclassMastery = equippedSubclassId
    ? getSubclassMastery(activeSubclassCount)
    : null;
  const displayedStats = equippedSubclassSpec?.stats ?? buildSpec.stats;
  const displayedDays =
    equippedSubclassSpec?.recommendedDays ?? buildSpec.recommendedDays;
  const combatPowerProfile = getCombatPowerProfile({
    buildId: viewedBuild,
    stats: displayedStats,
    masteryPoints: buildMasteryPoints,
  });
  const completedTrialIds = new Set(trialCompletions.map((tc) => tc.trial_id));

  const weekStartStr = getWeekStartDateStr();
  const weeklyLogs = logs.filter(
    (l) => getLocalDateStr(new Date(l.completed_at)) >= weekStartStr
  );
  const weeklySessionsCount = weeklyLogs.length;
  const weeklyXpEarned = weeklyLogs.reduce((acc, l) => acc + l.xp_awarded, 0);
  const consecutiveIntenseDays = getConsecutiveIntenseTrainingDays(logs);

  useEffect(() => {
    try {
      localStorage.setItem(EQUIPMENT_FILTER_STORAGE_KEY, equipmentFilter);
    } catch {
      // ignore storage write errors
    }
  }, [equipmentFilter]);

  const routinesForBuild: TrainingRoutine[] = [
    ...(equippedSubclassSpec?.routines ?? []),
    ...buildSpec.defaultRoutines,
    ...customRoutines.filter((r) => r.build_id === viewedBuild),
  ];

  const conEquipoCount = routinesForBuild.filter(
    (r) => (r.equipment_mode ?? "con_equipo") === "con_equipo"
  ).length;
  const ceroEquipoCount = routinesForBuild.filter(
    (r) => r.equipment_mode === "cero_equipo"
  ).length;

  const filteredRoutines = routinesForBuild.filter((r) => {
    if (equipmentFilter === "all") return true;
    const mode = r.equipment_mode ?? "con_equipo";
    return mode === equipmentFilter;
  });

  function startWorkout(routine: TrainingRoutine) {
    setFeedback(null);
    setSessionSummary(null);
    setShowSummaryDetails(false);
    setConfirmCancelSession(false);
    const initialSetsMap: Record<string, SetLog[]> = {};
    for (const ex of routine.exercises) {
      const def = findExerciseDefinition(ex.exercise_id, ex.name);
      const last = getLastExerciseSession(def.id);
      initialSetsMap[ex.id] =
        last && last.sets.length > 0
          ? last.sets.map(() => ({}))
          : [{}];
    }
    setActiveSession({
      routine,
      exercises: [...routine.exercises],
      checkedExerciseIds: [],
      setsByExerciseKey: initialSetsMap,
      sessionBodyWeight: bodyWeightKg,
      elapsedSeconds: 0,
      running: true,
      restRemaining: 0,
      restTotal: 0,
    });
    setSubView("builds");
  }

  function addExtraExerciseToSession() {
    if (!activeSession) return;
    const def = findExerciseDefinition(extraExerciseId);
    const itemId = `extra-${def.id}-${crypto.randomUUID().slice(0, 6)}`;
    const extraEx: TrainingExercise = {
      id: itemId,
      exercise_id: def.id,
      name: def.name,
      prescription: "Registro libre / prueba",
      restSeconds: 90,
    };
    setActiveSession((prev) =>
      prev
        ? {
            ...prev,
            exercises: [...prev.exercises, extraEx],
            setsByExerciseKey: {
              ...prev.setsByExerciseKey,
              [itemId]: [{}],
            },
          }
        : prev
    );
  }

  function toggleExerciseDone(exerciseId: string, suggestedRest: number) {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const exists = prev.checkedExerciseIds.includes(exerciseId);
      const nextChecked = exists
        ? prev.checkedExerciseIds.filter((id) => id !== exerciseId)
        : [...prev.checkedExerciseIds, exerciseId];
      return {
        ...prev,
        checkedExerciseIds: nextChecked,
        restRemaining: !exists ? suggestedRest : prev.restRemaining,
        restTotal: !exists ? suggestedRest : prev.restTotal,
      };
    });
  }

  function updateExerciseSets(exerciseKey: string, nextSets: SetLog[]) {
    setActiveSession((prev) =>
      prev
        ? {
            ...prev,
            setsByExerciseKey: {
              ...prev.setsByExerciseKey,
              [exerciseKey]: nextSets,
            },
          }
        : prev
    );
  }

  function startRestTimer(seconds: number) {
    setActiveSession((prev) =>
      prev
        ? { ...prev, restRemaining: seconds, restTotal: seconds, running: true }
        : prev
    );
  }

  function extendRestTimer(seconds: number) {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const nextRemaining = prev.restRemaining + seconds;
      return {
        ...prev,
        restRemaining: nextRemaining,
        restTotal: Math.max(prev.restTotal, nextRemaining),
        running: true,
      };
    });
  }

  function computeLiveSessionPreview(): {
    tier: MarksBonusTier;
    xp: number;
    gold: number;
    baseXpAfterEconomy: number;
    economyNote: string;
  } {
    if (!activeSession) {
      return {
        tier: "none",
        xp: 0,
        gold: 0,
        baseXpAfterEconomy: 0,
        economyNote: "Semana óptima (100%)",
      };
    }
    const base = getRoutineReward(activeSession.routine.rank);
    const econ = evaluateSessionEconomy({
      logs,
      activeBuild,
      routineBuildId: activeSession.routine.build_id,
      routineId: activeSession.routine.id,
      baseXp: base.xp,
      baseGold: base.gold,
    });
    const tiers = activeSession.exercises.map((ex) => {
      const def = findExerciseDefinition(ex.exercise_id, ex.name);
      const prev = getLastExerciseSession(def.id);
      return evaluateExerciseMark({
        metricType: def.metric_type,
        sets: activeSession.setsByExerciseKey[ex.id] ?? [],
        previousSets: prev?.sets,
        personalRecord: personalRecords[def.id],
        bodyWeightKg: activeSession.sessionBodyWeight,
      });
    });
    const combined = combineSessionMarksTier(tiers);
    const { totalXp } = applyMarksBonusToXp(econ.adjustedBaseXp, combined);
    return {
      tier: combined,
      xp: totalXp,
      gold: econ.adjustedBaseGold,
      baseXpAfterEconomy: econ.adjustedBaseXp,
      economyNote: econ.tierLabel,
    };
  }

  async function finishWorkout(withDetailedSets: boolean) {
    if (!activeSession || submitting) return;
    setSubmitting(true);

    const exerciseLogs: ExerciseLog[] = withDetailedSets
      ? activeSession.exercises.map((ex) => {
          const def = findExerciseDefinition(ex.exercise_id, ex.name);
          return {
            exercise_id: def.id,
            exercise_name: def.name,
            sets: activeSession.setsByExerciseKey[ex.id] ?? [],
          };
        })
      : [];

    const result = await onCompleteWorkout({
      routine: activeSession.routine,
      durationSeconds: Math.max(1, activeSession.elapsedSeconds),
      exercisesCompleted: activeSession.checkedExerciseIds.length,
      exerciseLogs,
      bodyWeightKg: activeSession.sessionBodyWeight,
    });

    setSessionSummary(result);
    setShowSummaryDetails(false);
    setConfirmCancelSession(false);
    setActiveSession(null);
    setSubmitting(false);
  }

  async function handleSendToMissions(routine: TrainingRoutine) {
    const res = await onSendRoutineToMissions({
      title: `${buildSpec.name}: ${routine.title}`,
      description: `${routine.focus} · ${routine.estimatedMinutes} min`,
      mission_type: "rutina",
      rank: routine.rank,
      recurrence: { kind: "weekdays", days: buildSpec.recommendedDays },
      subtasks: routine.exercises.map(
        (ex) => `${ex.name} (${ex.prescription})`
      ),
      auto_trigger: "training_any",
    });

    if (!res.error) {
      setFeedback(
        `Rutina "${routine.title}" añadida a Misiones (${buildSpec.recommendedDays.map((d) => WEEKDAY_LABELS[d]).join(" · ")}).`
      );
      setTimeout(() => setFeedback(null), 4500);
    }
  }

  function handleSaveBodyWeight() {
    const parsed = parseFloat(weightDraft);
    if (!isNaN(parsed) && parsed >= 30 && parsed <= 250) {
      onUpdateBodyWeight(parsed);
    } else {
      setWeightDraft(String(bodyWeightKg));
    }
  }

  const livePreview = computeLiveSessionPreview();
  const prList = Object.values(personalRecords);

  return (
    <>
      <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-6 shadow-xl flex flex-col gap-6">
        {/* Top Section Heading + Bodyweight + Sub-navigation */}
        <div className="flex flex-col gap-4 pb-4 border-b border-outline-variant/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-space font-bold text-lg text-primary tracking-wide">
                Entrenamiento y Builds del Personaje
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Registrá marcas reales por serie, activá sobrecarga progresiva y superá Pruebas de Ascenso.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 bg-surface-container border border-outline-variant/50 px-2.5 py-1.5 text-xs font-space">
                <span className="text-on-surface-variant">Peso:</span>
                <input
                  type="number"
                  min={30}
                  max={250}
                  step="0.5"
                  value={weightDraft}
                  onChange={(e) => setWeightDraft(e.target.value)}
                  onBlur={handleSaveBodyWeight}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveBodyWeight();
                  }}
                  aria-label="Peso corporal en kilogramos"
                  className="w-14 bg-surface-container-high border border-outline-variant px-1.5 py-0.5 text-xs tabular-nums text-primary font-bold focus:border-secondary focus:outline-none"
                />
                <span className="text-outline">kg</span>
              </label>

              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-surface-container border border-secondary/50 text-secondary hover:bg-surface-container-high hover:border-secondary transition-colors font-space font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                Nueva rutina
              </button>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "builds", label: "Builds y Rutinas" },
                {
                  id: "trials",
                  label: `Pruebas de Ascenso (${trialCompletions.length}/${RANK_TRIALS.length})`,
                },
                { id: "prs", label: `Marcas y PRs (${prList.length})` },
              ] as const
            ).map((tab) => {
              const active = subView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubView(tab.id)}
                  className={`px-3.5 py-2 font-space font-bold text-xs border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-surface-container-high text-primary border-primary/70"
                      : "bg-surface-container-low text-outline border-outline-variant/40 hover:text-on-surface"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Session Summary Banner (post-workout celebration) */}
        {sessionSummary && (
          <div className="bg-surface-container border-2 border-primary/80 p-4 space-y-2.5 shadow-[0_0_20px_rgba(255,226,133,0.12)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-space font-bold text-secondary">
                  Sesión completada: {sessionSummary.log.routine_title}
                </div>
                <div className="font-space font-bold text-lg text-primary mt-0.5 tabular-nums">
                  +{sessionSummary.xpAwarded} XP · +{sessionSummary.goldAwarded} G
                  {sessionSummary.marksBonus !== "none" && (
                    <span className="text-xs text-secondary ml-2">
                      ({MARKS_BONUS_RATES[sessionSummary.marksBonus].label}: +
                      {sessionSummary.bonusXpAwarded} XP)
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSummaryDetails((v) => !v)}
                  className="px-2.5 py-1 bg-surface-container-lowest border border-outline-variant/60 hover:border-secondary text-[11px] font-space text-on-surface-variant hover:text-secondary cursor-pointer"
                >
                  {showSummaryDetails ? "Ocultar desglose" : "Desglose"}
                </button>
                <button
                  type="button"
                  onClick={() => setSessionSummary(null)}
                  className="text-outline hover:text-error font-space text-xs px-1.5 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {showSummaryDetails && (
              <div className="pt-2 border-t border-outline-variant/40 text-[11px] font-space text-on-surface-variant flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                <span>{sessionSummary.economyNote}</span>
                <span>+{sessionSummary.masteryPointsAwarded} pts Maestría</span>
                <span>Duración: {formatDurationSeconds(sessionSummary.log.duration_seconds)}</span>
              </div>
            )}

            {sessionSummary.brokenPrNames.length > 0 && (
              <div className="text-xs font-space text-primary">
                Récords personales superados:{" "}
                {sessionSummary.brokenPrNames.join(", ")}
              </div>
            )}

            {sessionSummary.newlyCompletedTrials.length > 0 && (
              <div className="bg-secondary/15 border border-secondary p-2.5 space-y-1">
                {sessionSummary.newlyCompletedTrials.map((trial) => (
                  <div
                    key={trial.id}
                    className="text-xs font-space font-bold text-secondary"
                  >
                    ¡Prueba de Ascenso superada: {trial.name}! (+{trial.xp_reward} XP · +
                    {trial.gold_reward} G · Título: {trial.title})
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {feedback && (
          <div className="bg-secondary/15 border border-secondary px-4 py-2.5 text-secondary text-xs font-space font-bold">
            {feedback}
          </div>
        )}

        {/* SUBVIEW: PRUEBAS DE ASCENSO */}
        {subView === "trials" && (
          <RankTrialsPanel
            activeBuild={viewedBuild}
            bodyWeightKg={bodyWeightKg}
            trialCompletions={trialCompletions}
            unlockedTitles={unlockedTitles}
            onDeclareTrialCompleted={onDeclareTrialCompleted}
          />
        )}

        {/* SUBVIEW: MARCAS Y PRS */}
        {subView === "prs" && (
          <div className="space-y-4">
            <div className="bg-surface-container border border-outline-variant/50 p-4">
              <h3 className="font-space font-bold text-base text-primary">
                Récords Personales (PRs)
              </h3>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Historial de tus mejores marcas por ejercicio y evolución de las últimas 10 sesiones.
              </p>
            </div>

            {prList.length === 0 ? (
              <div className="bg-surface-container border border-outline-variant/40 p-6 text-center text-xs font-space text-on-surface-variant">
                Todavía no registraste marcas por serie. Iniciá una rutina y cargá tus series para comenzar a construir tus PRs.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {prList.map((pr) => {
                  const def = findExerciseDefinition(
                    pr.exercise_id,
                    pr.exercise_name
                  );
                  return (
                    <article
                      key={pr.exercise_id}
                      className="bg-surface-container border border-outline-variant/50 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-space text-outline">
                          {pr.last_10.length}{" "}
                          {pr.last_10.length === 1 ? "sesión" : "sesiones"}{" "}
                          registradas
                        </div>
                        <h4 className="font-space font-bold text-sm text-on-surface truncate">
                          {pr.exercise_name}
                        </h4>
                        <div className="text-xs font-space font-bold text-primary tabular-nums mt-1">
                          PR: {formatSetSummary(pr.best_set, def.metric_type)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setHistoryTarget({
                            id: pr.exercise_id,
                            name: pr.exercise_name,
                          })
                        }
                        className="px-3 py-1.5 bg-surface-container-lowest border border-secondary/50 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Ver historial
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SUBVIEW: BUILDS Y RUTINAS */}
        {subView === "builds" && (
          <>
            {/* 4-Column Weekly Economy & Fatigue Balance Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {/* Card 1: Full sessions */}
              <div className="bg-surface-container border border-outline-variant/50 p-3.5 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between text-[11px] font-space text-on-surface-variant">
                  <span>Sesiones plenas</span>
                  <span className="text-primary font-bold tabular-nums">
                    {weeklySessionsCount}/{WEEKLY_FULL_SESSIONS_CAP}
                  </span>
                </div>
                <div className="h-1.5 bg-surface-container-lowest overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        (weeklySessionsCount / WEEKLY_FULL_SESSIONS_CAP) * 100
                      )}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] font-space text-outline">
                  {weeklySessionsCount < WEEKLY_FULL_SESSIONS_CAP
                    ? "Rendimiento 100%"
                    : weeklySessionsCount < 5
                      ? "Rendimiento decreciente (50%)"
                      : "Tope semanal (25% XP · 0 G)"}
                </div>
              </div>

              {/* Card 2: Weekly XP */}
              <div className="bg-surface-container border border-outline-variant/50 p-3.5 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between text-[11px] font-space text-on-surface-variant">
                  <span>XP semanal cosechada</span>
                  <span className="text-secondary font-bold tabular-nums">
                    {weeklyXpEarned} XP
                  </span>
                </div>
                <div className="h-1.5 bg-surface-container-lowest overflow-hidden">
                  <div
                    className="h-full bg-secondary transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((weeklyXpEarned / 400) * 100))}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] font-space text-outline tabular-nums">
                  {weeklyLogs.length}{" "}
                  {weeklyLogs.length === 1 ? "sesión" : "sesiones"} esta semana
                </div>
              </div>

              {/* Card 3: Intense Streak */}
              <div className="bg-surface-container border border-outline-variant/50 p-3.5 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between text-[11px] font-space text-on-surface-variant">
                  <span>Racha intensa</span>
                  <span className="text-on-surface font-bold tabular-nums">
                    {consecutiveIntenseDays}d
                  </span>
                </div>
                <div className="h-1.5 bg-surface-container-lowest overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      consecutiveIntenseDays >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD
                        ? "bg-error"
                        : "bg-tertiary-container"
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        (consecutiveIntenseDays / FATIGUE_CONSECUTIVE_DAYS_THRESHOLD) * 100
                      )}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] font-space text-outline">
                  Monje recupera sin fatiga
                </div>
              </div>

              {/* Card 4: Fatigue Status */}
              <div className="bg-surface-container border border-outline-variant/50 p-3.5 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between text-[11px] font-space text-on-surface-variant">
                  <span>Nivel de fatiga</span>
                  <span
                    className={`font-bold ${
                      consecutiveIntenseDays >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD
                        ? "text-error"
                        : "text-secondary"
                    }`}
                  >
                    {consecutiveIntenseDays >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD
                      ? "Fatiga (-20% XP)"
                      : "Óptimo"}
                  </span>
                </div>
                <div className="h-1.5 bg-surface-container-lowest overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      consecutiveIntenseDays >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD
                        ? "bg-error"
                        : "bg-secondary"
                    }`}
                    style={{
                      width:
                        consecutiveIntenseDays >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD
                          ? "100%"
                          : `${Math.max(
                              12,
                              Math.round(
                                (consecutiveIntenseDays / FATIGUE_CONSECUTIVE_DAYS_THRESHOLD) * 100
                              )
                            )}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] font-space text-outline">
                  {consecutiveIntenseDays >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD
                    ? "Descansá 1 día o entrená Monje"
                    : "Sin penalización por sobrecarga"}
                </div>
              </div>
            </div>

            {/* 1. Character Builds Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {BUILD_IDS.map((id) => {
                const spec = CHARACTER_BUILDS[id];
                const subId = equippedSubclasses[id];
                const subSpec = subId ? SUBCLASSES[subId] : undefined;
                const isViewed = viewedBuild === id;
                const isEquipped = activeBuild === id;
                const count = sessionsByBuild[id] ?? 0;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedBuildOverride(id)}
                    className={`p-3.5 border text-left transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                      isViewed
                        ? "bg-surface-container-high border-primary shadow-[0_0_16px_rgba(255,226,133,0.16)]"
                        : "bg-surface-container-low border-outline-variant/40 hover:bg-surface-container hover:border-outline"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <BuildPixelEmblem
                        buildId={id}
                        className="w-8 h-8 shrink-0"
                      />
                      <span className="font-space text-[11px] text-on-surface-variant tabular-nums">
                        {count} ses.{isEquipped ? ` · ×${EQUIPPED_MASTERY_MULTIPLIER}` : ""}
                      </span>
                    </div>
                    <div>
                      <div
                        className={`font-space font-bold text-sm ${
                          isViewed ? "text-primary" : "text-on-surface"
                        }`}
                      >
                        {spec.name}
                      </div>
                      <div className="text-[11px] text-on-surface-variant truncate mt-0.5">
                        {subSpec
                          ? `${subSpec.name}${isEquipped ? " ★" : ""}`
                          : isEquipped
                            ? "Build principal"
                            : spec.archetype}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 2. Selected Build Profile Overview */}
            <div className="bg-surface-container border border-outline-variant/50 p-4 lg:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-surface-container-lowest border border-outline-variant/60 flex items-center justify-center shrink-0">
                    <BuildPixelEmblem
                      buildId={viewedBuild}
                      className="w-11 h-11 sm:w-12 sm:h-12"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
                      <span
                        className={`font-space font-bold ${buildSpec.accentText}`}
                      >
                        {equippedSubclassSpec
                          ? equippedSubclassSpec.tagline
                          : buildSpec.archetype}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-space tabular-nums">
                        Maestría: {mastery.title} ({buildMasteryPoints}
                        {mastery.nextThreshold
                          ? `/${mastery.nextThreshold}`
                          : ""}{" "}
                        pts ·{" "}
                        {activeBuild === viewedBuild
                          ? `×${EQUIPPED_MASTERY_MULTIPLIER} principal`
                          : "×1.0 cruzada"}
                        )
                      </span>
                      {equippedSubclassSpec && activeSubclassMastery && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-space text-secondary tabular-nums">
                            {equippedSubclassSpec.name}:{" "}
                            {activeSubclassMastery.title} ({activeSubclassCount})
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-space font-bold text-base text-on-surface mt-0.5">
                      Build {buildSpec.name}
                      {equippedSubclassSpec && (
                        <span className="text-primary">
                          {" "}
                          · {equippedSubclassSpec.name}
                        </span>
                      )}
                    </h3>
                  </div>
                </div>

                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {equippedSubclassSpec
                    ? equippedSubclassSpec.identity
                    : buildSpec.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {activeBuild === viewedBuild ? (
                    <span className="font-space font-bold text-xs text-secondary">
                      ✓ Equipada como tu build principal
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectBuild(viewedBuild)}
                      className="px-4 py-2 bg-primary text-on-primary font-space font-bold text-xs hover:brightness-110 transition-all cursor-pointer"
                    >
                      Equipar como build principal
                    </button>
                  )}
                  <span className="text-xs text-outline font-space">
                    Frecuencia sugerida:{" "}
                    {displayedDays
                      .map((d) => WEEKDAY_LABELS[d])
                      .join(" · ")}
                  </span>
                </div>
              </div>

              {/* Stat Profile Bars + Combat Power (Option B) */}
              <div className="lg:col-span-5 flex flex-col gap-3 bg-surface-container-lowest border border-outline-variant/40 p-3.5">
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {(
                    [
                      {
                        label: "Fuerza",
                        val: displayedStats.fuerza,
                        bar: "bg-error",
                      },
                      {
                        label: "Resistencia",
                        val: displayedStats.resistencia,
                        bar: "bg-secondary",
                      },
                      {
                        label: "Agilidad",
                        val: displayedStats.agilidad,
                        bar: "bg-tertiary-container",
                      },
                      {
                        label: "Movilidad",
                        val: displayedStats.movilidad,
                        bar: "bg-primary",
                      },
                    ] as const
                  ).map((stat) => (
                    <div key={stat.label}>
                      <div className="flex justify-between text-xs font-space mb-1">
                        <span className="text-on-surface-variant">
                          {stat.label}
                        </span>
                        <span className="text-on-surface font-bold tabular-nums">
                          {stat.val}
                        </span>
                      </div>
                      <div className="h-1.5 bg-surface-container overflow-hidden">
                        <div
                          className={`h-full ${stat.bar}`}
                          style={{ width: `${stat.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2.5 border-t border-outline-variant/40 flex items-center justify-between gap-2 text-xs font-space">
                  <div>
                    <div className="text-on-surface-variant">
                      Combate (Atributo: {combatPowerProfile.primaryLabel})
                    </div>
                    <div className="text-[10px] text-outline">
                      {combatPowerProfile.passiveNote}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-primary text-sm tabular-nums">
                      {combatPowerProfile.combatPower} PWR
                    </div>
                    <div className="text-[10px] text-secondary tabular-nums">
                      ×{combatPowerProfile.baseMultiplier}
                      {combatPowerProfile.masteryBonusPct > 0
                        ? ` +${combatPowerProfile.masteryBonusPct}%`
                        : ""}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {!activeSession && (
              <SubclassPanel
                buildId={viewedBuild}
                buildMasteryPoints={buildMasteryPoints}
                equippedSubclassId={equippedSubclassId}
                subclassSessions={subclassSessions}
                trialCompletions={trialCompletions}
                equipmentFilter={equipmentFilter}
                onSelectSubclass={onSelectSubclass}
                onOpenTrialsTab={() => setSubView("trials")}
              />
            )}

            {/* 3. Live Workout Arena OR Routine Deck */}
            {activeSession ? (
              <div className="bg-surface-container-low border border-secondary/70 shadow-2xl flex flex-col gap-5 overflow-hidden">
                <div className="h-0.5 w-full bg-secondary" />
                <div className="px-4 pb-5 lg:px-6 lg:pb-6 flex flex-col gap-5">
                  {/* Arena Header */}
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-outline-variant/40">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-space text-secondary">
                        <span>
                          Sesión en curso ·{" "}
                          {CHARACTER_BUILDS[activeSession.routine.build_id].name}
                          {activeSession.routine.equipment_mode === "cero_equipo"
                            ? " · Solo suelo y pared"
                            : ""}
                        </span>
                        <span className="text-outline">·</span>
                        <span className="text-primary font-bold">
                          {MARKS_BONUS_RATES[livePreview.tier].label}
                        </span>
                      </div>
                      <h3 className="font-space font-bold text-xl text-primary leading-snug">
                        {activeSession.routine.title}
                      </h3>
                      {(activeSession.routine.progressionRule ||
                        activeSession.routine.source) && (
                        <div className="bg-surface-container-lowest/90 border border-outline-variant/40 px-3 py-2 text-[11px] font-space space-y-0.5">
                          {activeSession.routine.progressionRule && (
                            <p className="text-on-surface-variant">
                              <span className="text-secondary font-bold">
                                Sobrecarga activa:{" "}
                              </span>
                              {activeSession.routine.progressionRule}
                            </p>
                          )}
                          {activeSession.routine.source && (
                            <p className="text-outline">
                              Fuente: {activeSession.routine.source}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 10-Block Segmented Exercise Progress */}
                    <div className="shrink-0 flex flex-col lg:items-end gap-2">
                      <div className="text-xs font-space text-on-surface-variant tabular-nums">
                        Ejercicios completados:{" "}
                        <span className="text-primary font-bold">
                          {activeSession.checkedExerciseIds.length}/
                          {activeSession.exercises.length}
                        </span>
                      </div>
                      <div
                        className="grid grid-cols-10 gap-1"
                        aria-label="Progreso de ejercicios"
                      >
                        {Array.from({ length: 10 }).map((_, idx) => {
                          const total = Math.max(1, activeSession.exercises.length);
                          const filledCount = Math.round(
                            (activeSession.checkedExerciseIds.length / total) * 10
                          );
                          const filled = idx < filledCount;
                          return (
                            <div
                              key={idx}
                              className={`w-3 h-2.5 border ${
                                filled
                                  ? "bg-primary border-primary"
                                  : "bg-surface-container-highest border-outline-variant/40"
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* 3-Box Timer & Bodyweight HUD */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    {/* Box 1: Session Stopwatch */}
                    <div className="md:col-span-4 bg-surface-container-lowest border border-outline-variant/50 p-3.5 flex flex-col justify-between gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-space text-outline">
                          Tiempo total
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSession((prev) =>
                              prev ? { ...prev, running: !prev.running } : prev
                            )
                          }
                          className="px-2.5 py-1 bg-surface-container border border-outline-variant text-on-surface hover:border-secondary font-space font-bold text-[11px] cursor-pointer"
                        >
                          {activeSession.running ? "Pausar" : "Reanudar"}
                        </button>
                      </div>
                      <div className="font-space font-bold text-3xl text-primary tabular-nums">
                        {formatDurationSeconds(activeSession.elapsedSeconds)}
                      </div>
                      <div className="h-1 bg-surface-container overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (activeSession.elapsedSeconds /
                                  Math.max(
                                    60,
                                    activeSession.routine.estimatedMinutes * 60
                                  )) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Box 2: Rest Countdown + 10-Segment Bar */}
                    <div className="md:col-span-5 bg-surface-container-lowest border border-outline-variant/50 p-3.5 flex flex-col justify-between gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-space text-outline">
                          Descanso activo
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => extendRestTimer(15)}
                            className="px-2 py-1 bg-surface-container border border-outline-variant/60 hover:border-secondary text-[11px] font-space font-bold text-secondary cursor-pointer"
                          >
                            +15s
                          </button>
                          <button
                            type="button"
                            disabled={activeSession.restRemaining <= 0}
                            onClick={() =>
                              setActiveSession((prev) =>
                                prev
                                  ? { ...prev, restRemaining: 0, restTotal: 0 }
                                  : prev
                              )
                            }
                            className="px-2 py-1 bg-surface-container border border-outline-variant/40 text-[11px] font-space text-outline hover:text-error disabled:opacity-40 cursor-pointer"
                          >
                            Reiniciar
                          </button>
                        </div>
                      </div>

                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span
                          className={`font-space font-bold text-3xl ${
                            activeSession.restRemaining > 0
                              ? "text-secondary"
                              : "text-on-surface-variant"
                          }`}
                        >
                          {formatDurationSeconds(activeSession.restRemaining)}
                        </span>
                        {activeSession.restTotal > 0 && (
                          <span className="text-xs font-space text-outline">
                            / {formatDurationSeconds(activeSession.restTotal)}
                          </span>
                        )}
                      </div>

                      <div
                        className="grid grid-cols-10 gap-1"
                        aria-label="Progreso de descanso"
                      >
                        {Array.from({ length: 10 }).map((_, idx) => {
                          const ratio =
                            activeSession.restTotal > 0
                              ? activeSession.restRemaining /
                                activeSession.restTotal
                              : 0;
                          const activeBlocks = Math.ceil(ratio * 10);
                          const isActive =
                            activeSession.restRemaining > 0 && idx < activeBlocks;
                          return (
                            <div
                              key={idx}
                              className={`h-1.5 border ${
                                isActive
                                  ? "bg-secondary border-secondary"
                                  : "bg-surface-container border-outline-variant/30"
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Box 3: Quick Rest Presets + Bodyweight */}
                    <div className="md:col-span-3 bg-surface-container-lowest border border-outline-variant/50 p-3.5 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="text-[11px] font-space text-outline mb-1.5">
                          Descanso rápido
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {[30, 60, 90, 120, 180].map((sec) => {
                            const selected =
                              activeSession.restRemaining > 0 &&
                              activeSession.restTotal === sec;
                            return (
                              <button
                                key={sec}
                                type="button"
                                onClick={() => startRestTimer(sec)}
                                className={`py-1 text-[11px] font-space font-bold border tabular-nums transition-colors cursor-pointer ${
                                  selected
                                    ? "bg-secondary text-on-secondary border-secondary"
                                    : "bg-surface-container border-outline-variant/60 text-on-surface hover:border-secondary"
                                }`}
                              >
                                {sec}s
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <label className="flex items-center justify-between gap-2 text-[11px] font-space text-on-surface-variant pt-1 border-t border-outline-variant/30">
                        <span>Peso del día:</span>
                        <span className="flex items-center gap-1">
                          <input
                            type="number"
                            min={30}
                            max={250}
                            step="0.5"
                            value={activeSession.sessionBodyWeight}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              if (!isNaN(val)) {
                                setActiveSession((prev) =>
                                  prev ? { ...prev, sessionBodyWeight: val } : prev
                                );
                              }
                            }}
                            className="w-14 bg-surface-container-high border border-outline-variant px-1.5 py-0.5 text-xs tabular-nums text-primary font-bold focus:border-secondary focus:outline-none"
                          />
                          <span className="text-outline">kg</span>
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Exercise Set-Logging Cards */}
                  <ul className="space-y-3">
                    {activeSession.exercises.map((ex, index) => {
                      const def = findExerciseDefinition(ex.exercise_id, ex.name);
                      return (
                        <ExerciseSessionCard
                          key={ex.id}
                          index={index}
                          exerciseId={ex.exercise_id}
                          exerciseName={ex.name}
                          prescription={ex.prescription}
                          restSeconds={ex.restSeconds}
                          note={ex.note}
                          done={activeSession.checkedExerciseIds.includes(ex.id)}
                          sets={activeSession.setsByExerciseKey[ex.id] ?? [{}]}
                          lastSession={getLastExerciseSession(def.id)}
                          personalRecord={personalRecords[def.id]}
                          bodyWeightKg={activeSession.sessionBodyWeight}
                          onToggleDone={() =>
                            toggleExerciseDone(ex.id, ex.restSeconds)
                          }
                          onChangeSets={(nextSets) =>
                            updateExerciseSets(ex.id, nextSets)
                          }
                          onStartRest={startRestTimer}
                          onOpenHistory={(id, name) =>
                            setHistoryTarget({ id, name })
                          }
                        />
                      );
                    })}
                  </ul>

                  {/* Add Extra Exercise / Trial Lift */}
                  <div className="bg-surface-container border border-dashed border-secondary/45 p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <span className="text-xs font-space text-on-surface-variant shrink-0">
                      Añadir ejercicio extra o prueba:
                    </span>
                    <select
                      value={extraExerciseId}
                      onChange={(e) => setExtraExerciseId(e.target.value)}
                      className="flex-1 bg-surface-container-high border border-outline-variant px-2.5 py-1.5 text-xs text-on-surface focus:border-secondary focus:outline-none"
                    >
                      {EXERCISE_CATALOG.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={addExtraExerciseToSession}
                      className="px-3.5 py-1.5 bg-surface-container-lowest border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-xs whitespace-nowrap cursor-pointer"
                    >
                      + Añadir a sesión
                    </button>
                  </div>

                  {/* Finish Controls with Inline Cancel Confirmation */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-outline-variant/40">
                    {confirmCancelSession ? (
                      <div className="flex flex-wrap items-center gap-2 bg-error/10 border border-error/50 px-3 py-1.5">
                        <span className="text-xs font-space text-error font-bold">
                          ¿Descartar sesión actual?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSession(null);
                            setConfirmCancelSession(false);
                          }}
                          className="px-2.5 py-1 bg-error text-on-error font-space font-bold text-xs cursor-pointer"
                        >
                          Sí, descartar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelSession(false)}
                          className="px-2.5 py-1 bg-surface-container border border-outline-variant text-on-surface font-space text-xs cursor-pointer"
                        >
                          Seguir
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelSession(true)}
                        className="px-4 py-2 bg-surface-container border border-outline-variant text-on-surface-variant hover:border-error hover:text-error font-space font-bold text-xs cursor-pointer self-start sm:self-auto"
                      >
                        Cancelar sesión
                      </button>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => finishWorkout(false)}
                        className="px-3.5 py-2 bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface font-space text-xs cursor-pointer"
                        title="Completa la rutina con XP calibrado sin registrar series ni evaluar pruebas"
                      >
                        Cerrar sin marcas (+{livePreview.baseXpAfterEconomy} XP)
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => finishWorkout(true)}
                        className="px-5 py-2.5 bg-primary text-on-primary font-space font-bold text-xs hover:brightness-110 disabled:opacity-50 tabular-nums shadow-[0_0_16px_rgba(255,226,133,0.18)] cursor-pointer"
                      >
                        {submitting
                          ? "Guardando marcas..."
                          : `Finalizar y guardar marcas (+${livePreview.xp} XP · +${livePreview.gold} G)`}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Equipment Mode Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-surface-container border border-outline-variant/40 px-3.5 py-2.5">
                  <div className="text-xs font-space text-on-surface-variant">
                    Modalidad de entrenamiento{" "}
                    <span className="text-outline">
                      (Cero equipo usa solo cuerpo, suelo y pared)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        {
                          id: "all" as const,
                          label: `Todas (${routinesForBuild.length})`,
                        },
                        {
                          id: "con_equipo" as const,
                          label: `Con equipo (${conEquipoCount})`,
                        },
                        {
                          id: "cero_equipo" as const,
                          label: `Cero equipo · Suelo/Pared (${ceroEquipoCount})`,
                        },
                      ] as const
                    ).map((opt) => {
                      const active = equipmentFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setEquipmentFilter(opt.id)}
                          className={`px-3 py-1.5 font-space font-bold text-xs border transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                            active
                              ? "bg-surface-container-high text-primary border-primary/70"
                              : "bg-surface-container-low text-outline border-outline-variant/40 hover:text-on-surface"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {filteredRoutines.length === 0 ? (
                  <div className="bg-surface-container border border-outline-variant/40 p-6 text-center space-y-2">
                    <p className="text-xs font-space text-on-surface-variant">
                      No hay rutinas en esta modalidad para la vista actual.
                    </p>
                    <button
                      type="button"
                      onClick={() => setEquipmentFilter("all")}
                      className="px-3.5 py-1.5 bg-surface-container-lowest border border-primary/60 text-primary font-space font-bold text-xs cursor-pointer"
                    >
                      Mostrar todas las rutinas
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredRoutines.map((routine) => {
                      const baseReward = getRoutineReward(routine.rank);
                      const routineEconomy = evaluateSessionEconomy({
                        logs,
                        activeBuild,
                        routineBuildId: routine.build_id,
                        routineId: routine.id,
                        baseXp: baseReward.xp,
                        baseGold: baseReward.gold,
                      });
                      const hasPenalty =
                        routineEconomy.xpMultiplier < 1 ||
                        routineEconomy.goldMultiplier < 1;
                      const rankLabel =
                        QUEST_RANKS[routine.rank]?.rank ?? routine.rank;
                      const subSpec = routine.subclass_id
                        ? SUBCLASSES[routine.subclass_id as SubclassId]
                        : undefined;
                      const requiredTrial = routine.required_trial_id
                        ? RANK_TRIALS.find((t) => t.id === routine.required_trial_id)
                        : undefined;
                      const isTrialLocked =
                        !!routine.required_trial_id &&
                        !completedTrialIds.has(routine.required_trial_id);
                      const equipmentLabel =
                        routine.equipment_mode === "cero_equipo"
                          ? "Solo suelo y pared"
                          : "Con equipo";

                      return (
                        <article
                          key={routine.id}
                          className={`border p-4 flex flex-col justify-between gap-4 transition-colors ${
                            isTrialLocked
                              ? "bg-surface-container-lowest/80 border-outline-variant/40 opacity-90"
                              : subSpec
                                ? "bg-surface-container border-primary/50 hover:bg-surface-container-high"
                                : "bg-surface-container border-outline-variant/50 hover:bg-surface-container-high"
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div>
                                <div className="text-xs font-space text-on-surface-variant tabular-nums">
                                  <span>
                                    Rango {rankLabel} · {routine.estimatedMinutes}{" "}
                                    min · {routine.exercises.length} ejercicios ·{" "}
                                    <span
                                      className={
                                        routine.equipment_mode === "cero_equipo"
                                          ? "text-secondary font-bold"
                                          : "text-on-surface-variant"
                                      }
                                    >
                                      {equipmentLabel}
                                    </span>
                                  </span>
                                  {subSpec && (
                                    <span className="text-primary font-bold">
                                      {" "}
                                      · {subSpec.name}
                                    </span>
                                  )}
                                </div>
                                <h3 className="font-space font-bold text-base text-on-surface mt-0.5">
                                  {routine.title}
                                </h3>
                                <p className="text-xs text-secondary font-space mt-0.5">
                                  {routine.focus}
                                </p>
                              </div>

                              <div className="flex flex-col items-end gap-0.5 shrink-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="font-space font-bold text-xs text-primary tabular-nums"
                                    title={routineEconomy.tierLabel}
                                  >
                                    +{routineEconomy.adjustedBaseXp} XP · +
                                    {routineEconomy.adjustedBaseGold} G
                                  </span>
                                  {routine.isCustom && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteRoutine(routine.id)}
                                      className="text-outline hover:text-error font-space text-xs px-1 cursor-pointer"
                                      title="Eliminar rutina personalizada"
                                    >
                                      ✕
                                    </button>
                                  )}
                                </div>
                                {hasPenalty && (
                                  <span className="text-[10px] font-space text-outline">
                                    {routineEconomy.tierLabel}
                                  </span>
                                )}
                              </div>
                            </div>

                            <ul className="mt-3 bg-surface-container-low border border-outline-variant/35 p-3 space-y-1.5">
                              {routine.exercises.map((ex, idx) => (
                                <li
                                  key={ex.id}
                                  className="flex items-baseline justify-between gap-2 text-xs"
                                >
                                  <span className="text-on-surface truncate">
                                    <span className="font-space text-outline mr-1.5 tabular-nums">
                                      {String(idx + 1).padStart(2, "0")}.
                                    </span>
                                    {ex.name}
                                  </span>
                                  <span className="text-on-surface-variant font-space tabular-nums shrink-0">
                                    {ex.prescription}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            {(routine.progressionRule || routine.source) && (
                              <div className="mt-3 pt-2.5 border-t border-outline-variant/30 space-y-1 text-[11px] font-space leading-snug">
                                {routine.progressionRule && (
                                  <p className="text-on-surface-variant">
                                    <span className="text-secondary font-bold">
                                      Sobrecarga:{" "}
                                    </span>
                                    {routine.progressionRule}
                                  </p>
                                )}
                                {routine.source && (
                                  <p className="text-outline">
                                    Fuente: {routine.source}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2 pt-1">
                            {isTrialLocked ? (
                              <button
                                type="button"
                                onClick={() => setSubView("trials")}
                                className="w-full py-2 px-4 bg-surface-container border border-primary/50 text-primary hover:bg-primary hover:text-on-primary font-space font-bold text-xs transition-colors cursor-pointer"
                              >
                                Bloqueada · Requiere Prueba:{" "}
                                {requiredTrial?.name ?? "Rango A"}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startWorkout(routine)}
                                  className="flex-1 py-2 px-4 bg-primary text-on-primary font-space font-bold text-xs hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
                                >
                                  Iniciar entrenamiento
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSendToMissions(routine)}
                                  className="py-2 px-3 bg-surface-container-lowest border border-outline-variant/60 hover:border-secondary text-xs font-space text-on-surface-variant hover:text-secondary transition-colors whitespace-nowrap cursor-pointer"
                                  title="Crear rutina semanal en la pestaña Misiones"
                                >
                                  + A Misiones
                                </button>
                              </>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 4. Recent Training History */}
            <div className="pt-2 border-t border-outline-variant/40">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-space font-bold text-sm text-on-surface">
                  Bitácora de entrenamientos recientes
                </h3>
                <span className="font-space text-xs text-outline tabular-nums">
                  {logs.length} {logs.length === 1 ? "sesión" : "sesiones"}
                </span>
              </div>

              {loading ? (
                <div className="text-xs font-space text-on-surface-variant py-4 text-center">
                  Cargando historial físico...
                </div>
              ) : logs.length === 0 ? (
                <div className="text-xs font-space text-on-surface-variant bg-surface-container border border-outline-variant/30 py-6 text-center">
                  Todavía no registraste sesiones. Elegí una rutina arriba y presioná &ldquo;Iniciar entrenamiento&rdquo;.
                </div>
              ) : (
                <div className="overflow-x-auto border border-outline-variant/40">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-surface-container text-on-surface-variant font-space border-b border-outline-variant/40">
                        <th className="py-2.5 px-3 font-bold">Fecha</th>
                        <th className="py-2.5 px-3 font-bold">Build</th>
                        <th className="py-2.5 px-3 font-bold">Rutina</th>
                        <th className="py-2.5 px-3 font-bold text-right">
                          Duración
                        </th>
                        <th className="py-2.5 px-3 font-bold text-right">
                          Marcas
                        </th>
                        <th className="py-2.5 px-3 font-bold text-right">
                          Recompensa
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/30 bg-surface-container-low">
                      {logs.slice(0, 10).map((log) => {
                        const b = CHARACTER_BUILDS[log.build_id];
                        const logSub = log.subclass_id
                          ? SUBCLASSES[log.subclass_id]
                          : undefined;
                        const dateLabel = new Date(
                          log.completed_at
                        ).toLocaleDateString("es-AR", {
                          day: "2-digit",
                          month: "2-digit",
                        });
                        const bonusInfo = MARKS_BONUS_RATES[log.marks_bonus];
                        return (
                          <tr
                            key={log.id}
                            className="hover:bg-surface-container"
                          >
                            <td className="py-2.5 px-3 font-space tabular-nums text-outline">
                              {dateLabel}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-space font-bold ${
                                b?.accentText ?? "text-on-surface"
                              }`}
                            >
                              {b?.name ?? log.build_id}
                              {logSub ? ` · ${logSub.name}` : ""}
                            </td>
                            <td className="py-2.5 px-3 text-on-surface font-medium">
                              {log.routine_title}
                            </td>
                            <td className="py-2.5 px-3 text-right font-space tabular-nums text-on-surface-variant">
                              {formatDurationSeconds(log.duration_seconds)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-space tabular-nums text-secondary">
                              {bonusInfo?.label ?? "Base"}
                            </td>
                            <td className="py-2.5 px-3 text-right font-space font-bold tabular-nums text-primary">
                              +{log.xp_awarded} XP · +{log.gold_awarded} G
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </section>

      {showCreateModal && (
        <TrainingRoutineForm
          initialBuild={viewedBuild}
          onSubmit={onAddRoutine}
          onCancel={() => setShowCreateModal(false)}
        />
      )}

      {historyTarget && (
        <ExerciseHistoryModal
          exerciseId={historyTarget.id}
          exerciseName={historyTarget.name}
          personalRecord={personalRecords[historyTarget.id]}
          bodyWeightKg={bodyWeightKg}
          onClose={() => setHistoryTarget(null)}
        />
      )}
    </>
  );
}

export default EntrenamientoView;
