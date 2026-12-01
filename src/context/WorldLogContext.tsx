import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { useMapLocations } from "../hooks/useMapLocations";
import { useWorldLog } from "../hooks/useWorldLog";
import { useWorldState } from "../hooks/useWorldState";
import { getActiveLocation } from "../utils/mapSelectors";
import type { NewWorldLogInput } from "../utils/worldLog";
import { WorldLogContext } from "./worldLogStore";

export function WorldLogProvider({
  userId,
  children,
}: {
  userId: string;
  children: ReactNode;
}) {
  const {
    entries: logEntries,
    loading: logLoading,
    appendLog,
  } = useWorldLog(userId);
  const {
    locations,
    loading: locationsLoading,
    error: locationsError,
    addLocation,
    addOnboardingLocations,
    updateLocation,
    softDeleteLocation,
    incrementLocationVisit,
  } = useMapLocations(userId);
  const {
    worldState,
    loading: worldStateLoading,
    setCurrentLocation,
    markOnboardingCompleted,
    clearDeletedLocation,
    setActiveEncounterId,
  } = useWorldState(userId);

  const activeLocation = getActiveLocation(locations, worldState);
  const activeLocationRef = useRef(activeLocation);

  useEffect(() => {
    activeLocationRef.current = activeLocation;
  }, [activeLocation]);

  const logWorldEvent = useCallback(
    async (input: NewWorldLogInput) => {
      const current = activeLocationRef.current;
      await appendLog({
        ...input,
        location_id:
          input.location_id !== undefined
            ? input.location_id
            : current?.id ?? null,
        location_name:
          input.location_name !== undefined
            ? input.location_name
            : current?.name ?? null,
      });
    },
    [appendLog]
  );

  return (
    <WorldLogContext.Provider
      value={{
        logEntries,
        logLoading,
        logWorldEvent,
        locations,
        locationsLoading,
        locationsError,
        worldState,
        worldStateLoading,
        activeLocation,
        addLocation,
        addOnboardingLocations,
        updateLocation,
        softDeleteLocation,
        incrementLocationVisit,
        setCurrentLocation,
        markOnboardingCompleted,
        clearDeletedLocation,
        setActiveEncounterId,
      }}
    >
      {children}
    </WorldLogContext.Provider>
  );
}
