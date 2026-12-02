import { useState } from "react";
import { createPortal } from "react-dom";
import { usePWAInstall } from "../hooks/usePWAInstall";

function PWAInstallButton() {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!canInstall && !isIOS)) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (canInstall) {
            void promptInstall();
          } else {
            setShowIOSGuide(true);
          }
        }}
        title="Instalar LifeRPG como aplicación en tu dispositivo"
        className="flex items-center gap-1.5 px-2.5 py-1 border border-primary/60 bg-surface-container-high text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
      >
        <span className="material-symbols-outlined text-[16px]">
          install_mobile
        </span>
        <span className="font-space font-bold text-[10px] tracking-widest hidden sm:inline">
          INSTALAR APP
        </span>
      </button>

      {showIOSGuide &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Instalar LifeRPG en iOS"
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
          <div className="w-full max-w-md bg-surface-container-low border-2 border-primary p-5 shadow-[0_0_28px_rgba(255,226,133,0.28)] flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/40">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  add_to_home_screen
                </span>
                <h3 className="font-space font-bold text-sm text-primary tracking-wider">
                  INSTALAR LIFERPG EN IPHONE / IPAD
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="text-outline hover:text-error font-space text-sm px-1.5 py-0.5 cursor-pointer"
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            <ol className="space-y-2.5 font-geist text-xs text-on-surface">
              <li className="flex items-start gap-2.5 bg-surface-container border border-outline-variant/40 p-2.5">
                <span className="font-space font-bold text-secondary shrink-0">
                  1.
                </span>
                <span>
                  Tocá el botón{" "}
                  <strong className="text-primary">Compartir</strong> (el
                  cuadrado con flecha hacia arriba) en Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5 bg-surface-container border border-outline-variant/40 p-2.5">
                <span className="font-space font-bold text-secondary shrink-0">
                  2.
                </span>
                <span>
                  Deslizá hacia abajo y elegí{" "}
                  <strong className="text-primary">
                    &ldquo;Añadir a pantalla de inicio&rdquo;
                  </strong>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2.5 bg-surface-container border border-outline-variant/40 p-2.5">
                <span className="font-space font-bold text-secondary shrink-0">
                  3.
                </span>
                <span>
                  Confirmá tocando <strong className="text-primary">Añadir</strong>{" "}
                  para abrir LifeRPG en pantalla completa.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 bg-primary text-on-primary font-space font-bold text-xs tracking-wider hover:brightness-110 cursor-pointer"
            >
              ENTENDIDO
            </button>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}

export default PWAInstallButton;
