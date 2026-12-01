import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient";

export type ItemCategory = "equipamiento" | "consumible" | "herramienta" | "hogar";
export type StorageLocation = "mochila" | "almacen";

export interface InventoryItem {
  id: string;
  user_id: string;
  name: string;
  location: string;
  category: ItemCategory;
  storage_location: StorageLocation;
  durability: number;
  replacement_cost: number | null;
  uses_count: number;
  icon_path: string | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface NewInventoryItem {
  name: string;
  location: string;
  category: ItemCategory;
  storage_location?: StorageLocation;
  durability: number;
  replacement_cost?: number | null;
  icon_path?: string | null;
  notes?: string;
}

const LOCAL_INVENTORY_KEY = "liferpg_inventory_fallback_v1";

function normalizeStorageLocation(raw: unknown): StorageLocation {
  return raw === "almacen" ? "almacen" : "mochila";
}

function normalizeInventoryItem(raw: InventoryItem): InventoryItem {
  return {
    ...raw,
    storage_location: normalizeStorageLocation(raw.storage_location),
  };
}

function readLocalInventory(userId: string): InventoryItem[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_INVENTORY_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as InventoryItem[];
      return parsed.map(normalizeInventoryItem);
    }
  } catch {
    // Ignore storage read error
  }
  return [];
}

function writeLocalInventory(userId: string, items: InventoryItem[]) {
  try {
    localStorage.setItem(
      `${LOCAL_INVENTORY_KEY}_${userId}`,
      JSON.stringify(items)
    );
  } catch {
    // Ignore storage write error
  }
}

