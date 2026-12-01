import { lazy, Suspense, useEffect, useState } from "react";
import { useAuth } from "./hooks/useAuth";
import { useTransactions, type GroupedTransactionInput, type NewTransaction } from "./hooks/useTransactions";
import { useChests, type NewChest } from "./hooks/useChests";
import { useDebts, type NewDebt } from "./hooks/useDebts";
import { usePlayerStats } from "./hooks/usePlayerStats";
import { useMissions, type MissionActionResult } from "./hooks/useMissions";
import { useMissionReminders } from "./hooks/useMissionReminders";
import { useInventory, type InventoryItem, type NewInventoryItem } from "./hooks/useInventory";
import { useShop, type ShopReward } from "./hooks/useShop";
import { useTraining } from "./hooks/useTraining";
import { useUserProfile } from "./hooks/useUserProfile";
import { usePlayerVitality } from "./hooks/usePlayerVitality";
import { useGuildMissions } from "./hooks/useGuildMissions";
import { useInventoryMaterials } from "./hooks/useInventoryMaterials";
import { useCombatSession } from "./hooks/useCombatSession";
import {
  isBgmAudioRunning,
  loadBgmPreference,
  saveBgmPreference,
  startBgmLoop,
  stopBgmLoop,
} from "./utils/bgmAudio";
import { CHARACTER_BUILDS, type TrainingRoutine } from "./utils/trainingBuilds";
import type { ExerciseLog } from "./utils/trainingDomain";
import { NavigationProvider } from "./context/NavigationContext";
import { isImplementedTab, useNavigation } from "./context/navigationStore";
import { UsageModeProvider } from "./context/UsageModeContext";
import { useUsageMode, type UsageMode } from "./context/usageModeStore";
import { UIOverlayProvider } from "./context/UIOverlayContext";
import { WorldLogProvider } from "./context/WorldLogContext";
import { useWorldContext } from "./context/worldLogStore";
import { supabase } from "./supabaseClient";
import AppFooter from "./components/AppFooter";
import ChestsView from "./components/ChestsView";
import AuthView from "./components/AuthView";
import Header from "./components/Header";
import HoyView from "./components/HoyView";
import OfflineIndicator from "./components/OfflineIndicator";
import PWAInstallButton from "./components/PWAInstallButton";
import QuickAddFab from "./components/QuickAddFab";
import SystemMenu from "./components/SystemMenu";
import { Tabs, type TabId } from "./components/Tabs";
import ContableView from "./components/ContableView";
import InventarioView from "./components/InventarioView";
import MisionesView from "./components/MisionesView";
import ShopView from "./components/ShopView";
import UsageModeWelcomeModal from "./components/UsageModeWelcomeModal";
import WorldLogModal from "./components/WorldLogModal";
import XpFeedback from "./components/XpFeedback";

const MapaView = lazy(() => import("./components/MapaView"));
const EntrenamientoView = lazy(() => import("./components/EntrenamientoView"));
const PerfilView = lazy(() => import("./components/PerfilView"));

function PixelSoulHeart({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="4" height="2" fill="#ffe285" />
      <rect x="10" y="2" width="4" height="2" fill="#ffe285" />
      <rect x="1" y="4" width="6" height="2" fill="#ff3b5c" />
      <rect x="9" y="4" width="6" height="2" fill="#ff3b5c" />
      <rect x="1" y="6" width="14" height="3" fill="#ff3b5c" />
      <rect x="2" y="9" width="12" height="2" fill="#e11d48" />
      <rect x="4" y="11" width="8" height="2" fill="#e11d48" />
      <rect x="6" y="13" width="4" height="2" fill="#be123c" />
      <rect x="2" y="4" width="2" height="2" fill="#ffe285" />
      <rect x="3" y="5" width="2" height="2" fill="#5de6ff" />
      <rect x="11" y="5" width="2" height="1" fill="#ffa6b8" />
    </svg>
  );
}

