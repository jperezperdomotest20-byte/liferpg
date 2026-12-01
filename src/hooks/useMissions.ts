import { useCallback, useEffect, useRef, useState } from "react";
import { useOptionalWorldLog } from "../context/worldLogStore";
import { supabase } from "../supabaseClient";
import {
  calculateMissionRewards,
  calculateStepXp,
  getLocalDateStr,
  isMissionCompletedToday,
  isMissionDueToday,
  QUEST_RANKS,
  type AutoTrigger,
  type MissionType,
  type QuestRank,
  type RecurrenceRule,
  type Subtask,
} from "../utils/questBalance";
import { buildMissionLogInput } from "../utils/worldLog";

export type { MissionType, QuestRank, RecurrenceRule, Subtask, AutoTrigger };
export type MissionStatus = "active" | "completed";

export interface Mission {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  mission_type: MissionType;
  rank: QuestRank;
  recurrence: RecurrenceRule;
  reminder_time: string | null;
  subtasks: Subtask[];
  progress: number;
  target: number;
  xp_reward: number;
  gold_reward: number;
  routine_streak: number;
  last_completed_date: string | null;
  is_paused: boolean;
  auto_trigger: AutoTrigger;
  status: MissionStatus;
  completed_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface NewMission {
  title: string;
  description?: string;
  mission_type: MissionType;
  rank: QuestRank;
  recurrence: RecurrenceRule;
  reminder_time?: string | null;
  subtasks?: string[];
  target?: number;
  auto_trigger?: AutoTrigger;
}

const LOCAL_MISSIONS_KEY = "liferpg_missions_fallback_v1";

function normalizeMission(raw: Partial<Mission> & { id: string; user_id: string; title: string }): Mission {
  const rank: QuestRank = raw.rank && raw.rank in QUEST_RANKS ? raw.rank : "D";
  const missionType: MissionType = raw.mission_type ?? "rutina";
  const recurrence: RecurrenceRule =
    raw.recurrence ?? (missionType === "rutina" ? { kind: "daily" } : { kind: "once" });
  const subtasks = Array.isArray(raw.subtasks) ? raw.subtasks : [];
  const target = subtasks.length > 0 ? subtasks.length : Math.max(1, raw.target ?? 1);
  const progress =
    subtasks.length > 0
      ? subtasks.filter((s) => s.done).length
      : Math.min(target, Math.max(0, raw.progress ?? 0));
  const spec = QUEST_RANKS[rank];

  return {
    id: raw.id,
    user_id: raw.user_id,
    title: raw.title,
    description: raw.description ?? null,
    mission_type: missionType,
    rank,
    recurrence,
    reminder_time: raw.reminder_time ?? null,
    subtasks,
    progress,
    target,
    xp_reward: spec.baseXp,
    gold_reward: spec.baseGold,
    routine_streak: raw.routine_streak ?? 0,
    last_completed_date: raw.last_completed_date ?? null,
    is_paused: raw.is_paused ?? false,
    auto_trigger: raw.auto_trigger ?? "none",
    status: raw.status ?? "active",
    completed_at: raw.completed_at ?? null,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  };
}

function readLocalMissions(userId: string): Mission[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_MISSIONS_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Array<Partial<Mission> & { id: string; user_id: string; title: string }>;
      return parsed.map(normalizeMission);
    }
  } catch {
    // Ignore storage read error
  }
  return [];
}

function writeLocalMissions(userId: string, missions: Mission[]) {
  try {
    localStorage.setItem(
      `${LOCAL_MISSIONS_KEY}_${userId}`,
      JSON.stringify(missions)
    );
  } catch {
    // Ignore storage write error
  }
}

export interface MissionActionResult {
  error: string | null;
  completed: boolean;
  xpAwarded: number;
  goldAwarded: number;
  mission?: Mission;
}

