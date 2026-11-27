import { useState } from "react";
import { WEEKDAY_LABELS } from "../utils/questBalance";
import {
  CHARACTER_BUILDS,
  getRoutineReward,
  type BuildId,
  type EquipmentMode,
} from "../utils/trainingBuilds";
import {
  getSubclassesForBuild,
  getSubclassMastery,
  RANK_TRIALS,
  SUBCLASS_UNLOCK_SESSIONS,
  type SubclassId,
  type SubclassSpec,
  type TrialCompletion,
} from "../utils/trainingDomain";

interface SubclassPanelProps {
  buildId: BuildId;
  buildMasteryPoints: number;
  equippedSubclassId?: SubclassId;
  subclassSessions: Partial<Record<SubclassId, number>>;
  trialCompletions: TrialCompletion[];
  equipmentFilter?: "all" | EquipmentMode;
  onSelectSubclass: (
    buildId: BuildId,
    subclassId: SubclassId | null
  ) => Promise<{ error: string | null }>;
  onOpenTrialsTab: () => void;
}

function SubclassPanel({
  buildId,
  buildMasteryPoints,
  equippedSubclassId,
  subclassSessions,
  trialCompletions,
  equipmentFilter = "all",
  onSelectSubclass,
  onOpenTrialsTab,
}: SubclassPanelProps) {
  const [confirmTarget, setConfirmTarget] = useState<SubclassSpec | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const baseBuild = CHARACTER_BUILDS[buildId];
  const subclasses = getSubclassesForBuild(buildId);
  const isUnlocked = buildMasteryPoints >= SUBCLASS_UNLOCK_SESSIONS;
  const completedTrialIds = new Set(trialCompletions.map((tc) => tc.trial_id));

  async function handleEquipClick(sub: SubclassSpec) {
    if (!isUnlocked || busy) return;
    setSwitchError(null);

    if (equippedSubclassId === sub.id) {
      return;
    }

    if (equippedSubclassId) {
      setConfirmTarget(sub);
      return;
    }

    setBusy(true);
    const res = await onSelectSubclass(buildId, sub.id);
    if (res.error) setSwitchError(res.error);
    setBusy(false);
  }

  async function handleConfirmSwitch() {
    if (!confirmTarget || busy) return;
    setBusy(true);
    const res = await onSelectSubclass(buildId, confirmTarget.id);
    if (res.error) setSwitchError(res.error);
    setConfirmTarget(null);
    setBusy(false);
  }

  async function handleReturnToBase() {
    if (!equippedSubclassId || busy) return;
    setBusy(true);
    await onSelectSubclass(buildId, null);
    setBusy(false);
  }

  const prevSpec = equippedSubclassId
    ? subclasses.find((s) => s.id === equippedSubclassId)
    : undefined;
  const prevSessions = equippedSubclassId
    ? subclassSessions[equippedSubclassId] ?? 0
    : 0;

  return (
    <div className="bg-surface-container border border-outline-variant/50 p-4 lg:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-outline-variant/40">
        <div>
          <div className="text-[11px] font-space text-secondary uppercase tracking-wider">
            Especializaciones de {baseBuild.name}
          </div>
          <h3 className="font-space font-bold text-sm text-primary mt-0.5">
            {isUnlocked
              ? equippedSubclassId
                ? `Evolución activa: ${prevSpec?.name ?? ""}`
                : "Subclases desbloqueadas (Elegí tu evolución)"
              : `Evolución bloqueada — Requiere Veterano (${Math.min(buildMasteryPoints, SUBCLASS_UNLOCK_SESSIONS)}/${SUBCLASS_UNLOCK_SESSIONS} pts)`}
          </h3>
        </div>

        {equippedSubclassId && (
          <button
            type="button"
            disabled={busy}
            onClick={handleReturnToBase}
            className="px-3 py-1.5 bg-surface-container-lowest border border-outline-variant/60 hover:border-error text-xs font-space text-on-surface-variant hover:text-error transition-colors cursor-pointer self-start sm:self-auto"
          >
            Volver a clase base
          </button>
        )}
      </div>

      {!isUnlocked && (
        <div className="bg-surface-container-lowest border border-outline-variant/40 p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-space">
            <span className="text-on-surface-variant">
              Progreso hacia Veterano en {baseBuild.name} (×1.5 si es tu build principal)
            </span>
            <span className="text-primary font-bold tabular-nums">
              {buildMasteryPoints}/{SUBCLASS_UNLOCK_SESSIONS} pts
            </span>
          </div>
          <div className="h-1.5 bg-surface-container overflow-hidden">
            <div
              className="h-full bg-primary transition-all"
              style={{
                width: `${Math.min(100, Math.round((buildMasteryPoints / SUBCLASS_UNLOCK_SESSIONS) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {switchError && (
        <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
          {switchError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {subclasses.map((sub) => {
          const isEquipped = equippedSubclassId === sub.id;
          const subCount = subclassSessions[sub.id] ?? 0;
          const subMastery = getSubclassMastery(subCount);
          const trial = RANK_TRIALS.find((t) => t.id === sub.trialId);
          const trialPassed = completedTrialIds.has(sub.trialId);
          const visibleSubRoutines = sub.routines.filter((r) => {
            if (equipmentFilter === "all") return true;
            return (r.equipment_mode ?? "con_equipo") === equipmentFilter;
          });

          const statDiffs = [
            { label: "Fuerza", val: sub.stats.fuerza, diff: sub.stats.fuerza - baseBuild.stats.fuerza },
            { label: "Resist.", val: sub.stats.resistencia, diff: sub.stats.resistencia - baseBuild.stats.resistencia },
            { label: "Agilidad", val: sub.stats.agilidad, diff: sub.stats.agilidad - baseBuild.stats.agilidad },
            { label: "Movilidad", val: sub.stats.movilidad, diff: sub.stats.movilidad - baseBuild.stats.movilidad },
          ];

          return (
            <article
              key={sub.id}
              className={`border p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                isEquipped
                  ? "bg-surface-container-high border-primary shadow-[0_0_14px_rgba(255,226,133,0.16)]"
                  : isUnlocked
                    ? "bg-surface-container-low border-outline-variant/60 hover:border-secondary/60"
                    : "bg-surface-container-lowest/70 border-outline-variant/40 opacity-85"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4
                        className={`font-space font-bold text-base ${
                          isEquipped ? "text-primary" : "text-on-surface"
                        }`}
                      >
                        {sub.name}
                      </h4>
                      {isEquipped && (
                        <span className="px-2 py-0.5 bg-primary/20 border border-primary/60 text-primary font-space font-bold text-[10px]">
                          ACTIVA
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-space text-secondary mt-0.5">
                      {sub.tagline}
                    </p>
                  </div>

                  {isEquipped && (
                    <span className="text-[11px] font-space text-on-surface-variant tabular-nums text-right">
                      {subMastery.title} ({subCount}
                      {subMastery.nextThreshold ? `/${subMastery.nextThreshold}` : ""})
                    </span>
                  )}
                </div>

                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {sub.identity}
                </p>

                {/* Stat deltas */}
                <div className="grid grid-cols-4 gap-2 bg-surface-container-lowest border border-outline-variant/40 p-2">
                  {statDiffs.map((st) => (
                    <div key={st.label} className="text-center">
                      <div className="text-[10px] font-space text-outline">
                        {st.label}
                      </div>
                      <div className="text-xs font-space font-bold text-on-surface tabular-nums">
                        {st.val}
                        {st.diff !== 0 && (
                          <span
                            className={`ml-1 text-[10px] ${
                              st.diff > 0 ? "text-secondary" : "text-error"
                            }`}
                          >
                            {st.diff > 0 ? `+${st.diff}` : st.diff}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Frequency & Routines Preview */}
                <div className="space-y-1.5 text-[11px] font-space">
                  <div className="text-outline">
                    Días: {sub.recommendedDays.map((d) => WEEKDAY_LABELS[d]).join(" · ")} ·{" "}
                    {sub.restHint}
                  </div>
                  {visibleSubRoutines.map((sr) => {
                    const isLockedRankA = !!sr.required_trial_id && !trialPassed;
                    const modeTag =
                      sr.equipment_mode === "cero_equipo"
                        ? "Suelo/Pared"
                        : "Con equipo";
                    return (
                      <div
                        key={sr.id}
                        className="flex items-center justify-between gap-2 bg-surface-container px-2.5 py-1.5 border border-outline-variant/40"
                      >
                        <span className="text-on-surface truncate">
                          Rango {sr.rank} ·{" "}
                          <span
                            className={
                              sr.equipment_mode === "cero_equipo"
                                ? "text-secondary"
                                : "text-outline"
                            }
                          >
                            {modeTag}
                          </span>{" "}
                          · <strong>{sr.title}</strong>
                        </span>
                        {sr.required_trial_id ? (
                          !isLockedRankA ? (
                            <span className="text-secondary font-bold shrink-0 ml-2">
                              ✓ Desbloqueada
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={onOpenTrialsTab}
                              className="text-primary hover:underline shrink-0 ml-2 cursor-pointer"
                              title={`Requiere superar la prueba: ${trial?.name ?? ""}`}
                            >
                              Requiere: {trial?.name ?? "Prueba A"}
                            </button>
                          )
                        ) : (
                          <span className="text-primary tabular-nums shrink-0 ml-2">
                            +{getRoutineReward(sr.rank).xp} XP
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-outline-variant/30">
                {!isUnlocked ? (
                  <div className="text-center py-1.5 text-[11px] font-space text-outline">
                    Alcanzá {SUBCLASS_UNLOCK_SESSIONS} sesiones en {baseBuild.name} para desbloquear
                  </div>
                ) : isEquipped ? (
                  <div className="text-center py-1.5 text-xs font-space font-bold text-secondary">
                    ✓ Especialización equipada (rutinas añadidas al mazo)
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleEquipClick(sub)}
                    className="w-full py-2 px-3 bg-primary text-on-primary font-space font-bold text-xs hover:brightness-110 transition-all cursor-pointer"
                  >
                    {equippedSubclassId
                      ? `Cambiar a ${sub.name}`
                      : `Evolucionar a ${sub.name}`}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Confirmation Modal for Subclass Switch */}
      {confirmTarget && prevSpec && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setConfirmTarget(null)}
        >
          <div
            className="bg-surface-container-lowest border-2 border-error/80 p-5 w-full max-w-md space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h4 className="font-space font-bold text-base text-primary">
                ¿Cambiar de subclase a {confirmTarget.name}?
              </h4>
              <p className="text-xs text-on-surface-variant mt-2 leading-relaxed">
                Al cambiar desde <strong>{prevSpec.name}</strong> a{" "}
                <strong>{confirmTarget.name}</strong>, tu maestría acumulada en{" "}
                <strong>{prevSpec.name}</strong> ({prevSessions}{" "}
                {prevSessions === 1 ? "sesión" : "sesiones"}) se reseteará a{" "}
                <strong>Iniciado (0)</strong>.
              </p>
              <p className="text-xs text-secondary mt-2">
                Tu progreso en la clase base {baseBuild.name}, tus récords personales (PRs) y tus Pruebas de Ascenso completadas se conservan intactos.
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="flex-1 py-2 bg-surface-container border border-outline-variant text-xs font-space text-on-surface-variant cursor-pointer"
              >
                Mantener {prevSpec.name}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmSwitch}
                className="flex-1 py-2 bg-error text-on-error font-space font-bold text-xs hover:brightness-110 cursor-pointer"
              >
                Sí, cambiar a {confirmTarget.name}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SubclassPanel;
