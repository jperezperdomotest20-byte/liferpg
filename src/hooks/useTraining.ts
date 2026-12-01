import { useCallback, useEffect, useRef, useState } from "react";
import { useOptionalWorldLog } from "../context/worldLogStore";
import { supabase } from "../supabaseClient";
import {
  CHARACTER_BUILDS,
  getRoutineReward,
  type BuildId,
  type TrainingExercise,
  type TrainingRoutine,
} from "../utils/trainingBuilds";
import { buildTrainingLogInput } from "../utils/worldLog";
import {
  applyMarksBonusToXp,
  combineSessionMarksTier,
  evaluateExerciseMark,
  evaluateSessionEconomy,
  evaluateVerifiableTrials,
  findExerciseDefinition,
  mergePersonalRecords,
  RANK_TRIALS,
  SUBCLASS_UNLOCK_SESSIONS,
  SUBCLASSES,
  type ExerciseLog,
  type MarksBonusTier,
  type PersonalRecord,
  type RankTrial,
  type SetLog,
  type SubclassId,
  type TrialCompletion,
} from "../utils/trainingDomain";
import type { QuestRank } from "../utils/questBalance";

export interface TrainingLog {
  id: string;
  user_id: string;
  build_id: BuildId;
  subclass_id?: SubclassId;
  routine_id: string;
  routine_title: string;
  rank: QuestRank;
  duration_seconds: number;
  exercises_completed: number;
  exercises_total: number;
  body_weight_kg?: number;
  exercises?: ExerciseLog[];
  marks_bonus: MarksBonusTier;
  bonus_xp_awarded?: number;
  mastery_points_awarded?: number;
  economy_note?: string;
  xp_awarded: number;
  gold_awarded: number;
  completed_at: string;
}

export interface NewTrainingRoutine {
  build_id: BuildId;
  title: string;
  focus: string;
  estimatedMinutes: number;
  rank: QuestRank;
  exercises: TrainingExercise[];
}

export interface WorkoutCompletionResult {
  log: TrainingLog;
  xpAwarded: number;
  goldAwarded: number;
  marksBonus: MarksBonusTier;
  bonusXpAwarded: number;
  masteryPointsAwarded: number;
  economyNote: string;
  brokenPrNames: string[];
  newlyCompletedTrials: RankTrial[];
}

interface LocalTrainingState {
  schemaVersion: number;
  activeBuild: BuildId;
  equippedSubclasses: Partial<Record<BuildId, SubclassId>>;
  subclassSessions: Partial<Record<SubclassId, number>>;
  bodyWeightKg: number;
  customRoutines: TrainingRoutine[];
  logs: TrainingLog[];
  personalRecords: Record<string, PersonalRecord>;
  trialCompletions: TrialCompletion[];
  unlockedTitles: string[];
}

const LOCAL_TRAINING_KEY = "liferpg_training_fallback_v1";

function migrateTrainingState(rawParsed: Partial<LocalTrainingState>): LocalTrainingState {
  const migratedLogs: TrainingLog[] = (
    Array.isArray(rawParsed.logs) ? rawParsed.logs : []
  ).map((log) => ({
    ...log,
    marks_bonus: log.marks_bonus ?? "none",
    exercises: Array.isArray(log.exercises) ? log.exercises : [],
  }));

  return {
    schemaVersion: 3,
    activeBuild: rawParsed.activeBuild ?? "guerrero",
    equippedSubclasses:
      rawParsed.equippedSubclasses && typeof rawParsed.equippedSubclasses === "object"
        ? rawParsed.equippedSubclasses
        : {},
    subclassSessions:
      rawParsed.subclassSessions && typeof rawParsed.subclassSessions === "object"
        ? rawParsed.subclassSessions
        : {},
    bodyWeightKg:
      typeof rawParsed.bodyWeightKg === "number" && rawParsed.bodyWeightKg > 0
        ? rawParsed.bodyWeightKg
        : 70,
    customRoutines: Array.isArray(rawParsed.customRoutines)
      ? rawParsed.customRoutines
      : [],
    logs: migratedLogs,
    personalRecords:
      rawParsed.personalRecords && typeof rawParsed.personalRecords === "object"
        ? rawParsed.personalRecords
        : {},
    trialCompletions: Array.isArray(rawParsed.trialCompletions)
      ? rawParsed.trialCompletions
      : [],
    unlockedTitles: Array.isArray(rawParsed.unlockedTitles)
      ? rawParsed.unlockedTitles
      : [],
  };
}

