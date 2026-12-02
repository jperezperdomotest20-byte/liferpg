import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { TabId } from "../context/navigationStore";
import { useRegisterModalOverlay } from "../context/uiOverlayStore";
import type { UsageMode } from "../context/usageModeStore";
import type { EquipmentMode } from "../utils/trainingBuilds";

type EquipmentSetting = "auto" | "all" | EquipmentMode;

const EQUIPMENT_FILTER_STORAGE_KEY = "liferpg_training_equipment_filter_v1";

const TAB_SHORTCUTS: ReadonlyArray<{ id: TabId; label: string; icon: string }> = [
  { id: "hoy", label: "HOY", icon: "wb_twilight" },
  { id: "mapa", label: "MAPA", icon: "map" },
  { id: "contable", label: "CONTABLE", icon: "receipt_long" },
  { id: "inventario", label: "INVENTARIO", icon: "inventory_2" },
  { id: "misiones", label: "MISIONES", icon: "swords" },
  { id: "entrenamiento", label: "ENTRENAMIENTO", icon: "fitness_center" },
  { id: "tienda", label: "TIENDA", icon: "storefront" },
  { id: "perfil", label: "PERFIL", icon: "person" },
];

function readEquipmentSetting(): EquipmentSetting {
  try {
    const saved = localStorage.getItem(EQUIPMENT_FILTER_STORAGE_KEY);
    if (saved === "all" || saved === "con_equipo" || saved === "cero_equipo") {
      return saved;
    }
  } catch {
    // ignore storage read error
  }
  return "auto";
}

function writeEquipmentSetting(setting: EquipmentSetting): void {
  try {
    if (setting === "auto") {
      localStorage.removeItem(EQUIPMENT_FILTER_STORAGE_KEY);
    } else {
      localStorage.setItem(EQUIPMENT_FILTER_STORAGE_KEY, setting);
    }
  } catch {
    // ignore storage write error
  }
}

function formatBuildTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso.slice(0, 16).replace("T", " ");
  }
  const y = parsed.getUTCFullYear();
  const m = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const d = String(parsed.getUTCDate()).padStart(2, "0");
  const hh = String(parsed.getUTCHours()).padStart(2, "0");
  const mm = String(parsed.getUTCMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
}

interface SystemMenuProps {
  mode: UsageMode;
  activeTab: TabId;
  bgmEnabled: boolean;
  worldLogCount: number;
  onChangeMode: (nextMode: UsageMode) => void;
  onToggleBgm: () => void;
  onNavigateTab: (tab: TabId) => void;
  onOpenWorldLog: () => void;
  onSignOut?: () => void;
}

