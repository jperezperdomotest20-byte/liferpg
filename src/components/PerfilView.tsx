import { useRef, useState } from "react";
import type { Chest } from "../hooks/useChests";
import type { Debt } from "../hooks/useDebts";
import type { InventoryItem } from "../hooks/useInventory";
import type { Mission } from "../hooks/useMissions";
import type { PlayerStats } from "../hooks/usePlayerStats";
import type { ShopReward } from "../hooks/useShop";
import type { TrainingLog } from "../hooks/useTraining";
import type { UserProfile } from "../hooks/useUserProfile";
import { getLocalDateStr } from "../utils/questBalance";
import {
  BUILD_IDS,
  CHARACTER_BUILDS,
  formatDurationSeconds,
  getBuildMastery,
  type BuildId,
} from "../utils/trainingBuilds";
import {
  EQUIPPED_MASTERY_MULTIPLIER,
  FATIGUE_CONSECUTIVE_DAYS_THRESHOLD,
  findExerciseDefinition,
  formatSetSummary,
  getCombatPowerProfile,
  getConsecutiveIntenseTrainingDays,
  getSubclassMastery,
  getWeekStartDateStr,
  MARKS_BONUS_RATES,
  RANK_TRIALS,
  SUBCLASSES,
  WEEKLY_FULL_SESSIONS_CAP,
  type PersonalRecord,
  type SubclassId,
  type TrialCompletion,
} from "../utils/trainingDomain";
import { BuildPixelEmblem } from "./BuildPixelEmblem";
import type { TabId } from "./Tabs";

interface PerfilViewProps {
  userEmail: string;
  profile: UserProfile;
  profileLoading: boolean;
  uploadingAvatar: boolean;
  onSaveProfile: (updates: {
    display_name?: string;
    bio?: string;
  }) => Promise<{ error: string | null }>;
  onUploadAvatar: (
    file: File
  ) => Promise<{ error: string | null; warning?: string }>;
  onRemoveAvatar: () => Promise<{ error: string | null }>;
  stats: PlayerStats;
  xpNext: number;
  rankTitle: string;
  // Economy
  balance: number;
  totalIncome: number;
  totalExpenses: number;
  chests: Chest[];
  debts: Debt[];
  // Inventory
  inventoryItems: InventoryItem[];
  criticalItemsCount: number;
  averageDurability: number;
  // Missions & Shop
  dueTodayCount: number;
  upcomingCount: number;
  pausedCount: number;
  completedMissions: Mission[];
  shopRewards: ShopReward[];
  // Training & Builds
  activeBuild: BuildId;
  equippedSubclasses: Partial<Record<BuildId, SubclassId>>;
  subclassSessions: Partial<Record<SubclassId, number>>;
  bodyWeightKg: number;
  trainingLogs: TrainingLog[];
  personalRecords: Record<string, PersonalRecord>;
  trialCompletions: TrialCompletion[];
  unlockedTitles: string[];
  sessionsByBuild: Record<BuildId, number>;
  masteryPointsByBuild: Record<BuildId, number>;
  onNavigateTab: (tab: TabId) => void;
}

