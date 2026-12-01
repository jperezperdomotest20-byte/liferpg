import { useCallback, useEffect, useRef, useState } from "react";
import { useOptionalWorldLog } from "../context/worldLogStore";
import { supabase } from "../supabaseClient";
import { buildCombatViewModel, getActiveMonsterUnit } from "../utils/combat/combatSelectors";
import { resolveCombatRound } from "../utils/combat/damageResolver";
import { createInitialSessionFatigueState } from "../utils/combat/fatigueModel";
import {
  getPrimaryMaterialForLocation,
  resolveCombatLoot,
} from "../utils/combat/lootResolver";
import {
  getMonsterByKey,
  getPrimaryMonsterForLocation,
} from "../utils/combat/monstersCatalog";
import { evaluateBossPuzzle, planEncounterRounds } from "../utils/combat/roundPlanner";
import { DEFAULT_TACTIC_ID } from "../utils/combat/tactics";
import type {
  CombatLogRecord,
  CombatOutcomeSummary,
  CombatResultType,
  CombatSessionState,
  CombatTacticId,
  CombatViewModel,
  GuildMissionRecord,
  MaterialDrop,
  MaterialKey,
  RoundPerformanceInput,
  VitalityPenaltySummary,
} from "../utils/combat/types";
import { computeCombatVitalitySpent } from "../utils/combat/vitalityModel";
import type { QuestRank } from "../utils/questBalance";
import {
  buildCombatOutcomeLogInput,
  buildMaterialDropLogInput,
} from "../utils/worldLog";

const LOCAL_COMBAT_LOGS_KEY = "liferpg_combat_logs_fallback_v1";

