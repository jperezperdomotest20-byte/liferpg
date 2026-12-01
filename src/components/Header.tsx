import { supabase } from "../supabaseClient";

interface HeaderProps {
  userEmail: string;
  displayName?: string;
  avatarUrl?: string | null;
  balance: number;
  totalIncome: number;
  totalExpenses: number;
  level: number;
  xp: number;
  xpNext: number;
  streakDays: number;
  adventurerGold: number;
  rankTitle: string;
  onOpenProfile?: () => void;
}

function Header({
  userEmail,
  displayName,
  avatarUrl,
  balance,
  totalIncome,
  totalExpenses,
  level,
  xp,
  xpNext,
  streakDays,
  adventurerGold,
  rankTitle,
  onOpenProfile,
}: HeaderProps) {
  const porcentajeXP = xpNext > 0 ? Math.min(100, Math.round((xp / xpNext) * 100)) : 0;
  const shownName = displayName?.trim() || userEmail;
  const avatarInitial = (shownName.trim()[0] ?? "A").toUpperCase();

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  return (
    <section className="w-full bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-6 shadow-[0_0_24px_rgba(231,196,70,0.15)] relative">
      {/* Dual Pixel Framing Accent Inset */}
      <div className="absolute inset-1 bg-transparent pointer-events-none shadow-[inset_0_0_0_1px_rgba(76,70,53,0.45)]" />

      {/* Top Header Strip: Balance + RPG Attributes */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 bg-primary" />
            <span className="font-space font-bold text-[10px] text-outline tracking-widest uppercase">
              ORO TOTAL / BALANCE GREMIAL
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-space font-bold text-2xl sm:text-3xl text-primary tracking-tight drop-shadow-[0_0_12px_rgba(255,226,133,0.4)]">
              ${balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} G
            </span>
            <div className="flex items-center gap-1.5 bg-surface-container px-2.5 py-0.5 border border-outline-variant/40">
              <span className="font-space font-bold text-[11px] text-secondary">
                +${totalIncome.toLocaleString("en-US", { maximumFractionDigits: 0 })} G
              </span>
              <span className="font-space text-[11px] text-outline">·</span>
              <span className="font-space font-bold text-[11px] text-error">
                -${totalExpenses.toLocaleString("en-US", { maximumFractionDigits: 0 })} G
              </span>
            </div>
          </div>
        </div>

        {/* RPG Party Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-container-high border border-outline-variant/50 shadow-inner">
            <span className="inline-block w-2.5 h-2.5 bg-error shadow-[0_0_8px_#ffb4ab] rotate-45 transform" />
            <span className="font-space font-bold text-xs tracking-wider text-on-surface">
              LV {level} AVENTURERO
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container border border-secondary/30 shadow-inner">
            <span
              className="material-symbols-outlined text-[16px] text-secondary drop-shadow-[0_0_6px_#5de6ff]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              local_fire_department
            </span>
            <span className="font-space font-bold text-xs tracking-wider text-secondary">
              RACHA {streakDays} {streakDays === 1 ? "DÍA" : "DÍAS"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container border border-primary/30 shadow-inner">
            <span className="material-symbols-outlined text-[16px] text-primary">
              toll
            </span>
            <span className="font-space font-bold text-xs tracking-wider text-primary">
              {adventurerGold} G
            </span>
          </div>
        </div>
      </div>

      {/* Middle XP Gauge Track */}
      <div className="mt-4 pt-2 relative z-10">
        <div className="flex justify-between items-center mb-1.5 gap-2">
          <span className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px] text-secondary">
              bolt
            </span>
            EXPERIENCIA (EXP)
          </span>
          <span className="font-space font-bold text-[10px] tracking-widest text-primary">
            {xp} / {xpNext} XP [{porcentajeXP}% HACIA LV {level + 1}]
          </span>
        </div>
        <div className="w-full h-4 bg-surface-container border border-outline-variant/40 p-0.5 relative overflow-hidden flex items-center shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-secondary-container via-secondary to-primary relative transition-all duration-500 shadow-[0_0_12px_rgba(93,230,255,0.6)]"
            style={{ width: `${porcentajeXP}%` }}
          >
            <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent,transparent_8px,rgba(21,16,35,0.85)_8px,rgba(21,16,35,0.85)_10px)]" />
          </div>
        </div>
      </div>

      {/* Box Sub-Footer Strip */}
      <div className="mt-4 bg-surface-container-low border border-outline-variant/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 relative z-10">
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex items-center gap-2 min-w-0 text-left hover:text-primary transition-colors cursor-pointer"
          title="Ver ficha y perfil completo"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={shownName}
              className="w-6 h-6 object-cover border border-primary/70 shrink-0"
            />
          ) : (
            <div className="w-6 h-6 bg-primary flex items-center justify-center font-space font-bold text-[10px] text-on-primary shrink-0">
              {avatarInitial}
            </div>
          )}
          <span className="font-space font-bold text-[11px] text-on-surface hover:text-primary truncate">
            {shownName}
          </span>
          <span className="hidden sm:inline font-space text-[10px] text-outline-variant">
            |
          </span>
          <span className="hidden sm:inline font-space font-bold text-[10px] tracking-widest text-tertiary">
            ROL: {rankTitle}
          </span>
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="font-space font-bold text-[10px] tracking-widest text-outline hover:text-error transition-colors cursor-pointer"
        >
          [ CERRAR SESIÓN ]
        </button>
      </div>
    </section>
  );
}

export default Header;