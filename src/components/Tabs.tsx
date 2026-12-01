import type { TabId } from "../context/navigationStore";

interface Tab {
  id: TabId;
  label: string;
  icon: string;
}

const tabs: Tab[] = [
  { id: "hoy", label: "HOY", icon: "wb_twilight" },
  { id: "mapa", label: "MAPA", icon: "map" },
  { id: "contable", label: "CONTABLE", icon: "receipt_long" },
  { id: "inventario", label: "INVENTARIO", icon: "inventory_2" },
  { id: "misiones", label: "MISIONES", icon: "swords" },
  { id: "entrenamiento", label: "ENTRENAMIENTO", icon: "fitness_center" },
  { id: "tienda", label: "TIENDA", icon: "storefront" },
  { id: "perfil", label: "PERFIL", icon: "person" },
];

interface TabsProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  activeMissionsCount?: number;
  adventurerGold?: number;
}

function Tabs({
  activeTab,
  onChange,
  activeMissionsCount = 0,
  adventurerGold,
}: TabsProps) {
  return (
    <nav
      aria-label="Comandos Principales"
      className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const showMissionsBadge =
          tab.id === "misiones" && !isActive && activeMissionsCount > 0;
        const showGoldBadge =
          tab.id === "tienda" && !isActive && adventurerGold !== undefined;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`group relative flex items-center justify-center gap-1.5 py-2.5 px-2.5 border transition-all active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 ${
              isActive
                ? "bg-surface-container-high border-primary/80 shadow-[0_0_16px_rgba(231,196,70,0.3)]"
                : "bg-surface-container-low border-outline-variant/50 hover:bg-surface-container text-outline hover:text-on-surface hover:border-outline"
            }`}
          >
            {isActive ? (
              <span className="inline-block w-2 h-2 bg-error shadow-[0_0_8px_#ffb4ab] rotate-45 transform shrink-0" />
            ) : (
              <span className="material-symbols-outlined text-[18px] text-outline group-hover:text-secondary transition-colors shrink-0">
                {tab.icon}
              </span>
            )}
            <span
              className={`font-space font-bold text-xs tracking-wider truncate ${
                isActive ? "text-primary" : ""
              }`}
            >
              {tab.label}
            </span>
            {showMissionsBadge && (
              <span className="font-space font-bold text-[10px] text-on-error bg-error px-1.5">
                {activeMissionsCount}
              </span>
            )}
            {showGoldBadge && (
              <span className="font-space font-bold text-[10px] text-primary bg-surface-container-lowest border border-primary/40 px-1.5 tabular-nums">
                {adventurerGold}G
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export { Tabs };
export type { TabId };