export function useInventory(userId: string) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const useFallbackStorage = useRef(false);

  useEffect(() => {
    let active = true;

    async function fetchInventory() {
      const { data, error: fetchError } = await supabase
        .from("inventory_items")
        .select("*")
        .eq("user_id", userId)
        .order("durability", { ascending: true });

      if (!active) return;

      if (fetchError) {
        useFallbackStorage.current = true;
        setItems(readLocalInventory(userId));
        setLoading(false);
        return;
      }

      const rows = ((data ?? []) as InventoryItem[]).map(normalizeInventoryItem);
      useFallbackStorage.current = false;
      setItems(rows);
      writeLocalInventory(userId, rows);
      setLoading(false);
    }

    fetchInventory();
    return () => {
      active = false;
    };
  }, [userId]);

  const addItem = useCallback(
    async (input: NewInventoryItem): Promise<{ error: string | null }> => {
      setError(null);
      const now = new Date().toISOString();
      const storageLocation = normalizeStorageLocation(input.storage_location);
      const newRow: InventoryItem = {
        id: crypto.randomUUID(),
        user_id: userId,
        name: input.name,
        location: input.location,
        category: input.category,
        storage_location: storageLocation,
        durability: Math.min(100, Math.max(0, Math.round(input.durability))),
        replacement_cost: input.replacement_cost ?? null,
        uses_count: 0,
        icon_path: input.icon_path || null,
        notes: input.notes || null,
        created_at: now,
        updated_at: now,
      };

      if (!useFallbackStorage.current) {
        const { data, error: insertError } = await supabase
          .from("inventory_items")
          .insert({
            user_id: userId,
            name: newRow.name,
            location: newRow.location,
            category: newRow.category,
            storage_location: newRow.storage_location,
            durability: newRow.durability,
            replacement_cost: newRow.replacement_cost,
            uses_count: 0,
            icon_path: newRow.icon_path,
            notes: newRow.notes,
          })
          .select()
          .single();

        if (!insertError && data) {
          const inserted = normalizeInventoryItem(data as InventoryItem);
          setItems((prev) => {
            const next = [inserted, ...prev];
            writeLocalInventory(userId, next);
            return next;
          });
          return { error: null };
        }
        useFallbackStorage.current = true;
      }

      setItems((prev) => {
        const next = [newRow, ...prev];
        writeLocalInventory(userId, next);
        return next;
      });
      return { error: null };
    },
    [userId]
  );

  const updateItem = useCallback(
    async (
      id: string,
      input: NewInventoryItem
    ): Promise<{ error: string | null }> => {
      const target = items.find((i) => i.id === id);
      if (!target) return { error: "Ítem no encontrado" };

      const now = new Date().toISOString();
      const updated: InventoryItem = {
        ...target,
        name: input.name,
        location: input.location,
        category: input.category,
        storage_location: normalizeStorageLocation(
          input.storage_location ?? target.storage_location
        ),
        durability: Math.min(100, Math.max(0, Math.round(input.durability))),
        replacement_cost: input.replacement_cost ?? null,
        icon_path: input.icon_path || null,
        notes: input.notes || null,
        updated_at: now,
      };

      setItems((prev) => {
        const next = prev.map((i) => (i.id === id ? updated : i));
        writeLocalInventory(userId, next);
        return next;
      });

      if (!useFallbackStorage.current) {
        const { error: updateError } = await supabase
          .from("inventory_items")
          .update({
            name: updated.name,
            location: updated.location,
            category: updated.category,
            storage_location: updated.storage_location,
            durability: updated.durability,
            replacement_cost: updated.replacement_cost,
            icon_path: updated.icon_path,
            notes: updated.notes,
          })
          .eq("id", id);

        if (updateError) {
          useFallbackStorage.current = true;
        }
      }

      return { error: null };
    },
    [items, userId]
  );

  const recordItemUse = useCallback(
    async (
      id: string,
      wearAmount = 10
    ): Promise<{ error: string | null; item?: InventoryItem }> => {
      const target = items.find((i) => i.id === id);
      if (!target) return { error: "Ítem no encontrado" };

      const nextDurability = Math.max(0, target.durability - wearAmount);
      const nextUses = target.uses_count + 1;
      const now = new Date().toISOString();

      const updated: InventoryItem = {
        ...target,
        durability: nextDurability,
        uses_count: nextUses,
        updated_at: now,
      };

      setItems((prev) => {
        const next = prev.map((i) => (i.id === id ? updated : i));
        writeLocalInventory(userId, next);
        return next;
      });

      if (!useFallbackStorage.current) {
        const { error: updateError } = await supabase
          .from("inventory_items")
          .update({
            durability: nextDurability,
            uses_count: nextUses,
          })
          .eq("id", id);

        if (updateError) {
          useFallbackStorage.current = true;
        }
      }

      return { error: null, item: updated };
    },
    [items, userId]
  );

  const repairItem = useCallback(
    async (id: string): Promise<{ error: string | null; item?: InventoryItem }> => {
      const target = items.find((i) => i.id === id);
      if (!target) return { error: "Ítem no encontrado" };

      const now = new Date().toISOString();
      const updated: InventoryItem = {
        ...target,
        durability: 100,
        updated_at: now,
      };

      setItems((prev) => {
        const next = prev.map((i) => (i.id === id ? updated : i));
        writeLocalInventory(userId, next);
        return next;
      });

      if (!useFallbackStorage.current) {
        const { error: updateError } = await supabase
          .from("inventory_items")
          .update({ durability: 100 })
          .eq("id", id);

        if (updateError) {
          useFallbackStorage.current = true;
        }
      }

      return { error: null, item: updated };
    },
    [items, userId]
  );

  const deleteItem = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== id);
        writeLocalInventory(userId, next);
        return next;
      });

      if (!useFallbackStorage.current) {
        await supabase.from("inventory_items").delete().eq("id", id);
      }

      return { error: null };
    },
    [userId]
  );

  const criticalItems = items.filter((i) => i.durability <= 30);
  const averageDurability =
    items.length > 0
      ? Math.round(
          items.reduce((acc, i) => acc + i.durability, 0) / items.length
        )
      : 100;

  return {
    items,
    criticalItems,
    averageDurability,
    loading,
    error,
    addItem,
    updateItem,
    recordItemUse,
    repairItem,
    deleteItem,
  };
}
