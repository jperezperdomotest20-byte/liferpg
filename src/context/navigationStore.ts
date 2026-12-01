import { createContext, useContext } from "react";
import type { BuildId } from "../utils/trainingBuilds";

export type TabId =
  | "hoy"
  | "mapa"
  | "contable"
  | "inventario"
  | "misiones"
  | "entrenamiento"
  | "tienda"
  | "perfil";

export type NavRouteId = TabId;

export interface NavigationParams {
  routineId?: string;
  autoStage?: boolean;
  autoStart?: boolean;
  buildId?: BuildId;
  openNewMission?: boolean;
  highlightChestAlert?: boolean;
  openGuildBoard?: boolean;
}

export interface NavigationContextValue {
  activeTab: NavRouteId;
  navParams: NavigationParams | null;
  launchNonce: number;
  navigateTo: (tab: NavRouteId, params?: NavigationParams) => void;
  clearNavParams: () => void;
}

export const VALID_TABS: readonly TabId[] = [
  "hoy",
  "mapa",
  "contable",
  "inventario",
  "misiones",
  "entrenamiento",
  "tienda",
  "perfil",
] as const;

export const LAST_TAB_STORAGE_KEY = "liferpg_active_tab_v1";

export function loadPersistedTab(): TabId {
  try {
    const saved = localStorage.getItem(LAST_TAB_STORAGE_KEY);
    if (saved && (VALID_TABS as readonly string[]).includes(saved)) {
      return saved as TabId;
    }
  } catch {
    // ignore storage errors
  }
  return "hoy";
}

export function savePersistedTab(tab: NavRouteId): void {
  try {
    localStorage.setItem(LAST_TAB_STORAGE_KEY, tab);
  } catch {
    // ignore storage errors
  }
}

export const NavigationContext =
  createContext<NavigationContextValue | null>(null);

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error("useNavigation debe usarse dentro de NavigationProvider");
  }
  return ctx;
}
