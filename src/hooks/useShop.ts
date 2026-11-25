import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient";
import { SHOP_TIERS, type ShopTierSpec } from "../utils/questBalance";

export interface ShopReward {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  tier: ShopTierSpec["tier"];
  cost: number;
  times_redeemed: number;
  created_at?: string;
}

export interface NewShopReward {
  title: string;
  description?: string;
  tier: ShopTierSpec["tier"];
}

const LOCAL_SHOP_KEY = "liferpg_shop_fallback_v1";

function readLocalShop(userId: string): ShopReward[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_SHOP_KEY}_${userId}`);
    if (raw) return JSON.parse(raw) as ShopReward[];
  } catch {
    // Ignore storage read error
  }
  return [];
}

function writeLocalShop(userId: string, rewards: ShopReward[]) {
  try {
    localStorage.setItem(
      `${LOCAL_SHOP_KEY}_${userId}`,
      JSON.stringify(rewards)
    );
  } catch {
    // Ignore storage write error
  }
}

export function useShop(userId: string) {
  const [rewards, setRewards] = useState<ShopReward[]>([]);
  const [loading, setLoading] = useState(true);
  const useFallbackStorage = useRef(false);

  useEffect(() => {
    let active = true;

    async function fetchShop() {
      const { data, error } = await supabase
        .from("shop_rewards")
        .select("*")
        .eq("user_id", userId)
        .order("cost", { ascending: true });

      if (!active) return;

      if (error) {
        useFallbackStorage.current = true;
        setRewards(readLocalShop(userId));
        setLoading(false);
        return;
      }

      const rows = (data ?? []) as ShopReward[];
      useFallbackStorage.current = false;
      setRewards(rows);
      writeLocalShop(userId, rows);
      setLoading(false);
    }

    fetchShop();
    return () => {
      active = false;
    };
  }, [userId]);

  const addReward = useCallback(
    async (input: NewShopReward): Promise<{ error: string | null }> => {
      const tierSpec =
        SHOP_TIERS.find((t) => t.tier === input.tier) ?? SHOP_TIERS[0];
      const now = new Date().toISOString();
      const newRow: ShopReward = {
        id: crypto.randomUUID(),
        user_id: userId,
        title: input.title,
        description: input.description || null,
        tier: tierSpec.tier,
        cost: tierSpec.cost,
        times_redeemed: 0,
        created_at: now,
      };

      if (!useFallbackStorage.current) {
        const { data, error } = await supabase
          .from("shop_rewards")
          .insert({
            user_id: userId,
            title: newRow.title,
            description: newRow.description,
            tier: newRow.tier,
            cost: newRow.cost,
            times_redeemed: 0,
          })
          .select()
          .single();

        if (!error && data) {
          const inserted = data as ShopReward;
          setRewards((prev) => {
            const next = [...prev, inserted].sort((a, b) => a.cost - b.cost);
            writeLocalShop(userId, next);
            return next;
          });
          return { error: null };
        }
        useFallbackStorage.current = true;
      }

      setRewards((prev) => {
        const next = [...prev, newRow].sort((a, b) => a.cost - b.cost);
        writeLocalShop(userId, next);
        return next;
      });
      return { error: null };
    },
    [userId]
  );

  const markRedeemed = useCallback(
    async (id: string) => {
      const target = rewards.find((r) => r.id === id);
      if (!target) return;
      const nextCount = target.times_redeemed + 1;

      setRewards((prev) => {
        const next = prev.map((r) =>
          r.id === id ? { ...r, times_redeemed: nextCount } : r
        );
        writeLocalShop(userId, next);
        return next;
      });

      if (!useFallbackStorage.current) {
        await supabase
          .from("shop_rewards")
          .update({ times_redeemed: nextCount })
          .eq("id", id);
      }
    },
    [rewards, userId]
  );

  const deleteReward = useCallback(
    async (id: string) => {
      setRewards((prev) => {
        const next = prev.filter((r) => r.id !== id);
        writeLocalShop(userId, next);
        return next;
      });

      if (!useFallbackStorage.current) {
        await supabase.from("shop_rewards").delete().eq("id", id);
      }
    },
    [userId]
  );

  return {
    rewards,
    loading,
    addReward,
    markRedeemed,
    deleteReward,
  };
}
