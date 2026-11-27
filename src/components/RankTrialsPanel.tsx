import { useState } from "react";
import { BUILD_IDS, CHARACTER_BUILDS, type BuildId } from "../utils/trainingBuilds";
import {
  RANK_TRIALS,
  type RankTrial,
  type TrialCompletion,
} from "../utils/trainingDomain";

interface RankTrialsPanelProps {
  activeBuild: BuildId;
  bodyWeightKg: number;
  trialCompletions: TrialCompletion[];
  unlockedTitles: string[];
  onDeclareTrialCompleted: (
    trialId: string,
    evidenceNote?: string
  ) => Promise<{ error: string | null }>;
}

type TrialStatusFilter = "pending" | "completed" | "all";

function RankTrialsPanel({
  activeBuild,
  bodyWeightKg,
  trialCompletions,
  unlockedTitles,
  onDeclareTrialCompleted,
}: RankTrialsPanelProps) {
  const [buildFilter, setBuildFilter] = useState<"all" | BuildId>(activeBuild);
  const [statusFilter, setStatusFilter] = useState<TrialStatusFilter>("pending");
  const [declaringTrial, setDeclaringTrial] = useState<RankTrial | null>(null);
  const [honorChecked, setHonorChecked] = useState(false);
  const [evidenceNote, setEvidenceNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const completedMap = new Map(trialCompletions.map((tc) => [tc.trial_id, tc]));

  const filteredTrials = RANK_TRIALS.filter((trial) => {
    if (buildFilter !== "all" && trial.build_id !== buildFilter) return false;
    const isDone = completedMap.has(trial.id);
    if (statusFilter === "pending" && isDone) return false;
    if (statusFilter === "completed" && !isDone) return false;
    return true;
  });

  async function handleConfirmDeclare(e: React.FormEvent) {
    e.preventDefault();
    if (!declaringTrial) return;
    if (!honorChecked) {
      setError("Marcá la declaración de honor para registrar esta prueba.");
      return;
    }
    const res = await onDeclareTrialCompleted(declaringTrial.id, evidenceNote);
    if (res.error) {
      setError(res.error);
      return;
    }
    setDeclaringTrial(null);
    setHonorChecked(false);
    setEvidenceNote("");
    setError(null);
  }

  return (
    <div className="space-y-4">
      {/* Header & Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container border border-outline-variant/50 p-4">
        <div>
          <h3 className="font-space font-bold text-base text-primary">
            Pruebas de Ascenso (Rangos A y S)
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Hitos físicos verificables. Las pruebas registrables se evalúan automáticamente al guardar tus series (usando peso corporal actual: {bodyWeightKg} kg).
          </p>
        </div>
        <div className="font-space text-xs text-secondary tabular-nums shrink-0">
          {trialCompletions.length}/{RANK_TRIALS.length} superadas ·{" "}
          {unlockedTitles.length} títulos
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBuildFilter("all")}
            className={`px-3 py-1.5 font-space font-bold text-xs border transition-colors cursor-pointer ${
              buildFilter === "all"
                ? "bg-surface-container-high text-primary border-primary/60"
                : "bg-surface-container-low text-outline border-outline-variant/40 hover:text-on-surface"
            }`}
          >
            Todas las clases
          </button>
          {BUILD_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setBuildFilter(id)}
              className={`px-3 py-1.5 font-space font-bold text-xs border transition-colors cursor-pointer ${
                buildFilter === id
                  ? "bg-surface-container-high text-primary border-primary/60"
                  : "bg-surface-container-low text-outline border-outline-variant/40 hover:text-on-surface"
              }`}
            >
              {CHARACTER_BUILDS[id].name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "pending", label: "Pendientes" },
              { id: "completed", label: "Completadas" },
              { id: "all", label: "Todas" },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-2.5 py-1 font-space font-bold text-xs transition-colors cursor-pointer ${
                statusFilter === st.id
                  ? "bg-secondary text-on-secondary"
                  : "bg-surface-container text-outline hover:text-on-surface"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Trials Grid */}
      {filteredTrials.length === 0 ? (
        <div className="bg-surface-container border border-outline-variant/40 p-6 text-center text-xs font-space text-on-surface-variant">
          No hay pruebas en este filtro.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredTrials.map((trial) => {
            const completion = completedMap.get(trial.id);
            const isDone = !!completion;
            const build = CHARACTER_BUILDS[trial.build_id];
            const relativeTarget =
              trial.requirement.relative_to_bodyweight && bodyWeightKg > 0
                ? Math.round(trial.requirement.relative_to_bodyweight * bodyWeightKg * 10) / 10
                : null;

            return (
              <article
                key={trial.id}
                className={`border p-4 flex flex-col justify-between gap-3 ${
                  isDone
                    ? "bg-surface-container-low border-secondary/60"
                    : "bg-surface-container border-outline-variant/50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-space text-on-surface-variant mb-1">
                    <span>
                      Rango {trial.tier} · {build.name} ({trial.subclass_name})
                    </span>
                    <span className="text-primary font-bold tabular-nums">
                      +{trial.xp_reward} XP · +{trial.gold_reward} G
                    </span>
                  </div>

                  <h4 className="font-space font-bold text-sm text-on-surface">
                    {trial.name}
                  </h4>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                    {trial.description}
                    {relativeTarget !== null && (
                      <span className="block text-secondary font-space mt-1 tabular-nums">
                        Meta actual con {bodyWeightKg} kg: {relativeTarget} kg
                      </span>
                    )}
                  </p>

                  <div className="mt-2.5 text-[11px] font-space text-outline space-y-1">
                    {trial.zeroEquipmentAlt && (
                      <div className="text-secondary/90 leading-snug">
                        Cero equipo (Suelo/Pared): {trial.zeroEquipmentAlt}
                      </div>
                    )}
                    <div>Desbloquea: {trial.unlocks_routine_name}</div>
                    <div>
                      Verificación:{" "}
                      {trial.verifiable
                        ? "Automática al registrar series (+10% XP subclase) o vía Cero Equipo"
                        : "Declaración de honor"}
                    </div>
                    {trial.sourceCitation && (
                      <div>Fuente: {trial.sourceCitation}</div>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-outline-variant/30 flex flex-col gap-2">
                  {isDone ? (
                    <span className="font-space font-bold text-xs text-secondary">
                      ✓ Superada el{" "}
                      {new Date(completion.completed_at).toLocaleDateString("es-AR")}
                      {completion.verified ? " (Verificada)" : " (Honor)"}
                    </span>
                  ) : trial.verifiable ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="font-space text-[11px] text-on-surface-variant">
                        Registrá el ejercicio en una sesión para evaluarla automáticamente
                      </span>
                      {trial.zeroEquipmentAlt && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeclaringTrial(trial);
                            setHonorChecked(false);
                            setEvidenceNote("Completado vía equivalente Cero Equipo");
                            setError(null);
                          }}
                          className="px-3 py-1.5 bg-surface-container-lowest border border-secondary/60 hover:bg-secondary hover:text-on-secondary text-secondary font-space font-bold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                        >
                          Declarar vía Cero Equipo
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDeclaringTrial(trial);
                        setHonorChecked(false);
                        setEvidenceNote("");
                        setError(null);
                      }}
                      className="w-full py-2 px-3 bg-surface-container-lowest border border-primary/60 hover:bg-primary hover:text-on-primary text-primary font-space font-bold text-xs transition-colors cursor-pointer"
                    >
                      Declarar completada
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Honor Declaration Modal */}
      {declaringTrial && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setDeclaringTrial(null)}
        >
          <div
            className="bg-surface-container-lowest border-2 border-primary/80 p-5 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="font-space font-bold text-base text-primary mb-1">
              Declarar prueba: {declaringTrial.name}
            </h4>
            <p className="text-xs text-on-surface-variant mb-2">
              {declaringTrial.description}
            </p>
            {declaringTrial.zeroEquipmentAlt && (
              <p className="text-[11px] font-space text-secondary mb-4">
                Alternativa Cero Equipo: {declaringTrial.zeroEquipmentAlt}
              </p>
            )}

            <form onSubmit={handleConfirmDeclare} className="space-y-3">
              <div>
                <label className="block font-space text-xs text-on-surface-variant mb-1">
                  Nota o referencia de evidencia (opcional)
                </label>
                <input
                  type="text"
                  value={evidenceNote}
                  onChange={(e) => setEvidenceNote(e.target.value)}
                  placeholder="Ej: 5+ Handstand Push-Ups en pared"
                  className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-xs text-on-surface focus:border-secondary focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-on-surface cursor-pointer bg-surface-container border border-outline-variant/50 p-3">
                <input
                  type="checkbox"
                  checked={honorChecked}
                  onChange={(e) => setHonorChecked(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Declaro bajo mi honor que completé esta prueba física real según sus requisitos.
                </span>
              </label>

              {error && (
                <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
                  {error}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeclaringTrial(null)}
                  className="flex-1 py-2 bg-surface-container border border-outline-variant text-xs font-space text-on-surface-variant cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-primary text-on-primary font-space font-bold text-xs cursor-pointer"
                >
                  Confirmar prueba
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default RankTrialsPanel;
