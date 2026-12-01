import { createContext, useContext } from "react";

export type UsageMode = "gestion" | "aventura";

export const USAGE_MODE_STORAGE_KEY = "liferpg_usage_mode_v1";

export interface UsageModeContextValue {
  mode: UsageMode;
  needsInitialSelection: boolean;
  setMode: (nextMode: UsageMode) => void;
  skipInitialSelection: () => void;
}

export function loadPersistedUsageMode(): UsageMode | null {
  try {
    const raw = localStorage.getItem(USAGE_MODE_STORAGE_KEY);
    if (raw === "gestion" || raw === "aventura") {
      return raw;
    }
  } catch {
    // ignore storage read errors
  }
  return null;
}

export function savePersistedUsageMode(mode: UsageMode): void {
  try {
    localStorage.setItem(USAGE_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage write errors
  }
}

export const UsageModeContext = createContext<UsageModeContextValue | null>(
  null
);

export function useUsageMode(): UsageModeContextValue {
  const ctx = useContext(UsageModeContext);
  if (!ctx) {
    throw new Error("useUsageMode debe usarse dentro de UsageModeProvider");
  }
  return ctx;
}
