const HAS_REMOTE_SUPABASE = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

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

function AppFooter({ reserveFabSpace = false }: { reserveFabSpace?: boolean }) {
  const version = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.6";
  const buildTime =
    typeof __BUILD_TIME__ !== "undefined"
      ? formatBuildTimestamp(__BUILD_TIME__)
      : "local";
  const commitHash =
    typeof __COMMIT_HASH__ !== "undefined" ? __COMMIT_HASH__ : "dev";

  return (
    <footer
      className={`w-full bg-surface-container-lowest border-t border-outline-variant/40 py-4 relative z-10 ${
        reserveFabSpace ? "pb-20 sm:pb-6 pr-4 sm:pr-20" : ""
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 font-space font-bold text-[10px] tracking-widest text-on-surface-variant text-center sm:text-left">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
          <span className="text-primary">LifeRPG v{version}</span>
          <span className="text-outline-variant">·</span>
          <span>build {buildTime} UTC</span>
          <span className="text-outline-variant">·</span>
          <span className="text-tertiary">commit {commitHash}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-block w-2 h-2 rounded-full bg-secondary animate-pulse" />
          <span>
            {HAS_REMOTE_SUPABASE
              ? "SERVIDOR: DARK WORLD [SUPABASE]"
              : "SERVIDOR: DARK WORLD [LOCAL]"}
          </span>
        </div>
      </div>
    </footer>
  );
}

export default AppFooter;
