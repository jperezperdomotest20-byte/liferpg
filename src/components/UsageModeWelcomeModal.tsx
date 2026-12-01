import { useEffect, useRef, useState } from "react";
import { useRegisterModalOverlay } from "../context/uiOverlayStore";
import type { UsageMode } from "../context/usageModeStore";

interface UsageModeWelcomeModalProps {
  isOpen: boolean;
  initialMode: UsageMode;
  onConfirm: (mode: UsageMode) => void;
  onSkip: () => void;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
}

function UsageModeWelcomeModal({
  isOpen,
  initialMode,
  onConfirm,
  onSkip,
}: UsageModeWelcomeModalProps) {
  useRegisterModalOverlay(isOpen);

  const [selectedMode, setSelectedMode] = useState<UsageMode>(initialMode);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      skipBtnRef.current?.focus();
    }, 0);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onSkip();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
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
  }, [isOpen, onSkip]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Elegir modo de uso"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-xl bg-surface-container-low border-2 border-primary p-5 sm:p-6 shadow-[0_0_32px_rgba(255,226,133,0.28)] flex flex-col gap-5"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant/40">
          <div>
            <p className="font-space font-bold text-[10px] tracking-widest text-secondary">
              CONFIGURACIÓN INICIAL · CAMBIABLE EN AJUSTES
            </p>
            <h2 className="font-space font-bold text-base sm:text-lg text-primary tracking-wide mt-1">
              ELEGÍ TU MODO EN EL DARK WORLD
            </h2>
          </div>

          <button
            ref={skipBtnRef}
            type="button"
            onClick={onSkip}
            className="min-h-[40px] px-3 py-1.5 bg-surface-container border border-outline-variant/60 text-on-surface-variant hover:text-on-surface font-space font-bold text-[11px] tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
          >
            SALTAR
          </button>
        </div>

        <p className="font-geist text-xs sm:text-sm text-on-surface-variant leading-relaxed">
          Podés usar LifeRPG como tablero completo de gestión o como aventura centrada en el mapa. Ambas opciones mantienen tus datos y podés cambiar cuando quieras desde el Menú de Sistema.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSelectedMode("gestion")}
            aria-pressed={selectedMode === "gestion"}
            className={`text-left p-4 border-2 transition-colors cursor-pointer flex flex-col gap-2 ${
              selectedMode === "gestion"
                ? "bg-surface-container-high border-primary shadow-[0_0_16px_rgba(255,226,133,0.2)]"
                : "bg-surface-container border-outline-variant/50 hover:border-outline"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-space font-bold text-sm text-primary">
                MODO GESTIÓN
              </span>
              <span className="font-space text-[10px] text-secondary">
                {selectedMode === "gestion" ? "SELECCIONADO" : "DEFAULT"}
              </span>
            </div>
            <p className="font-geist text-xs text-on-surface-variant leading-relaxed">
              Todas las pestañas visibles desde el inicio (Hoy, Mapa, Contable, Inventario, Misiones, Entrenamiento, Tienda y Perfil).
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedMode("aventura")}
            aria-pressed={selectedMode === "aventura"}
            className={`text-left p-4 border-2 transition-colors cursor-pointer flex flex-col gap-2 ${
              selectedMode === "aventura"
                ? "bg-surface-container-high border-secondary shadow-[0_0_16px_rgba(93,230,255,0.2)]"
                : "bg-surface-container border-outline-variant/50 hover:border-outline"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-space font-bold text-sm text-secondary">
                MODO AVENTURA
              </span>
              <span className="font-space text-[10px] text-primary">
                {selectedMode === "aventura" ? "SELECCIONADO" : "EXPLORACIÓN"}
              </span>
            </div>
            <p className="font-geist text-xs text-on-surface-variant leading-relaxed">
              Abre directo en el Mapa Vivo, oculta la barra de pestañas y deja en el HUD solo nivel, XP, oro, racha, Quick-Add y el Menú de Sistema.
            </p>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[44px] px-4 py-2 bg-surface-container border border-outline-variant/60 text-on-surface-variant hover:text-on-surface font-space font-bold text-xs tracking-wider whitespace-nowrap cursor-pointer"
          >
            USAR GESTIÓN (DEFAULT)
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selectedMode)}
            className="min-h-[44px] px-5 py-2 bg-primary text-on-primary font-space font-bold text-xs tracking-wider hover:brightness-110 whitespace-nowrap cursor-pointer"
          >
            {selectedMode === "aventura"
              ? "ENTRAR EN MODO AVENTURA"
              : "CONTINUAR EN GESTIÓN"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default UsageModeWelcomeModal;
