import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient";
import { clampGridCoord } from "../utils/mapGeometry";
import {
  isTileOccupied,
  LOCATION_TYPE_SPECS,
  type LocationType,
  type MapLocation,
  type OnboardingPresetLocation,
} from "../utils/mapSelectors";

export interface NewMapLocationInput {
  name: string;
  location_type: LocationType;
  grid_x: number;
  grid_y: number;
  sprite_key?: string;
  description?: string | null;
}

export interface UpdateMapLocationInput {
  name?: string;
  location_type?: LocationType;
  grid_x?: number;
  grid_y?: number;
  sprite_key?: string;
  description?: string | null;
}

const LOCAL_MAP_LOCATIONS_KEY = "liferpg_map_locations_fallback_v1";

function normalizeLocation(raw: Partial<MapLocation> & { id: string; user_id: string }): MapLocation {
  const locType: LocationType =
    raw.location_type && raw.location_type in LOCATION_TYPE_SPECS
      ? raw.location_type
      : "custom";
  return {
    id: raw.id,
    user_id: raw.user_id,
    name: raw.name?.trim() || "Localidad",
    location_type: locType,
    grid_x: clampGridCoord(Number(raw.grid_x ?? 0)),
    grid_y: clampGridCoord(Number(raw.grid_y ?? 0)),
    sprite_key: raw.sprite_key || LOCATION_TYPE_SPECS[locType].defaultSpriteKey,
    description: raw.description ?? null,
    is_discovered: raw.is_discovered ?? true,
    visits_count: Math.max(0, Number(raw.visits_count ?? 0)),
    last_visited_at: raw.last_visited_at ?? null,
    deleted_at: raw.deleted_at ?? null,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  };
}

function readLocalLocations(userId: string): MapLocation[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_MAP_LOCATIONS_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Array<Partial<MapLocation> & { id: string; user_id: string }>;
      return parsed.map(normalizeLocation).filter((l) => !l.deleted_at);
    }
  } catch {
    // ignore storage read error
  }
  return [];
}

function writeLocalLocations(userId: string, locations: MapLocation[]) {
  try {
    localStorage.setItem(
      `${LOCAL_MAP_LOCATIONS_KEY}_${userId}`,
      JSON.stringify(locations)
    );
  } catch {
    // ignore storage write error
  }
}

