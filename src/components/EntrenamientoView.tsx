import { useEffect, useRef, useState } from "react";
import type { NewMission } from "../hooks/useMissions";
import type {
  NewTrainingRoutine,
  TrainingLog,
  WorkoutCompletionResult,
} from "../hooks/useTraining";
import {
  getPreferredEquipmentModeForLocation,
  type MapLocation,
} from "../utils/mapSelectors";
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
import {
  isWakeLockSupported,
  parsePrescriptionDefaults,
  playCountdownTick,
  playRestDoneAlarm,
  playSetDoneAlarm,
  unlockTrainingAudio,
} from "../utils/trainingAudio";
import { BuildPixelEmblem } from "./BuildPixelEmblem";
import ExerciseHistoryModal from "./ExerciseHistoryModal";
import ExerciseSessionCard, {
  type ActiveWorkTimerState,
} from "./ExerciseSessionCard";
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
  pendingLaunch?: {
    routineId?: string;
    buildId?: BuildId;
    autoStart?: boolean;
  } | null;
  onConsumePendingLaunch?: () => void;
  onArenaActiveChange?: (active: boolean) => void;
  activeLocation?: MapLocation | null;
}

type TrainingSubView = "builds" | "trials" | "prs";
type EquipmentFilter = "all" | EquipmentMode;

const EQUIPMENT_FILTER_STORAGE_KEY = "liferpg_training_equipment_filter_v1";

function loadSavedEquipmentFilter(): EquipmentFilter | null {
  try {
    const saved = localStorage.getItem(EQUIPMENT_FILTER_STORAGE_KEY);
    if (saved === "con_equipo" || saved === "cero_equipo" || saved === "all") {
      return saved;
    }
  } catch {
    // ignore storage read errors
  }
  return null;
}

interface ActiveRestTimerState {
  label: string;
  totalSeconds: number;
  startedAtMs: number;
  endsAtMs: number;
  remainingSeconds: number;
}

interface ActiveSessionState {
  phase: "staging" | "active";
  routine: TrainingRoutine;
  exercises: TrainingExercise[];
  checkedExerciseIds: string[];
  setsByExerciseKey: Record<string, SetLog[]>;
  sessionBodyWeight: number;
  startedAtMs: number | null;
  elapsedSeconds: number;
  workTimer: ActiveWorkTimerState | null;
  restTimer: ActiveRestTimerState | null;
  restFinishedAlert: string | null;
  setFinishedAlert: string | null;
}

function findRoutineAcrossCatalog(
  routineId: string,
  customRoutines: TrainingRoutine[]
): TrainingRoutine | null {
  const fromCustom = customRoutines.find((r) => r.id === routineId);
  if (fromCustom) return fromCustom;

  for (const id of BUILD_IDS) {
    const match = CHARACTER_BUILDS[id].defaultRoutines.find(
      (r) => r.id === routineId
    );
    if (match) return match;
  }

  for (const sub of Object.values(SUBCLASSES)) {
    const match = sub.routines.find((r) => r.id === routineId);
    if (match) return match;
  }

  return null;
}