export function useMissions(userId: string) {
  const { logWorldEvent } = useOptionalWorldLog();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const useFallbackStorage = useRef(false);
  const missionsRef = useRef<Mission[]>([]);

  useEffect(() => {
    missionsRef.current = missions;
  }, [missions]);

  useEffect(() => {
    let active = true;

    async function fetchMissions() {
      const { data, error: fetchError } = await supabase
        .from("missions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (fetchError) {
        useFallbackStorage.current = true;
        const localRows = readLocalMissions(userId);
        missionsRef.current = localRows;
        setMissions(localRows);
        setLoading(false);
        return;
      }

      const rows = ((data ?? []) as Array<Partial<Mission> & { id: string; user_id: string; title: string }>).map(
        normalizeMission
      );
      useFallbackStorage.current = false;
      missionsRef.current = rows;
      setMissions(rows);
      writeLocalMissions(userId, rows);
      setLoading(false);
    }

    fetchMissions();
    return () => {
      active = false;
    };
  }, [userId]);

  const persistUpdate = useCallback(
    async (updated: Mission) => {
      setMissions((prev) => {
        const next = prev.map((m) => (m.id === updated.id ? updated : m));
        missionsRef.current = next;
        writeLocalMissions(userId, next);
        return next;
      });

      if (!useFallbackStorage.current) {
        const { error: updateError } = await supabase
          .from("missions")
          .update({
            subtasks: updated.subtasks,
            progress: updated.progress,
            status: updated.status,
            completed_at: updated.completed_at,
            routine_streak: updated.routine_streak,
            last_completed_date: updated.last_completed_date,
            is_paused: updated.is_paused,
          })
          .eq("id", updated.id);

        if (updateError) {
          useFallbackStorage.current = true;
        }
      }
    },
    [userId]
  );

  const addMission = useCallback(
    async (input: NewMission): Promise<{ error: string | null }> => {
      setError(null);
      const now = new Date().toISOString();
      const subtasks: Subtask[] = (input.subtasks ?? [])
        .map((s) => s.trim())
        .filter(Boolean)
        .map((title) => ({ id: crypto.randomUUID(), title, done: false }));

      const target =
        subtasks.length > 0
          ? subtasks.length
          : Math.max(1, Math.round(input.target ?? 1));
      const spec = QUEST_RANKS[input.rank];

      const newRow: Mission = {
        id: crypto.randomUUID(),
        user_id: userId,
        title: input.title,
        description: input.description || null,
        mission_type: input.mission_type,
        rank: input.rank,
        recurrence: input.recurrence,
        reminder_time: input.reminder_time || null,
        subtasks,
        progress: 0,
        target,
        xp_reward: spec.baseXp,
        gold_reward: spec.baseGold,
        routine_streak: 0,
        last_completed_date: null,
        is_paused: false,
        auto_trigger: input.auto_trigger ?? "none",
        status: "active",
        completed_at: null,
        created_at: now,
        updated_at: now,
      };

      if (!useFallbackStorage.current) {
        const { data, error: insertError } = await supabase
          .from("missions")
          .insert({
            user_id: userId,
            title: newRow.title,
            description: newRow.description,
            mission_type: newRow.mission_type,
            rank: newRow.rank,
            recurrence: newRow.recurrence,
            reminder_time: newRow.reminder_time,
            subtasks: newRow.subtasks,
            progress: newRow.progress,
            target: newRow.target,
            xp_reward: newRow.xp_reward,
            gold_reward: newRow.gold_reward,
            routine_streak: 0,
            last_completed_date: null,
            is_paused: false,
            auto_trigger: newRow.auto_trigger,
            status: "active",
          })
          .select()
          .single();

        if (!insertError && data) {
          const inserted = normalizeMission(data as Mission);
          setMissions((prev) => {
            const next = [inserted, ...prev];
            missionsRef.current = next;
            writeLocalMissions(userId, next);
            return next;
          });
          return { error: null };
        }
        useFallbackStorage.current = true;
      }

      setMissions((prev) => {
        const next = [newRow, ...prev];
        missionsRef.current = next;
        writeLocalMissions(userId, next);
        return next;
      });
      return { error: null };
    },
    [userId]
  );

  const finalizeCompletion = useCallback(
    async (
      targetMission: Mission,
      completedSubtasks?: Subtask[]
    ): Promise<MissionActionResult> => {
      const todayStr = getLocalDateStr();
      const isRecurring = targetMission.recurrence.kind !== "once";

      if (isRecurring && !isMissionDueToday(targetMission, todayStr)) {
        return {
          error: "Esta rutina ya fue completada hoy o no toca en este día.",
          completed: false,
          xpAwarded: 0,
          goldAwarded: 0,
        };
      }

      if (!isRecurring && targetMission.status === "completed") {
        return {
          error: null,
          completed: false,
          xpAwarded: 0,
          goldAwarded: 0,
          mission: targetMission,
        };
      }

      const nextStreak = isRecurring ? targetMission.routine_streak + 1 : 0;
      const { xp, gold } = calculateMissionRewards(targetMission.rank, targetMission.routine_streak);
      const stepXpTotal =
        targetMission.target > 1
          ? calculateStepXp(targetMission.rank, targetMission.target) *
            Math.max(0, targetMission.target - 1)
          : 0;
      const finalXp =
        targetMission.target > 1 ? Math.max(10, xp - stepXpTotal) : xp;

      const now = new Date().toISOString();
      const updatedSubtasks =
        completedSubtasks ??
        targetMission.subtasks.map((s) => ({ ...s, done: true }));

      const updated: Mission = {
        ...targetMission,
        subtasks: updatedSubtasks,
        progress: isRecurring ? 0 : targetMission.target,
        status: isRecurring ? "active" : "completed",
        completed_at: now,
        last_completed_date: todayStr,
        routine_streak: nextStreak,
        updated_at: now,
      };

      await persistUpdate(updated);
      void logWorldEvent(
        buildMissionLogInput({
          missionTitle: updated.title,
          rank: updated.rank,
          xpAwarded: finalXp,
          goldAwarded: gold,
        })
      );

      return {
        error: null,
        completed: true,
        xpAwarded: finalXp,
        goldAwarded: gold,
        mission: updated,
      };
    },
    [logWorldEvent, persistUpdate]
  );

  const advanceMission = useCallback(
    async (id: string, step = 1): Promise<MissionActionResult> => {
      const targetMission = missionsRef.current.find((m) => m.id === id);
      if (!targetMission) {
        return { error: "Misión no encontrada", completed: false, xpAwarded: 0, goldAwarded: 0 };
      }

      if (targetMission.recurrence.kind !== "once" && !isMissionDueToday(targetMission)) {
        return {
          error: "Esta misión no está programada para hoy.",
          completed: false,
          xpAwarded: 0,
          goldAwarded: 0,
        };
      }

      const nextProgress = Math.min(
        targetMission.target,
        targetMission.progress + step
      );

      if (nextProgress >= targetMission.target) {
        return finalizeCompletion(targetMission);
      }

      const now = new Date().toISOString();
      const updated: Mission = {
        ...targetMission,
        progress: nextProgress,
        updated_at: now,
      };

      await persistUpdate(updated);
      const stepXp = calculateStepXp(targetMission.rank, targetMission.target);

      return {
        error: null,
        completed: false,
        xpAwarded: stepXp,
        goldAwarded: 0,
        mission: updated,
      };
    },
    [finalizeCompletion, persistUpdate]
  );

  const completeMission = useCallback(
    async (id: string): Promise<MissionActionResult> => {
      const targetMission = missionsRef.current.find((m) => m.id === id);
      if (!targetMission) {
        return { error: "Misión no encontrada", completed: false, xpAwarded: 0, goldAwarded: 0 };
      }
      return finalizeCompletion(targetMission);
    },
    [finalizeCompletion]
  );

  const toggleSubtask = useCallback(
    async (missionId: string, subtaskId: string): Promise<MissionActionResult> => {
      const targetMission = missionsRef.current.find((m) => m.id === missionId);
      if (!targetMission) {
        return { error: "Misión no encontrada", completed: false, xpAwarded: 0, goldAwarded: 0 };
      }

      const nextSubtasks = targetMission.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, done: !s.done } : s
      );
      const toggledItem = nextSubtasks.find((s) => s.id === subtaskId);
      const doneCount = nextSubtasks.filter((s) => s.done).length;

      if (doneCount >= nextSubtasks.length && nextSubtasks.length > 0) {
        return finalizeCompletion(targetMission, nextSubtasks);
      }

      const now = new Date().toISOString();
      const updated: Mission = {
        ...targetMission,
        subtasks: nextSubtasks,
        progress: doneCount,
        updated_at: now,
      };

      await persistUpdate(updated);
      const stepXp = toggledItem?.done
        ? calculateStepXp(targetMission.rank, targetMission.target)
        : 0;

      return {
        error: null,
        completed: false,
        xpAwarded: stepXp,
        goldAwarded: 0,
        mission: updated,
      };
    },
    [finalizeCompletion, persistUpdate]
  );

  const togglePauseMission = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      const targetMission = missionsRef.current.find((m) => m.id === id);
      if (!targetMission) return { error: "Misión no encontrada" };

      const updated: Mission = {
        ...targetMission,
        is_paused: !targetMission.is_paused,
        updated_at: new Date().toISOString(),
      };
      await persistUpdate(updated);
      return { error: null };
    },
    [persistUpdate]
  );

  const triggerAutoMissions = useCallback(
    async (trigger: Exclude<AutoTrigger, "none">): Promise<MissionActionResult[]> => {
      const todayStr = getLocalDateStr();
      const matching = missionsRef.current.filter(
        (m) =>
          m.auto_trigger === trigger &&
          isMissionDueToday(m, todayStr)
      );

      const results: MissionActionResult[] = [];
      for (const m of matching) {
        const res = await finalizeCompletion(m);
        if (res.completed) {
          results.push(res);
        }
      }
      return results;
    },
    [finalizeCompletion]
  );

  const deleteMission = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      setMissions((prev) => {
        const next = prev.filter((m) => m.id !== id);
        missionsRef.current = next;
        writeLocalMissions(userId, next);
        return next;
      });

      if (!useFallbackStorage.current) {
        await supabase.from("missions").delete().eq("id", id);
      }

      return { error: null };
    },
    [userId]
  );

  const todayStr = getLocalDateStr();
  const dueTodayMissions = missions
    .filter((m) => isMissionDueToday(m, todayStr))
    .sort((a, b) => {
      if (a.reminder_time && b.reminder_time) {
        return a.reminder_time.localeCompare(b.reminder_time);
      }
      if (a.reminder_time) return -1;
      if (b.reminder_time) return 1;
      return 0;
    });

  const pausedMissions = missions.filter((m) => m.is_paused);
  const completedTodayOrOnceMissions = missions.filter(
    (m) => !m.is_paused && isMissionCompletedToday(m, todayStr)
  );
  const upcomingMissions = missions.filter(
    (m) =>
      !m.is_paused &&
      !isMissionDueToday(m, todayStr) &&
      !isMissionCompletedToday(m, todayStr)
  );

  return {
    missions,
    dueTodayMissions,
    upcomingMissions,
    pausedMissions,
    completedMissions: completedTodayOrOnceMissions,
    loading,
    error,
    addMission,
    advanceMission,
    completeMission,
    toggleSubtask,
    togglePauseMission,
    triggerAutoMissions,
    deleteMission,
  };
}
