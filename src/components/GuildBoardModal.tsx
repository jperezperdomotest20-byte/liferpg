import { useState } from "react";
import { useRegisterModalOverlay } from "../context/uiOverlayStore";
import { MATERIAL_CATALOG } from "../utils/combat/lootResolver";
import { getMonsterByKey } from "../utils/combat/monstersCatalog";
import { TACTICS_CATALOG } from "../utils/combat/tactics";
import type {
  CombatViewModel,
  GuildMissionRecord,
  VitalityPenaltySummary,
} from "../utils/combat/types";
import { LOCATION_TYPE_SPECS } from "../utils/mapSelectors";

interface GuildBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableMissions: readonly GuildMissionRecord[];
  acceptedMissions: readonly GuildMissionRecord[];
  loading: boolean;
  vitalitySummary: VitalityPenaltySummary;
  preparedSummary: CombatViewModel | null;
  actionError: string | null;
  onAcceptMission: (missionId: string) => Promise<{ error: string | null }>;
  onAbandonStaged: () => Promise<unknown>;
}

function formatExpirationLabel(expiresAtIso: string): string {
  const diffMs = Date.parse(expiresAtIso) - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return "Expira pronto";
  const hours = Math.ceil(diffMs / (1000 * 60 * 60));
  if (hours < 24) return `Expira en ${hours}h`;
  const days = Math.ceil(hours / 24);
  return `Expira en ${days}d`;
}

