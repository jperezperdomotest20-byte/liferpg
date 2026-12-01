import { useEffect, useMemo, useState } from "react";
import { useNavigation } from "../context/navigationStore";
import { useUIOverlay } from "../context/uiOverlayStore";
import type { Chest } from "../hooks/useChests";
import type { InventoryItem } from "../hooks/useInventory";
import type { Mission } from "../hooks/useMissions";
import type { TrainingLog } from "../hooks/useTraining";
import type {
  GroupedTransactionInput,
  NewTransaction,
  Transaction,
} from "../hooks/useTransactions";
import { getLocalDateStr, QUEST_RANKS, calculateMissionRewards } from "../utils/questBalance";
import {
  CHARACTER_BUILDS,
  type BuildId,
  type TrainingRoutine,
} from "../utils/trainingBuilds";
import type { SubclassId, TrialCompletion } from "../utils/trainingDomain";
import { getSuggestedTraining } from "../utils/hoySelectors";

type QuickActionMode =
  | "expense"
  | "income"
  | "mission"
  | "training"
  | "backpack"
  | "history"
  | null;

interface QuickAddFabProps {
  hidden?: boolean;
  chests: Chest[];
  transactions: Transaction[];
  inventoryItems: InventoryItem[];
  onUseInventoryItem: (id: string) => Promise<void>;
  onAddTransaction: (input: NewTransaction) => Promise<{ error: string | null }>;
  onAddTransactionGroup: (
    input: GroupedTransactionInput
  ) => Promise<{ error: string | null }>;
  dueTodayMissions: Mission[];
  onCompleteMission: (id: string) => Promise<void>;
  activeBuild: BuildId;
  equippedSubclasses: Partial<Record<BuildId, SubclassId>>;
  customRoutines: TrainingRoutine[];
  trainingLogs: TrainingLog[];
  trialCompletions: TrialCompletion[];
}

function PixelSparkIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="7" y="2" width="2" height="12" fill="currentColor" />
      <rect x="2" y="7" width="12" height="2" fill="currentColor" />
      <rect x="6" y="6" width="4" height="4" fill="#5de6ff" />
    </svg>
  );
}

function detectExternalModalOpen(): boolean {
  if (typeof document === "undefined") return false;
  const overlays = document.querySelectorAll(
    '[role="dialog"]:not([data-quick-fab="true"]), [aria-modal="true"]:not([data-quick-fab="true"]), .fixed.inset-0:not([data-quick-fab="true"])'
  );
  return overlays.length > 0;
}

function useExternalModalOpen(): boolean {
  const [hasExternalModal, setHasExternalModal] = useState<boolean>(() =>
    detectExternalModalOpen()
  );

  useEffect(() => {
    const check = () => {
      setHasExternalModal(detectExternalModalOpen());
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "role", "aria-modal"],
    });
    return () => observer.disconnect();
  }, []);

  return hasExternalModal;
}