function readLocalTraining(userId: string): LocalTrainingState {
  try {
    const raw = localStorage.getItem(`${LOCAL_TRAINING_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalTrainingState>;
      const migrated = migrateTrainingState(parsed);
      if ((parsed.schemaVersion ?? 1) < 3) {
        writeLocalTraining(userId, migrated);
      }
      return migrated;
    }
  } catch {
    // Ignore storage read error
  }
  return migrateTrainingState({});
}

function writeLocalTraining(userId: string, state: LocalTrainingState) {
  try {
    localStorage.setItem(
      `${LOCAL_TRAINING_KEY}_${userId}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage write error
  }
}

export function useTraining(userId: string) {
  const { logWorldEvent } = useOptionalWorldLog();
  const initialLocal = readLocalTraining(userId);
  const [activeBuild, setActiveBuild] = useState<BuildId>(initialLocal.activeBuild);
  const [equippedSubclasses, setEquippedSubclasses] = useState<
    Partial<Record<BuildId, SubclassId>>
  >(initialLocal.equippedSubclasses);
  const [subclassSessions, setSubclassSessions] = useState<
    Partial<Record<SubclassId, number>>
  >(initialLocal.subclassSessions);
  const [bodyWeightKg, setBodyWeightKgState] = useState<number>(initialLocal.bodyWeightKg);
  const [customRoutines, setCustomRoutines] = useState<TrainingRoutine[]>(
    initialLocal.customRoutines
  );
  const [logs, setLogs] = useState<TrainingLog[]>(initialLocal.logs);
  const [personalRecords, setPersonalRecords] = useState<Record<string, PersonalRecord>>(
    initialLocal.personalRecords
  );
  const [trialCompletions, setTrialCompletions] = useState<TrialCompletion[]>(
    initialLocal.trialCompletions
  );
  const [unlockedTitles, setUnlockedTitles] = useState<string[]>(
    initialLocal.unlockedTitles
  );
  const [loading, setLoading] = useState(true);
  const useFallbackStorage = useRef(false);
  const stateRef = useRef<LocalTrainingState>(initialLocal);

  const commitState = useCallback(
    (next: LocalTrainingState) => {
      stateRef.current = next;
      setActiveBuild(next.activeBuild);
      setEquippedSubclasses(next.equippedSubclasses);
      setSubclassSessions(next.subclassSessions);
      setBodyWeightKgState(next.bodyWeightKg);
      setCustomRoutines(next.customRoutines);
      setLogs(next.logs);
      setPersonalRecords(next.personalRecords);
      setTrialCompletions(next.trialCompletions);
      setUnlockedTitles(next.unlockedTitles);
      writeLocalTraining(userId, next);
    },
    [userId]
  );

  useEffect(() => {
    let active = true;

    async function fetchTrainingData() {
      const [profileRes, routinesRes, logsRes, prsRes, trialsRes] = await Promise.all([
        supabase.from("training_profiles").select("*").eq("user_id", userId),
        supabase
          .from("training_routines")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("training_logs")
          .select("*")
          .eq("user_id", userId)
          .order("completed_at", { ascending: false })
          .limit(100),
        supabase.from("training_personal_records").select("*").eq("user_id", userId),
        supabase
          .from("training_trial_completions")
          .select("*")
          .eq("user_id", userId)
          .order("completed_at", { ascending: false }),
      ]);

      if (!active) return;

      const local = readLocalTraining(userId);

      if (
        profileRes.error ||
        routinesRes.error ||
        logsRes.error ||
        prsRes.error ||
        trialsRes.error
      ) {
        useFallbackStorage.current = true;
        commitState(local);
        setLoading(false);
        return;
      }

      const profileRow = profileRes.data?.[0] as
        | {
            active_build?: BuildId;
            body_weight_kg?: number | string | null;
            equipped_subclasses?: Partial<Record<BuildId, SubclassId>> | null;
            subclass_sessions?: Partial<Record<SubclassId, number>> | null;
            unlocked_titles?: string[] | null;
          }
        | undefined;

      const parsedWeight = Number(profileRow?.body_weight_kg);
      const nextBuild: BuildId = profileRow?.active_build ?? local.activeBuild;
      const nextWeight =
        Number.isFinite(parsedWeight) && parsedWeight > 0
          ? parsedWeight
          : local.bodyWeightKg;
      const nextEquipped: Partial<Record<BuildId, SubclassId>> =
        profileRow?.equipped_subclasses &&
        typeof profileRow.equipped_subclasses === "object"
          ? profileRow.equipped_subclasses
          : {};
      const nextSubclassSessions: Partial<Record<SubclassId, number>> =
        profileRow?.subclass_sessions &&
        typeof profileRow.subclass_sessions === "object"
          ? profileRow.subclass_sessions
          : {};

      const nextRoutines = (
        (routinesRes.data ?? []) as Array<{
          id: string;
          user_id: string;
          build_id: BuildId;
          title: string;
          focus: string;
          estimated_minutes: number;
          rank: QuestRank;
          exercises: TrainingExercise[];
          created_at?: string;
        }>
      ).map((r) => ({
        id: r.id,
        user_id: r.user_id,
        build_id: r.build_id,
        title: r.title,
        focus: r.focus,
        estimatedMinutes: r.estimated_minutes,
        rank: r.rank,
        exercises: Array.isArray(r.exercises) ? r.exercises : [],
        isCustom: true,
        created_at: r.created_at,
      }));

      const remoteLogs = ((logsRes.data ?? []) as Array<
        Partial<TrainingLog> & {
          body_weight_kg?: number | string | null;
          mastery_points_awarded?: number | string | null;
        }
      >).map((l) => {
        const parsedLogWeight = Number(l.body_weight_kg);
        const parsedMastery = Number(l.mastery_points_awarded);
        return {
          id: l.id ?? crypto.randomUUID(),
          user_id: l.user_id ?? userId,
          build_id: l.build_id ?? "guerrero",
          subclass_id: l.subclass_id ?? undefined,
          routine_id: l.routine_id ?? "",
          routine_title: l.routine_title ?? "Sesión",
          rank: l.rank ?? "C",
          duration_seconds: l.duration_seconds ?? 60,
          exercises_completed: l.exercises_completed ?? 0,
          exercises_total: l.exercises_total ?? 0,
          body_weight_kg:
            Number.isFinite(parsedLogWeight) && parsedLogWeight > 0
              ? parsedLogWeight
              : undefined,
          exercises: Array.isArray(l.exercises) ? l.exercises : [],
          marks_bonus: l.marks_bonus ?? "none",
          bonus_xp_awarded: l.bonus_xp_awarded ?? 0,
          mastery_points_awarded:
            Number.isFinite(parsedMastery) && parsedMastery > 0
              ? parsedMastery
              : 1,
          economy_note: l.economy_note ?? undefined,
          xp_awarded: l.xp_awarded ?? 0,
          gold_awarded: l.gold_awarded ?? 0,
          completed_at: l.completed_at ?? new Date().toISOString(),
        };
      });

      const remotePrs: Record<string, PersonalRecord> = {};
      for (const row of (prsRes.data ?? []) as Array<{
        exercise_id?: string;
        exercise_name?: string;
        best_set?: SetLog | null;
        best_volume?: PersonalRecord["best_volume"] | null;
        last_10?: PersonalRecord["last_10"] | null;
      }>) {
        if (!row.exercise_id) continue;
        remotePrs[row.exercise_id] = {
          exercise_id: row.exercise_id,
          exercise_name: row.exercise_name ?? row.exercise_id,
          best_set: row.best_set ?? {},
          best_volume: row.best_volume ?? { date: "", total_reps: 0, total_kg: 0 },
          last_10: Array.isArray(row.last_10) ? row.last_10 : [],
        };
      }

      const remoteTrials: TrialCompletion[] = (
        (trialsRes.data ?? []) as Array<{
          id?: string;
          trial_id?: string;
          completed_at?: string;
          evidence_note?: string | null;
          verified?: boolean;
        }>
      )
        .filter((t): t is typeof t & { trial_id: string } => Boolean(t.trial_id))
        .map((t) => ({
          id: t.id ?? crypto.randomUUID(),
          trial_id: t.trial_id,
          completed_at: t.completed_at ?? new Date().toISOString(),
          evidence_note: t.evidence_note ?? undefined,
          verified: t.verified ?? true,
        }));

      const shouldPreserveLocalV2 =
        remoteLogs.length > 0 &&
        Object.keys(remotePrs).length === 0 &&
        remoteTrials.length === 0 &&
        Object.keys(nextEquipped).length === 0 &&
        Object.keys(nextSubclassSessions).length === 0 &&
        (Object.keys(local.personalRecords).length > 0 ||
          local.trialCompletions.length > 0 ||
          Object.keys(local.equippedSubclasses).length > 0 ||
          Object.keys(local.subclassSessions).length > 0);

      const finalEquipped = shouldPreserveLocalV2
        ? local.equippedSubclasses
        : nextEquipped;
      const finalSubclassSessions = shouldPreserveLocalV2
        ? local.subclassSessions
        : nextSubclassSessions;
      const finalPrs = shouldPreserveLocalV2 ? local.personalRecords : remotePrs;
      const finalTrials = shouldPreserveLocalV2
        ? local.trialCompletions
        : remoteTrials;

      const titleSet = new Set<string>(
        Array.isArray(profileRow?.unlocked_titles) ? profileRow.unlocked_titles : []
      );
      if (shouldPreserveLocalV2) {
        for (const t of local.unlockedTitles) titleSet.add(t);
      }
      for (const tc of finalTrials) {
        const trialDef = RANK_TRIALS.find((rt) => rt.id === tc.trial_id);
        if (trialDef?.title) titleSet.add(trialDef.title);
      }

      useFallbackStorage.current = false;
      commitState({
        schemaVersion: 3,
        activeBuild: nextBuild,
        equippedSubclasses: finalEquipped,
        subclassSessions: finalSubclassSessions,
        bodyWeightKg: nextWeight,
        customRoutines: nextRoutines,
        logs: remoteLogs,
        personalRecords: finalPrs,
        trialCompletions: finalTrials,
        unlockedTitles: Array.from(titleSet),
      });
      setLoading(false);
    }

    fetchTrainingData();
    return () => {
      active = false;
    };
  }, [commitState, userId]);

  const upsertTrainingProfile = useCallback(
    async (nextState: LocalTrainingState) => {
      if (useFallbackStorage.current) return;
      const { error } = await supabase.from("training_profiles").upsert(
        {
          user_id: userId,
          active_build: nextState.activeBuild,
          body_weight_kg: nextState.bodyWeightKg,
          equipped_subclasses: nextState.equippedSubclasses,
          subclass_sessions: nextState.subclassSessions,
          unlocked_titles: nextState.unlockedTitles,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
      if (error) {
        useFallbackStorage.current = true;
      }
    },
    [userId]
  );

  const selectBuild = useCallback(
    async (buildId: BuildId) => {
      const nextState: LocalTrainingState = {
        ...stateRef.current,
        activeBuild: buildId,
      };
      commitState(nextState);
      await upsertTrainingProfile(nextState);
    },
    [commitState, upsertTrainingProfile]
  );

  const selectSubclass = useCallback(
    async (
      buildId: BuildId,
      subclassId: SubclassId | null
    ): Promise<{ error: string | null }> => {
      const current = stateRef.current;
      const buildMasteryPts = current.logs
        .filter((l) => l.build_id === buildId)
        .reduce((acc, l) => acc + (l.mastery_points_awarded ?? 1), 0);

      if (subclassId !== null) {
        const spec = SUBCLASSES[subclassId];
        if (!spec || spec.parentBuildId !== buildId) {
          return { error: "Esta subclase no pertenece a la build seleccionada." };
        }
        if (buildMasteryPts < SUBCLASS_UNLOCK_SESSIONS) {
          return {
            error: `Necesitás alcanzar Veterano (${SUBCLASS_UNLOCK_SESSIONS} pts de maestría en esta build) para evolucionar.`,
          };
        }
      }

      const prevSubclassId = current.equippedSubclasses[buildId];
      const nextEquipped = { ...current.equippedSubclasses };
      const nextSubSessions = { ...current.subclassSessions };

      if (prevSubclassId && prevSubclassId !== subclassId) {
        nextSubSessions[prevSubclassId] = 0;
      }

      if (subclassId === null) {
        delete nextEquipped[buildId];
      } else {
        nextEquipped[buildId] = subclassId;
      }

      const nextState: LocalTrainingState = {
        ...current,
        equippedSubclasses: nextEquipped,
        subclassSessions: nextSubSessions,
      };
      commitState(nextState);
      await upsertTrainingProfile(nextState);

      return { error: null };
    },
    [commitState, upsertTrainingProfile]
  );

  const updateBodyWeightKg = useCallback(
    async (weightKg: number) => {
      const safeWeight = Math.max(30, Math.min(250, Math.round(weightKg * 10) / 10));
      const nextState: LocalTrainingState = {
        ...stateRef.current,
        bodyWeightKg: safeWeight,
      };
      commitState(nextState);
      await upsertTrainingProfile(nextState);
    },
    [commitState, upsertTrainingProfile]
  );

  const addCustomRoutine = useCallback(
    async (input: NewTrainingRoutine): Promise<{ error: string | null }> => {
      const now = new Date().toISOString();
      const newRoutine: TrainingRoutine = {
        id: crypto.randomUUID(),
        user_id: userId,
        build_id: input.build_id,
        title: input.title,
        focus: input.focus,
        estimatedMinutes: input.estimatedMinutes,
        rank: input.rank,
        exercises: input.exercises,
        isCustom: true,
        created_at: now,
      };

      if (!useFallbackStorage.current) {
        const { data, error } = await supabase
          .from("training_routines")
          .insert({
            user_id: userId,
            build_id: input.build_id,
            title: input.title,
            focus: input.focus,
            estimated_minutes: input.estimatedMinutes,
            rank: input.rank,
            exercises: input.exercises,
          })
          .select()
          .single();

        if (!error && data) {
          const row = data as {
            id: string;
            user_id: string;
            build_id: BuildId;
            title: string;
            focus: string;
            estimated_minutes: number;
            rank: QuestRank;
            exercises: TrainingExercise[];
            created_at?: string;
          };
          const inserted: TrainingRoutine = {
            id: row.id,
            user_id: row.user_id,
            build_id: row.build_id,
            title: row.title,
            focus: row.focus,
            estimatedMinutes: row.estimated_minutes,
            rank: row.rank,
            exercises: Array.isArray(row.exercises) ? row.exercises : [],
            isCustom: true,
            created_at: row.created_at,
          };
          commitState({
            ...stateRef.current,
            customRoutines: [inserted, ...stateRef.current.customRoutines],
          });
          return { error: null };
        }
        useFallbackStorage.current = true;
      }

      commitState({
        ...stateRef.current,
        customRoutines: [newRoutine, ...stateRef.current.customRoutines],
      });
      return { error: null };
    },
    [commitState, userId]
  );

  const deleteCustomRoutine = useCallback(
    async (id: string) => {
      commitState({
        ...stateRef.current,
        customRoutines: stateRef.current.customRoutines.filter((r) => r.id !== id),
      });

      if (!useFallbackStorage.current) {
        const { error } = await supabase
          .from("training_routines")
          .delete()
          .eq("id", id)
          .eq("user_id", userId);
        if (error) {
          useFallbackStorage.current = true;
        }
      }
    },
    [commitState, userId]
  );

  const getLastExerciseSession = useCallback(
    (exerciseId: string): { date: string; sets: SetLog[] } | null => {
      for (const log of stateRef.current.logs) {
        const match = log.exercises?.find((e) => e.exercise_id === exerciseId);
        if (match && match.sets.length > 0) {
          return { date: log.completed_at, sets: match.sets };
        }
      }
      return null;
    },
    []
  );

  const recordWorkoutSession = useCallback(
    async (params: {
      routine: TrainingRoutine;
      durationSeconds: number;
      exercisesCompleted: number;
      exerciseLogs?: ExerciseLog[];
      bodyWeightKg?: number;
    }): Promise<WorkoutCompletionResult> => {
      const current = stateRef.current;
      const baseReward = getRoutineReward(params.routine.rank);
      const sessionWeight = params.bodyWeightKg ?? current.bodyWeightKg;
      const now = new Date().toISOString();

      const validExerciseLogs = (params.exerciseLogs ?? []).filter((exLog) =>
        exLog.sets.some(
          (s) =>
            (s.reps ?? 0) > 0 ||
            (s.weight_kg ?? 0) > 0 ||
            (s.time_s ?? 0) > 0 ||
            (s.distance_m ?? 0) > 0
        )
      );

      let marksBonus: MarksBonusTier = "none";
      let brokenPrNames: string[] = [];
      let nextRecords = current.personalRecords;
      let newlyCompletedTrials: RankTrial[] = [];

      if (validExerciseLogs.length > 0) {
        const tiers: MarksBonusTier[] = validExerciseLogs.map((exLog) => {
          const def = findExerciseDefinition(exLog.exercise_id, exLog.exercise_name);
          const prevLog = getLastExerciseSession(def.id);
          return evaluateExerciseMark({
            metricType: def.metric_type,
            sets: exLog.sets,
            previousSets: prevLog?.sets,
            personalRecord: current.personalRecords[def.id],
            bodyWeightKg: sessionWeight,
          });
        });

        marksBonus = combineSessionMarksTier(tiers);

        const mergedPrs = mergePersonalRecords({
          currentRecords: current.personalRecords,
          exerciseLogs: validExerciseLogs,
          sessionDate: now,
          bodyWeightKg: sessionWeight,
        });
        nextRecords = mergedPrs.nextRecords;
        brokenPrNames = mergedPrs.brokenPrNames;

        newlyCompletedTrials = evaluateVerifiableTrials({
          completedTrialIds: current.trialCompletions.map((t) => t.trial_id),
          exerciseLogs: validExerciseLogs,
          bodyWeightKg: sessionWeight,
        });
      }

      const economy = evaluateSessionEconomy({
        logs: current.logs,
        activeBuild: current.activeBuild,
        routineBuildId: params.routine.build_id,
        routineId: params.routine.id,
        baseXp: baseReward.xp,
        baseGold: baseReward.gold,
      });

      const { totalXp: sessionXp, bonusXp } = applyMarksBonusToXp(
        economy.adjustedBaseXp,
        marksBonus
      );

      const trialsXp = newlyCompletedTrials.reduce((acc, t) => acc + t.xp_reward, 0);
      const trialsGold = newlyCompletedTrials.reduce((acc, t) => acc + t.gold_reward, 0);
      const totalXpAwarded = sessionXp + trialsXp;
      const totalGoldAwarded = economy.adjustedBaseGold + trialsGold;
      const masteryPointsAwarded = economy.masteryMultiplier;

      const newCompletions: TrialCompletion[] = newlyCompletedTrials.map((trial) => ({
        id: crypto.randomUUID(),
        trial_id: trial.id,
        completed_at: now,
        verified: true,
      }));
      const newTitles = Array.from(
        new Set([
          ...current.unlockedTitles,
          ...newlyCompletedTrials.map((t) => t.title),
        ])
      );

      const activeSubclassId: SubclassId | undefined =
        (params.routine.subclass_id as SubclassId | undefined) ??
        current.equippedSubclasses[params.routine.build_id];

      const nextSubclassSessions = { ...current.subclassSessions };
      if (activeSubclassId) {
        nextSubclassSessions[activeSubclassId] =
          Math.round(
            ((nextSubclassSessions[activeSubclassId] ?? 0) + masteryPointsAwarded) * 10
          ) / 10;
      }

      const newLog: TrainingLog = {
        id: crypto.randomUUID(),
        user_id: userId,
        build_id: params.routine.build_id,
        subclass_id: activeSubclassId,
        routine_id: params.routine.id,
        routine_title: params.routine.title,
        rank: params.routine.rank,
        duration_seconds: Math.max(1, Math.round(params.durationSeconds)),
        exercises_completed: params.exercisesCompleted,
        exercises_total: params.routine.exercises.length,
        body_weight_kg: sessionWeight,
        exercises: validExerciseLogs,
        marks_bonus: marksBonus,
        bonus_xp_awarded: bonusXp,
        mastery_points_awarded: masteryPointsAwarded,
        economy_note: economy.tierLabel,
        xp_awarded: sessionXp,
        gold_awarded: economy.adjustedBaseGold,
        completed_at: now,
      };

      const nextState: LocalTrainingState = {
        ...current,
        bodyWeightKg: sessionWeight,
        subclassSessions: nextSubclassSessions,
        logs: [newLog, ...current.logs],
        personalRecords: nextRecords,
        trialCompletions: [...newCompletions, ...current.trialCompletions],
        unlockedTitles: newTitles,
      };

      commitState(nextState);

      if (!useFallbackStorage.current) {
        const touchedExerciseIds = Array.from(
          new Set(
            validExerciseLogs.map(
              (exLog) =>
                findExerciseDefinition(exLog.exercise_id, exLog.exercise_name).id
            )
          )
        );
        const prRows = touchedExerciseIds
          .map((exId) => nextRecords[exId])
          .filter((pr): pr is PersonalRecord => Boolean(pr))
          .map((pr) => ({
            user_id: userId,
            exercise_id: pr.exercise_id,
            exercise_name: pr.exercise_name,
            best_set: pr.best_set,
            best_volume: pr.best_volume,
            last_10: pr.last_10,
            updated_at: now,
          }));

        const { error: logError } = await supabase.from("training_logs").insert({
          id: newLog.id,
          user_id: userId,
          build_id: newLog.build_id,
          subclass_id: newLog.subclass_id ?? null,
          routine_id: newLog.routine_id,
          routine_title: newLog.routine_title,
          rank: newLog.rank,
          duration_seconds: newLog.duration_seconds,
          exercises_completed: newLog.exercises_completed,
          exercises_total: newLog.exercises_total,
          body_weight_kg: newLog.body_weight_kg ?? null,
          exercises: newLog.exercises ?? [],
          marks_bonus: newLog.marks_bonus,
          bonus_xp_awarded: newLog.bonus_xp_awarded ?? 0,
          mastery_points_awarded: newLog.mastery_points_awarded ?? 1,
          economy_note: newLog.economy_note ?? null,
          xp_awarded: newLog.xp_awarded,
          gold_awarded: newLog.gold_awarded,
          completed_at: newLog.completed_at,
        });

        if (logError) {
          useFallbackStorage.current = true;
        } else {
          if (prRows.length > 0) {
            const { error: prError } = await supabase
              .from("training_personal_records")
              .upsert(prRows, { onConflict: "user_id,exercise_id" });
            if (prError) useFallbackStorage.current = true;
          }

          if (newCompletions.length > 0 && !useFallbackStorage.current) {
            const { error: trialError } = await supabase
              .from("training_trial_completions")
              .upsert(
                newCompletions.map((tc) => ({
                  id: tc.id,
                  user_id: userId,
                  trial_id: tc.trial_id,
                  completed_at: tc.completed_at,
                  evidence_note: tc.evidence_note ?? null,
                  verified: tc.verified,
                })),
                { onConflict: "user_id,trial_id" }
              );
            if (trialError) useFallbackStorage.current = true;
          }

          if (
            (params.bodyWeightKg !== undefined ||
              activeSubclassId !== undefined ||
              newCompletions.length > 0) &&
            !useFallbackStorage.current
          ) {
            await upsertTrainingProfile(nextState);
          }
        }
      }

      void logWorldEvent(
        buildTrainingLogInput({
          routineTitle: params.routine.title,
          buildName: CHARACTER_BUILDS[params.routine.build_id].name,
          xpAwarded: totalXpAwarded,
          durationSeconds: newLog.duration_seconds,
        })
      );

      return {
        log: newLog,
        xpAwarded: totalXpAwarded,
        goldAwarded: totalGoldAwarded,
        marksBonus,
        bonusXpAwarded: bonusXp,
        masteryPointsAwarded,
        economyNote: economy.tierLabel,
        brokenPrNames,
        newlyCompletedTrials,
      };
    },
    [commitState, getLastExerciseSession, logWorldEvent, upsertTrainingProfile, userId]
  );

  const declareTrialCompleted = useCallback(
    async (
      trialId: string,
      evidenceNote?: string
    ): Promise<{
      error: string | null;
      trial?: RankTrial;
      xpAwarded: number;
      goldAwarded: number;
    }> => {
      const current = stateRef.current;
      const trial = RANK_TRIALS.find((t) => t.id === trialId);
      if (!trial) {
        return { error: "Prueba no encontrada.", xpAwarded: 0, goldAwarded: 0 };
      }

      if (current.trialCompletions.some((tc) => tc.trial_id === trialId)) {
        return {
          error: "Esta prueba ya fue completada.",
          xpAwarded: 0,
          goldAwarded: 0,
        };
      }

      const completion: TrialCompletion = {
        id: crypto.randomUUID(),
        trial_id: trial.id,
        completed_at: new Date().toISOString(),
        evidence_note: evidenceNote?.trim() || undefined,
        verified: false,
      };

      const nextTitles = Array.from(new Set([...current.unlockedTitles, trial.title]));
      const nextState: LocalTrainingState = {
        ...current,
        trialCompletions: [completion, ...current.trialCompletions],
        unlockedTitles: nextTitles,
      };

      commitState(nextState);

      if (!useFallbackStorage.current) {
        const { error: trialError } = await supabase
          .from("training_trial_completions")
          .upsert(
            {
              id: completion.id,
              user_id: userId,
              trial_id: completion.trial_id,
              completed_at: completion.completed_at,
              evidence_note: completion.evidence_note ?? null,
              verified: completion.verified,
            },
            { onConflict: "user_id,trial_id" }
          );

        if (trialError) {
          useFallbackStorage.current = true;
        } else {
          await upsertTrainingProfile(nextState);
        }
      }

      return {
        error: null,
        trial,
        xpAwarded: trial.xp_reward,
        goldAwarded: trial.gold_reward,
      };
    },
    [commitState, upsertTrainingProfile, userId]
  );

  const sessionsByBuild: Record<BuildId, number> = {
    guerrero: 0,
    runner: 0,
    asesino: 0,
    monje: 0,
    paladin: 0,
  };
  const masteryPointsByBuild: Record<BuildId, number> = {
    guerrero: 0,
    runner: 0,
    asesino: 0,
    monje: 0,
    paladin: 0,
  };
  for (const log of logs) {
    if (log.build_id in sessionsByBuild) {
      sessionsByBuild[log.build_id] += 1;
      masteryPointsByBuild[log.build_id] =
        Math.round(
          (masteryPointsByBuild[log.build_id] + (log.mastery_points_awarded ?? 1)) * 10
        ) / 10;
    }
  }

  return {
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
    selectBuild,
    selectSubclass,
    updateBodyWeightKg,
    addCustomRoutine,
    deleteCustomRoutine,
    getLastExerciseSession,
    recordWorkoutSession,
    declareTrialCompleted,
  };
}
