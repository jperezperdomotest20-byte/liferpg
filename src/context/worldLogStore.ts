import { createContext, useContext } from "react";
import type {
  NewMapLocationInput,
  UpdateMapLocationInput,
} from "../hooks/useMapLocations";
import type {
  MapLocation,
  OnboardingPresetLocation,
  PlayerWorldState,
} from "../utils/mapSelectors";
import type { NewWorldLogInput, WorldLogEntry } from "../utils/worldLog";

export interface WorldContextValue {
  // World log
  logEntries: WorldLogEntry[];
  logLoading: boolean;
  logWorldEvent: (input: NewWorldLogInput) => Promise<void>;
  // Locations & world state
  locations: MapLocation[];
  locationsLoading: boolean;
  locationsError: string | null;
  worldState: PlayerWorldState;
  worldStateLoading: boolean;
  activeLocation: MapLocation | null;
  addLocation: (
    input: NewMapLocationInput
  ) => Promise<{ error: string | null; location?: MapLocation }>;
  addOnboardingLocations: (
    presets: readonly OnboardingPresetLocation[]
  ) => Promise<{ error: string | null; locations: MapLocation[] }>;
  updateLocation: (
    id: string,
    patch: UpdateMapLocationInput
  ) => Promise<{ error: string | null; location?: MapLocation }>;
  softDeleteLocation: (id: string) => Promise<{ error: string | null }>;
  incrementLocationVisit: (id: string) => Promise<MapLocation | null>;
  setCurrentLocation: (
    location: MapLocation | null,
    markOnboarding?: boolean
  ) => Promise<void>;
  markOnboardingCompleted: () => Promise<void>;
  clearDeletedLocation: (
    deletedLocationId: string,
    fallbackLocation: MapLocation | null
  ) => Promise<void>;
  setActiveEncounterId: (encounterId: string | null) => Promise<void>;
}

export const WorldLogContext = createContext<WorldContextValue | null>(null);

export function useWorldContext(): WorldContextValue {
  const ctx = useContext(WorldLogContext);
  if (!ctx) {
    throw new Error("useWorldContext debe usarse dentro de WorldLogProvider");
  }
  return ctx;
}

export function useOptionalWorldLog(): {
  logWorldEvent: (input: NewWorldLogInput) => Promise<void>;
  activeLocation: MapLocation | null;
} {
  const ctx = useContext(WorldLogContext);
  if (!ctx) {
    return {
      logWorldEvent: async () => undefined,
      activeLocation: null,
    };
  }
  return {
    logWorldEvent: ctx.logWorldEvent,
    activeLocation: ctx.activeLocation,
  };
}