function App() {
  const { user, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center">
        <div className="font-pixel text-primary text-sm animate-pulse">
          CARGANDO...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  return (
    <UsageModeProvider>
      <AuthenticatedShell userId={user.id} userEmail={user.email ?? ""} />
    </UsageModeProvider>
  );
}

function AuthenticatedShell({
  userId,
  userEmail,
}: {
  userId: string;
  userEmail: string;
}) {
  const { mode } = useUsageMode();

  return (
    <NavigationProvider initialMode={mode}>
      <UIOverlayProvider>
        <WorldLogProvider userId={userId}>
          <AuthenticatedApp userId={userId} userEmail={userEmail} />
        </WorldLogProvider>
      </UIOverlayProvider>
    </NavigationProvider>
  );
}

function AuthenticatedApp({
  userId,
  userEmail,
}: {
  userId: string;
  userEmail: string;
}) {
  const { mode, needsInitialSelection, setMode, skipInitialSelection } =
    useUsageMode();
  const { activeTab, navParams, launchNonce, navigateTo, clearNavParams } =
    useNavigation();
  const {
    activeLocation,
    logEntries,
    logLoading,
    worldState,
    setActiveEncounterId,
  } = useWorldContext();
  const currentTab: TabId = isImplementedTab(activeTab) ? activeTab : "mapa";
  const setActiveTab = (t: TabId) => navigateTo(t);
  const [isTrainingArenaActive, setIsTrainingArenaActive] = useState(false);
  const [hoyWorldLogOpen, setHoyWorldLogOpen] = useState(false);
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(() =>
    loadBgmPreference()
  );

  function handleChangeUsageMode(nextMode: UsageMode) {
    setMode(nextMode);
    if (nextMode === "aventura") {
      navigateTo("mapa");
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  useEffect(() => {
    if (!bgmEnabled) {
      stopBgmLoop();
      return;
    }

    void startBgmLoop();

    const unlockOnGesture = () => {
      if (!isBgmAudioRunning()) {
        void startBgmLoop();
      }
    };

    window.addEventListener("pointerdown", unlockOnGesture, { once: true });
    window.addEventListener("keydown", unlockOnGesture, { once: true });

    return () => {
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
      stopBgmLoop();
    };
  }, [bgmEnabled]);

  function handleToggleBgm() {
    const next = !bgmEnabled;
    saveBgmPreference(next);
    setBgmEnabled(next);
    if (next) {
      void startBgmLoop();
    } else {
      stopBgmLoop();
    }
  }

  const {
    stats,
    xpNext,
    rankTitle,
    xpEvents,
    levelUp,
    dismissLevelUp,
    awardXp,
    spendGold,
  } = usePlayerStats(userId);

  const {
    transactions,
    loading,
    error,
    addTransaction,
    addTransactionGroup,
    deleteTransaction,
    reload,
    balance,
    totalIncome,
    totalExpenses,
  } = useTransactions();

  const {
    chests,
    colors,
    loading: chestsLoading,
    error: chestsError,
    addChest,
    updateChest,
    deleteChest,
    availablePercentage,
  } = useChests(transactions);

  const debts = useDebts();

  const {
    dueTodayMissions,
    upcomingMissions,
    pausedMissions,
    completedMissions,
    loading: missionsLoading,
    error: missionsError,
    addMission,
    advanceMission,
    completeMission,
    toggleSubtask,
    togglePauseMission,
    triggerAutoMissions,
    deleteMission,
  } = useMissions(userId);

  const missionReminders = useMissionReminders(userId, dueTodayMissions);

  const {
    rewards: shopRewards,
    loading: shopLoading,
    addReward: addShopReward,
    markRedeemed: markShopRewardRedeemed,
    deleteReward: deleteShopReward,
  } = useShop(userId);

  const {
    activeBuild,
    equippedSubclasses,
    subclassSessions,
    bodyWeightKg,
    customRoutines,
    logs: trainingLogs,
    personalRecords,
    trialCompletions,
    unlockedTitles,
    sessionsByBuild,
    masteryPointsByBuild,
    loading: trainingLoading,
    selectBuild,
    selectSubclass,
    updateBodyWeightKg,
    addCustomRoutine,
    deleteCustomRoutine,
    getLastExerciseSession,
    recordWorkoutSession,
    declareTrialCompleted,
  } = useTraining(userId);

  const {
    items: inventoryItems,
    criticalItems,
    averageDurability,
    loading: inventoryLoading,
    error: inventoryError,
    addItem,
    updateItem,
    recordItemUse,
    repairItem,
    deleteItem,
  } = useInventory(userId);

  const {
    profile: userProfile,
    loading: profileLoading,
    uploadingAvatar,
    saveProfileDetails,
    uploadAvatar,
    removeAvatar,
  } = useUserProfile(userId);

  const playerVitality = usePlayerVitality(userId);
  const guildMissions = useGuildMissions(userId);
  const inventoryMaterials = useInventoryMaterials(userId);
  const combatSession = useCombatSession({
    userId,
    missions: guildMissions.missions,
    activeEncounterId: worldState.active_encounter_id,
    vitalitySummary: playerVitality.summary,
    onSetActiveEncounterId: setActiveEncounterId,
    onAcceptMission: guildMissions.acceptMission,
    onCompleteMission: guildMissions.completeMission,
    onFailMission: guildMissions.failMission,
    onAbandonMission: guildMissions.abandonMission,
    onRecordCombatVitality: playerVitality.recordCombatOutcome,
    onAddDropsBatch: inventoryMaterials.addDropsBatch,
    getMissesSinceRare: inventoryMaterials.getMissesSinceRare,
    setMissesSinceRare: inventoryMaterials.setMissesSinceRare,
  });

  async function applyMissionResult(res: MissionActionResult) {
    if (res.error || (res.xpAwarded <= 0 && res.goldAwarded <= 0)) return;
    const reason = res.completed
      ? `Misión completada: ${res.mission?.title ?? ""}`
      : `Avance en misión: ${res.mission?.title ?? ""}`;
    await awardXp(res.xpAwarded, reason, res.goldAwarded);
  }

  async function runAutoTrigger(
    trigger: "contable_any" | "inventory_repair" | "training_any"
  ) {
    const autoResults = await triggerAutoMissions(trigger);
    for (const mRes of autoResults) {
      await applyMissionResult(mRes);
    }
  }

  async function handleAddTransaction(input: NewTransaction) {
    const res = await addTransaction(input);
    if (!res.error) {
      await awardXp(15, "Movimiento registrado", 5);
      await runAutoTrigger("contable_any");
    }
    return res;
  }

  async function handleAddTransactionGroup(input: GroupedTransactionInput) {
    const res = await addTransactionGroup(input);
    if (!res.error) {
      await awardXp(20, "Ingreso repartido en cofres", 10);
      await runAutoTrigger("contable_any");
    }
    return res;
  }

  async function handleAddChest(input: NewChest) {
    const res = await addChest(input);
    if (!res.error) {
      await awardXp(25, "Nuevo cofre forjado", 10);
    }
    return res;
  }

  async function handleAddDebt(input: NewDebt) {
    const res = await debts.addDebt(input);
    if (!res.error) {
      await awardXp(15, "Pacto registrado", 5);
      await runAutoTrigger("contable_any");
    }
    return res;
  }

  async function handleAddPayment(
    debtId: string,
    amount: number,
    date: string,
    notes?: string
  ) {
    const res = await debts.addPayment(debtId, amount, date, notes);
    if (!res.error) {
      if (res.isSettled) {
        await awardXp(50, "¡Deuda saldada!", 20);
      } else {
        await awardXp(20, "Abono de deuda registrado", 5);
      }
      await runAutoTrigger("contable_any");
    }
    return res;
  }

  async function handleAdvanceMission(id: string) {
    const res = await advanceMission(id, 1);
    await applyMissionResult(res);
  }

  async function handleCompleteMission(id: string) {
    const res = await completeMission(id);
    await applyMissionResult(res);
  }

  async function handleToggleSubtask(missionId: string, subtaskId: string) {
    const res = await toggleSubtask(missionId, subtaskId);
    await applyMissionResult(res);
  }

  async function handleTogglePauseMission(id: string) {
    await togglePauseMission(id);
  }

  async function handleDeleteMission(id: string) {
    await deleteMission(id);
  }

  async function handleAddInventoryItem(input: NewInventoryItem) {
    const res = await addItem(input);
    if (!res.error) {
      await awardXp(10, `Ítem agregado: ${input.name}`, 5);
    }
    return res;
  }

  async function handleUseInventoryItem(id: string) {
    const res = await recordItemUse(id, 10);
    if (!res.error && res.item) {
      await awardXp(5, `Uso registrado: ${res.item.name}`, 0);
    }
  }

  async function handleRepairInventoryItem(
    item: InventoryItem,
    chestId: string | null,
    cost: number
  ) {
    const res = await repairItem(item.id);
    if (!res.error) {
      if (cost > 0 && chestId) {
        const today = new Date().toISOString().split("T")[0];
        await addTransaction({
          type: "expense",
          amount: cost,
          description: `Reparación/reposición: ${item.name}`,
          date: today,
          chest_id: chestId,
        });
      }
      await awardXp(15, `Ítem restaurado: ${item.name}`, 5);
      await runAutoTrigger("inventory_repair");
    }
  }

  async function handleDeleteInventoryItem(id: string) {
    await deleteItem(id);
  }

  async function handleRedeemReward(
    reward: ShopReward
  ): Promise<{ error: string | null }> {
    const res = await spendGold(reward.cost);
    if (!res.error) {
      await markShopRewardRedeemed(reward.id);
    }
    return res;
  }

  async function handleCompleteWorkout(params: {
    routine: TrainingRoutine;
    durationSeconds: number;
    exercisesCompleted: number;
    exerciseLogs?: ExerciseLog[];
    bodyWeightKg?: number;
  }) {
    const res = await recordWorkoutSession(params);
    const buildName = CHARACTER_BUILDS[params.routine.build_id].name;
    await awardXp(
      res.xpAwarded,
      `Entrenamiento (${buildName}): ${params.routine.title}`,
      res.goldAwarded
    );
    await runAutoTrigger("training_any");
    return res;
  }

  async function handleDeclareTrialCompleted(
    trialId: string,
    evidenceNote?: string
  ): Promise<{ error: string | null }> {
    const res = await declareTrialCompleted(trialId, evidenceNote);
    if (!res.error && res.trial) {
      await awardXp(
        res.xpAwarded,
        `Prueba superada: ${res.trial.name}`,
        res.goldAwarded
      );
    }
    return { error: res.error };
  }

  const debtsWithXp = {
    ...debts,
    addDebt: handleAddDebt,
    addPayment: handleAddPayment,
  };

  return (
    <div className="bg-surface-container-lowest font-geist text-on-surface antialiased min-h-screen flex flex-col">
      <XpFeedback
        events={xpEvents}
        levelUp={levelUp}
        onDismissLevelUp={dismissLevelUp}
      />

      {/* Top Fixed HUD Bar */}
      <header className="fixed top-0 left-0 w-full z-40 bg-surface-container-lowest/90 backdrop-blur-md border-b border-outline-variant/40">
        <div className="h-16 max-w-7xl mx-auto px-4 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            <PixelSoulHeart className="h-7 w-7 shrink-0 drop-shadow-[0_0_8px_rgba(255,59,92,0.5)]" />
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-space font-bold text-base sm:text-lg tracking-wider text-primary">
                LIFERPG
              </span>
              {mode === "aventura" && (
                <span className="hidden sm:inline-block font-space font-bold text-[9px] tracking-widest px-1.5 py-0.5 bg-surface-container-high text-secondary border border-secondary/40">
                  MODO MAPA
                </span>
              )}
            </div>

            {mode === "gestion" ? (
              <div className="hidden md:flex items-center gap-2 pl-3 border-l border-outline-variant/50">
                <span className="font-space font-bold text-[10px] tracking-widest px-2 py-0.5 bg-surface-container-high text-secondary border border-secondary/30">
                  LV {stats.level} AVENTURERO
                </span>
                <span className="font-space font-bold text-[10px] tracking-widest px-2 py-0.5 bg-surface-container-high text-primary border border-primary/30">
                  XP: {stats.xp}/{xpNext}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-outline-variant/50 font-space font-bold text-[10px] tracking-wider tabular-nums min-w-0">
                <span className="text-secondary whitespace-nowrap">
                  LV {stats.level}
                </span>
                <span className="hidden sm:inline text-on-surface-variant whitespace-nowrap">
                  EXP {stats.xp}/{xpNext}
                </span>
                <span className="text-outline-variant">·</span>
                <span className="text-primary whitespace-nowrap">
                  {stats.adventurer_gold.toLocaleString("en-US")} G
                </span>
                <span className="text-outline-variant">·</span>
                <span className="text-tertiary whitespace-nowrap">
                  RACHA {stats.streak_days}D
                </span>
              </div>
            )}
          </div>

          {mode === "gestion" && (
            <nav className="hidden lg:flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveTab("hoy")}
                className={`font-space text-xs tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentTab === "hoy"
                    ? "text-primary font-bold border-b-2 border-primary pb-0.5"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                HOY
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("mapa")}
                className={`font-space text-xs tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentTab === "mapa"
                    ? "text-primary font-bold border-b-2 border-primary pb-0.5"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                MAPA
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("contable")}
                className={`font-space text-xs tracking-wider transition-colors cursor-pointer ${
                  currentTab === "contable"
                    ? "text-primary font-bold border-b-2 border-primary pb-0.5"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                CONTABLE
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("inventario")}
                className={`font-space text-xs tracking-wider transition-colors cursor-pointer ${
                  currentTab === "inventario"
                    ? "text-primary font-bold border-b-2 border-primary pb-0.5"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                INVENTARIO
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("misiones")}
                className={`font-space text-xs tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentTab === "misiones"
                    ? "text-primary font-bold border-b-2 border-primary pb-0.5"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                MISIONES
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("entrenamiento")}
                className={`font-space text-xs tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentTab === "entrenamiento"
                    ? "text-primary font-bold border-b-2 border-primary pb-0.5"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                ENTRENAMIENTO
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tienda")}
                className={`font-space text-xs tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentTab === "tienda"
                    ? "text-primary font-bold border-b-2 border-primary pb-0.5"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                TIENDA
              </button>
            </nav>
          )}

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <OfflineIndicator />
            <PWAInstallButton />
            {mode === "gestion" && (
              <>
                <button
                  type="button"
                  aria-label="Audio Toggle"
                  aria-pressed={bgmEnabled}
                  title={
                    bgmEnabled
                      ? "Música chiptune Dark World activa (clic para silenciar)"
                      : "Música chiptune silenciada (clic para activar)"
                  }
                  onClick={handleToggleBgm}
                  className={`flex items-center gap-1.5 px-2.5 py-1 border transition-colors cursor-pointer ${
                    bgmEnabled
                      ? "bg-surface-container-high border-secondary/60 text-secondary"
                      : "bg-surface-container border-outline-variant/60 text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {bgmEnabled ? "volume_up" : "volume_off"}
                  </span>
                  <span className="font-space font-bold text-[10px] tracking-widest hidden sm:inline">
                    BGM: {bgmEnabled ? "ON" : "OFF"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("perfil")}
                  className={`flex items-center gap-2 px-2.5 py-1 border transition-colors cursor-pointer ${
                    currentTab === "perfil"
                      ? "bg-surface-container-high border-primary text-primary shadow-[0_0_12px_rgba(255,226,133,0.3)]"
                      : "bg-surface-container border-outline-variant/60 text-on-surface hover:border-primary/60 hover:text-primary"
                  }`}
                  title="Ver Perfil Completo"
                >
                  {userProfile.avatar_url ? (
                    <img
                      src={userProfile.avatar_url}
                      alt="Perfil"
                      className="w-6 h-6 object-cover border border-primary/70"
                    />
                  ) : (
                    <span className="w-6 h-6 bg-primary flex items-center justify-center text-on-primary">
                      <span className="material-symbols-outlined text-[16px]">
                        person
                      </span>
                    </span>
                  )}
                  <span className="font-space font-bold text-[10px] tracking-widest">
                    PERFIL
                  </span>
                </button>
              </>
            )}
            <SystemMenu
              mode={mode}
              activeTab={currentTab}
              bgmEnabled={bgmEnabled}
              worldLogCount={logEntries.length}
              onChangeMode={handleChangeUsageMode}
              onToggleBgm={handleToggleBgm}
              onNavigateTab={setActiveTab}
              onOpenWorldLog={() => setHoyWorldLogOpen(true)}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      </header>

      {/* Main Neo-Retro Dark World Canvas */}
      <main className="w-full flex-1 pt-16 bg-surface-container-lowest">
        <div className="w-full relative px-4 lg:px-8 py-6 flex flex-col items-center overflow-hidden">
          <div className="absolute inset-0 pointer-events-none opacity-30 bg-[linear-gradient(rgba(18,14,36,0)_50%,rgba(5,4,10,0.75)_50%)] bg-[length:100%_4px] z-0" />
          <div className="absolute -top-24 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none mix-blend-screen" />
          <div className="absolute top-1/2 -right-24 w-80 h-80 bg-secondary/10 rounded-full blur-3xl pointer-events-none mix-blend-screen" />
          <div className="absolute bottom-10 left-10 w-96 h-96 bg-tertiary-container/10 rounded-full blur-3xl pointer-events-none mix-blend-screen" />

          {/* Centered Master RPG Container */}
          <div
            className={`w-full flex flex-col gap-6 relative z-10 ${
              mode === "aventura" ? "max-w-[1200px]" : "max-w-[1024px]"
            }`}
          >
            {mode === "gestion" && (
              <>
                <Header
                  userEmail={userEmail}
                  displayName={userProfile.display_name}
                  avatarUrl={userProfile.avatar_url}
                  balance={balance}
                  totalIncome={totalIncome}
                  totalExpenses={totalExpenses}
                  level={stats.level}
                  xp={stats.xp}
                  xpNext={xpNext}
                  streakDays={stats.streak_days}
                  adventurerGold={stats.adventurer_gold}
                  rankTitle={rankTitle}
                  onOpenProfile={() => setActiveTab("perfil")}
                />

                <Tabs
                  activeTab={currentTab}
                  onChange={setActiveTab}
                  activeMissionsCount={dueTodayMissions.length}
                  adventurerGold={stats.adventurer_gold}
                />
              </>
            )}

            {currentTab === "hoy" && (
              <HoyView
                userId={userId}
                playerName={userProfile.display_name}
                stats={stats}
                dueTodayMissions={dueTodayMissions}
                missionsLoading={missionsLoading}
                onCompleteMission={handleCompleteMission}
                onAdvanceMission={handleAdvanceMission}
                activeBuild={activeBuild}
                equippedSubclasses={equippedSubclasses}
                customRoutines={customRoutines}
                trainingLogs={trainingLogs}
                trialCompletions={trialCompletions}
                inventoryItems={inventoryItems}
                chests={chests}
                availablePercentage={availablePercentage}
                activeLocation={activeLocation}
                worldLogCount={logEntries.length}
                onOpenWorldLog={() => setHoyWorldLogOpen(true)}
                guildAvailableCount={guildMissions.availableMissions.length}
                vitalitySummary={playerVitality.summary}
                stagedEncounterMonsterName={
                  combatSession.preparedSummary &&
                  combatSession.preparedSummary.status !== "resolved"
                    ? combatSession.preparedSummary.monsterName
                    : null
                }
              />
            )}

            {currentTab === "mapa" && (
              <Suspense
                fallback={
                  <div className="py-12 text-center font-space text-xs text-on-surface-variant animate-pulse">
                    Cargando mapa del mundo...
                  </div>
                }
              >
                <MapaView
                  userId={userId}
                  usageMode={mode}
                  guildMissionsLoading={guildMissions.loading}
                  availableGuildMissions={guildMissions.availableMissions}
                  acceptedGuildMissions={guildMissions.acceptedMissions}
                  vitalitySummary={playerVitality.summary}
                  preparedCombatSummary={combatSession.preparedSummary}
                  combatActionError={combatSession.actionError}
                  onAcceptGuildMission={combatSession.startEncounter}
                  onAbandonStagedEncounter={combatSession.abandonEncounter}
                />
              </Suspense>
            )}

            {currentTab === "contable" && (
              <div className="flex flex-col gap-6">
                <ChestsView
                  chests={chests}
                  colors={colors}
                  loading={chestsLoading}
                  error={chestsError}
                  availablePercentage={availablePercentage}
                  addChest={handleAddChest}
                  updateChest={updateChest}
                  deleteChest={deleteChest}
                />
                <ContableView
                  transactions={transactions}
                  chests={chests}
                  loading={loading}
                  error={error}
                  addTransaction={handleAddTransaction}
                  addTransactionGroup={handleAddTransactionGroup}
                  deleteTransaction={deleteTransaction}
                  debts={debtsWithXp}
                  reloadTransactions={reload}
                />
              </div>
            )}

            {currentTab === "inventario" && (
              <InventarioView
                items={inventoryItems}
                criticalCount={criticalItems.length}
                averageDurability={averageDurability}
                chests={chests}
                loading={inventoryLoading}
                error={inventoryError}
                onAddItem={handleAddInventoryItem}
                onUpdateItem={updateItem}
                onUseItem={handleUseInventoryItem}
                onRepairItem={handleRepairInventoryItem}
                onDeleteItem={handleDeleteInventoryItem}
              />
            )}

            {currentTab === "misiones" && (
              <MisionesView
                dueTodayMissions={dueTodayMissions}
                upcomingMissions={upcomingMissions}
                pausedMissions={pausedMissions}
                completedMissions={completedMissions}
                loading={missionsLoading}
                error={missionsError}
                reminders={{
                  supported: missionReminders.supported,
                  permission: missionReminders.permission,
                  enabled: missionReminders.enabled,
                  scheduledTodayCount: missionReminders.scheduledTodayCount,
                  lastNotifiedInfo: missionReminders.lastNotifiedInfo,
                  onToggle: async () => {
                    await missionReminders.toggleReminders();
                  },
                  onTest: missionReminders.sendTestReminder,
                }}
                onAddMission={addMission}
                onAdvanceMission={handleAdvanceMission}
                onCompleteMission={handleCompleteMission}
                onToggleSubtask={handleToggleSubtask}
                onTogglePause={handleTogglePauseMission}
                onDeleteMission={handleDeleteMission}
                openNewMissionSignal={Boolean(navParams?.openNewMission)}
                onConsumeOpenNewMission={clearNavParams}
                activeLocation={activeLocation}
              />
            )}

            {currentTab === "entrenamiento" && (
              <Suspense
                fallback={
                  <div className="py-12 text-center font-space text-xs text-on-surface-variant animate-pulse">
                    Cargando módulo de entrenamiento...
                  </div>
                }
              >
                <EntrenamientoView
                  key={`training-${launchNonce}`}
                  activeBuild={activeBuild}
                  equippedSubclasses={equippedSubclasses}
                  subclassSessions={subclassSessions}
                  bodyWeightKg={bodyWeightKg}
                  customRoutines={customRoutines}
                  logs={trainingLogs}
                  personalRecords={personalRecords}
                  trialCompletions={trialCompletions}
                  unlockedTitles={unlockedTitles}
                  sessionsByBuild={sessionsByBuild}
                  masteryPointsByBuild={masteryPointsByBuild}
                  loading={trainingLoading}
                  onSelectBuild={selectBuild}
                  onSelectSubclass={selectSubclass}
                  onUpdateBodyWeight={updateBodyWeightKg}
                  onAddRoutine={addCustomRoutine}
                  onDeleteRoutine={deleteCustomRoutine}
                  getLastExerciseSession={getLastExerciseSession}
                  onCompleteWorkout={handleCompleteWorkout}
                  onDeclareTrialCompleted={handleDeclareTrialCompleted}
                  onSendRoutineToMissions={addMission}
                  pendingLaunch={
                    navParams?.routineId
                      ? {
                          routineId: navParams.routineId,
                          buildId: navParams.buildId,
                          autoStart: navParams.autoStart,
                        }
                      : null
                  }
                  onConsumePendingLaunch={clearNavParams}
                  onArenaActiveChange={setIsTrainingArenaActive}
                  activeLocation={activeLocation}
                />
              </Suspense>
            )}

            {currentTab === "tienda" && (
              <ShopView
                rewards={shopRewards}
                adventurerGold={stats.adventurer_gold}
                loading={shopLoading}
                onAddReward={addShopReward}
                onRedeemReward={handleRedeemReward}
                onDeleteReward={deleteShopReward}
              />
            )}

            {currentTab === "perfil" && (
              <Suspense
                fallback={
                  <div className="py-12 text-center font-space text-xs text-on-surface-variant animate-pulse">
                    Cargando perfil del aventurero...
                  </div>
                }
              >
                <PerfilView
                  userEmail={userEmail}
                  profile={userProfile}
                  profileLoading={profileLoading}
                  uploadingAvatar={uploadingAvatar}
                  onSaveProfile={saveProfileDetails}
                  onUploadAvatar={uploadAvatar}
                  onRemoveAvatar={removeAvatar}
                  stats={stats}
                  xpNext={xpNext}
                  rankTitle={rankTitle}
                  balance={balance}
                  totalIncome={totalIncome}
                  totalExpenses={totalExpenses}
                  chests={chests}
                  debts={debts.debts}
                  inventoryItems={inventoryItems}
                  criticalItemsCount={criticalItems.length}
                  averageDurability={averageDurability}
                  dueTodayCount={dueTodayMissions.length}
                  upcomingCount={upcomingMissions.length}
                  pausedCount={pausedMissions.length}
                  completedMissions={completedMissions}
                  shopRewards={shopRewards}
                  activeBuild={activeBuild}
                  equippedSubclasses={equippedSubclasses}
                  subclassSessions={subclassSessions}
                  bodyWeightKg={bodyWeightKg}
                  trainingLogs={trainingLogs}
                  personalRecords={personalRecords}
                  trialCompletions={trialCompletions}
                  unlockedTitles={unlockedTitles}
                  sessionsByBuild={sessionsByBuild}
                  masteryPointsByBuild={masteryPointsByBuild}
                  onNavigateTab={setActiveTab}
                />
              </Suspense>
            )}
          </div>
        </div>
      </main>

      <QuickAddFab
        hidden={isTrainingArenaActive}
        chests={chests}
        transactions={transactions}
        inventoryItems={inventoryItems}
        onUseInventoryItem={handleUseInventoryItem}
        onAddTransaction={handleAddTransaction}
        onAddTransactionGroup={handleAddTransactionGroup}
        dueTodayMissions={dueTodayMissions}
        onCompleteMission={handleCompleteMission}
        activeBuild={activeBuild}
        equippedSubclasses={equippedSubclasses}
        customRoutines={customRoutines}
        trainingLogs={trainingLogs}
        trialCompletions={trialCompletions}
      />

      <WorldLogModal
        userId={userId}
        isOpen={hoyWorldLogOpen}
        entries={logEntries}
        loading={logLoading}
        onClose={() => setHoyWorldLogOpen(false)}
      />

      <UsageModeWelcomeModal
        isOpen={needsInitialSelection}
        initialMode={mode}
        onConfirm={handleChangeUsageMode}
        onSkip={skipInitialSelection}
      />

      <AppFooter reserveFabSpace={!isTrainingArenaActive} />
    </div>
  );
}

export default App;