import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient";
import type {
  InventoryMaterialRecord,
  MaterialDrop,
  MaterialKey,
  MaterialPityRecord,
} from "../utils/combat/types";

const LOCAL_MATERIALS_KEY = "liferpg_materials_fallback_v1";
const LOCAL_PITY_KEY = "liferpg_material_pity_fallback_v1";

function readLocalMaterials(userId: string): InventoryMaterialRecord[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_MATERIALS_KEY}_${userId}`);
    if (raw) return JSON.parse(raw) as InventoryMaterialRecord[];
  } catch {
    // ignore read error
  }
  return [];
}

function writeLocalMaterials(userId: string, rows: InventoryMaterialRecord[]) {
  try {
    localStorage.setItem(`${LOCAL_MATERIALS_KEY}_${userId}`, JSON.stringify(rows));
  } catch {
    // ignore write error
  }
}

function readLocalPity(userId: string): MaterialPityRecord[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_PITY_KEY}_${userId}`);
    if (raw) return JSON.parse(raw) as MaterialPityRecord[];
  } catch {
    // ignore read error
  }
  return [];
}

function writeLocalPity(userId: string, rows: MaterialPityRecord[]) {
  try {
    localStorage.setItem(`${LOCAL_PITY_KEY}_${userId}`, JSON.stringify(rows));
  } catch {
    // ignore write error
  }
}

export function useInventoryMaterials(userId: string) {
  const [materials, setMaterials] = useState<InventoryMaterialRecord[]>(() =>
    readLocalMaterials(userId)
  );
  const [pityRecords, setPityRecords] = useState<MaterialPityRecord[]>(() =>
    readLocalPity(userId)
  );
  const [loading, setLoading] = useState(true);
  const useFallbackStorage = useRef(false);
  const materialsRef = useRef<InventoryMaterialRecord[]>(materials);
  const pityRef = useRef<MaterialPityRecord[]>(pityRecords);

  useEffect(() => {
    let active = true;

    async function fetchMaterialsAndPity() {
      const [matRes, pityRes] = await Promise.all([
        supabase
          .from("inventory_materials")
          .select("*")
          .eq("user_id", userId)
          .order("material_key", { ascending: true }),
        supabase.from("material_pity").select("*").eq("user_id", userId),
      ]);

      if (!active) return;

      if (matRes.error || pityRes.error) {
        useFallbackStorage.current = true;
        const localMat = readLocalMaterials(userId);
        const localPity = readLocalPity(userId);
        materialsRef.current = localMat;
        pityRef.current = localPity;
        setMaterials(localMat);
        setPityRecords(localPity);
        setLoading(false);
        return;
      }

      const remoteMats = (matRes.data ?? []) as InventoryMaterialRecord[];
      const remotePity = (pityRes.data ?? []) as MaterialPityRecord[];
      useFallbackStorage.current = false;
      materialsRef.current = remoteMats;
      pityRef.current = remotePity;
      setMaterials(remoteMats);
      setPityRecords(remotePity);
      writeLocalMaterials(userId, remoteMats);
      writeLocalPity(userId, remotePity);
      setLoading(false);
    }

    void fetchMaterialsAndPity();
    return () => {
      active = false;
    };
  }, [userId]);

  const addDrop = useCallback(
    async (
      materialKey: MaterialKey,
      quantity: number
    ): Promise<InventoryMaterialRecord> => {
      const safeQty = Math.max(0, Math.round(quantity));
      const now = new Date().toISOString();
      const existing = materialsRef.current.find(
        (m) => m.material_key === materialKey
      );
      const updatedRow: InventoryMaterialRecord = {
        user_id: userId,
        material_key: materialKey,
        quantity: (existing?.quantity ?? 0) + safeQty,
        last_drop_at: now,
      };

      const nextList = existing
        ? materialsRef.current.map((m) =>
            m.material_key === materialKey ? updatedRow : m
          )
        : [...materialsRef.current, updatedRow];

      materialsRef.current = nextList;
      setMaterials(nextList);
      writeLocalMaterials(userId, nextList);

      if (!useFallbackStorage.current && safeQty > 0) {
        const { error } = await supabase.from("inventory_materials").upsert(
          {
            user_id: userId,
            material_key: updatedRow.material_key,
            quantity: updatedRow.quantity,
            last_drop_at: updatedRow.last_drop_at,
          },
          { onConflict: "user_id,material_key" }
        );
        if (error) {
          useFallbackStorage.current = true;
        }
      }

      return updatedRow;
    },
    [userId]
  );

  const addDropsBatch = useCallback(
    async (drops: readonly MaterialDrop[]) => {
      for (const drop of drops) {
        if (drop.quantity > 0) {
          await addDrop(drop.materialKey, drop.quantity);
        }
      }
    },
    [addDrop]
  );

  const getQuantity = useCallback(
    (materialKey: MaterialKey): number => {
      return (
        materialsRef.current.find((m) => m.material_key === materialKey)
          ?.quantity ?? 0
      );
    },
    []
  );

  const getMissesSinceRare = useCallback(
    (materialKey: MaterialKey): number => {
      return (
        pityRef.current.find((p) => p.material_key === materialKey)
          ?.misses_since_rare ?? 0
      );
    },
    []
  );

  const setMissesSinceRare = useCallback(
    async (materialKey: MaterialKey, missesSinceRare: number) => {
      const safe = Math.max(0, Math.round(missesSinceRare));
      const existing = pityRef.current.find(
        (p) => p.material_key === materialKey
      );
      const nextRow: MaterialPityRecord = {
        user_id: userId,
        material_key: materialKey,
        misses_since_rare: safe,
      };
      const nextList = existing
        ? pityRef.current.map((p) =>
            p.material_key === materialKey ? nextRow : p
          )
        : [...pityRef.current, nextRow];

      pityRef.current = nextList;
      setPityRecords(nextList);
      writeLocalPity(userId, nextList);

      if (!useFallbackStorage.current) {
        const { error } = await supabase.from("material_pity").upsert(
          {
            user_id: userId,
            material_key: materialKey,
            misses_since_rare: safe,
          },
          { onConflict: "user_id,material_key" }
        );
        if (error) {
          useFallbackStorage.current = true;
        }
      }
    },
    [userId]
  );

  return {
    materials,
    pityRecords,
    loading,
    addDrop,
    addDropsBatch,
    getQuantity,
    getMissesSinceRare,
    setMissesSinceRare,
  };
}
