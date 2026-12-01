import { useCallback, useState, type ReactNode } from "react";
import {
  loadPersistedTab,
  NavigationContext,
  savePersistedTab,
  type NavigationParams,
  type NavRouteId,
} from "./navigationStore";

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<NavRouteId>(() =>
    loadPersistedTab()
  );
  const [navParams, setNavParams] = useState<NavigationParams | null>(null);
  const [launchNonce, setLaunchNonce] = useState(0);

  const navigateTo = useCallback(
    (tab: NavRouteId, params?: NavigationParams) => {
      const targetTab: NavRouteId = tab === "mapa" ? "hoy" : tab;
      setActiveTab(targetTab);
      savePersistedTab(targetTab);
      setNavParams(params ?? null);
      if (params?.routineId || params?.openNewMission) {
        setLaunchNonce((n) => n + 1);
      }
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    []
  );

  const clearNavParams = useCallback(() => {
    setNavParams(null);
  }, []);

  return (
    <NavigationContext.Provider
      value={{ activeTab, navParams, launchNonce, navigateTo, clearNavParams }}
    >
      {children}
    </NavigationContext.Provider>
  );
}
