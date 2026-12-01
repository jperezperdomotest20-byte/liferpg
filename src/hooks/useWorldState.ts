import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient";
import { clampGridCoord } from "../utils/mapGeometry";
import type { MapLocation, PlayerWorldState } from "../utils/mapSelectors";

const LOCAL_WORLD_STATE_KEY = "liferpg_world_state_fallback_v1";

function createDefaultWorldState(userId: string): PlayerWorldState {
  return {
    user_id: userId,
    current_location_id: null,
    avatar_grid_x: 0,
    avatar_grid_y: 0,
    active_encounter_id: null,
    last_travel_at: null,
    onboarding_completed: false,
  };
}

function normalizeWorldState(
  userId: string,
  raw?: Partial<PlayerWorldState> | null
): PlayerWorldState {
  if (!raw) return createDefaultWorldState(userId);
  return {
    user_id: raw.user_id ?? userId,
    current_location_id: raw.current_location_id ?? null,
    avatar_grid_x: clampGridCoord(Number(raw.avatar_grid_x ?? 0)),
    avatar_grid_y: clampGridCoord(Number(raw.avatar_grid_y ?? 0)),
    active_encounter_id: raw.active_encounter_id ?? null,
    last_travel_at: raw.last_travel_at ?? null,
    onboarding_completed: Boolean(raw.onboarding_completed),
    updated_at: raw.updated_at,
  };
}

function readLocalWorldState(userId: string): PlayerWorldState {
  try {
    const raw = localStorage.getItem(`${LOCAL_WORLD_STATE_KEY}_${userId}`);
    if (raw) {
      return normalizeWorldState(
        userId,
        JSON.parse(raw) as Partial<PlayerWorldState>
      );
    }
  } catch {
    // ignore read error
  }
  return createDefaultWorldState(userId);
}

function writeLocalWorldState(userId: string, state: PlayerWorldState) {
  try {
    localStorage.setItem(
      `${LOCAL_WORLD_STATE_KEY}_${userId}`,
      JSON.stringify(state)
    );
  } catch {
    // ignore write error
  }
}

export function useWorldState(userId: string) {
  const [worldState, setWorldState] = useState<PlayerWorldState>(() =>
    readLocalWorldState(userId)
  );
  const [loading, setLoading] = useState(true);
  const useFallbackStorage = useRef(false);
  const stateRef = useRef<PlayerWorldState>(worldState);

  useEffect(() => {
    let active = true;

    async function fetchWorldState() {
      const { data, error } = await supabase
        .from("player_world_state")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (!active) return;

      if (error) {
        useFallbackStorage.current = true;
        const local = readLocalWorldState(userId);
        stateRef.current = local;
        setWorldState(local);
        setLoading(false);
        return;
      }

      const next = normalizeWorldState(
        userId,
        (data as Partial<PlayerWorldState> | null) ?? null
      );
      useFallbackStorage.current = false;
      stateRef.current = next;
      setWorldState(next);
      writeLocalWorldState(userId, next);
      setLoading(false);
    }

    void fetchWorldState();
    return () => {
      active = false;
    };
  }, [userId]);

  const persistWorldState = useCallback(
    async (next: PlayerWorldState) => {
      stateRef.current = next;
      setWorldState(next);
      writeLocalWorldState(userId, next);

      if (!useFallbackStorage.current) {
        const { error } = await supabase
          .from("player_world_state")
          .upsert(
            {
              user_id: userId,
              current_location_id: next.current_location_id,
              avatar_grid_x: next.avatar_grid_x,
              avatar_grid_y: next.avatar_grid_y,
              active_encounter_id: next.active_encounter_id,
              last_travel_at: next.last_travel_at,
              onboarding_completed: next.onboarding_completed,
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

  const setCurrentLocation = useCallback(
    async (location: MapLocation | null, markOnboarding = false) => {
      const now = new Date().toISOString();
      const next: PlayerWorldState = {
        ...stateRef.current,
        current_location_id: location ? location.id : null,
        avatar_grid_x: location ? location.grid_x : stateRef.current.avatar_grid_x,
        avatar_grid_y: location ? location.grid_y : stateRef.current.avatar_grid_y,
        last_travel_at: location ? now : stateRef.current.last_travel_at,
        onboarding_completed: markOnboarding
          ? true
          : stateRef.current.onboarding_completed,
        updated_at: now,
      };
      await persistWorldState(next);
    },
    [persistWorldState]
  );

  const markOnboardingCompleted = useCallback(async () => {
    if (stateRef.current.onboarding_completed) return;
    const next: PlayerWorldState = {
      ...stateRef.current,
      onboarding_completed: true,
      updated_at: new Date().toISOString(),
    };
    await persistWorldState(next);
  }, [persistWorldState]);

  const clearDeletedLocation = useCallback(
    async (deletedLocationId: string, fallbackLocation: MapLocation | null) => {
      if (stateRef.current.current_location_id !== deletedLocationId) return;
      const next: PlayerWorldState = {
        ...stateRef.current,
        current_location_id: fallbackLocation?.id ?? null,
        avatar_grid_x: fallbackLocation?.grid_x ?? 0,
        avatar_grid_y: fallbackLocation?.grid_y ?? 0,
        updated_at: new Date().toISOString(),
      };
      await persistWorldState(next);
    },
    [persistWorldState]
  );

  const setActiveEncounterId = useCallback(
    async (encounterId: string | null) => {
      const next: PlayerWorldState = {
        ...stateRef.current,
        active_encounter_id: encounterId,
        updated_at: new Date().toISOString(),
      };
      await persistWorldState(next);
    },
    [persistWorldState]
  );

  return {
    worldState,
    loading,
    setCurrentLocation,
    markOnboardingCompleted,
    clearDeletedLocation,
    setActiveEncounterId,
  };
}
