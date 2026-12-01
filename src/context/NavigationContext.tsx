import { useCallback, useState, type ReactNode } from "react";
import {
  isImplementedTab,
  loadPersistedTab,
  NavigationContext,
  savePersistedTab,
  type NavigationParams,
  type NavRouteId,
} from "./navigationStore";
import type { UsageMode } from "./usageModeStore";

export function NavigationProvider({
  children,
  initialMode = "gestion",
}: {
  children: ReactNode;
  initialMode?: UsageMode;
}) {
  const [activeTab, setActiveTab] = useState<NavRouteId>(() =>
    initialMode === "aventura" ? "mapa" : loadPersistedTab()
  );
  const [navParams, setNavParams] = useState<NavigationParams | null>(null);
  const [launchNonce, setLaunchNonce] = useState(0);

  const navigateTo = useCallback(
    (tab: NavRouteId, params?: NavigationParams) => {
      // TODO (Nivel 2): Enrutar sitios reservados ('hogar', 'banco', etc.) a sus vistas dedicadas.
      const resolvedTab = isImplementedTab(tab) ? tab : "mapa";
      setActiveTab(resolvedTab);
      savePersistedTab(resolvedTab);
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