function buildInitialSessionState(params: {
  routine: TrainingRoutine;
  phase: "staging" | "active";
  bodyWeightKg: number;
  getLastExerciseSession: (
    exerciseId: string
  ) => { date: string; sets: SetLog[] } | null;
}): ActiveSessionState {
  const stagedExercises = params.routine.exercises.map((ex) => ({ ...ex }));
  const initialSetsMap: Record<string, SetLog[]> = {};

  for (const ex of stagedExercises) {
    const def = findExerciseDefinition(ex.exercise_id, ex.name);
    const last = params.getLastExerciseSession(def.id);
    const parsed = parsePrescriptionDefaults(ex.prescription, def.metric_type);
    const plannedCount =
      last && last.sets.length > 0 ? last.sets.length : parsed.setCount;
    initialSetsMap[ex.id] = Array.from({ length: plannedCount }, () => ({}));
  }

  return {
    phase: params.phase,
    routine: params.routine,
    exercises: stagedExercises,
    checkedExerciseIds: [],
    setsByExerciseKey: initialSetsMap,
    sessionBodyWeight: params.bodyWeightKg,
    startedAtMs: params.phase === "active" ? Date.now() : null,
    elapsedSeconds: 0,
    workTimer: null,
    restTimer: null,
    restFinishedAlert: null,
    setFinishedAlert: null,
  };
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
  pendingLaunch,
  onConsumePendingLaunch,
  onArenaActiveChange,
  activeLocation = null,
}: EntrenamientoViewProps) {
  const [subView, setSubView] = useState<TrainingSubView>("builds");
  const [manualEquipmentFilter, setManualEquipmentFilter] =
    useState<EquipmentFilter | null>(() => loadSavedEquipmentFilter());
  const locationEquipmentDefault = getPreferredEquipmentModeForLocation(
    activeLocation?.location_type
  );
  const equipmentFilter: EquipmentFilter =
    manualEquipmentFilter ?? locationEquipmentDefault ?? "all";
  const [selectedBuildOverride, setSelectedBuildOverride] =
    useState<BuildId | null>(() => pendingLaunch?.buildId ?? null);
  const viewedBuild = selectedBuildOverride ?? activeBuild;
  const [weightDraft, setWeightDraft] = useState(String(bodyWeightKg));
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeSession, setActiveSession] = useState<ActiveSessionState | null>(
    () => {
      if (!pendingLaunch?.routineId) return null;
      const found = findRoutineAcrossCatalog(
        pendingLaunch.routineId,
        customRoutines
      );
      if (!found) return null;
      return buildInitialSessionState({
        routine: found,
        phase: pendingLaunch.autoStart ? "active" : "staging",
        bodyWeightKg,
        getLastExerciseSession,
      });
    }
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
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeSessionRef = useRef<ActiveSessionState | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const lastCueKeyRef = useRef<string | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const isArenaActive = activeSession?.phase === "active";
  const displayedWakeLockActive = isArenaActive && wakeLockActive;

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onArenaActiveChange?.(isArenaActive);
    return () => {
      onArenaActiveChange?.(false);
    };
  }, [isArenaActive, onArenaActiveChange]);

  useEffect(() => {
    if (!pendingLaunch) return;
    if (pendingLaunch.autoStart) {
      unlockTrainingAudio();
    }
    const timer = window.setTimeout(() => {
      onConsumePendingLaunch?.();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pendingLaunch, onConsumePendingLaunch]);

  // Keep mobile screen awake throughout active workouts
  useEffect(() => {
    if (!isArenaActive) {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => undefined);
        wakeLockRef.current = null;
      }
      return;
    }

    let cancelled = false;

    async function requestLock() {
      if (!isWakeLockSupported() || document.visibilityState !== "visible") {
        return;
      }
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) {
          void sentinel.release().catch(() => undefined);
          return;
        }
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener("release", () => {
          if (!cancelled) {
            setWakeLockActive(false);
          }
        });
      } catch {
        if (!cancelled) {
          setWakeLockActive(false);
        }
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible" && !cancelled) {
        void requestLock();
      }
    }

    void requestLock();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => undefined);
        wakeLockRef.current = null;
      }
    };
  }, [isArenaActive]);

  // Timestamp-driven timer engine: keeps General Stopwatch, Set Countdown, and Rest Countdown exact on mobile
  useEffect(() => {
    if (!isArenaActive) return;

    const interval = setInterval(() => {
      const current = activeSessionRef.current;
      if (!current || current.phase !== "active" || !current.startedAtMs) {
        return;
      }

      const now = Date.now();
      const nextElapsed = Math.max(
        0,
        Math.floor((now - current.startedAtMs) / 1000)
      );

      let nextWorkTimer = current.workTimer;
      let nextRestTimer = current.restTimer;
      let nextSetsMap = current.setsByExerciseKey;
      let nextChecked = current.checkedExerciseIds;
      let nextRestAlert = current.restFinishedAlert;
      let nextSetAlert = current.setFinishedAlert;
      let changed = nextElapsed !== current.elapsedSeconds;

      // 1. Check active Set/Exercise Timer
      if (nextWorkTimer) {
        if (nextWorkTimer.mode === "countdown" && nextWorkTimer.endsAtMs) {
          const rem = Math.max(
            0,
            Math.ceil((nextWorkTimer.endsAtMs - now) / 1000)
          );
          if (rem > 0 && rem <= 3) {
            const cueKey = `work-${nextWorkTimer.startedAtMs}-${rem}`;
            if (lastCueKeyRef.current !== cueKey) {
              lastCueKeyRef.current = cueKey;
              playCountdownTick(soundEnabledRef.current);
            }
          }
          if (rem === 0) {
            playSetDoneAlarm(soundEnabledRef.current);
            const wt = nextWorkTimer;
            const currentSets = nextSetsMap[wt.exerciseKey] ?? [];
            const updatedSets = currentSets.map((s, idx) =>
              idx === wt.setIndex
                ? {
                    ...s,
                    time_s: s.time_s ?? wt.totalSeconds,
                    completed: true,
                  }
                : s
            );
            nextSetsMap = {
              ...nextSetsMap,
              [wt.exerciseKey]: updatedSets,
            };
            if (
              updatedSets.length > 0 &&
              updatedSets.every((s) => Boolean(s.completed)) &&
              !nextChecked.includes(wt.exerciseKey)
            ) {
              nextChecked = [...nextChecked, wt.exerciseKey];
            }
            nextWorkTimer = null;
            nextRestAlert = null;
            nextSetAlert = `¡Serie ${wt.setIndex + 1} de ${wt.exerciseName} lista! Descanso recomendado: ${wt.restSeconds}s.`;
            nextRestTimer = {
              label: wt.exerciseName,
              totalSeconds: wt.restSeconds,
              startedAtMs: now,
              endsAtMs: now + wt.restSeconds * 1000,
              remainingSeconds: wt.restSeconds,
            };
            changed = true;
          } else if (rem !== nextWorkTimer.remainingSeconds) {
            nextWorkTimer = {
              ...nextWorkTimer,
              remainingSeconds: rem,
              elapsedSeconds: nextWorkTimer.totalSeconds - rem,
            };
            changed = true;
          }
        } else {
          const el = Math.max(
            0,
            Math.floor((now - nextWorkTimer.startedAtMs) / 1000)
          );
          if (el !== nextWorkTimer.elapsedSeconds) {
            nextWorkTimer = { ...nextWorkTimer, elapsedSeconds: el };
            changed = true;
          }
        }
      }

      // 2. Check active Rest Timer
      if (nextRestTimer) {
        const rem = Math.max(
          0,
          Math.ceil((nextRestTimer.endsAtMs - now) / 1000)
        );
        if (rem > 0 && rem <= 3) {
          const cueKey = `rest-${nextRestTimer.startedAtMs}-${rem}`;
          if (lastCueKeyRef.current !== cueKey) {
            lastCueKeyRef.current = cueKey;
            playCountdownTick(soundEnabledRef.current);
          }
        }
        if (rem === 0) {
          playRestDoneAlarm(soundEnabledRef.current);
          nextRestAlert = `¡DESCANSO TERMINADO! (${nextRestTimer.label}) — Volvé a tu siguiente serie.`;
          nextRestTimer = null;
          changed = true;
        } else if (rem !== nextRestTimer.remainingSeconds) {
          nextRestTimer = { ...nextRestTimer, remainingSeconds: rem };
          changed = true;
        }
      }

      if (!changed) return;

      setActiveSession((prev) => {
        if (!prev || prev.phase !== "active") return prev;
        return {
          ...prev,
          elapsedSeconds: nextElapsed,
          workTimer: nextWorkTimer,
          restTimer: nextRestTimer,
          setsByExerciseKey: nextSetsMap,
          checkedExerciseIds: nextChecked,
          restFinishedAlert: nextRestAlert,
          setFinishedAlert: nextSetAlert,
        };
      });
    }, 250);

    return () => clearInterval(interval);
  }, [isArenaActive]);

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

  function handleSelectEquipmentFilter(nextFilter: EquipmentFilter) {
    setManualEquipmentFilter(nextFilter);
    try {
      localStorage.setItem(EQUIPMENT_FILTER_STORAGE_KEY, nextFilter);
    } catch {
      // ignore storage write errors
    }
  }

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

  function prepareWorkout(routine: TrainingRoutine) {
    setFeedback(null);
    setSessionSummary(null);
    setShowSummaryDetails(false);
    setConfirmCancelSession(false);

    const stagedExercises = routine.exercises.map((ex) => ({ ...ex }));
    const initialSetsMap: Record<string, SetLog[]> = {};

    for (const ex of stagedExercises) {
      const def = findExerciseDefinition(ex.exercise_id, ex.name);
      const last = getLastExerciseSession(def.id);
      const parsed = parsePrescriptionDefaults(ex.prescription, def.metric_type);
      const plannedCount =
        last && last.sets.length > 0 ? last.sets.length : parsed.setCount;
      initialSetsMap[ex.id] = Array.from({ length: plannedCount }, () => ({}));
    }

    setActiveSession({
      phase: "staging",
      routine,
      exercises: stagedExercises,
      checkedExerciseIds: [],
      setsByExerciseKey: initialSetsMap,
      sessionBodyWeight: bodyWeightKg,
      startedAtMs: null,
      elapsedSeconds: 0,
      workTimer: null,
      restTimer: null,
      restFinishedAlert: null,
      setFinishedAlert: null,
    });
    setSubView("builds");
  }

  function beginActiveWorkout() {
    unlockTrainingAudio();
    const now = Date.now();
    setConfirmCancelSession(false);
    setActiveSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        phase: "active",
        startedAtMs: now,
        elapsedSeconds: 0,
        workTimer: null,
        restTimer: null,
        restFinishedAlert: null,
        setFinishedAlert: null,
      };
    });
  }

  function updateStagingExercise(
    exerciseKey: string,
    patch: Partial<TrainingExercise>
  ) {
    setActiveSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) =>
          ex.id === exerciseKey ? { ...ex, ...patch } : ex
        ),
      };
    });
  }

  function updateStagingSetCount(exerciseKey: string, delta: number) {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const current = prev.setsByExerciseKey[exerciseKey] ?? [{}];
      const nextCount = Math.max(1, Math.min(12, current.length + delta));
      const nextSets =
        nextCount > current.length
          ? [
              ...current,
              ...Array.from(
                { length: nextCount - current.length },
                () => ({})
              ),
            ]
          : current.slice(0, nextCount);
      return {
        ...prev,
        setsByExerciseKey: {
          ...prev.setsByExerciseKey,
          [exerciseKey]: nextSets,
        },
      };
    });
  }

  function moveStagingExercise(index: number, direction: -1 | 1) {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const target = index + direction;
      if (target < 0 || target >= prev.exercises.length) return prev;
      const copy = [...prev.exercises];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return { ...prev, exercises: copy };
    });
  }

  function removeStagingExercise(exerciseKey: string) {
    setActiveSession((prev) => {
      if (!prev || prev.exercises.length <= 1) return prev;
      const nextExercises = prev.exercises.filter((ex) => ex.id !== exerciseKey);
      const nextSets = { ...prev.setsByExerciseKey };
      delete nextSets[exerciseKey];
      return {
        ...prev,
        exercises: nextExercises,
        setsByExerciseKey: nextSets,
      };
    });
  }

  function addExtraExerciseToSession() {
    if (!activeSession) return;
    const def = findExerciseDefinition(extraExerciseId);
    const itemId = `extra-${def.id}-${crypto.randomUUID().slice(0, 6)}`;
    const defaultPrescription =
      def.metric_type === "time" ? "3 series × 45 seg" : "3 series × 10 reps";
    const parsed = parsePrescriptionDefaults(defaultPrescription, def.metric_type);
    const extraEx: TrainingExercise = {
      id: itemId,
      exercise_id: def.id,
      name: def.name,
      prescription: defaultPrescription,
      restSeconds: 90,
    };
    setActiveSession((prev) =>
      prev
        ? {
            ...prev,
            exercises: [...prev.exercises, extraEx],
            setsByExerciseKey: {
              ...prev.setsByExerciseKey,
              [itemId]: Array.from({ length: parsed.setCount }, () => ({})),
            },
          }
        : prev
    );
  }

  function toggleExerciseDone(exerciseId: string, suggestedRest: number) {
    unlockTrainingAudio();
    const now = Date.now();
    setActiveSession((prev) => {
      if (!prev) return prev;
      const exists = prev.checkedExerciseIds.includes(exerciseId);
      const nextChecked = exists
        ? prev.checkedExerciseIds.filter((id) => id !== exerciseId)
        : [...prev.checkedExerciseIds, exerciseId];
      const targetEx = prev.exercises.find((e) => e.id === exerciseId);
      return {
        ...prev,
        checkedExerciseIds: nextChecked,
        restFinishedAlert: !exists ? null : prev.restFinishedAlert,
        setFinishedAlert: !exists ? null : prev.setFinishedAlert,
        restTimer: !exists
          ? {
              label: targetEx?.name ?? "Ejercicio",
              totalSeconds: suggestedRest,
              startedAtMs: now,
              endsAtMs: now + suggestedRest * 1000,
              remainingSeconds: suggestedRest,
            }
          : prev.restTimer,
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

  function handleCompleteSet(
    exerciseKey: string,
    setIndex: number,
    committedSet: SetLog
  ) {
    unlockTrainingAudio();
    const now = Date.now();
    setActiveSession((prev) => {
      if (!prev) return prev;
      const ex = prev.exercises.find((item) => item.id === exerciseKey);
      const restSec = ex?.restSeconds ?? 60;
      const currentSets = prev.setsByExerciseKey[exerciseKey] ?? [{}];
      const nextSets = currentSets.map((s, i) =>
        i === setIndex ? { ...committedSet, completed: true } : s
      );
      const allSetsComplete =
        nextSets.length > 0 && nextSets.every((s) => Boolean(s.completed));
      const nextChecked =
        allSetsComplete && !prev.checkedExerciseIds.includes(exerciseKey)
          ? [...prev.checkedExerciseIds, exerciseKey]
          : prev.checkedExerciseIds;

      return {
        ...prev,
        setsByExerciseKey: {
          ...prev.setsByExerciseKey,
          [exerciseKey]: nextSets,
        },
        checkedExerciseIds: nextChecked,
        workTimer:
          prev.workTimer?.exerciseKey === exerciseKey &&
          prev.workTimer.setIndex === setIndex
            ? null
            : prev.workTimer,
        restFinishedAlert: null,
        setFinishedAlert: allSetsComplete
          ? `¡${ex?.name ?? "Ejercicio"} completado! Descanso recomendado: ${restSec}s.`
          : `Serie ${setIndex + 1} lista · Descanso automático de ${restSec}s.`,
        restTimer: {
          label: ex?.name ?? "Descanso",
          totalSeconds: restSec,
          startedAtMs: now,
          endsAtMs: now + restSec * 1000,
          remainingSeconds: restSec,
        },
      };
    });
  }

  function handleStartSetTimer(
    exerciseKey: string,
    setIndex: number,
    targetSeconds: number | null
  ) {
    unlockTrainingAudio();
    const now = Date.now();
    setActiveSession((prev) => {
      if (!prev) return prev;
      const ex = prev.exercises.find((item) => item.id === exerciseKey);
      if (!ex) return prev;
      const isCountdown = targetSeconds !== null && targetSeconds > 0;
      const dur = isCountdown ? targetSeconds : 0;
      return {
        ...prev,
        restTimer: null,
        restFinishedAlert: null,
        setFinishedAlert: null,
        workTimer: {
          exerciseKey,
          exerciseName: ex.name,
          setIndex,
          restSeconds: ex.restSeconds,
          mode: isCountdown ? "countdown" : "stopwatch",
          totalSeconds: dur,
          startedAtMs: now,
          endsAtMs: isCountdown ? now + dur * 1000 : null,
          remainingSeconds: dur,
          elapsedSeconds: 0,
        },
      };
    });
  }

  function handleStopSetTimer(completeAndRest: boolean) {
    unlockTrainingAudio();
    const now = Date.now();
    setActiveSession((prev) => {
      if (!prev || !prev.workTimer) return prev;
      const wt = prev.workTimer;
      if (!completeAndRest) {
        return { ...prev, workTimer: null };
      }
      const currentSets = prev.setsByExerciseKey[wt.exerciseKey] ?? [{}];
      const elapsedSec = Math.max(
        1,
        Math.round((now - wt.startedAtMs) / 1000)
      );
      const nextSets = currentSets.map((s, i) => {
        if (i !== wt.setIndex) return s;
        return {
          ...s,
          time_s:
            wt.mode === "countdown"
              ? s.time_s ?? wt.totalSeconds
              : s.time_s ?? elapsedSec,
          completed: true,
        };
      });
      const allSetsComplete =
        nextSets.length > 0 && nextSets.every((s) => Boolean(s.completed));
      const nextChecked =
        allSetsComplete && !prev.checkedExerciseIds.includes(wt.exerciseKey)
          ? [...prev.checkedExerciseIds, wt.exerciseKey]
          : prev.checkedExerciseIds;

      return {
        ...prev,
        setsByExerciseKey: {
          ...prev.setsByExerciseKey,
          [wt.exerciseKey]: nextSets,
        },
        checkedExerciseIds: nextChecked,
        workTimer: null,
        restFinishedAlert: null,
        setFinishedAlert: `Serie ${wt.setIndex + 1} completada · Descanso automático de ${wt.restSeconds}s.`,
        restTimer: {
          label: wt.exerciseName,
          totalSeconds: wt.restSeconds,
          startedAtMs: now,
          endsAtMs: now + wt.restSeconds * 1000,
          remainingSeconds: wt.restSeconds,
        },
      };
    });
  }

  function startRestTimer(seconds: number, label = "Descanso") {
    unlockTrainingAudio();
    const now = Date.now();
    setActiveSession((prev) =>
      prev
        ? {
            ...prev,
            restFinishedAlert: null,
            setFinishedAlert: null,
            restTimer: {
              label,
              totalSeconds: seconds,
              startedAtMs: now,
              endsAtMs: now + seconds * 1000,
              remainingSeconds: seconds,
            },
          }
        : prev
    );
  }

  function extendRestTimer(seconds: number) {
    unlockTrainingAudio();
    const now = Date.now();
    setActiveSession((prev) => {
      if (!prev) return prev;
      if (!prev.restTimer) {
        return {
          ...prev,
          restFinishedAlert: null,
          restTimer: {
            label: "Descanso extendido",
            totalSeconds: seconds,
            startedAtMs: now,
            endsAtMs: now + seconds * 1000,
            remainingSeconds: seconds,
          },
        };
      }
      const nextEndsAt = prev.restTimer.endsAtMs + seconds * 1000;
      const nextRem = Math.max(0, Math.ceil((nextEndsAt - now) / 1000));
      return {
        ...prev,
        restFinishedAlert: null,
        restTimer: {
          ...prev.restTimer,
          totalSeconds: Math.max(prev.restTimer.totalSeconds, nextRem),
          endsAtMs: nextEndsAt,
          remainingSeconds: nextRem,
        },
      };
    });
  }

  function skipRestTimer() {
    setActiveSession((prev) =>
      prev
        ? {
            ...prev,
            restTimer: null,
            restFinishedAlert: null,
            setFinishedAlert: null,
          }
        : prev
    );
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

            {/* 3. Staging Preparation OR Live Workout Arena OR Routine Deck */}
            {activeSession ? (
              activeSession.phase === "staging" ? (
                <div className="bg-surface-container-low border-2 border-primary/70 shadow-2xl flex flex-col gap-5 overflow-hidden">
                  <div className="h-1 w-full bg-primary" />
                  <div className="px-4 pb-5 lg:px-6 lg:pb-6 flex flex-col gap-5">
                    {/* Staging Header + Giant Unmistakable EMPEZAR Button */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-outline-variant/40">
                      <div className="space-y-1">
                        <div className="text-xs font-space text-secondary">
                          Paso 1 · Preparar entrenamiento (cronómetro general detenido)
                        </div>
                        <h3 className="font-space font-bold text-xl text-primary">
                          {activeSession.routine.title}
                        </h3>
                        <p className="text-xs text-on-surface-variant">
                          Editá ejercicios, series o descansos si hoy lo necesitás. Cuando estés listo, presioná &ldquo;Empezar entrenamiento&rdquo;.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveSession(null)}
                          className="px-3.5 py-2.5 bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface font-space text-xs cursor-pointer"
                        >
                          ← Cambiar rutina
                        </button>
                        <button
                          type="button"
                          onClick={beginActiveWorkout}
                          className="px-6 py-3.5 bg-primary text-on-primary font-space font-bold text-sm hover:brightness-110 shadow-[0_0_24px_rgba(255,226,133,0.28)] whitespace-nowrap cursor-pointer"
                        >
                          ▶ EMPEZAR ENTRENAMIENTO
                        </button>
                      </div>
                    </div>

                    {/* Sound / Alarm Check + Today's Bodyweight */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-container border border-outline-variant/40 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-space text-on-surface-variant">
                          Alarma de series y descanso:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            unlockTrainingAudio();
                            setSoundEnabled((v) => !v);
                          }}
                          className={`px-3 py-1.5 border font-space font-bold text-xs cursor-pointer ${
                            soundEnabled
                              ? "bg-secondary text-on-secondary border-secondary"
                              : "bg-surface-container-lowest border-outline-variant text-outline"
                          }`}
                        >
                          {soundEnabled ? "Sonido ON" : "Silenciado"}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-space text-on-surface-variant">
                          Audio del dispositivo:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            unlockTrainingAudio();
                            playRestDoneAlarm(true);
                          }}
                          className="px-3 py-1.5 bg-surface-container-lowest border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-xs cursor-pointer"
                        >
                          Probar alarma
                        </button>
                      </div>

                      <label className="flex items-center justify-between gap-2 text-xs font-space text-on-surface-variant">
                        <span>Peso corporal hoy:</span>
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
                            className="w-16 bg-surface-container-high border border-outline-variant px-2 py-1 text-xs tabular-nums text-primary font-bold focus:border-secondary focus:outline-none"
                          />
                          <span className="text-outline">kg</span>
                        </span>
                      </label>
                    </div>

                    {/* Editable Exercise Staging List */}
                    <ul className="space-y-2.5">
                      {activeSession.exercises.map((ex, idx) => {
                        const setCount = (
                          activeSession.setsByExerciseKey[ex.id] ?? [{}]
                        ).length;
                        return (
                          <li
                            key={ex.id}
                            className="bg-surface-container border border-outline-variant/50 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                          >
                            <div className="flex-1 min-w-0 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-space font-bold text-sm text-primary truncate">
                                  {String(idx + 1).padStart(2, "0")}. {ex.name}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveStagingExercise(idx, -1)}
                                    className="px-2 py-1 bg-surface-container-lowest border border-outline-variant/50 text-xs text-on-surface-variant disabled:opacity-30 cursor-pointer"
                                    title="Subir orden"
                                  >
                                    ↑
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === activeSession.exercises.length - 1}
                                    onClick={() => moveStagingExercise(idx, 1)}
                                    className="px-2 py-1 bg-surface-container-lowest border border-outline-variant/50 text-xs text-on-surface-variant disabled:opacity-30 cursor-pointer"
                                    title="Bajar orden"
                                  >
                                    ↓
                                  </button>
                                  {activeSession.exercises.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => removeStagingExercise(ex.id)}
                                      className="px-2 py-1 bg-surface-container-lowest border border-outline-variant/50 text-xs text-outline hover:text-error cursor-pointer"
                                      title="Quitar de hoy"
                                    >
                                      ✕
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-space">
                                <label className="flex flex-col gap-1 sm:col-span-1">
                                  <span className="text-[10px] text-outline">
                                    Objetivo
                                  </span>
                                  <input
                                    type="text"
                                    value={ex.prescription}
                                    onChange={(e) =>
                                      updateStagingExercise(ex.id, {
                                        prescription: e.target.value,
                                      })
                                    }
                                    className="bg-surface-container-high border border-outline-variant px-2 py-1.5 text-xs text-on-surface focus:border-secondary focus:outline-none"
                                  />
                                </label>

                                <div className="flex flex-col gap-1">
                                  <span className="text-[10px] text-outline">
                                    Series planificadas
                                  </span>
                                  <div className="flex items-center bg-surface-container-lowest border border-outline-variant">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateStagingSetCount(ex.id, -1)
                                      }
                                      className="w-8 h-8 bg-surface-container-high hover:bg-secondary hover:text-on-secondary font-bold cursor-pointer"
                                    >
                                      -
                                    </button>
                                    <span className="flex-1 text-center font-bold tabular-nums text-primary">
                                      {setCount} series
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateStagingSetCount(ex.id, 1)
                                      }
                                      className="w-8 h-8 bg-surface-container-high hover:bg-secondary hover:text-on-secondary font-bold cursor-pointer"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>

                                <div className="flex flex-col gap-1">
                                  <span className="text-[10px] text-outline">
                                    Descanso recomendado
                                  </span>
                                  <div className="flex items-center bg-surface-container-lowest border border-outline-variant">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateStagingExercise(ex.id, {
                                          restSeconds: Math.max(
                                            15,
                                            ex.restSeconds - 15
                                          ),
                                        })
                                      }
                                      className="w-9 h-8 bg-surface-container-high hover:bg-secondary hover:text-on-secondary font-bold text-[11px] cursor-pointer"
                                    >
                                      -15s
                                    </button>
                                    <span className="flex-1 text-center font-bold tabular-nums text-secondary">
                                      {ex.restSeconds}s
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateStagingExercise(ex.id, {
                                          restSeconds: Math.min(
                                            300,
                                            ex.restSeconds + 15
                                          ),
                                        })
                                      }
                                      className="w-9 h-8 bg-surface-container-high hover:bg-secondary hover:text-on-secondary font-bold text-[11px] cursor-pointer"
                                    >
                                      +15s
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Add Extra Exercise in Staging */}
                    <div className="bg-surface-container border border-dashed border-secondary/45 p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <span className="text-xs font-space text-on-surface-variant shrink-0">
                        Añadir ejercicio extra para hoy:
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
                        + Añadir
                      </button>
                    </div>

                    {/* Bottom Repeat Start Button */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-outline-variant/40">
                      <button
                        type="button"
                        onClick={() => setActiveSession(null)}
                        className="px-4 py-2.5 bg-surface-container border border-outline-variant text-on-surface-variant hover:text-error font-space font-bold text-xs cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={beginActiveWorkout}
                        className="px-8 py-4 bg-primary text-on-primary font-space font-bold text-sm sm:text-base hover:brightness-110 shadow-[0_0_24px_rgba(255,226,133,0.28)] cursor-pointer"
                      >
                        ▶ EMPEZAR ENTRENAMIENTO
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-surface-container-low border border-secondary/70 shadow-2xl flex flex-col gap-5">
                  <div className="h-0.5 w-full bg-secondary" />
                  <div className="px-4 pb-5 lg:px-6 lg:pb-6 flex flex-col gap-5">
                    {/* Sticky Mobile-Friendly Arena HUD (Always visible while scrolling exercises) */}
                    <div className="sticky top-2 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-2 border-secondary/75 shadow-2xl p-3 sm:p-4 space-y-3">
                      {/* Top Strip: Continuous General Clock + Progress + Sound/WakeLock */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div>
                            <div className="text-[10px] font-space text-outline uppercase">
                              Cronómetro general
                            </div>
                            <div className="font-space font-bold text-2xl sm:text-3xl text-primary tabular-nums leading-none mt-0.5">
                              {formatDurationSeconds(activeSession.elapsedSeconds)}
                            </div>
                          </div>
                          <div className="h-8 w-px bg-outline-variant/40" />
                          <div className="min-w-0">
                            <div className="font-space font-bold text-xs sm:text-sm text-on-surface truncate">
                              {activeSession.routine.title}
                            </div>
                            <div className="text-[11px] font-space text-secondary tabular-nums">
                              {activeSession.checkedExerciseIds.length}/
                              {activeSession.exercises.length} ejercicios ·{" "}
                              {MARKS_BONUS_RATES[livePreview.tier].label}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {isWakeLockSupported() && (
                            <span
                              className={`px-2 py-1 border text-[10px] font-space ${
                                displayedWakeLockActive
                                  ? "bg-surface-container border-secondary/50 text-secondary"
                                  : "bg-surface-container border-outline-variant/40 text-outline"
                              }`}
                            >
                              {displayedWakeLockActive
                                ? "Pantalla siempre activa"
                                : "Pantalla normal"}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              unlockTrainingAudio();
                              setSoundEnabled((v) => !v);
                            }}
                            className={`px-2.5 py-1 border text-[11px] font-space font-bold cursor-pointer ${
                              soundEnabled
                                ? "bg-secondary/15 border-secondary text-secondary"
                                : "bg-surface-container border-outline-variant text-outline"
                            }`}
                          >
                            {soundEnabled ? "Alarma ON" : "Silencio"}
                          </button>
                        </div>
                      </div>

                      {/* Contextual Live Countdown / Alarm Banner */}
                      {activeSession.restFinishedAlert ? (
                        <div className="bg-primary/20 border-2 border-primary p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-[0_0_18px_rgba(255,226,133,0.22)]">
                          <span className="font-space font-bold text-xs sm:text-sm text-primary">
                            {activeSession.restFinishedAlert}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveSession((prev) =>
                                prev ? { ...prev, restFinishedAlert: null } : prev
                              )
                            }
                            className="px-3.5 py-1.5 bg-primary text-on-primary font-space font-bold text-xs whitespace-nowrap cursor-pointer"
                          >
                            ¡Listo, seguir!
                          </button>
                        </div>
                      ) : activeSession.workTimer ? (
                        <div className="bg-secondary/15 border border-secondary p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="text-[11px] font-space text-secondary font-bold">
                              Cronómetro de serie · {activeSession.workTimer.exerciseName} (Serie {activeSession.workTimer.setIndex + 1})
                            </div>
                            <div className="flex items-baseline gap-2 tabular-nums mt-0.5">
                              <span className="font-space font-bold text-2xl sm:text-3xl text-secondary">
                                {activeSession.workTimer.mode === "countdown"
                                  ? formatDurationSeconds(
                                      activeSession.workTimer.remainingSeconds
                                    )
                                  : formatDurationSeconds(
                                      activeSession.workTimer.elapsedSeconds
                                    )}
                              </span>
                              {activeSession.workTimer.mode === "countdown" && (
                                <span className="text-xs font-space text-outline">
                                  / {formatDurationSeconds(activeSession.workTimer.totalSeconds)} · Al terminar sonará alarma y descanso de {activeSession.workTimer.restSeconds}s
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStopSetTimer(true)}
                              className="px-3.5 py-2 bg-primary text-on-primary font-space font-bold text-xs cursor-pointer"
                            >
                              ✓ Terminar y descansar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStopSetTimer(false)}
                              className="px-2.5 py-2 bg-surface-container border border-outline-variant text-xs text-outline hover:text-error cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : activeSession.restTimer ? (
                        <div className="bg-surface-container border border-secondary/70 p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-[11px] font-space text-secondary">
                                Descanso en curso · {activeSession.restTimer.label}
                              </div>
                              <div className="flex items-baseline gap-2 tabular-nums">
                                <span className="font-space font-bold text-2xl sm:text-3xl text-secondary">
                                  {formatDurationSeconds(
                                    activeSession.restTimer.remainingSeconds
                                  )}
                                </span>
                                <span className="text-xs font-space text-outline">
                                  / {formatDurationSeconds(activeSession.restTimer.totalSeconds)}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => extendRestTimer(15)}
                                className="px-3 py-1.5 bg-surface-container-lowest border border-secondary/60 text-secondary font-space font-bold text-xs cursor-pointer"
                              >
                                +15s
                              </button>
                              <button
                                type="button"
                                onClick={skipRestTimer}
                                className="px-3 py-1.5 bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary font-space font-bold text-xs cursor-pointer"
                              >
                                Saltar descanso
                              </button>
                            </div>
                          </div>

                          <div
                            className="grid grid-cols-10 gap-1"
                            aria-label="Progreso de descanso"
                          >
                            {Array.from({ length: 10 }).map((_, idx) => {
                              const ratio =
                                activeSession.restTimer &&
                                activeSession.restTimer.totalSeconds > 0
                                  ? activeSession.restTimer.remainingSeconds /
                                    activeSession.restTimer.totalSeconds
                                  : 0;
                              const activeBlocks = Math.ceil(ratio * 10);
                              return (
                                <div
                                  key={idx}
                                  className={`h-1.5 border ${
                                    idx < activeBlocks
                                      ? "bg-secondary border-secondary"
                                      : "bg-surface-container-lowest border-outline-variant/30"
                                  }`}
                                />
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-outline-variant/30 text-[11px] font-space">
                          <span className="text-on-surface-variant">
                            {activeSession.setFinishedAlert ??
                              'Tocá "▶ Crono" o "✓ Serie lista" en cada serie para iniciar su descanso automático.'}
                          </span>
                          <div className="flex items-center gap-1">
                            {[30, 60, 90, 120].map((sec) => (
                              <button
                                key={sec}
                                type="button"
                                onClick={() => startRestTimer(sec, "Descanso manual")}
                                className="px-2 py-1 bg-surface-container border border-outline-variant/60 hover:border-secondary text-on-surface tabular-nums cursor-pointer"
                              >
                                {sec}s
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Protocol Reminder + Segmented Exercise Bar */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
                      <div className="space-y-1 min-w-0">
                        {activeSession.routine.progressionRule && (
                          <p className="text-[11px] font-space text-on-surface-variant">
                            <span className="text-secondary font-bold">
                              Sobrecarga activa:{" "}
                            </span>
                            {activeSession.routine.progressionRule}
                            {activeSession.routine.source
                              ? ` · Fuente: ${activeSession.routine.source}`
                              : ""}
                          </p>
                        )}
                      </div>

                      <div
                        className="grid grid-cols-10 gap-1 shrink-0"
                        aria-label="Progreso de ejercicios"
                      >
                        {Array.from({ length: 10 }).map((_, idx) => {
                          const total = Math.max(
                            1,
                            activeSession.exercises.length
                          );
                          const filledCount = Math.round(
                            (activeSession.checkedExerciseIds.length / total) *
                              10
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

                    {/* Exercise Set-Logging Cards */}
                    <ul className="space-y-3">
                      {activeSession.exercises.map((ex, index) => {
                        const def = findExerciseDefinition(
                          ex.exercise_id,
                          ex.name
                        );
                        const firstIncompleteIdx = activeSession.exercises.findIndex(
                          (item) =>
                            !activeSession.checkedExerciseIds.includes(item.id)
                        );
                        return (
                          <ExerciseSessionCard
                            key={ex.id}
                            exerciseKey={ex.id}
                            index={index}
                            exerciseId={ex.exercise_id}
                            exerciseName={ex.name}
                            prescription={ex.prescription}
                            restSeconds={ex.restSeconds}
                            note={ex.note}
                            done={activeSession.checkedExerciseIds.includes(
                              ex.id
                            )}
                            isCurrentExercise={index === firstIncompleteIdx}
                            sets={activeSession.setsByExerciseKey[ex.id] ?? [{}]}
                            lastSession={getLastExerciseSession(def.id)}
                            personalRecord={personalRecords[def.id]}
                            bodyWeightKg={activeSession.sessionBodyWeight}
                            activeWorkTimer={activeSession.workTimer}
                            onToggleDone={() =>
                              toggleExerciseDone(ex.id, ex.restSeconds)
                            }
                            onChangeSets={(nextSets) =>
                              updateExerciseSets(ex.id, nextSets)
                            }
                            onCompleteSet={(setIdx, committedSet) =>
                              handleCompleteSet(ex.id, setIdx, committedSet)
                            }
                            onStartSetTimer={(setIdx, targetSeconds) =>
                              handleStartSetTimer(ex.id, setIdx, targetSeconds)
                            }
                            onStopSetTimer={handleStopSetTimer}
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
                          className="px-5 py-3 bg-primary text-on-primary font-space font-bold text-xs sm:text-sm hover:brightness-110 disabled:opacity-50 tabular-nums shadow-[0_0_16px_rgba(255,226,133,0.22)] cursor-pointer"
                        >
                          {submitting
                            ? "Guardando marcas..."
                            : `Finalizar entrenamiento (+${livePreview.xp} XP · +${livePreview.gold} G)`}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            ) : (
              <div className="space-y-4">
                {/* Equipment Mode Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-surface-container border border-outline-variant/40 px-3.5 py-2.5">
                  <div className="text-xs font-space text-on-surface-variant">
                    Modalidad de entrenamiento{" "}
                    <span className="text-outline">
                      (
                      {manualEquipmentFilter === null &&
                      locationEquipmentDefault &&
                      activeLocation
                        ? `Sugerida por ${activeLocation.name}`
                        : "Cero equipo usa solo cuerpo, suelo y pared"}
                      )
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
                          onClick={() => handleSelectEquipmentFilter(opt.id)}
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
                      onClick={() => handleSelectEquipmentFilter("all")}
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
                                  onClick={() => prepareWorkout(routine)}
                                  className="flex-1 py-2.5 px-4 bg-primary text-on-primary font-space font-bold text-xs hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
                                >
                                  Elegir y preparar →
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
                  Todavía no registraste sesiones. Elegí una rutina arriba y presioná &ldquo;Elegir y preparar&rdquo;.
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