function GuildBoardModal({
  isOpen,
  onClose,
  availableMissions,
  acceptedMissions,
  loading,
  vitalitySummary,
  preparedSummary,
  actionError,
  onAcceptMission,
  onAbandonStaged,
}: GuildBoardModalProps) {
  const [busyMissionId, setBusyMissionId] = useState<string | null>(null);
  const [abandoning, setAbandoning] = useState(false);

  useRegisterModalOverlay(isOpen);

  if (!isOpen) return null;

  async function handleAccept(missionId: string) {
    if (busyMissionId) return;
    setBusyMissionId(missionId);
    await onAcceptMission(missionId);
    setBusyMissionId(null);
  }

  async function handleAbandon() {
    if (abandoning) return;
    setAbandoning(true);
    await onAbandonStaged();
    setAbandoning(false);
  }

  const hasStagedEncounter =
    preparedSummary !== null && preparedSummary.status !== "resolved";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tablón del Gremio"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-surface-container-low border-2 border-primary p-5 shadow-[0_0_32px_rgba(255,226,133,0.22)] flex flex-col gap-4 max-h-[88vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant/40">
          <div>
            <h3 className="font-space font-bold text-base sm:text-lg text-primary tracking-wide">
              TABLÓN DEL GREMIO
            </h3>
            <p className="font-geist text-xs text-on-surface-variant mt-0.5">
              Contratos diarios anclados a tus localidades. Acepta solo cuando estés listo para entrar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] text-outline hover:text-error font-space text-sm cursor-pointer shrink-0"
            aria-label="Cerrar tablón"
          >
            ✕
          </button>
        </div>

        {/* Estado de Vitalidad */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="font-space font-bold text-xs text-on-surface tabular-nums">
              Vitalidad semanal: {vitalitySummary.currentVitality}/{vitalitySummary.maxVitality}
            </span>
            <span className="font-geist text-xs text-on-surface-variant">
              {!vitalitySummary.canFight
                ? vitalitySummary.blockReason
                : vitalitySummary.deficit > 0
                ? `Déficit acumulado: -${vitalitySummary.deficit} (daño al ${Math.round(
                    vitalitySummary.damageMultiplier * 100
                  )}%, fatiga inicial +${vitalitySummary.initialSessionFatigue})`
                : "Estado físico óptimo para enfrentar cualquier contrato."}
            </span>
          </div>
          <span
            className={`font-space font-bold text-xs whitespace-nowrap shrink-0 ${
              vitalitySummary.canFight ? "text-secondary" : "text-error"
            }`}
          >
            {vitalitySummary.canFight ? "APTO PARA COMBATE" : "EN RECUPERACIÓN"}
          </span>
        </div>

        {actionError && (
          <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
            ⚠ {actionError}
          </div>
        )}

        {/* Encuentro preparado (Fase 2B placeholder) */}
        {(hasStagedEncounter || acceptedMissions.length > 0) && preparedSummary && (
          <section className="bg-surface-container border-2 border-secondary/70 p-4 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-space font-bold text-xs tracking-wider text-secondary">
                ENCUENTRO PREPARADO
              </span>
              <span className="font-space text-xs text-primary tabular-nums">
                Rango {preparedSummary.rank} · {preparedSummary.totalRounds} rondas
              </span>
            </div>

            <div>
              <h4 className="font-space font-bold text-sm sm:text-base text-primary">
                {preparedSummary.monsterName}
              </h4>
              <p className="font-geist text-xs text-on-surface-variant mt-0.5">
                {LOCATION_TYPE_SPECS[preparedSummary.locationType].label} ·{" "}
                {preparedSummary.totalUnits}{" "}
                {preparedSummary.totalUnits === 1 ? "enemigo" : "enemigos"} ·{" "}
                Táctica recomendada:{" "}
                <span className="text-secondary font-medium">
                  {TACTICS_CATALOG[preparedSummary.recommendedTactic].name}
                </span>
              </p>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="font-space text-xs text-on-surface">
                La Arena de Combate llega en la Fase 2B. El encuentro ya quedó guardado en tu mapa.
              </p>
              <button
                type="button"
                disabled={abandoning}
                onClick={() => {
                  void handleAbandon();
                }}
                className="min-h-[40px] px-3 py-1.5 bg-surface-container border border-outline-variant/60 text-on-surface-variant hover:border-error hover:text-error font-space font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                {abandoning ? "LIBERANDO..." : "SOLTAR CONTRATO"}
              </button>
            </div>
          </section>
        )}

        {/* Lista de contratos disponibles */}
        {loading ? (
          <div className="py-8 text-center font-space text-xs text-on-surface-variant animate-pulse">
            Consultando encargos del gremio...
          </div>
        ) : availableMissions.length === 0 ? (
          <div className="bg-surface-container border border-outline-variant/50 p-5 text-center">
            <p className="font-geist text-xs sm:text-sm text-on-surface-variant">
              No quedan contratos sin aceptar por hoy. Mañana aparecerán entre 3 y 5 encargos nuevos.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {availableMissions.map((mission) => {
              const monster = getMonsterByKey(mission.monster_key);
              const locSpec = LOCATION_TYPE_SPECS[mission.location_type];
              const recTactic =
                TACTICS_CATALOG[mission.encounter_config.recommendedTactic];
              const matName =
                MATERIAL_CATALOG[mission.encounter_config.primaryMaterialKey]
                  ?.name ?? mission.encounter_config.primaryMaterialKey;
              const isBusy = busyMissionId === mission.id;
              const disabled =
                !vitalitySummary.canFight ||
                hasStagedEncounter ||
                busyMissionId !== null;

              return (
                <li
                  key={mission.id}
                  className="bg-surface-container-lowest border border-outline-variant/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-space text-on-surface-variant tabular-nums">
                      <span className="font-bold text-primary">
                        Rango {mission.rank}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{locSpec.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatExpirationLabel(mission.expires_at)}</span>
                    </div>

                    <h4 className="font-space font-bold text-sm text-on-surface truncate">
                      {monster?.name ?? mission.monster_key}
                    </h4>

                    <p className="font-geist text-xs text-on-surface-variant">
                      Táctica sugerida: {recTactic.name} · Material: {matName} ·{" "}
                      <span className="tabular-nums">
                        Coste {mission.encounter_config.composition.vitalityCost} vit
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      void handleAccept(mission.id);
                    }}
                    className="min-h-[44px] px-4 py-2 bg-primary text-on-primary font-space font-bold text-xs tracking-wider hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isBusy ? "SELLANDO..." : "ACEPTAR"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default GuildBoardModal;
