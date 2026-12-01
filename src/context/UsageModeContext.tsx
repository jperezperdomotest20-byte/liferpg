import { useCallback, useState, type ReactNode } from "react";
import {
  loadPersistedUsageMode,
  savePersistedUsageMode,
  UsageModeContext,
  type UsageMode,
} from "./usageModeStore";

export function UsageModeProvider({ children }: { children: ReactNode }) {
  const [initialPersisted] = useState<UsageMode | null>(() =>
    loadPersistedUsageMode()
  );
  const [mode, setModeState] = useState<UsageMode>(
    () => initialPersisted ?? "gestion"
  );
  const [needsInitialSelection, setNeedsInitialSelection] = useState<boolean>(
    () => initialPersisted === null
  );

  const setMode = useCallback((nextMode: UsageMode) => {
    setModeState(nextMode);
    savePersistedUsageMode(nextMode);
    setNeedsInitialSelection(false);
  }, []);

  const skipInitialSelection = useCallback(() => {
    setModeState("gestion");
    savePersistedUsageMode("gestion");
    setNeedsInitialSelection(false);
  }, []);

  return (
    <UsageModeContext.Provider
      value={{ mode, needsInitialSelection, setMode, skipInitialSelection }}
    >
      {children}
    </UsageModeContext.Provider>
  );
}