function PerfilView({
  userEmail,
  profile,
  profileLoading,
  uploadingAvatar,
  onSaveProfile,
  onUploadAvatar,
  onRemoveAvatar,
  stats,
  xpNext,
  rankTitle,
  balance,
  totalIncome,
  totalExpenses,
  chests,
  debts,
  inventoryItems,
  criticalItemsCount,
  averageDurability,
  dueTodayCount,
  upcomingCount,
  pausedCount,
  completedMissions,
  shopRewards,
  activeBuild,
  equippedSubclasses,
  subclassSessions,
  bodyWeightKg,
  trainingLogs,
  personalRecords,
  trialCompletions,
  unlockedTitles,
  sessionsByBuild,
  masteryPointsByBuild,
  onNavigateTab,
}: PerfilViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [displayNameDraft, setDisplayNameDraft] = useState(
    profile.display_name || userEmail.split("@")[0] || "Aventurero"
  );
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState<{
    type: "ok" | "warn" | "err";
    text: string;
  } | null>(null);

  const buildSpec = CHARACTER_BUILDS[activeBuild];
  const equippedSubclassId = equippedSubclasses[activeBuild];
  const equippedSubclassSpec = equippedSubclassId
    ? SUBCLASSES[equippedSubclassId]
    : undefined;
  const activeStats = equippedSubclassSpec?.stats ?? buildSpec.stats;
  const activeBuildMasteryPts =
    masteryPointsByBuild[activeBuild] ?? sessionsByBuild[activeBuild] ?? 0;
  const activeBuildMastery = getBuildMastery(activeBuildMasteryPts);
  const activeSubclassCount = equippedSubclassId
    ? subclassSessions[equippedSubclassId] ?? 0
    : 0;
  const activeSubclassMastery = equippedSubclassId
    ? getSubclassMastery(activeSubclassCount)
    : null;
  const combatProfile = getCombatPowerProfile({
    buildId: activeBuild,
    stats: activeStats,
    masteryPoints: activeBuildMasteryPts,
  });

  const xpPct = xpNext > 0 ? Math.min(100, Math.round((stats.xp / xpNext) * 100)) : 0;

  const totalTrainingSeconds = trainingLogs.reduce(
    (sum, l) => sum + (l.duration_seconds ?? 0),
    0
  );
  const weekStartStr = getWeekStartDateStr();
  const weeklyLogs = trainingLogs.filter(
    (l) => getLocalDateStr(new Date(l.completed_at)) >= weekStartStr
  );
  const consecutiveIntense = getConsecutiveIntenseTrainingDays(trainingLogs);
  const prList = Object.values(personalRecords);

  const activeDebts = debts.filter((d) => d.status === "active");
  const totalRedeemedCount = shopRewards.reduce(
    (sum, r) => sum + (r.times_redeemed ?? 0),
    0
  );

  const shownDisplayName =
    profile.display_name.trim() || userEmail.split("@")[0] || "Aventurero";

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarMessage(null);
    const res = await onUploadAvatar(file);
    if (res.error) {
      setAvatarMessage({ type: "err", text: res.error });
    } else if (res.warning) {
      setAvatarMessage({ type: "warn", text: res.warning });
    } else {
      setAvatarMessage({
        type: "ok",
        text: "Foto de perfil actualizada correctamente.",
      });
    }
  }

  async function handleRemovePhoto() {
    setAvatarMessage(null);
    const res = await onRemoveAvatar();
    if (res.error) {
      setAvatarMessage({ type: "err", text: res.error });
    } else {
      setAvatarMessage({ type: "ok", text: "Foto de perfil eliminada." });
    }
  }

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setAvatarMessage(null);
    const res = await onSaveProfile({
      display_name: displayNameDraft.trim(),
      bio: bioDraft.trim(),
    });
    setSavingProfile(false);
    if (res.error) {
      setAvatarMessage({
        type: "warn",
        text: `Guardado localmente (pendiente tabla user_profiles en Supabase: ${res.error}).`,
      });
    } else {
      setAvatarMessage({ type: "ok", text: "Perfil actualizado." });
    }
    setEditingProfile(false);
  }

  return (
    <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-6 shadow-xl flex flex-col gap-6">
      {/* 1. Adventurer Hero Card & Profile Image Upload */}
      <div className="bg-surface-container border border-outline-variant/50 p-4 lg:p-6 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0 flex-1">
            {/* Avatar Frame */}
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 bg-surface-container-lowest border-2 border-primary/80 shadow-[0_0_20px_rgba(255,226,133,0.18)] flex items-center justify-center overflow-hidden relative">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={`Avatar de ${shownDisplayName}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <BuildPixelEmblem buildId={activeBuild} className="w-16 h-16" />
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 bg-surface-container-lowest border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-[11px] disabled:opacity-50 cursor-pointer"
                >
                  {uploadingAvatar ? "Subiendo..." : "Subir foto"}
                </button>
                {profile.avatar_url && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleRemovePhoto}
                    className="px-2 py-1 bg-surface-container-lowest border border-outline-variant/50 text-outline hover:text-error font-space text-[11px] cursor-pointer"
                    title="Quitar foto de perfil"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Identity & Level Overview */}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-space">
                <span className="text-secondary font-bold">
                  LV {stats.level} · {rankTitle}
                </span>
                <span className="text-outline">·</span>
                <span className="text-outline truncate">{userEmail}</span>
              </div>

              <h2 className="font-space font-bold text-xl sm:text-2xl text-primary truncate">
                {profileLoading ? "Cargando perfil..." : shownDisplayName}
              </h2>

              <p className="text-xs sm:text-sm text-on-surface-variant">
                {profile.bio.trim() ||
                  `Aventurero en senda ${buildSpec.name}. Editá tu lema para personalizar tu ficha.`}
              </p>

              {/* Compact Core Counters */}
              <div className="flex flex-wrap gap-2 pt-1 text-xs font-space tabular-nums">
                <span className="px-2.5 py-1 bg-surface-container-lowest border border-outline-variant/50 text-primary font-bold">
                  {stats.total_xp} XP total
                </span>
                <span className="px-2.5 py-1 bg-surface-container-lowest border border-outline-variant/50 text-primary font-bold">
                  {stats.adventurer_gold} G oro aventurero
                </span>
                <span className="px-2.5 py-1 bg-surface-container-lowest border border-outline-variant/50 text-secondary font-bold">
                  Racha {stats.streak_days}d
                </span>
                <span className="px-2.5 py-1 bg-surface-container-lowest border border-outline-variant/50 text-on-surface">
                  Peso: {bodyWeightKg} kg
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setDisplayNameDraft(
                profile.display_name || userEmail.split("@")[0] || "Aventurero"
              );
              setBioDraft(profile.bio);
              setEditingProfile((v) => !v);
            }}
            className="px-3.5 py-2 bg-surface-container-lowest border border-primary/60 text-primary hover:bg-primary hover:text-on-primary font-space font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            {editingProfile ? "Cerrar edición" : "Editar nombre / bio"}
          </button>
        </div>

        {/* XP Bar */}
        <div>
          <div className="flex justify-between text-[11px] font-space text-on-surface-variant mb-1 tabular-nums">
            <span>Progreso hacia Nivel {stats.level + 1}</span>
            <span className="text-primary font-bold">
              {stats.xp} / {xpNext} XP ({xpPct}%)
            </span>
          </div>
          <div className="h-2.5 bg-surface-container-lowest border border-outline-variant/40 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-secondary to-primary transition-all"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        {avatarMessage && (
          <div
            className={`px-3 py-2 border text-xs font-space ${
              avatarMessage.type === "err"
                ? "bg-error/15 border-error text-error"
                : avatarMessage.type === "warn"
                  ? "bg-primary/15 border-primary text-primary"
                  : "bg-secondary/15 border-secondary text-secondary"
            }`}
          >
            {avatarMessage.text}
          </div>
        )}

        {editingProfile && (
          <form
            onSubmit={handleSaveDetails}
            className="bg-surface-container-low border border-outline-variant/50 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-space">
              <label className="flex flex-col gap-1">
                <span className="text-on-surface-variant">
                  Nombre de personaje
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={displayNameDraft}
                  onChange={(e) => setDisplayNameDraft(e.target.value)}
                  className="bg-surface-container-high border border-outline-variant px-3 py-2 text-on-surface focus:border-secondary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-on-surface-variant">
                  Lema o meta personal
                </span>
                <input
                  type="text"
                  maxLength={120}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  placeholder="Ej: Dominar calistenia y mantener ahorro del 30%"
                  className="bg-surface-container-high border border-outline-variant px-3 py-2 text-on-surface focus:border-secondary focus:outline-none"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="px-3 py-1.5 bg-surface-container border border-outline-variant text-xs font-space text-on-surface-variant cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-1.5 bg-primary text-on-primary font-space font-bold text-xs hover:brightness-110 cursor-pointer"
              >
                {savingProfile ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 2. Build Física & Progreso de Entrenamiento */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant/40">
          <div>
            <h3 className="font-space font-bold text-base text-primary">
              Build Física y Progreso de Entrenamiento
            </h3>
            <p className="text-xs text-on-surface-variant">
              Especialización equipada, maestría entre clases, Pruebas de Ascenso y marcas personales.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("entrenamiento")}
            className="px-3 py-1.5 bg-surface-container border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-xs cursor-pointer"
          >
            Ir a Entrenamiento →
          </button>
        </div>

        {/* Active Build + 4 Attribute Bars + Combat Power */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-surface-container border border-outline-variant/50 p-4">
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 bg-surface-container-lowest border border-outline-variant/60 flex items-center justify-center shrink-0">
                <BuildPixelEmblem buildId={activeBuild} className="w-10 h-10" />
              </div>
              <div className="min-w-0">
                <div className={`text-xs font-space font-bold ${buildSpec.accentText}`}>
                  Build principal equipada · ×{EQUIPPED_MASTERY_MULTIPLIER} maestría
                </div>
                <h4 className="font-space font-bold text-lg text-on-surface">
                  {buildSpec.name}
                  {equippedSubclassSpec && (
                    <span className="text-primary">
                      {" "}
                      · {equippedSubclassSpec.name}
                    </span>
                  )}
                </h4>
                <div className="text-xs font-space text-on-surface-variant tabular-nums">
                  Maestría: {activeBuildMastery.title} ({activeBuildMasteryPts}
                  {activeBuildMastery.nextThreshold
                    ? `/${activeBuildMastery.nextThreshold}`
                    : ""}{" "}
                  pts)
                  {equippedSubclassSpec && activeSubclassMastery
                    ? ` · Subclase: ${activeSubclassMastery.title} (${activeSubclassCount} ses.)`
                    : ""}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-space tabular-nums">
              <div className="bg-surface-container-lowest border border-outline-variant/40 p-2.5">
                <div className="text-[10px] text-outline">Sesiones totales</div>
                <div className="font-bold text-sm text-primary mt-0.5">
                  {trainingLogs.length}
                </div>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant/40 p-2.5">
                <div className="text-[10px] text-outline">Tiempo acumulado</div>
                <div className="font-bold text-sm text-secondary mt-0.5">
                  {formatDurationSeconds(totalTrainingSeconds)}
                </div>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant/40 p-2.5">
                <div className="text-[10px] text-outline">Esta semana</div>
                <div className="font-bold text-sm text-on-surface mt-0.5">
                  {weeklyLogs.length}/{WEEKLY_FULL_SESSIONS_CAP} plenas
                </div>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant/40 p-2.5">
                <div className="text-[10px] text-outline">Estado físico</div>
                <div
                  className={`font-bold text-sm mt-0.5 ${
                    consecutiveIntense >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD
                      ? "text-error"
                      : "text-secondary"
                  }`}
                >
                  {consecutiveIntense >= FATIGUE_CONSECUTIVE_DAYS_THRESHOLD
                    ? "Con fatiga"
                    : "Óptimo"}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant/40 p-3.5 flex flex-col justify-between gap-3">
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {(
                [
                  { label: "Fuerza", val: activeStats.fuerza, bar: "bg-error" },
                  {
                    label: "Resistencia",
                    val: activeStats.resistencia,
                    bar: "bg-secondary",
                  },
                  {
                    label: "Agilidad",
                    val: activeStats.agilidad,
                    bar: "bg-tertiary-container",
                  },
                  {
                    label: "Movilidad",
                    val: activeStats.movilidad,
                    bar: "bg-primary",
                  },
                ] as const
              ).map((stat) => (
                <div key={stat.label}>
                  <div className="flex justify-between text-xs font-space mb-1">
                    <span className="text-on-surface-variant">{stat.label}</span>
                    <span className="font-bold text-on-surface tabular-nums">
                      {stat.val}
                    </span>
                  </div>
                  <div className="h-1.5 bg-surface-container overflow-hidden">
                    <div
                      className={`h-full ${stat.bar}`}
                      style={{ width: `${stat.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-outline-variant/40 flex items-center justify-between text-xs font-space">
              <div>
                <div className="text-on-surface-variant">
                  Combate ({combatProfile.primaryLabel})
                </div>
                <div className="text-[10px] text-outline">
                  {combatProfile.passiveNote}
                </div>
              </div>
              <div className="text-right font-bold text-primary tabular-nums text-sm">
                {combatProfile.combatPower} PWR
              </div>
            </div>
          </div>
        </div>

        {/* Mastery Across All 5 Builds */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {BUILD_IDS.map((id) => {
            const spec = CHARACTER_BUILDS[id];
            const pts = masteryPointsByBuild[id] ?? sessionsByBuild[id] ?? 0;
            const sessCount = sessionsByBuild[id] ?? 0;
            const m = getBuildMastery(pts);
            const subId = equippedSubclasses[id];
            const sub = subId ? SUBCLASSES[subId] : undefined;
            const isMain = id === activeBuild;

            return (
              <div
                key={id}
                className={`p-3 border flex flex-col gap-1.5 ${
                  isMain
                    ? "bg-surface-container-high border-primary/70"
                    : "bg-surface-container border-outline-variant/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <BuildPixelEmblem buildId={id} className="w-6 h-6" />
                  <span className="text-[11px] font-space text-on-surface-variant tabular-nums">
                    {sessCount} ses.
                  </span>
                </div>
                <div
                  className={`font-space font-bold text-xs ${
                    isMain ? "text-primary" : "text-on-surface"
                  }`}
                >
                  {spec.name}
                  {isMain ? " ★" : ""}
                </div>
                <div className="text-[11px] font-space text-secondary">
                  {m.title} ({pts} pts)
                </div>
                {sub && (
                  <div className="text-[10px] font-space text-outline truncate">
                    Sub: {sub.name}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Titles + Rank Trials + Top PRs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Trials & Titles */}
          <div className="bg-surface-container border border-outline-variant/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-space font-bold text-sm text-primary">
                Pruebas de Ascenso y Títulos
              </h4>
              <span className="font-space text-xs text-secondary tabular-nums">
                {trialCompletions.length}/{RANK_TRIALS.length} superadas
              </span>
            </div>

            {unlockedTitles.length === 0 ? (
              <p className="text-xs font-space text-on-surface-variant">
                Aún no desbloqueaste títulos de Ascenso. Superá una Prueba de Rango A o S para grabar tu hazaña aquí.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {unlockedTitles.map((title) => (
                  <span
                    key={title}
                    className="px-2.5 py-1 bg-surface-container-lowest border border-primary/50 text-primary font-space font-bold text-xs"
                  >
                    {title}
                  </span>
                ))}
              </div>
            )}

            {trainingLogs.length > 0 && (
              <div className="pt-2 border-t border-outline-variant/35 space-y-1.5">
                <div className="text-[11px] font-space text-outline">
                  Últimas sesiones registradas
                </div>
                {trainingLogs.slice(0, 3).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between text-xs font-space tabular-nums"
                  >
                    <span className="text-on-surface truncate mr-2">
                      {log.routine_title}
                    </span>
                    <span className="text-secondary shrink-0">
                      {MARKS_BONUS_RATES[log.marks_bonus]?.label ?? "Base"} · +
                      {log.xp_awarded} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Personal Records Highlights */}
          <div className="bg-surface-container border border-outline-variant/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-space font-bold text-sm text-primary">
                Récords Personales (PRs)
              </h4>
              <span className="font-space text-xs text-secondary tabular-nums">
                {prList.length} ejercicios
              </span>
            </div>

            {prList.length === 0 ? (
              <p className="text-xs font-space text-on-surface-variant">
                Todavía no tenés récords cargados. Al registrar series en tus entrenamientos vas a ver aquí tus mejores marcas.
              </p>
            ) : (
              <ul className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {prList.slice(0, 8).map((pr) => {
                  const def = findExerciseDefinition(
                    pr.exercise_id,
                    pr.exercise_name
                  );
                  return (
                    <li
                      key={pr.exercise_id}
                      className="flex items-center justify-between gap-2 text-xs font-space bg-surface-container-lowest border border-outline-variant/35 px-2.5 py-1.5"
                    >
                      <span className="text-on-surface truncate">
                        {pr.exercise_name}
                      </span>
                      <span className="text-primary font-bold tabular-nums shrink-0">
                        {formatSetSummary(pr.best_set, def.metric_type)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* 3. Global Modules Summary (Contable, Inventario, Misiones, Tienda) */}
      <div className="space-y-3 pt-2 border-t border-outline-variant/40">
        <h3 className="font-space font-bold text-base text-primary">
          Resumen Global de la Cuenta
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Contable & Cofres */}
          <div className="bg-surface-container border border-outline-variant/50 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-space">
                <span className="text-secondary font-bold">Contable y Cofres</span>
                <span className="text-outline tabular-nums">
                  {chests.length} cofres
                </span>
              </div>
              <div className="font-space font-bold text-lg text-primary tabular-nums">
                $
                {balance.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                G
              </div>
              <div className="text-[11px] font-space text-on-surface-variant tabular-nums">
                +${totalIncome.toLocaleString("en-US", { maximumFractionDigits: 0 })} ingresados · -
                ${totalExpenses.toLocaleString("en-US", { maximumFractionDigits: 0 })} gastados
              </div>
              <div className="text-[11px] font-space text-outline tabular-nums">
                Deudas/Pactos activos: {activeDebts.length}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("contable")}
              className="w-full py-1.5 bg-surface-container-lowest border border-outline-variant/60 hover:border-secondary text-xs font-space text-on-surface-variant hover:text-secondary cursor-pointer"
            >
              Abrir Contable →
            </button>
          </div>

          {/* Inventario */}
          <div className="bg-surface-container border border-outline-variant/50 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-space">
                <span className="text-secondary font-bold">Inventario</span>
                <span className="text-outline tabular-nums">
                  {inventoryItems.length} ítems
                </span>
              </div>
              <div className="font-space font-bold text-lg text-primary tabular-nums">
                {averageDurability}% durabilidad
              </div>
              <div
                className={`text-[11px] font-space tabular-nums ${
                  criticalItemsCount > 0 ? "text-error font-bold" : "text-outline"
                }`}
              >
                {criticalItemsCount > 0
                  ? `${criticalItemsCount} ítems en estado crítico`
                  : "Todo tu equipamiento en buen estado"}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("inventario")}
              className="w-full py-1.5 bg-surface-container-lowest border border-outline-variant/60 hover:border-secondary text-xs font-space text-on-surface-variant hover:text-secondary cursor-pointer"
            >
              Abrir Inventario →
            </button>
          </div>

          {/* Misiones */}
          <div className="bg-surface-container border border-outline-variant/50 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-space">
                <span className="text-secondary font-bold">Misiones</span>
                <span className="text-outline tabular-nums">
                  {completedMissions.length} completadas
                </span>
              </div>
              <div className="font-space font-bold text-lg text-primary tabular-nums">
                {dueTodayCount} para hoy
              </div>
              <div className="text-[11px] font-space text-on-surface-variant tabular-nums">
                {upcomingCount} próximas · {pausedCount} en pausa
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("misiones")}
              className="w-full py-1.5 bg-surface-container-lowest border border-outline-variant/60 hover:border-secondary text-xs font-space text-on-surface-variant hover:text-secondary cursor-pointer"
            >
              Abrir Misiones →
            </button>
          </div>

          {/* Tienda */}
          <div className="bg-surface-container border border-outline-variant/50 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-space">
                <span className="text-secondary font-bold">Tienda de Gremio</span>
                <span className="text-outline tabular-nums">
                  {shopRewards.length} premios
                </span>
              </div>
              <div className="font-space font-bold text-lg text-primary tabular-nums">
                {totalRedeemedCount} canjes realizados
              </div>
              <div className="text-[11px] font-space text-on-surface-variant tabular-nums">
                Disponible para canjear: {stats.adventurer_gold} G
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("tienda")}
              className="w-full py-1.5 bg-surface-container-lowest border border-outline-variant/60 hover:border-secondary text-xs font-space text-on-surface-variant hover:text-secondary cursor-pointer"
            >
              Abrir Tienda →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PerfilView;