function SystemMenu({
  mode,
  activeTab,
  bgmEnabled,
  worldLogCount,
  onChangeMode,
  onToggleBgm,
  onNavigateTab,
  onOpenWorldLog,
  onSignOut,
}: SystemMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [equipmentSetting, setEquipmentSetting] = useState<EquipmentSetting>(() =>
    readEquipmentSetting()
  );

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuDialogRef = useRef<HTMLDivElement | null>(null);
  const settingsDialogRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  const isAnyDialogOpen = menuOpen || settingsOpen;
  useRegisterModalOverlay(isAnyDialogOpen);

  const version = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.1.1";
  const buildTime =
    typeof __BUILD_TIME__ !== "undefined"
      ? formatBuildTimestamp(__BUILD_TIME__)
      : "local";
  const commitHash =
    typeof __COMMIT_HASH__ !== "undefined" ? __COMMIT_HASH__ : "dev";

  useEffect(() => {
    if (isAnyDialogOpen) {
      wasOpenRef.current = true;
      return;
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [isAnyDialogOpen]);

  useEffect(() => {
    if (!isAnyDialogOpen) return;

    const activeContainer = settingsOpen
      ? settingsDialogRef.current
      : menuDialogRef.current;

    const focusTimer = window.setTimeout(() => {
      if (!activeContainer) return;
      const focusables = getFocusableElements(activeContainer);
      focusables[0]?.focus();
    }, 0);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (settingsOpen) {
          setSettingsOpen(false);
        } else {
          setMenuOpen(false);
        }
        return;
      }

      if (e.key === "Tab") {
        const container = settingsOpen
          ? settingsDialogRef.current
          : menuDialogRef.current;
        if (!container) return;
        const focusables = getFocusableElements(container);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAnyDialogOpen, settingsOpen]);

  function handleSelectEquipment(next: EquipmentSetting) {
    setEquipmentSetting(next);
    writeEquipmentSetting(next);
  }

  function handleOpenSettings() {
    setEquipmentSetting(readEquipmentSetting());
    setMenuOpen(false);
    setSettingsOpen(true);
  }

  function handleOpenWorldLogClick() {
    setMenuOpen(false);
    onOpenWorldLog();
  }

  function handleNavigateClick(tab: TabId) {
    setMenuOpen(false);
    onNavigateTab(tab);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-label="Menú de sistema"
        aria-haspopup="dialog"
        aria-expanded={menuOpen || settingsOpen}
        title="Menú de sistema (Bitácora, Perfil, Ajustes, Versión)"
        className={`flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          menuOpen || settingsOpen
            ? "bg-surface-container-high border-primary text-primary"
            : "bg-surface-container border-outline-variant/60 text-on-surface hover:border-secondary hover:text-secondary"
        }`}
      >
        <span className="material-symbols-outlined text-[18px]">tune</span>
        <span className="font-space font-bold text-[10px] tracking-widest hidden sm:inline">
          SISTEMA
        </span>
      </button>

      {/* Main System Menu Dialog (Pause Overlay) */}
      {menuOpen &&
        !settingsOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menú de sistema"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto"
          >
            <div
              ref={menuDialogRef}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-surface-container-low border-2 border-primary p-5 shadow-[0_0_32px_rgba(255,226,133,0.25)] flex flex-col gap-4 my-auto"
            >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant/40">
              <div>
                <h2 className="font-space font-bold text-sm sm:text-base text-primary tracking-wider">
                  MENÚ DE SISTEMA
                </h2>
                <p className="font-space text-[10px] text-on-surface-variant tracking-wider mt-0.5">
                  Modo {mode === "aventura" ? "Aventura" : "Gestión"} · Escape para cerrar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú de sistema"
                className="min-h-[40px] min-w-[40px] border border-outline-variant/60 text-outline hover:text-error hover:border-error font-space text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleOpenWorldLogClick}
                className="min-h-[44px] w-full px-3.5 py-2 bg-surface-container border border-secondary/50 text-secondary hover:bg-secondary hover:text-on-secondary transition-colors flex items-center justify-between gap-2 font-space font-bold text-xs tracking-wider cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">
                    menu_book
                  </span>
                  <span>BITÁCORA DEL MUNDO</span>
                </span>
                <span className="tabular-nums text-[11px]">{worldLogCount}</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigateClick("perfil")}
                className="min-h-[44px] w-full px-3.5 py-2 bg-surface-container border border-outline-variant/60 text-on-surface hover:border-primary hover:text-primary transition-colors flex items-center justify-between gap-2 font-space font-bold text-xs tracking-wider cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">
                    person
                  </span>
                  <span>PERFIL DEL AVENTURERO</span>
                </span>
                <span className="text-[11px] text-outline">→</span>
              </button>

              <button
                type="button"
                onClick={handleOpenSettings}
                className="min-h-[44px] w-full px-3.5 py-2 bg-surface-container border border-primary/60 text-primary hover:bg-primary hover:text-on-primary transition-colors flex items-center justify-between gap-2 font-space font-bold text-xs tracking-wider cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">
                    settings
                  </span>
                  <span>AJUSTES</span>
                </span>
                <span className="text-[11px]">MODO / AUDIO</span>
              </button>
            </div>

            {mode === "aventura" && (
              <div className="pt-2 border-t border-outline-variant/40 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-space font-bold text-[11px] tracking-widest text-secondary">
                    ACCESO DIRECTO A MÓDULOS
                  </h3>
                  <span className="font-geist text-[11px] text-on-surface-variant">
                    Modo Aventura
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {TAB_SHORTCUTS.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleNavigateClick(tab.id)}
                        className={`min-h-[40px] px-2.5 py-1.5 border flex items-center gap-2 text-left font-space font-bold text-[11px] tracking-wider whitespace-nowrap transition-colors cursor-pointer ${
                          isActive
                            ? "bg-surface-container-high border-primary text-primary"
                            : "bg-surface-container border-outline-variant/50 text-on-surface-variant hover:text-on-surface hover:border-secondary"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px] shrink-0">
                          {tab.icon}
                        </span>
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-2.5 border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-2 font-space text-[10px] text-on-surface-variant">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-primary font-bold">LifeRPG v{version}</span>
                <span className="tabular-nums">
                  build {buildTime} UTC · {commitHash}
                </span>
              </div>
              {onSignOut && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="font-space font-bold text-[10px] tracking-widest text-outline hover:text-error transition-colors cursor-pointer"
                >
                  [ CERRAR SESIÓN ]
                </button>
              )}
            </div>
          </div>
        </div>,
          document.body
        )}

      {/* System Settings Sub-Modal */}
      {settingsOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Ajustes del sistema"
            onClick={() => setSettingsOpen(false)}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto"
          >
            <div
              ref={settingsDialogRef}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-surface-container-low border-2 border-secondary p-5 shadow-[0_0_32px_rgba(93,230,255,0.24)] flex flex-col gap-4 my-auto"
            >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant/40">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">
                  settings
                </span>
                <h2 className="font-space font-bold text-sm sm:text-base text-secondary tracking-wider">
                  AJUSTES DEL SISTEMA
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Cerrar ajustes"
                className="min-h-[40px] min-w-[40px] border border-outline-variant/60 text-outline hover:text-error hover:border-error font-space text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* 1. Modo de uso */}
            <div className="flex flex-col gap-2">
              <span className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
                MODO DE USO
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeMode("gestion")}
                  aria-pressed={mode === "gestion"}
                  className={`min-h-[44px] px-3 py-2 border font-space font-bold text-xs tracking-wider cursor-pointer ${
                    mode === "gestion"
                      ? "bg-surface-container-high border-primary text-primary"
                      : "bg-surface-container border-outline-variant/50 text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  GESTIÓN
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode("aventura")}
                  aria-pressed={mode === "aventura"}
                  className={`min-h-[44px] px-3 py-2 border font-space font-bold text-xs tracking-wider cursor-pointer ${
                    mode === "aventura"
                      ? "bg-surface-container-high border-secondary text-secondary"
                      : "bg-surface-container border-outline-variant/50 text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  AVENTURA
                </button>
              </div>
              <p className="font-geist text-xs text-on-surface-variant">
                {mode === "aventura"
                  ? "Modo Aventura activo: barra de pestañas oculta, navegación desde el mapa y accesos en Menú de Sistema."
                  : "Modo Gestión activo: todas las pestañas visibles en el tablero principal."}
              </p>
            </div>

            {/* 2. BGM */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant/40">
              <div>
                <span className="block font-space font-bold text-[11px] text-on-surface">
                  MÚSICA DARK WORLD (BGM)
                </span>
                <span className="block font-geist text-xs text-on-surface-variant">
                  Sintetizador chiptune ambiental
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={bgmEnabled}
                onClick={onToggleBgm}
                className={`min-h-[40px] px-3.5 py-1.5 border font-space font-bold text-xs tracking-wider whitespace-nowrap cursor-pointer ${
                  bgmEnabled
                    ? "bg-secondary text-on-secondary border-secondary"
                    : "bg-surface-container border-outline-variant/60 text-on-surface-variant"
                }`}
              >
                {bgmEnabled ? "ACTIVA" : "SILENCIADA"}
              </button>
            </div>

            {/* 3. Preferencia de equipamiento */}
            <div className="flex flex-col gap-2 pt-2 border-t border-outline-variant/40">
              <span className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
                PREFERENCIA DE EQUIPAMIENTO (ENTRENO)
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "auto", label: "SEGÚN LOCALIDAD" },
                    { id: "all", label: "TODO EQUIPO" },
                    { id: "con_equipo", label: "CON EQUIPO" },
                    { id: "cero_equipo", label: "CERO EQUIPO" },
                  ] as const
                ).map((opt) => {
                  const selected = equipmentSetting === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectEquipment(opt.id)}
                      aria-pressed={selected}
                      className={`min-h-[40px] px-2.5 py-1.5 border font-space font-bold text-[10px] tracking-wider whitespace-nowrap cursor-pointer ${
                        selected
                          ? "bg-surface-container-high border-primary text-primary"
                          : "bg-surface-container border-outline-variant/50 text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Versión */}
            <div className="pt-2.5 border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-2 font-space text-[10px] text-on-surface-variant">
              <span className="text-primary font-bold">LifeRPG v{version}</span>
              <span className="tabular-nums">
                build {buildTime} UTC · {commitHash}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="min-h-[44px] w-full py-2.5 bg-primary text-on-primary font-space font-bold text-xs tracking-wider hover:brightness-110 cursor-pointer"
            >
              LISTO
            </button>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}

export default SystemMenu;
