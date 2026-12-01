import { useCallback, useEffect, useRef, useState } from "react";
import { useOptionalWorldLog } from "../context/worldLogStore";
import { supabase } from "../supabaseClient";
import { getLocalDateStr, type QuestRank } from "../utils/questBalance";
import type {
  CombatResultType,
  PlayerVitalityRecord,
  VitalityPenaltySummary,
} from "../utils/combat/types";
import {
  applyCombatOutcomeToVitality,
  applyDailyVitalityRecovery,
  createDefaultVitalityState,
  DEFAULT_DAILY_RECOVERY,
  DEFAULT_MAX_VITALITY,
  DEFAULT_MIN_VITALITY_TO_FIGHT,
  restoreVitalityAmount,
  spendVitalityAmount,
  summarizeVitalityForCombat,
} from "../utils/combat/vitalityModel";

const LOCAL_VITALITY_KEY = "liferpg_vitality_fallback_v1";

function normalizeVitalityRecord(
  userId: string,
  todayStr: string,
  raw?: Partial<PlayerVitalityRecord> | null
): PlayerVitalityRecord {
  if (!raw) return createDefaultVitalityState(userId, todayStr);
  const maxVitality = Math.max(1, Number(raw.max_vitality ?? DEFAULT_MAX_VITALITY));
  const currentVitality = Math.max(
    0,
    Math.min(maxVitality, Number(raw.current_vitality ?? maxVitality))
  );
  return {
    user_id: raw.user_id ?? userId,
    current_vitality: currentVitality,
    max_vitality: maxVitality,
    daily_recovery: Math.max(0, Number(raw.daily_recovery ?? DEFAULT_DAILY_RECOVERY)),
    min_vitality_to_fight: Math.max(
      1,
      Number(raw.min_vitality_to_fight ?? DEFAULT_MIN_VITALITY_TO_FIGHT)
    ),
    last_vitality_update: raw.last_vitality_update ?? todayStr,
    total_combats: Math.max(0, Number(raw.total_combats ?? 0)),
    total_victories: Math.max(0, Number(raw.total_victories ?? 0)),
    total_defeats: Math.max(0, Number(raw.total_defeats ?? 0)),
    updated_at: raw.updated_at,
  };
}

function readLocalVitality(userId: string): PlayerVitalityRecord {
  const todayStr = getLocalDateStr();
  try {
    const raw = localStorage.getItem(`${LOCAL_VITALITY_KEY}_${userId}`);
    if (raw) {
      const parsed = normalizeVitalityRecord(
        userId,
        todayStr,
        JSON.parse(raw) as Partial<PlayerVitalityRecord>
      );
      return applyDailyVitalityRecovery(parsed, todayStr).nextState;
    }
  } catch {
    // ignore storage read error
  }
  return createDefaultVitalityState(userId, todayStr);
}

function writeLocalVitality(userId: string, state: PlayerVitalityRecord) {
  try {
    localStorage.setItem(`${LOCAL_VITALITY_KEY}_${userId}`, JSON.stringify(state));
  } catch {
    // ignore storage write error
  }
}

export function usePlayerVitality(userId: string) {
  const { logWorldEvent } = useOptionalWorldLog();
  const [vitality, setVitality] = useState<PlayerVitalityRecord>(() =>
    readLocalVitality(userId)
  );
  const [loading, setLoading] = useState(true);
  const useFallbackStorage = useRef(false);
  const vitalityRef = useRef<PlayerVitalityRecord>(vitality);

  const persistVitality = useCallback(
    async (next: PlayerVitalityRecord) => {
      vitalityRef.current = next;
      setVitality(next);
      writeLocalVitality(userId, next);

      if (!useFallbackStorage.current) {
        const { error } = await supabase.from("player_vitality").upsert(
          {
            user_id: userId,
            current_vitality: next.current_vitality,
            max_vitality: next.max_vitality,
            daily_recovery: next.daily_recovery,
            min_vitality_to_fight: next.min_vitality_to_fight,
            last_vitality_update: next.last_vitality_update,
            total_combats: next.total_combats,
            total_victories: next.total_victories,
            total_defeats: next.total_defeats,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
        if (error) {
          useFallbackStorage.current = true;
        }
      }
    },
    [userId]
  );

  useEffect(() => {
    let active = true;

    async function loadVitality() {
      const todayStr = getLocalDateStr();
      const { data, error } = await supabase
        .from("player_vitality")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (!active) return;

      if (error) {
        useFallbackStorage.current = true;
        const local = readLocalVitality(userId);
        vitalityRef.current = local;
        setVitality(local);
        setLoading(false);
        return;
      }

      const normalized = normalizeVitalityRecord(
        userId,
        todayStr,
        (data as Partial<PlayerVitalityRecord> | null) ?? null
      );
      const { nextState, recoveredAmount } = applyDailyVitalityRecovery(
        normalized,
        todayStr
      );

      useFallbackStorage.current = false;
      vitalityRef.current = nextState;
      setVitality(nextState);
      writeLocalVitality(userId, nextState);
      setLoading(false);

      if (!data || recoveredAmount > 0 || nextState.last_vitality_update !== normalized.last_vitality_update) {
        await persistVitality(nextState);
      }
    }

    void loadVitality();
    return () => {
      active = false;
    };
  }, [persistVitality, userId]);

  const spendVitality = useCallback(
    async (amount: number, reason?: string): Promise<PlayerVitalityRecord> => {
      const safe = Math.max(0, Math.round(amount));
      const next = spendVitalityAmount(vitalityRef.current, safe);
      await persistVitality(next);
      if (safe > 0 && reason) {
        void logWorldEvent({
          event_type: "vitality_spent",
          title: `Vitalidad consumida (-${safe})`,
          narrative: reason,
          metadata: { amount: safe, remaining: next.current_vitality },
        });
      }
      return next;
    },
    [logWorldEvent, persistVitality]
  );

  const restoreVitality = useCallback(
    async (amount: number): Promise<PlayerVitalityRecord> => {
      const next = restoreVitalityAmount(vitalityRef.current, amount);
      await persistVitality(next);
      return next;
    },
    [persistVitality]
  );

  const recordCombatOutcome = useCallback(
    async (
      rank: QuestRank,
      result: CombatResultType
    ): Promise<{ nextState: PlayerVitalityRecord; vitalitySpent: number }> => {
      const todayStr = getLocalDateStr();
      const outcome = applyCombatOutcomeToVitality(
        vitalityRef.current,
        rank,
        result,
        todayStr
      );
      await persistVitality(outcome.nextState);
      if (outcome.vitalitySpent > 0 && result === "defeat") {
        void logWorldEvent({
          event_type: "vitality_spent",
          title: `Desgaste por derrota (-${outcome.vitalitySpent} vitalidad)`,
          narrative: `La caída en combate dejó tu vitalidad en ${outcome.nextState.current_vitality}/${outcome.nextState.max_vitality}.`,
          metadata: {
            vitalitySpent: outcome.vitalitySpent,
            remaining: outcome.nextState.current_vitality,
            result,
          },
        });
      }
      return outcome;
    },
    [logWorldEvent, persistVitality]
  );

  const summary: VitalityPenaltySummary = summarizeVitalityForCombat(vitality);

  return {
    vitality,
    summary,
    currentVitality: summary.currentVitality,
    maxVitality: summary.maxVitality,
    canFight: summary.canFight,
    loading,
    spendVitality,
    restoreVitality,
    recordCombatOutcome,
  };
}
