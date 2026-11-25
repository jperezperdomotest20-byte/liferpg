type TabId = "contable" | "inventario" | "misiones" | "tienda";

interface Tab {
  id: TabId;
  label: string;
  icon: string;
}

const tabs: Tab[] = [
  { id: "contable", label: "CONTABLE", icon: "receipt_long" },
  { id: "inventario", label: "INVENTARIO", icon: "inventory_2" },
  { id: "misiones", label: "MISIONES", icon: "swords" },
  { id: "tienda", label: "TIENDA", icon: "storefront" },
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
      className="grid grid-cols-2 sm:grid-cols-4 gap-2"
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
            className={`group relative flex items-center justify-center gap-2 py-2.5 px-3 border transition-all active:translate-y-0.5 cursor-pointer ${
              isActive
                ? "bg-surface-container-high border-primary/80 shadow-[0_0_16px_rgba(231,196,70,0.3)]"
                : "bg-surface-container-low border-outline-variant/50 hover:bg-surface-container text-outline hover:text-on-surface hover:border-outline"
            }`}
          >
            {isActive ? (
              <span className="inline-block w-2.5 h-2.5 bg-error shadow-[0_0_8px_#ffb4ab] rotate-45 transform shrink-0" />
            ) : (
              <span className="material-symbols-outlined text-[18px] text-outline group-hover:text-secondary transition-colors">
                {tab.icon}
              </span>
            )}
            <span
              className={`font-space font-bold text-xs sm:text-sm tracking-wider ${
                isActive ? "text-primary" : ""
              }`}
            >
              {tab.label}
            </span>
            {isActive && (
              <span className="hidden md:inline font-space font-bold text-[10px] tracking-widest text-on-primary bg-primary px-1.5 py-0.5">
                ACTIVO
              </span>
            )}
            {showMissionsBadge && (
              <span className="font-space font-bold text-[10px] text-on-error bg-error px-1.5 animate-pulse">
                {activeMissionsCount}
              </span>
            )}
            {showGoldBadge && (
              <span className="font-space font-bold text-[10px] text-primary bg-surface-container-lowest border border-primary/40 px-1.5">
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