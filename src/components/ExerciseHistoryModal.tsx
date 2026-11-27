import {
  findExerciseDefinition,
  formatSetSummary,
  getSetScore,
  type PersonalRecord,
} from "../utils/trainingDomain";

interface ExerciseHistoryModalProps {
  exerciseId: string;
  exerciseName: string;
  personalRecord?: PersonalRecord;
  bodyWeightKg: number;
  onClose: () => void;
}

function ExerciseHistoryModal({
  exerciseId,
  exerciseName,
  personalRecord,
  bodyWeightKg,
  onClose,
}: ExerciseHistoryModalProps) {
  const def = findExerciseDefinition(exerciseId, exerciseName);
  const points = personalRecord?.last_10 ?? [];
  const chronological = [...points].reverse();
  const scores = chronological.map((p) =>
    getSetScore(p.set, def.metric_type, bodyWeightKg)
  );
  const maxScore = Math.max(1, ...scores);

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest border-2 border-secondary/70 shadow-[0_0_28px_rgba(93,230,255,0.2)] p-5 w-full max-w-lg my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-outline-variant/40">
          <div>
            <div className="text-xs font-space text-secondary">
              Historial de progresión (últimas 10 sesiones)
            </div>
            <h3 className="font-space font-bold text-base text-primary mt-0.5">
              {def.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar historial"
            className="text-outline hover:text-error font-space text-sm px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {personalRecord ? (
          <div className="space-y-4">
            {/* PR Summary Strip */}
            <div className="grid grid-cols-2 gap-3 bg-surface-container border border-outline-variant/50 p-3">
              <div>
                <div className="text-[11px] font-space text-on-surface-variant">
                  Récord personal (mejor serie)
                </div>
                <div className="font-space font-bold text-sm text-primary tabular-nums mt-0.5">
                  {formatSetSummary(personalRecord.best_set, def.metric_type)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-space text-on-surface-variant">
                  Mejor volumen en sesión
                </div>
                <div className="font-space font-bold text-sm text-secondary tabular-nums mt-0.5">
                  {personalRecord.best_volume.total_kg > 0
                    ? `${personalRecord.best_volume.total_kg} kg (${personalRecord.best_volume.total_reps} reps)`
                    : `${personalRecord.best_volume.total_reps} reps totales`}
                </div>
              </div>
            </div>

            {/* Progression Bar Chart */}
            {chronological.length > 0 && (
              <div className="bg-surface-container-low border border-outline-variant/40 p-3">
                <div className="text-[11px] font-space text-outline mb-2">
                  Curva de rendimiento
                </div>
                <div className="h-24 flex items-end gap-1.5">
                  {chronological.map((pt, idx) => {
                    const score = scores[idx] ?? 0;
                    const pct = Math.max(12, Math.round((score / maxScore) * 100));
                    const isBest = score === maxScore;
                    return (
                      <div
                        key={`${pt.date}-${idx}`}
                        className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                        title={`${new Date(pt.date).toLocaleDateString("es-AR")}: ${formatSetSummary(pt.set, def.metric_type)}`}
                      >
                        <div
                          className={`w-full transition-all ${
                            isBest ? "bg-primary" : "bg-secondary/75"
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Table of last 10 */}
            <div className="border border-outline-variant/40 max-h-56 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-container text-on-surface-variant font-space border-b border-outline-variant/40">
                    <th className="py-2 px-3">Fecha</th>
                    <th className="py-2 px-3">Mejor serie</th>
                    <th className="py-2 px-3 text-right">Volumen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30 bg-surface-container-low">
                  {points.map((pt, idx) => (
                    <tr key={`${pt.date}-${idx}`}>
                      <td className="py-2 px-3 font-space tabular-nums text-outline">
                        {new Date(pt.date).toLocaleDateString("es-AR", {
                          day: "2-digit",
                          month: "2-digit",
                        })}
                      </td>
                      <td className="py-2 px-3 font-space font-bold tabular-nums text-on-surface">
                        {formatSetSummary(pt.set, def.metric_type)}
                      </td>
                      <td className="py-2 px-3 text-right font-space tabular-nums text-on-surface-variant">
                        {pt.volume_kg > 0
                          ? `${pt.volume_kg} kg`
                          : `${pt.total_reps} reps`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-surface-container border border-outline-variant/40 p-6 text-center text-xs font-space text-on-surface-variant">
            Todavía no hay registros guardados para este ejercicio. Completá esta sesión para marcar tu primer récord.
          </div>
        )}
      </div>
    </div>
  );
}

export default ExerciseHistoryModal;