function QuickAddFab({
  hidden = false,
  chests,
  transactions,
  inventoryItems,
  onUseInventoryItem,
  onAddTransaction,
  onAddTransactionGroup,
  dueTodayMissions,
  onCompleteMission,
  activeBuild,
  equippedSubclasses,
  customRoutines,
  trainingLogs,
  trialCompletions,
}: QuickAddFabProps) {
  const { navigateTo } = useNavigation();
  const { hasOpenModal: hasTrackedModal } = useUIOverlay();
  const hasDomModal = useExternalModalOpen();
  const hasExternalModal = hasTrackedModal || hasDomModal;
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState<QuickActionMode>(null);

  // Transaction quick form state
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [selectedChestId, setSelectedChestId] = useState<string | null>(null);
  const [distributeAuto, setDistributeAuto] = useState(true);
  const [txError, setTxError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Mission / Backpack quick state
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [usingItemId, setUsingItemId] = useState<string | null>(null);

  const backpackItems = useMemo(
    () =>
      inventoryItems.filter(
        (item) => (item.storage_location ?? "mochila") === "mochila"
      ),
    [inventoryItems]
  );
  const recentTransactions = useMemo(
    () => transactions.slice(0, 5),
    [transactions]
  );

  useEffect(() => {
    if (!menuOpen && mode === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (mode !== null) {
        setMode(null);
        setTxError(null);
      } else if (menuOpen) {
        setMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, mode]);

  // Training quick selector state
  const suggested = useMemo(
    () =>
      getSuggestedTraining({
        activeBuild,
        equippedSubclasses,
        customRoutines,
        logs: trainingLogs,
        trialCompletions,
      }),
    [activeBuild, equippedSubclasses, customRoutines, trainingLogs, trialCompletions]
  );

  const availableRoutines = useMemo(() => {
    const buildSpec = CHARACTER_BUILDS[activeBuild];
    const subSpec = suggested.subclassSpec;
    const pool: TrainingRoutine[] = [
      suggested.routine,
      ...(subSpec?.routines ?? []),
      ...buildSpec.defaultRoutines,
      ...customRoutines.filter((r) => r.build_id === activeBuild),
    ];
    const seen = new Set<string>();
    return pool.filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  }, [activeBuild, customRoutines, suggested.routine, suggested.subclassSpec]);

  const [selectedRoutineId, setSelectedRoutineId] = useState<string>(
    suggested.routine.id
  );

  const effectiveChestId =
    selectedChestId && chests.some((c) => c.id === selectedChestId)
      ? selectedChestId
      : chests[0]?.id ?? null;

  const totalPercentage = chests.reduce((acc, c) => acc + c.percentage, 0);
  const percentagesValid =
    chests.length > 0 && Math.abs(totalPercentage - 100) < 0.01;

  const effectiveRoutine =
    availableRoutines.find((r) => r.id === selectedRoutineId) ??
    suggested.routine;

  function openAction(nextMode: Exclude<QuickActionMode, null>) {
    setMenuOpen(false);
    setTxError(null);
    setAmount("");
    setDescription("");
    setDistributeAuto(percentagesValid);
    if (nextMode === "training") {
      setSelectedRoutineId(suggested.routine.id);
    }
    setMode(nextMode);
  }

  function closeModal() {
    setMode(null);
    setTxError(null);
  }

  async function handleTransactionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode !== "expense" && mode !== "income") return;
    setTxError(null);

    const parsed = parseFloat(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setTxError("Ingresá un monto mayor a 0.");
      return;
    }
    if (!description.trim()) {
      setTxError("Escribí una breve descripción.");
      return;
    }

    const today = getLocalDateStr();
    setSubmitting(true);

    if (mode === "expense") {
      if (!effectiveChestId) {
        setSubmitting(false);
        setTxError("Creá o elegí un cofre primero.");
        return;
      }
      const res = await onAddTransaction({
        type: "expense",
        amount: parsed,
        description: description.trim(),
        date: today,
        chest_id: effectiveChestId,
      });
      setSubmitting(false);
      if (res.error) {
        setTxError(res.error);
        return;
      }
      closeModal();
      return;
    }

    // mode === "income"
    if (distributeAuto && chests.length > 0) {
      if (!percentagesValid) {
        setSubmitting(false);
        setTxError(
          `Los cofres suman ${totalPercentage}%. Desactivá el reparto o ajustalos al 100%.`
        );
        return;
      }
      const parts = chests
        .filter((c) => c.percentage > 0)
        .map((c) => ({
          chest_id: c.id as string | null,
          amount: (parsed * c.percentage) / 100,
        }));
      const assigned = parts.reduce((acc, p) => acc + p.amount, 0);
      if (parsed - assigned > 0.01) {
        parts.push({ chest_id: null, amount: parsed - assigned });
      }
      const res = await onAddTransactionGroup({
        type: "income",
        description: description.trim(),
        date: today,
        parts,
      });
      setSubmitting(false);
      if (res.error) {
        setTxError(res.error);
        return;
      }
      closeModal();
      return;
    }

    if (!effectiveChestId && chests.length > 0) {
      setSubmitting(false);
      setTxError("Elegí un cofre destino.");
      return;
    }

    const res = await onAddTransaction({
      type: "income",
      amount: parsed,
      description: description.trim(),
      date: today,
      chest_id: effectiveChestId,
    });
    setSubmitting(false);
    if (res.error) {
      setTxError(res.error);
      return;
    }
    closeModal();
  }

  async function handleQuickCompleteMission(id: string) {
    setCompletingId(id);
    await onCompleteMission(id);
    setCompletingId(null);
  }

  async function handleQuickUseBackpackItem(id: string) {
    setUsingItemId(id);
    await onUseInventoryItem(id);
    setUsingItemId(null);
  }

  function handleLaunchWorkout() {
    const routine = effectiveRoutine;
    closeModal();
    navigateTo("entrenamiento", {
      routineId: routine.id,
      buildId: routine.build_id,
      autoStart: true,
    });
  }

  if (hidden || (hasExternalModal && mode === null)) {
    return null;
  }

  return (
    <>
      {/* Backdrop when FAB speed-dial menu is expanded */}
      {menuOpen && (
        <div
          data-quick-fab="true"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] z-40"
          aria-hidden="true"
        />
      )}

      {/* Floating Speed Dial Container */}
      <div
        data-quick-fab="true"
        className="fixed z-40 bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] sm:bottom-6 sm:right-6 flex flex-col items-end gap-2.5"
      >
        {menuOpen && (
          <div className="flex flex-col items-end gap-2 mb-1 max-h-[75vh] overflow-y-auto pr-0.5">
            <button
              type="button"
              onClick={() => openAction("expense")}
              className="flex items-center gap-2.5 px-3.5 py-2 bg-surface-container-high border border-error/70 text-error shadow-lg hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
            >
              <span className="font-space font-bold text-xs tracking-wider">
                GASTO RÁPIDO
              </span>
              <span className="material-symbols-outlined text-[18px]">
                remove_circle
              </span>
            </button>

            <button
              type="button"
              onClick={() => openAction("income")}
              className="flex items-center gap-2.5 px-3.5 py-2 bg-surface-container-high border border-secondary/70 text-secondary shadow-lg hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
            >
              <span className="font-space font-bold text-xs tracking-wider">
                INGRESO RÁPIDO
              </span>
              <span className="material-symbols-outlined text-[18px]">
                add_circle
              </span>
            </button>

            <button
              type="button"
              onClick={() => openAction("mission")}
              className="flex items-center gap-2.5 px-3.5 py-2 bg-surface-container-high border border-primary/70 text-primary shadow-lg hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
            >
              <span className="font-space font-bold text-xs tracking-wider">
                COMPLETAR MISIÓN ({dueTodayMissions.length})
              </span>
              <span className="material-symbols-outlined text-[18px]">
                task_alt
              </span>
            </button>

            <button
              type="button"
              onClick={() => openAction("training")}
              className="flex items-center gap-2.5 px-3.5 py-2 bg-surface-container-high border border-tertiary/70 text-tertiary shadow-lg hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
            >
              <span className="font-space font-bold text-xs tracking-wider">
                INICIAR ENTRENAMIENTO
              </span>
              <span className="material-symbols-outlined text-[18px]">
                fitness_center
              </span>
            </button>

            <button
              type="button"
              onClick={() => openAction("backpack")}
              className="flex items-center gap-2.5 px-3.5 py-2 bg-surface-container-high border border-secondary/70 text-secondary shadow-lg hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
            >
              <span className="font-space font-bold text-xs tracking-wider">
                MOCHILA ({backpackItems.length})
              </span>
              <span className="material-symbols-outlined text-[18px]">
                backpack
              </span>
            </button>

            <button
              type="button"
              onClick={() => openAction("history")}
              className="flex items-center gap-2.5 px-3.5 py-2 bg-surface-container-high border border-outline text-on-surface shadow-lg hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
            >
              <span className="font-space font-bold text-xs tracking-wider">
                HISTORIAL CORTO
              </span>
              <span className="material-symbols-outlined text-[18px]">
                history
              </span>
            </button>
          </div>
        )}

        <button
          type="button"
          aria-label={menuOpen ? "Cerrar acciones rápidas" : "Acción rápida"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className={`w-13 h-13 sm:w-14 sm:h-14 border-2 flex items-center justify-center shadow-[0_0_24px_rgba(255,226,133,0.35)] transition-transform active:scale-95 cursor-pointer ${
            menuOpen
              ? "bg-surface-container-high border-error text-error rotate-45"
              : "bg-primary border-primary text-on-primary hover:brightness-110"
          }`}
        >
          <PixelSparkIcon className="w-7 h-7" />
        </button>
      </div>

      {/* Lightweight Quick Action Modals */}
      {mode !== null && (
        <div
          data-quick-fab="true"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-md bg-surface-container-low border-2 border-primary p-5 shadow-[0_0_32px_rgba(255,226,133,0.28)] flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/40">
              <h3 className="font-space font-bold text-sm sm:text-base text-primary tracking-wider">
                {mode === "expense"
                  ? "QUICK-ADD · NUEVO GASTO"
                  : mode === "income"
                  ? "QUICK-ADD · NUEVO INGRESO"
                  : mode === "mission"
                  ? "QUICK-ADD · COMPLETAR MISIÓN"
                  : mode === "training"
                  ? "QUICK-ADD · ENTRENAR AHORA"
                  : mode === "backpack"
                  ? "QUICK-ADD · MOCHILA"
                  : "QUICK-ADD · HISTORIAL CORTO"}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="text-outline hover:text-error font-space text-sm px-1.5 py-0.5 cursor-pointer"
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            {(mode === "expense" || mode === "income") && (
              <form
                onSubmit={(e) => {
                  void handleTransactionSubmit(e);
                }}
                className="flex flex-col gap-3.5"
              >
                <div>
                  <label
                    htmlFor="qa-amount"
                    className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1"
                  >
                    MONTO EN ORO
                  </label>
                  <input
                    id="qa-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    autoFocus
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-surface-container-lowest border border-outline-variant/60 px-3 py-2 font-space font-bold text-sm text-primary focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="qa-desc"
                    className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1"
                  >
                    DESCRIPCIÓN
                  </label>
                  <input
                    id="qa-desc"
                    type="text"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      mode === "expense"
                        ? "Ej. Café, transporte, comida..."
                        : "Ej. Sueldo, venta, cobro..."
                    }
                    className="w-full bg-surface-container-lowest border border-outline-variant/60 px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-secondary"
                  />
                </div>

                {mode === "income" && chests.length > 0 && (
                  <label className="flex items-center gap-2 bg-surface-container border border-outline-variant/40 p-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={distributeAuto}
                      onChange={(e) => setDistributeAuto(e.target.checked)}
                      className="accent-primary"
                    />
                    <span className="font-space font-bold text-[10px] text-on-surface tracking-wider">
                      REPARTIR AUTOMÁTICO EN COFRES ({totalPercentage}%)
                    </span>
                  </label>
                )}

                {(mode === "expense" || !distributeAuto) && chests.length > 0 && (
                  <div>
                    <span className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1.5">
                      {mode === "expense" ? "COFRE ORIGEN" : "COFRE DESTINO"}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {chests.map((c) => {
                        const selected = effectiveChestId === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedChestId(c.id)}
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-space font-bold cursor-pointer ${
                              selected
                                ? "bg-surface-container-high border-primary text-primary"
                                : "bg-surface-container-lowest border-outline-variant/50 text-on-surface-variant opacity-75 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={c.icon}
                              alt={c.name}
                              className="w-4 h-4 object-contain"
                              style={{ imageRendering: "pixelated" }}
                            />
                            <span>{c.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {txError && (
                  <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
                    ⚠ {txError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full py-2.5 font-space font-bold text-xs tracking-wider transition-all cursor-pointer disabled:opacity-50 ${
                    mode === "expense"
                      ? "bg-error text-on-error hover:brightness-110"
                      : "bg-secondary text-on-secondary hover:brightness-110"
                  }`}
                >
                  {submitting
                    ? "GUARDANDO..."
                    : mode === "expense"
                    ? "REGISTRAR GASTO"
                    : "REGISTRAR INGRESO"}
                </button>
              </form>
            )}

            {mode === "mission" && (
              <div className="flex flex-col gap-3">
                {dueTodayMissions.length === 0 ? (
                  <div className="bg-surface-container border border-outline-variant/40 p-4 text-center space-y-3">
                    <p className="font-space text-xs text-on-surface-variant">
                      No tenés misiones pendientes para hoy.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        closeModal();
                        navigateTo("misiones", { openNewMission: true });
                      }}
                      className="px-4 py-2 bg-secondary text-on-secondary font-space font-bold text-xs tracking-wider cursor-pointer"
                    >
                      + CREAR NUEVA MISIÓN
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {dueTodayMissions.map((m) => {
                      const rankSpec = QUEST_RANKS[m.rank] ?? QUEST_RANKS.D;
                      const rewards = calculateMissionRewards(
                        m.rank,
                        m.routine_streak
                      );
                      const isBusy = completingId === m.id;
                      return (
                        <li
                          key={m.id}
                          className="bg-surface-container border border-outline-variant/50 p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span
                                className={`font-space font-bold text-[9px] px-1 py-0.5 ${rankSpec.badgeClass}`}
                              >
                                {m.rank}
                              </span>
                              <span className="font-space font-bold text-[10px] text-primary">
                                +{rewards.xp} XP · +{rewards.gold} G
                              </span>
                            </div>
                            <p className="font-space text-xs text-on-surface truncate">
                              {m.title}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              void handleQuickCompleteMission(m.id);
                            }}
                            className="px-3 py-1.5 bg-primary text-on-primary font-space font-bold text-[10px] tracking-wider hover:brightness-110 disabled:opacity-50 shrink-0 cursor-pointer"
                          >
                            {isBusy ? "..." : "✓ COMPLETAR"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {mode === "training" && (
              <div className="flex flex-col gap-3.5">
                <p className="font-geist text-xs text-on-surface-variant">
                  Elegí una rutina de tu build{" "}
                  <strong className="text-primary">
                    {CHARACTER_BUILDS[activeBuild].name}
                  </strong>{" "}
                  para entrar directo a la Arena:
                </p>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {availableRoutines.map((r) => {
                    const selected = effectiveRoutine.id === r.id;
                    const isRec = r.id === suggested.routine.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedRoutineId(r.id)}
                        className={`w-full text-left p-2.5 border transition-colors cursor-pointer ${
                          selected
                            ? "bg-surface-container-high border-primary text-primary"
                            : "bg-surface-container border-outline-variant/50 text-on-surface hover:border-secondary"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-space font-bold text-xs truncate">
                            {r.title}
                          </span>
                          <span className="font-space font-bold text-[9px] px-1.5 py-0.5 bg-surface-container-lowest border border-outline-variant/50 text-secondary shrink-0">
                            {isRec ? "SUGERIDA" : `~${r.estimatedMinutes}M`}
                          </span>
                        </div>
                        <span className="block font-geist text-[11px] text-on-surface-variant mt-0.5 truncate">
                          {r.focus} · {r.exercises.length} ejercicios
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleLaunchWorkout}
                  className="w-full py-3 bg-primary text-on-primary font-space font-bold text-xs tracking-wider flex items-center justify-center gap-2 hover:brightness-110 cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    play_arrow
                  </span>
                  <span>EMPEZAR EN ARENA</span>
                </button>
              </div>
            )}

            {mode === "backpack" && (
              <div className="flex flex-col gap-3">
                {backpackItems.length === 0 ? (
                  <div className="bg-surface-container border border-outline-variant/40 p-4 text-center space-y-3">
                    <p className="font-space text-xs text-on-surface-variant">
                      Tu mochila diaria está vacía. Marcá ítems como &ldquo;Mochila&rdquo; desde Inventario.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        closeModal();
                        navigateTo("inventario");
                      }}
                      className="min-h-[40px] px-4 py-2 bg-secondary text-on-secondary font-space font-bold text-xs tracking-wider cursor-pointer"
                    >
                      IR A INVENTARIO
                    </button>
                  </div>
                ) : (
                  <>
                    <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {backpackItems.map((item) => {
                        const isBusy = usingItemId === item.id;
                        const isCritical = item.durability <= 30;
                        const barColor =
                          item.durability > 70
                            ? "bg-secondary"
                            : item.durability > 30
                            ? "bg-primary"
                            : "bg-error";
                        return (
                          <li
                            key={item.id}
                            className="bg-surface-container border border-outline-variant/50 p-2.5 flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-space font-bold text-xs text-on-surface truncate">
                                  {item.name}
                                </span>
                                <span
                                  className={`font-space font-bold text-[10px] tabular-nums shrink-0 ${
                                    isCritical ? "text-error" : "text-primary"
                                  }`}
                                >
                                  {item.durability}%
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-surface-container-lowest border border-outline-variant/40 overflow-hidden">
                                <div
                                  className={`h-full transition-all ${barColor}`}
                                  style={{ width: `${item.durability}%` }}
                                />
                              </div>
                              <p className="font-geist text-[11px] text-on-surface-variant truncate">
                                {item.location} · Usos: {item.uses_count}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={isBusy || item.durability === 0}
                              onClick={() => {
                                void handleQuickUseBackpackItem(item.id);
                              }}
                              className="min-h-[40px] px-3 py-1.5 bg-surface-container-lowest border border-secondary/70 text-secondary hover:bg-secondary hover:text-on-secondary disabled:opacity-40 font-space font-bold text-[10px] tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {isBusy ? "..." : "USAR (-10%)"}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        closeModal();
                        navigateTo("inventario");
                      }}
                      className="min-h-[40px] w-full py-2 bg-surface-container border border-outline-variant/60 text-secondary hover:border-secondary font-space font-bold text-[11px] tracking-wider cursor-pointer"
                    >
                      VER INVENTARIO COMPLETO →
                    </button>
                  </>
                )}
              </div>
            )}

            {mode === "history" && (
              <div className="flex flex-col gap-3">
                {recentTransactions.length === 0 ? (
                  <div className="bg-surface-container border border-outline-variant/40 p-4 text-center space-y-3">
                    <p className="font-space text-xs text-on-surface-variant">
                      Todavía no hay movimientos registrados.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        closeModal();
                        navigateTo("contable");
                      }}
                      className="min-h-[40px] px-4 py-2 bg-secondary text-on-secondary font-space font-bold text-xs tracking-wider cursor-pointer"
                    >
                      IR A CONTABLE
                    </button>
                  </div>
                ) : (
                  <>
                    <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {recentTransactions.map((tx) => {
                        const chestName =
                          chests.find((c) => c.id === tx.chest_id)?.name ??
                          "Sin cofre";
                        const isIncome = tx.type === "income";
                        return (
                          <li
                            key={tx.id}
                            className="bg-surface-container border border-outline-variant/50 p-2.5 flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-[10px] font-space">
                                <span
                                  className={`font-bold ${
                                    isIncome ? "text-secondary" : "text-error"
                                  }`}
                                >
                                  {isIncome ? "INGRESO" : "GASTO"}
                                </span>
                                <span aria-hidden="true" className="text-outline-variant">
                                  ·
                                </span>
                                <span className="text-on-surface-variant tabular-nums">
                                  {tx.date}
                                </span>
                                <span aria-hidden="true" className="text-outline-variant">
                                  ·
                                </span>
                                <span className="text-outline truncate">
                                  {chestName}
                                </span>
                              </div>
                              <p className="font-geist text-xs text-on-surface truncate mt-0.5">
                                {tx.description}
                              </p>
                            </div>

                            <span
                              className={`font-space font-bold text-xs tabular-nums shrink-0 ${
                                isIncome ? "text-secondary" : "text-error"
                              }`}
                            >
                              {isIncome ? "+" : "-"}$
                              {tx.amount.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        closeModal();
                        navigateTo("contable");
                      }}
                      className="min-h-[40px] w-full py-2 bg-primary text-on-primary font-space font-bold text-xs tracking-wider hover:brightness-110 cursor-pointer"
                    >
                      VER TODO EN CONTABLE →
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default QuickAddFab;
