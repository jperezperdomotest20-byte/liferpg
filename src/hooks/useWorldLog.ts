import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient";
import {
  WORLD_LOG_MAX_ENTRIES,
  type NewWorldLogInput,
  type WorldLogEntry,
  type WorldLogEventType,
} from "../utils/worldLog";

const LOCAL_WORLD_LOG_KEY = "liferpg_world_log_fallback_v1";

const VALID_EVENT_TYPES = new Set<WorldLogEventType>([
  "mission",
  "training",
  "finance",
  "travel",
  "location",
  "system",
  "guild_mission_accepted",
  "guild_mission_completed",
  "guild_mission_failed",
  "guild_mission_expired",
  "combat_victory",
  "combat_defeat",
  "combat_abandon",
  "material_dropped",
  "vitality_spent",
]);

function normalizeWorldLogEntry(
  raw: Partial<WorldLogEntry> & { id: string; user_id: string }
): WorldLogEntry {
  const eventType: WorldLogEventType =
    raw.event_type && VALID_EVENT_TYPES.has(raw.event_type)
      ? raw.event_type
      : "system";
  return {
    id: raw.id,
    user_id: raw.user_id,
    event_type: eventType,
    title: raw.title ?? "",
    narrative: raw.narrative ?? "",
    location_id: raw.location_id ?? null,
    location_name: raw.location_name ?? null,
    metadata:
      raw.metadata && typeof raw.metadata === "object" ? raw.metadata : {},
    created_at: raw.created_at ?? new Date().toISOString(),
  };
}

function readLocalWorldLog(userId: string): WorldLogEntry[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_WORLD_LOG_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Array<
        Partial<WorldLogEntry> & { id: string; user_id: string }
      >;
      return parsed
        .map(normalizeWorldLogEntry)
        .slice(0, WORLD_LOG_MAX_ENTRIES);
    }
  } catch {
    // ignore read error
  }
  return [];
}

function writeLocalWorldLog(userId: string, entries: WorldLogEntry[]) {
  try {
    localStorage.setItem(
      `${LOCAL_WORLD_LOG_KEY}_${userId}`,
      JSON.stringify(entries.slice(0, WORLD_LOG_MAX_ENTRIES))
    );
  } catch {
    // ignore write error
  }
}

export function useWorldLog(userId: string) {
  const [entries, setEntries] = useState<WorldLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const useFallbackStorage = useRef(false);
  const entriesRef = useRef<WorldLogEntry[]>([]);

  useEffect(() => {
    let active = true;

    async function fetchWorldLog() {
      const { data, error } = await supabase
        .from("world_log")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(WORLD_LOG_MAX_ENTRIES);

      if (!active) return;

      if (error) {
        useFallbackStorage.current = true;
        const local = readLocalWorldLog(userId);
        entriesRef.current = local;
        setEntries(local);
        setLoading(false);
        return;
      }

      const rows = ((data ?? []) as Array<
        Partial<WorldLogEntry> & { id: string; user_id: string }
      >)
        .map(normalizeWorldLogEntry)
        .slice(0, WORLD_LOG_MAX_ENTRIES);

      useFallbackStorage.current = false;
      entriesRef.current = rows;
      setEntries(rows);
      writeLocalWorldLog(userId, rows);
      setLoading(false);
    }

    void fetchWorldLog();
    return () => {
      active = false;
    };
  }, [userId]);

  const appendLog = useCallback(
    async (input: NewWorldLogInput): Promise<WorldLogEntry> => {
      const now = new Date().toISOString();
      const optimistic: WorldLogEntry = {
        id: crypto.randomUUID(),
        user_id: userId,
        event_type: input.event_type,
        title: input.title,
        narrative: input.narrative,
        location_id: input.location_id ?? null,
        location_name: input.location_name ?? null,
        metadata: input.metadata ?? {},
        created_at: now,
      };

      const nextList = [optimistic, ...entriesRef.current].slice(
        0,
        WORLD_LOG_MAX_ENTRIES
      );
      entriesRef.current = nextList;
      setEntries(nextList);
      writeLocalWorldLog(userId, nextList);

      if (!useFallbackStorage.current) {
        const { data, error } = await supabase
          .from("world_log")
          .insert({
            id: optimistic.id,
            user_id: userId,
            event_type: optimistic.event_type,
            title: optimistic.title,
            narrative: optimistic.narrative,
            location_id: optimistic.location_id,
            location_name: optimistic.location_name,
            metadata: optimistic.metadata,
            created_at: optimistic.created_at,
          })
          .select()
          .single();

        if (error) {
          useFallbackStorage.current = true;
        } else if (data) {
          const confirmed = normalizeWorldLogEntry(
            data as Partial<WorldLogEntry> & { id: string; user_id: string }
          );
          const replaced = entriesRef.current.map((e) =>
            e.id === optimistic.id ? confirmed : e
          );
          entriesRef.current = replaced;
          setEntries(replaced);
          writeLocalWorldLog(userId, replaced);
          return confirmed;
        }
      }

      return optimistic;
    },
    [userId]
  );

  return {
    entries,
    loading,
    appendLog,
  };
}