function readLocalCombatLogs(userId: string): CombatLogRecord[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_COMBAT_LOGS_KEY}_${userId}`);
    if (raw) return JSON.parse(raw) as CombatLogRecord[];
  } catch {
    // ignore read error
  }
  return [];
}

function writeLocalCombatLogs(userId: string, logs: CombatLogRecord[]) {
  try {
    localStorage.setItem(
      `${LOCAL_COMBAT_LOGS_KEY}_${userId}`,
      JSON.stringify(logs.slice(0, 100))
    );
  } catch {
    // ignore write error
  }
}

function buildInitialSessionState(
  mission: GuildMissionRecord,
  vitalitySummary: VitalityPenaltySummary,
  nowIso: string
): CombatSessionState {
  const monster =
    getMonsterByKey(mission.monster_key) ??
    getPrimaryMonsterForLocation(mission.location_type);
  const encounter = mission.encounter_config.composition;
  const units = encounter.units.map((u) => ({ ...u, currentHp: u.maxHp }));
  const { rounds, puzzle } = planEncounterRounds(encounter);
  const fatigueState = createInitialSessionFatigueState(vitalitySummary);

  return {
    status: "staging",
    mission,
    monster,
    encounter,
    units,
    activeUnitIndex: 0,
    rounds,
    currentRoundIndex: 0,
    awaitingBlockPause: false,
    pauseNarrative: null,
    puzzle,
    selectedTactic:
      mission.encounter_config.recommendedTactic ?? DEFAULT_TACTIC_ID,
    tacticsUsed: [],
    fatigueState,
    repsTotal: 0,
    totalDurationSeconds: 0,
    startedAt: nowIso,
    endedAt: null,
    lastRoundResolution: null,
    outcome: null,
  };
}

export interface UseCombatSessionDeps {
  userId: string;
  missions: readonly GuildMissionRecord[];
  activeEncounterId: string | null;
  vitalitySummary: VitalityPenaltySummary;
  onSetActiveEncounterId: (encounterId: string | null) => Promise<void>;
  onAcceptMission: (missionId: string) => Promise<GuildMissionRecord | null>;
  onCompleteMission: (missionId: string) => Promise<GuildMissionRecord | null>;
  onFailMission: (missionId: string) => Promise<GuildMissionRecord | null>;
  onAbandonMission: (missionId: string) => Promise<GuildMissionRecord | null>;
  onRecordCombatVitality: (
    rank: QuestRank,
    result: CombatResultType
  ) => Promise<{ vitalitySpent: number }>;
  onAddDropsBatch: (drops: readonly MaterialDrop[]) => Promise<void>;
  getMissesSinceRare: (materialKey: MaterialKey) => number;
  setMissesSinceRare: (
    materialKey: MaterialKey,
    missesSinceRare: number
  ) => Promise<void>;
}

export function useCombatSession(deps: UseCombatSessionDeps) {
  const { logWorldEvent } = useOptionalWorldLog();
  const [session, setSession] = useState<CombatSessionState | null>(null);
  const [combatLogs, setCombatLogs] = useState<CombatLogRecord[]>(() =>
    readLocalCombatLogs(deps.userId)
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const useFallbackStorage = useRef(false);
  const sessionRef = useRef<CombatSessionState | null>(null);
  const depsRef = useRef(deps);

  useEffect(() => {
    depsRef.current = deps;
  }, [deps]);

  useEffect(() => {
    let active = true;

    async function fetchCombatLogs() {
      const { data, error } = await supabase
        .from("combat_logs")
        .select("*")
        .eq("user_id", deps.userId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (!active) return;

      if (error) {
        useFallbackStorage.current = true;
        setCombatLogs(readLocalCombatLogs(deps.userId));
        return;
      }

      const rows = (data ?? []) as CombatLogRecord[];
      useFallbackStorage.current = false;
      setCombatLogs(rows);
      writeLocalCombatLogs(deps.userId, rows);
    }

    void fetchCombatLogs();
    return () => {
      active = false;
    };
  }, [deps.userId]);

  const persistCombatLog = useCallback(
    async (record: CombatLogRecord) => {
      setCombatLogs((prev) => {
        const next = [record, ...prev].slice(0, 100);
        writeLocalCombatLogs(depsRef.current.userId, next);
        return next;
      });

      if (!useFallbackStorage.current) {
        const { error } = await supabase.from("combat_logs").insert({
          id: record.id,
          user_id: record.user_id,
          mission_id: record.mission_id,
          monster_key: record.monster_key,
          location_type: record.location_type,
          result: record.result,
          rounds_completed: record.rounds_completed,
          reps_total: record.reps_total,
          fatigue_peak: record.fatigue_peak,
          vitality_spent: record.vitality_spent,
          drops: record.drops,
          tactics_used: record.tactics_used,
          duration_seconds: record.duration_seconds,
          started_at: record.started_at,
          ended_at: record.ended_at,
          created_at: record.created_at,
        });
        if (error) {
          useFallbackStorage.current = true;
        }
      }
    },
    []
  );

  const finalizeEncounter = useCallback(
    async (
      current: CombatSessionState,
      result: CombatResultType
    ): Promise<CombatSessionState> => {
      const d = depsRef.current;
      const nowIso = new Date().toISOString();
      const roundsCompleted = current.tacticsUsed.length;
      const { vitalitySpent } = await d.onRecordCombatVitality(
        current.mission.rank,
        result
      );

      let drops: MaterialDrop[] = [];
      if (result === "victory") {
        const primaryKey = getPrimaryMaterialForLocation(
          current.mission.location_type
        );
        const currentMisses = d.getMissesSinceRare(primaryKey);
        const loot = resolveCombatLoot({
          locationType: current.mission.location_type,
          rank: current.mission.rank,
          currentMissesSinceRare: currentMisses,
          rolls: {
            primaryVariance: Math.random(),
            secondaryChance: Math.random(),
            secondaryVariance: Math.random(),
            rareChance: Math.random(),
          },
        });
        drops = loot.drops;
        await d.onAddDropsBatch(drops);
        await d.setMissesSinceRare(primaryKey, loot.nextMissesSinceRare);
        await d.onCompleteMission(current.mission.id);
      } else if (result === "defeat") {
        await d.onFailMission(current.mission.id);
      } else {
        await d.onAbandonMission(current.mission.id);
      }

      await d.onSetActiveEncounterId(null);

      const narrative =
        result === "victory"
          ? `¡Victoria! Derrotaste a ${current.monster.name} tras ${roundsCompleted} rondas.`
          : result === "defeat"
          ? `Caíste ante ${current.monster.name}. La misión desaparece del tablón (-${vitalitySpent} vitalidad).`
          : `Abandonaste la zona: ${current.monster.name} huyó sin dañar tu vitalidad real.`;

      const outcome: CombatOutcomeSummary = {
        result,
        missionId: current.mission.id,
        monsterKey: current.monster.key,
        monsterName: current.monster.name,
        locationType: current.mission.location_type,
        roundsCompleted,
        repsTotal: current.repsTotal,
        fatiguePeak: current.fatigueState.peakFatigue,
        vitalitySpent,
        drops,
        tacticsUsed: current.tacticsUsed,
        durationSeconds: current.totalDurationSeconds,
        narrative,
      };

      const logRecord: CombatLogRecord = {
        id: crypto.randomUUID(),
        user_id: d.userId,
        mission_id: current.mission.id,
        monster_key: current.monster.key,
        location_type: current.mission.location_type,
        result,
        rounds_completed: roundsCompleted,
        reps_total: current.repsTotal,
        fatigue_peak: current.fatigueState.peakFatigue,
        vitality_spent: vitalitySpent,
        drops,
        tactics_used: current.tacticsUsed,
        duration_seconds: current.totalDurationSeconds,
        started_at: current.startedAt,
        ended_at: nowIso,
        created_at: nowIso,
      };

      await persistCombatLog(logRecord);

      void logWorldEvent(
        buildCombatOutcomeLogInput({
          result,
          monsterName: current.monster.name,
          rank: current.mission.rank,
          roundsCompleted,
          vitalitySpent,
          missionId: current.mission.id,
        })
      );

      if (result === "victory" && drops.length > 0) {
        const dropsSummary = drops
          .map((dr) => `${dr.quantity}× ${dr.materialName}`)
          .join(", ");
        void logWorldEvent(
          buildMaterialDropLogInput({
            dropsSummary,
            monsterName: current.monster.name,
            hasRare: drops.some((dr) => dr.rarity === "rare"),
          })
        );
      }

      const resolvedState: CombatSessionState = {
        ...current,
        status: "resolved",
        endedAt: nowIso,
        outcome,
      };
      sessionRef.current = resolvedState;
      setSession(resolvedState);
      return resolvedState;
    },
    [logWorldEvent, persistCombatLog]
  );

  // Recupera misión pre-aceptada si hubo recarga y aún no hay sesión en memoria
  const getStagedMissionFallback = useCallback((): GuildMissionRecord | null => {
    if (sessionRef.current) return sessionRef.current.mission;
    const activeId = depsRef.current.activeEncounterId;
    if (!activeId) return null;
    return (
      depsRef.current.missions.find(
        (m) => m.id === activeId && !m.completed_at && !m.failed_at
      ) ?? null
    );
  }, []);

  const startEncounter = useCallback(
    async (
      missionId: string
    ): Promise<{ error: string | null; session?: CombatSessionState }> => {
      const d = depsRef.current;
      setActionError(null);

      if (!d.vitalitySummary.canFight) {
        const msg =
          d.vitalitySummary.blockReason ??
          "Vitalidad insuficiente para iniciar un combate.";
        setActionError(msg);
        return { error: msg };
      }

      const mission = d.missions.find(
        (m) => m.id === missionId && !m.completed_at && !m.failed_at
      );
      if (!mission) {
        const msg = "Misión del gremio no encontrada o ya expirada.";
        setActionError(msg);
        return { error: msg };
      }

      const accepted = (await d.onAcceptMission(mission.id)) ?? mission;
      await d.onSetActiveEncounterId(accepted.id);

      const staged = buildInitialSessionState(
        accepted,
        d.vitalitySummary,
        new Date().toISOString()
      );
      sessionRef.current = staged;
      setSession(staged);
      return { error: null, session: staged };
    },
    []
  );

  const selectTactic = useCallback((tacticId: CombatTacticId) => {
    const active =
      sessionRef.current ??
      (() => {
        const staged = getStagedMissionFallback();
        return staged
          ? buildInitialSessionState(
              staged,
              depsRef.current.vitalitySummary,
              new Date().toISOString()
            )
          : null;
      })();
    if (!active || active.status === "resolved") return;
    const next: CombatSessionState = { ...active, selectedTactic: tacticId };
    sessionRef.current = next;
    setSession(next);
  }, [getStagedMissionFallback]);

  const beginCombat = useCallback(() => {
    const active =
      sessionRef.current ??
      (() => {
        const staged = getStagedMissionFallback();
        return staged
          ? buildInitialSessionState(
              staged,
              depsRef.current.vitalitySummary,
              new Date().toISOString()
            )
          : null;
      })();
    if (!active || active.status === "resolved") return;
    const next: CombatSessionState = {
      ...active,
      status: "active",
      startedAt: new Date().toISOString(),
    };
    sessionRef.current = next;
    setSession(next);
  }, [getStagedMissionFallback]);

  const submitRoundResult = useCallback(
    async (
      roundResult: RoundPerformanceInput
    ): Promise<CombatSessionState | null> => {
      let active = sessionRef.current;
      if (!active) {
        const staged = getStagedMissionFallback();
        if (!staged) return null;
        active = {
          ...buildInitialSessionState(
            staged,
            depsRef.current.vitalitySummary,
            new Date().toISOString()
          ),
          status: "active",
        };
      }

      if (active.status === "resolved" || active.status === "paused") {
        return active;
      }

      const roundPlan = active.rounds[active.currentRoundIndex];
      const targetUnit = getActiveMonsterUnit(
        active.units,
        active.activeUnitIndex
      );
      if (!roundPlan || !targetUnit) {
        return finalizeEncounter(active, "victory");
      }

      const tacticToUse = roundResult.tacticId ?? active.selectedTactic;
      const puzzleEvaluation = evaluateBossPuzzle(
        active.puzzle,
        active.tacticsUsed
      );

      const resolved = resolveCombatRound({
        roundPlan,
        performance: roundResult,
        tacticId: tacticToUse,
        targetUnit,
        vitalitySummary: depsRef.current.vitalitySummary,
        fatigueState: active.fatigueState,
        puzzleEvaluation,
      });

      const nextUnits = active.units.map((u) =>
        u.instanceId === targetUnit.instanceId
          ? { ...u, currentHp: resolved.updatedUnitHp }
          : u
      );
      const nextAliveIdx = nextUnits.findIndex((u) => u.currentHp > 0);
      const nextTacticsUsed = [...active.tacticsUsed, tacticToUse];
      const nextRepsTotal =
        active.repsTotal + resolved.resolution.repsCompleted;
      const nextDuration =
        active.totalDurationSeconds +
        Math.max(1, Math.round(roundResult.durationSeconds)) +
        Math.max(0, Math.round(roundResult.restSecondsTaken));

      const updatedSession: CombatSessionState = {
        ...active,
        status: "active",
        units: nextUnits,
        activeUnitIndex: nextAliveIdx >= 0 ? nextAliveIdx : active.units.length - 1,
        tacticsUsed: nextTacticsUsed,
        fatigueState: resolved.resolution.nextFatigueState,
        repsTotal: nextRepsTotal,
        totalDurationSeconds: nextDuration,
        lastRoundResolution: resolved.resolution,
      };

      // Verificar derrota del jugador
      if (resolved.resolution.nextFatigueState.isDefeated) {
        return finalizeEncounter(updatedSession, "defeat");
      }

      // Verificar victoria total (todos los monstruos derrotados o rondas completadas con enemigo en pie?)
      const allMonstersDefeated = nextUnits.every((u) => u.currentHp <= 0);
      if (allMonstersDefeated) {
        return finalizeEncounter(updatedSession, "victory");
      }

      const nextRoundIndex = active.currentRoundIndex + 1;
      if (nextRoundIndex >= active.rounds.length) {
        // Si acabó el bloque final de rondas: victoria si al menos cayó el jefe o <25% HP restante; sino derrota por desgaste
        const totalMax = nextUnits.reduce((s, u) => s + u.maxHp, 0);
        const totalLeft = nextUnits.reduce((s, u) => s + u.currentHp, 0);
        const result: CombatResultType =
          totalLeft <= totalMax * 0.25 ? "victory" : "defeat";
        return finalizeEncounter(updatedSession, result);
      }

      const progressedSession: CombatSessionState = {
        ...updatedSession,
        currentRoundIndex: nextRoundIndex,
        awaitingBlockPause: roundPlan.isBlockEnd,
        pauseNarrative: roundPlan.pauseNarrativeAfter,
      };
      sessionRef.current = progressedSession;
      setSession(progressedSession);
      return progressedSession;
    },
    [finalizeEncounter, getStagedMissionFallback]
  );

  const continueAfterBlockPause = useCallback(() => {
    const active = sessionRef.current;
    if (!active || !active.awaitingBlockPause) return;
    const next: CombatSessionState = {
      ...active,
      awaitingBlockPause: false,
      pauseNarrative: null,
    };
    sessionRef.current = next;
    setSession(next);
  }, []);

  const pauseEncounter = useCallback(() => {
    const active = sessionRef.current;
    if (!active || active.status !== "active") return;
    const next: CombatSessionState = { ...active, status: "paused" };
    sessionRef.current = next;
    setSession(next);
  }, []);

  const resumeEncounter = useCallback(() => {
    const active = sessionRef.current;
    if (!active || active.status !== "paused") return;
    const next: CombatSessionState = { ...active, status: "active" };
    sessionRef.current = next;
    setSession(next);
  }, []);

  const abandonEncounter = useCallback(async () => {
    const active =
      sessionRef.current ??
      (() => {
        const staged = getStagedMissionFallback();
        return staged
          ? buildInitialSessionState(
              staged,
              depsRef.current.vitalitySummary,
              new Date().toISOString()
            )
          : null;
      })();
    if (!active || active.status === "resolved") {
      await depsRef.current.onSetActiveEncounterId(null);
      return null;
    }
    return finalizeEncounter(active, "abandon");
  }, [finalizeEncounter, getStagedMissionFallback]);

  const resetSession = useCallback(() => {
    sessionRef.current = null;
    setSession(null);
    setActionError(null);
  }, []);

  // Si hubo recarga con active_encounter_id persistido, derivamos el modelo staging sin efectos síncronos
  const stagedFallbackMission =
    !session && deps.activeEncounterId
      ? deps.missions.find(
          (m) =>
            m.id === deps.activeEncounterId && !m.completed_at && !m.failed_at
        ) ?? null
      : null;

  const effectiveSession: CombatSessionState | null =
    session ??
    (stagedFallbackMission
      ? buildInitialSessionState(
          stagedFallbackMission,
          deps.vitalitySummary,
          stagedFallbackMission.accepted_at ?? stagedFallbackMission.created_at
        )
      : null);

  const preparedSummary: CombatViewModel | null = buildCombatViewModel(
    effectiveSession,
    deps.vitalitySummary
  );

  return {
    status: effectiveSession?.status ?? "idle",
    session: effectiveSession,
    preparedSummary,
    combatLogs,
    actionError,
    estimatedVitalityCost: effectiveSession
      ? computeCombatVitalitySpent(effectiveSession.mission.rank, "victory")
      : 0,
    startEncounter,
    selectTactic,
    beginCombat,
    submitRoundResult,
    continueAfterBlockPause,
    pauseEncounter,
    resumeEncounter,
    abandonEncounter,
    resetSession,
  };
}