export function useMapLocations(userId: string) {
  const [locations, setLocations] = useState<MapLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const useFallbackStorage = useRef(false);
  const locationsRef = useRef<MapLocation[]>([]);

  useEffect(() => {
    let active = true;

    async function fetchLocations() {
      const { data, error: fetchError } = await supabase
        .from("map_locations")
        .select("*")
        .eq("user_id", userId)
        .is("deleted_at", null)
        .order("created_at", { ascending: true });

      if (!active) return;

      if (fetchError) {
        useFallbackStorage.current = true;
        const localRows = readLocalLocations(userId);
        locationsRef.current = localRows;
        setLocations(localRows);
        setLoading(false);
        return;
      }

      const rows = ((data ?? []) as Array<Partial<MapLocation> & { id: string; user_id: string }>)
        .map(normalizeLocation)
        .filter((loc) => !loc.deleted_at);

      useFallbackStorage.current = false;
      locationsRef.current = rows;
      setLocations(rows);
      writeLocalLocations(userId, rows);
      setLoading(false);
    }

    void fetchLocations();
    return () => {
      active = false;
    };
  }, [userId]);

  const addLocation = useCallback(
    async (
      input: NewMapLocationInput
    ): Promise<{ error: string | null; location?: MapLocation }> => {
      setError(null);
      const cleanName = input.name.trim();
      if (!cleanName) {
        return { error: "Ingresá un nombre para la localidad." };
      }

      const gx = clampGridCoord(input.grid_x);
      const gy = clampGridCoord(input.grid_y);
      if (isTileOccupied(locationsRef.current, gx, gy)) {
        return {
          error: `La loseta (${gx}, ${gy}) ya está ocupada por otra localidad.`,
        };
      }

      const now = new Date().toISOString();
      const spriteKey =
        input.sprite_key || LOCATION_TYPE_SPECS[input.location_type].defaultSpriteKey;
      const newLoc: MapLocation = {
        id: crypto.randomUUID(),
        user_id: userId,
        name: cleanName,
        location_type: input.location_type,
        grid_x: gx,
        grid_y: gy,
        sprite_key: spriteKey,
        description: input.description?.trim() || null,
        is_discovered: true,
        visits_count: 0,
        last_visited_at: null,
        deleted_at: null,
        created_at: now,
        updated_at: now,
      };

      if (!useFallbackStorage.current) {
        const { data, error: insertError } = await supabase
          .from("map_locations")
          .insert({
            user_id: userId,
            name: newLoc.name,
            location_type: newLoc.location_type,
            grid_x: newLoc.grid_x,
            grid_y: newLoc.grid_y,
            sprite_key: newLoc.sprite_key,
            description: newLoc.description,
            is_discovered: true,
            visits_count: 0,
          })
          .select()
          .single();

        if (!insertError && data) {
          const inserted = normalizeLocation(
            data as Partial<MapLocation> & { id: string; user_id: string }
          );
          const next = [...locationsRef.current, inserted];
          locationsRef.current = next;
          setLocations(next);
          writeLocalLocations(userId, next);
          return { error: null, location: inserted };
        }
        useFallbackStorage.current = true;
      }

      const next = [...locationsRef.current, newLoc];
      locationsRef.current = next;
      setLocations(next);
      writeLocalLocations(userId, next);
      return { error: null, location: newLoc };
    },
    [userId]
  );

  const addOnboardingLocations = useCallback(
    async (
      presets: readonly OnboardingPresetLocation[]
    ): Promise<{ error: string | null; locations: MapLocation[] }> => {
      const created: MapLocation[] = [];
      for (const preset of presets) {
        if (isTileOccupied(locationsRef.current, preset.grid_x, preset.grid_y)) {
          continue;
        }
        const res = await addLocation({
          name: preset.name,
          location_type: preset.location_type,
          grid_x: preset.grid_x,
          grid_y: preset.grid_y,
          sprite_key: preset.sprite_key,
          description: preset.description,
        });
        if (res.error) {
          return { error: res.error, locations: created };
        }
        if (res.location) {
          created.push(res.location);
        }
      }
      return { error: null, locations: created };
    },
    [addLocation]
  );

  const updateLocation = useCallback(
    async (
      id: string,
      patch: UpdateMapLocationInput
    ): Promise<{ error: string | null; location?: MapLocation }> => {
      const existing = locationsRef.current.find((l) => l.id === id);
      if (!existing) {
        return { error: "Localidad no encontrada." };
      }

      const nextName = patch.name !== undefined ? patch.name.trim() : existing.name;
      if (!nextName) {
        return { error: "El nombre no puede quedar vacío." };
      }

      const nextGx =
        patch.grid_x !== undefined ? clampGridCoord(patch.grid_x) : existing.grid_x;
      const nextGy =
        patch.grid_y !== undefined ? clampGridCoord(patch.grid_y) : existing.grid_y;

      if (isTileOccupied(locationsRef.current, nextGx, nextGy, id)) {
        return {
          error: `La loseta (${nextGx}, ${nextGy}) ya está ocupada por otra localidad.`,
        };
      }

      const nextType = patch.location_type ?? existing.location_type;
      const nextSprite = patch.sprite_key ?? existing.sprite_key;
      const nextDesc =
        patch.description !== undefined
          ? patch.description?.trim() || null
          : existing.description;

      const updated: MapLocation = {
        ...existing,
        name: nextName,
        location_type: nextType,
        grid_x: nextGx,
        grid_y: nextGy,
        sprite_key: nextSprite,
        description: nextDesc,
        updated_at: new Date().toISOString(),
      };

      const nextList = locationsRef.current.map((l) => (l.id === id ? updated : l));
      locationsRef.current = nextList;
      setLocations(nextList);
      writeLocalLocations(userId, nextList);

      if (!useFallbackStorage.current) {
        const { error: updateError } = await supabase
          .from("map_locations")
          .update({
            name: updated.name,
            location_type: updated.location_type,
            grid_x: updated.grid_x,
            grid_y: updated.grid_y,
            sprite_key: updated.sprite_key,
            description: updated.description,
          })
          .eq("id", id)
          .eq("user_id", userId);

        if (updateError) {
          useFallbackStorage.current = true;
        }
      }

      return { error: null, location: updated };
    },
    [userId]
  );

  const softDeleteLocation = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      const existing = locationsRef.current.find((l) => l.id === id);
      if (!existing) return { error: "Localidad no encontrada." };

      const now = new Date().toISOString();
      const nextList = locationsRef.current.filter((l) => l.id !== id);
      locationsRef.current = nextList;
      setLocations(nextList);
      writeLocalLocations(userId, nextList);

      if (!useFallbackStorage.current) {
        const { error: deleteError } = await supabase
          .from("map_locations")
          .update({ deleted_at: now })
          .eq("id", id)
          .eq("user_id", userId);

        if (deleteError) {
          useFallbackStorage.current = true;
        }
      }

      return { error: null };
    },
    [userId]
  );

  const incrementLocationVisit = useCallback(
    async (id: string): Promise<MapLocation | null> => {
      const existing = locationsRef.current.find((l) => l.id === id);
      if (!existing) return null;

      const now = new Date().toISOString();
      const updated: MapLocation = {
        ...existing,
        visits_count: existing.visits_count + 1,
        last_visited_at: now,
        updated_at: now,
      };

      const nextList = locationsRef.current.map((l) => (l.id === id ? updated : l));
      locationsRef.current = nextList;
      setLocations(nextList);
      writeLocalLocations(userId, nextList);

      if (!useFallbackStorage.current) {
        const { error: updateError } = await supabase
          .from("map_locations")
          .update({
            visits_count: updated.visits_count,
            last_visited_at: updated.last_visited_at,
          })
          .eq("id", id)
          .eq("user_id", userId);

        if (updateError) {
          useFallbackStorage.current = true;
        }
      }

      return updated;
    },
    [userId]
  );

  return {
    locations,
    loading,
    error,
    addLocation,
    addOnboardingLocations,
    updateLocation,
    softDeleteLocation,
    incrementLocationVisit,
  };
}
