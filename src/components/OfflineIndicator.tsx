import { useOnlineStatus } from "../hooks/useOnlineStatus";

function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-1.5 px-2.5 py-1 bg-error-container/85 border border-error text-on-error-container font-space font-bold text-[10px] tracking-widest"
      title="Sin conexión a internet: la app sigue operativa con caché local"
    >
      <span className="material-symbols-outlined text-[14px]">wifi_off</span>
      <span className="hidden sm:inline">SIN CONEXIÓN</span>
      <span className="sm:hidden">OFFLINE</span>
    </div>
  );
}

export default OfflineIndicator;
