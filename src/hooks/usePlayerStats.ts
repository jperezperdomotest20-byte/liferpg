import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient";

export interface PlayerStats {
  id: string;
  user_id: string;
  level: number;
  xp: number;
  total_xp: number;
  streak_days: number;
  last_active_date: string | null;
  adventurer_gold: number;
  created_at?: string;
  updated_at?: string;
}

export interface XpEvent {
  id: string;
  xpAmount: number;
  goldAmount: number;
  reason: string;
}

export interface LevelUpInfo {
  newLevel: number;
  title: string;
  bonusGold: number;
}

const LOCAL_STATS_KEY = "liferpg_player_stats_fallback_v1";

export function getXpForNextLevel(level: number): number {
  return Math.max(100, level * 100);
}

export function getRankTitle(level: number): string {
  if (level >= 10) return "LEYENDA DEL REINO";
  if (level >= 6) return "MAESTRO CONTABLE";
  if (level >= 3) return "CABALLERO DEL TESORO";
  return "APRENDIZ DE GREMIO";
}

function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateString(d);
}

function computeEffectiveStreak(
  storedStreak: number,
  lastActiveDate: string | null
): number {
  if (!lastActiveDate) return 0;
  const today = getLocalDateString();
  const yesterday = getYesterdayDateString();
  if (lastActiveDate === today || lastActiveDate === yesterday) {
    return storedStreak;
  }
  return 0;
}

function readLocalFallback(userId: string): PlayerStats {
  try {
    const raw = localStorage.getItem(`${LOCAL_STATS_KEY}_${userId}`);
    if (raw) {
      return JSON.parse(raw) as PlayerStats;
    }
  } catch {
    // Ignore storage read error
  }
  return {
    id: crypto.randomUUID(),
    user_id: userId,
    level: 1,
    xp: 0,
    total_xp: 0,
    streak_days: 0,
    last_active_date: null,
    adventurer_gold: 0,
  };
}

function writeLocalFallback(stats: PlayerStats) {
  try {
    localStorage.setItem(
      `${LOCAL_STATS_KEY}_${stats.user_id}`,
      JSON.stringify(stats)
    );
  } catch {
    // Ignore storage write error
  }
}

export function usePlayerStats(userId: string) {
  const [stats, setStats] = useState<PlayerStats>(() =>
    readLocalFallback(userId)
  );
  const [loading, setLoading] = useState(true);
  const [xpEvents, setXpEvents] = useState<XpEvent[]>([]);
  const [levelUp, setLevelUp] = useState<LevelUpInfo | null>(null);
  const useFallbackStorage = useRef(false);
  const statsRef = useRef(stats);

  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);

  useEffect(() => {
    let active = true;

    async function fetchStats() {
      const { data, error } = await supabase
        .from("player_stats")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: true });

      if (!active) return;

      if (error) {
        useFallbackStorage.current = true;
        setStats(readLocalFallback(userId));
        setLoading(false);
        return;
      }

      if (data && data.length > 0) {
        useFallbackStorage.current = false;
        const row = data[0] as PlayerStats;
        setStats(row);
        writeLocalFallback(row);
        setLoading(false);
        return;
      }

      // Create initial record if none exists for this user
      const initialPayload = {
        user_id: userId,
        level: 1,
        xp: 0,
        total_xp: 0,
        streak_days: 0,
        last_active_date: null,
        adventurer_gold: 0,
      };

      const { data: created, error: createError } = await supabase
        .from("player_stats")
        .insert(initialPayload)
        .select()
        .single();

      if (!active) return;

      if (createError || !created) {
        useFallbackStorage.current = true;
        setStats(readLocalFallback(userId));
      } else {
        const row = created as PlayerStats;
        setStats(row);
        writeLocalFallback(row);
      }
      setLoading(false);
    }

    fetchStats();
    return () => {
      active = false;
    };
  }, [userId]);

  const dismissLevelUp = useCallback(() => {
    setLevelUp(null);
  }, []);

  const awardXp = useCallback(
    async (xpAmount: number, reason: string, goldAmount = 0) => {
      if (xpAmount <= 0 && goldAmount <= 0) return;

      const current = statsRef.current;
      const today = getLocalDateString();
      const yesterday = getYesterdayDateString();

      let nextStreak = current.streak_days;
      if (current.last_active_date === today) {
        nextStreak = Math.max(1, current.streak_days);
      } else if (current.last_active_date === yesterday) {
        nextStreak = current.streak_days + 1;
      } else {
        nextStreak = 1;
      }

      let nextLevel = current.level;
      let nextXp = current.xp + xpAmount;
      let nextTotalXp = current.total_xp + xpAmount;
      let levelBonusGold = 0;

      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel += 1;
        levelBonusGold += nextLevel * 25;
      }

      const nextGold = current.adventurer_gold + goldAmount + levelBonusGold;

      const updated: PlayerStats = {
        ...current,
        level: nextLevel,
        xp: nextXp,
        total_xp: nextTotalXp,
        streak_days: nextStreak,
        last_active_date: today,
        adventurer_gold: nextGold,
      };

      // Optimistic update
      statsRef.current = updated;
      setStats(updated);
      writeLocalFallback(updated);

      const eventId = crypto.randomUUID();
      setXpEvents((prev) => [
        ...prev,
        { id: eventId, xpAmount, goldAmount: goldAmount + levelBonusGold, reason },
      ]);

      setTimeout(() => {
        setXpEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      }, 3200);

      if (nextLevel > current.level) {
        setLevelUp({
          newLevel: nextLevel,
          title: getRankTitle(nextLevel),
          bonusGold: levelBonusGold,
        });
      }

      if (!useFallbackStorage.current) {
        const { error } = await supabase
          .from("player_stats")
          .update({
            level: updated.level,
            xp: updated.xp,
            total_xp: updated.total_xp,
            streak_days: updated.streak_days,
            last_active_date: updated.last_active_date,
            adventurer_gold: updated.adventurer_gold,
          })
          .eq("id", current.id);

        if (error) {
          useFallbackStorage.current = true;
        }
      }
    },
    []
  );

  const spendGold = useCallback(
    async (amount: number): Promise<{ error: string | null }> => {
      if (amount <= 0) return { error: null };
      const current = statsRef.current;
      if (current.adventurer_gold < amount) {
        return { error: `Te faltan ${amount - current.adventurer_gold} G para canjear esta recompensa.` };
      }

      const nextGold = current.adventurer_gold - amount;
      const updated: PlayerStats = {
        ...current,
        adventurer_gold: nextGold,
      };

      statsRef.current = updated;
      setStats(updated);
      writeLocalFallback(updated);

      if (!useFallbackStorage.current) {
        const { error } = await supabase
          .from("player_stats")
          .update({ adventurer_gold: nextGold })
          .eq("id", current.id);

        if (error) {
          useFallbackStorage.current = true;
        }
      }

      return { error: null };
    },
    []
  );

  const effectiveStreak = computeEffectiveStreak(
    stats.streak_days,
    stats.last_active_date
  );
  const xpNext = getXpForNextLevel(stats.level);
  const rankTitle = getRankTitle(stats.level);

  return {
    stats: {
      ...stats,
      streak_days: effectiveStreak,
    },
    xpNext,
    rankTitle,
    loading,
    xpEvents,
    levelUp,
    dismissLevelUp,
    awardXp,
    spendGold,
  };
}
