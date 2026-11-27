import { useState } from "react";
import type { NewTrainingRoutine } from "../hooks/useTraining";
import { QUEST_RANKS, type QuestRank } from "../utils/questBalance";
import {
  BUILD_IDS,
  CHARACTER_BUILDS,
  type BuildId,
  type TrainingExercise,
} from "../utils/trainingBuilds";

interface TrainingRoutineFormProps {
  initialBuild: BuildId;
  onSubmit: (input: NewTrainingRoutine) => Promise<{ error: string | null }>;
  onCancel: () => void;
}

interface ExerciseDraft {
  name: string;
  prescription: string;
  restSeconds: string;
}

function TrainingRoutineForm({
  initialBuild,
  onSubmit,
  onCancel,
}: TrainingRoutineFormProps) {
  const [buildId, setBuildId] = useState<BuildId>(initialBuild);
  const [title, setTitle] = useState("");
  const [focus, setFocus] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("40");
  const [rank, setRank] = useState<QuestRank>("C");
  const [exercises, setExercises] = useState<ExerciseDraft[]>([
    { name: "", prescription: "3 series × 10 reps", restSeconds: "60" },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function addExerciseRow() {
    setExercises((prev) => [
      ...prev,
      { name: "", prescription: "3 series × 10 reps", restSeconds: "60" },
    ]);
  }

  function updateExerciseRow(
    idx: number,
    field: keyof ExerciseDraft,
    value: string
  ) {
    setExercises((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  }

  function removeExerciseRow(idx: number) {
    setExercises((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Escribí un nombre para la rutina.");
      return;
    }

    const parsedExercises: TrainingExercise[] = exercises
      .filter((ex) => ex.name.trim().length > 0)
      .map((ex) => ({
        id: crypto.randomUUID(),
        name: ex.name.trim(),
        prescription: ex.prescription.trim() || "3 series × 10 reps",
        restSeconds: Math.max(15, parseInt(ex.restSeconds, 10) || 60),
      }));

    if (parsedExercises.length === 0) {
      setError("Agregá al menos un ejercicio con nombre.");
      return;
    }

    const mins = Math.max(5, Math.min(240, parseInt(estimatedMinutes, 10) || 35));

    setSaving(true);
    const res = await onSubmit({
      build_id: buildId,
      title: title.trim(),
      focus: focus.trim() || CHARACTER_BUILDS[buildId].archetype,
      estimatedMinutes: mins,
      rank,
      exercises: parsedExercises,
    });
    setSaving(false);

    if (res.error) {
      setError(res.error);
      return;
    }
    onCancel();
  }

  const rankSpec = QUEST_RANKS[rank];

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onCancel}
    >
      <div
        className="bg-surface-container-lowest border-2 border-primary/80 shadow-[0_0_32px_rgba(93,230,255,0.2)] p-6 w-full max-w-xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-outline-variant/40">
          <h3 className="font-space font-bold text-base text-primary">
            Nueva rutina de entrenamiento
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="text-outline hover:text-error font-space text-sm px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-space text-xs text-on-surface-variant mb-1">
                Build destino
              </label>
              <select
                value={buildId}
                onChange={(e) => setBuildId(e.target.value as BuildId)}
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
              >
                {BUILD_IDS.map((id) => (
                  <option key={id} value={id}>
                    {CHARACTER_BUILDS[id].name} — {CHARACTER_BUILDS[id].archetype}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-space text-xs text-on-surface-variant mb-1">
                Duración estimada (min)
              </label>
              <input
                type="number"
                min={5}
                max={240}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm font-space tabular-nums text-on-surface focus:border-secondary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-space text-xs text-on-surface-variant mb-1">
                Nombre de la rutina
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Día pesado de espalda"
                maxLength={70}
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-space text-xs text-on-surface-variant mb-1">
                Enfoque técnico
              </label>
              <input
                type="text"
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                placeholder="Ej: Fuerza · Tracción · Core"
                maxLength={70}
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
              />
            </div>
          </div>

          {/* Calibrated Effort Rank */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-space text-xs text-on-surface-variant">
                Exigencia de la sesión (calibrada)
              </label>
              <span className="font-space font-bold text-xs text-secondary tabular-nums">
                +{rankSpec.baseXp} XP · +{rankSpec.baseGold} G
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {(["E", "D", "C", "B", "A", "S"] as QuestRank[]).map((r) => {
                const selected = rank === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRank(r)}
                    className={`py-2 px-2 border font-space font-bold text-xs transition-colors cursor-pointer ${
                      selected
                        ? "bg-primary text-on-primary border-primary"
                        : "bg-surface-container border-outline-variant text-on-surface hover:border-secondary"
                    }`}
                  >
                    Rango {r}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Exercise List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-space text-xs text-on-surface-variant">
                Ejercicios de la rutina
              </label>
              <button
                type="button"
                onClick={addExerciseRow}
                className="font-space font-bold text-xs text-secondary hover:underline cursor-pointer"
              >
                + Agregar ejercicio
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {exercises.map((ex, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center bg-surface-container p-2 border border-outline-variant/40"
                >
                  <input
                    type="text"
                    value={ex.name}
                    onChange={(e) =>
                      updateExerciseRow(idx, "name", e.target.value)
                    }
                    placeholder={`Ejercicio ${idx + 1}`}
                    className="col-span-5 bg-surface-container-high border border-outline-variant px-2 py-1.5 text-xs text-on-surface focus:border-secondary focus:outline-none"
                  />
                  <input
                    type="text"
                    value={ex.prescription}
                    onChange={(e) =>
                      updateExerciseRow(idx, "prescription", e.target.value)
                    }
                    placeholder="4x8-10 reps"
                    className="col-span-4 bg-surface-container-high border border-outline-variant px-2 py-1.5 text-xs text-on-surface focus:border-secondary focus:outline-none"
                  />
                  <div className="col-span-2 flex items-center gap-1">
                    <input
                      type="number"
                      min={15}
                      max={300}
                      value={ex.restSeconds}
                      onChange={(e) =>
                        updateExerciseRow(idx, "restSeconds", e.target.value)
                      }
                      title="Descanso en segundos"
                      className="w-full bg-surface-container-high border border-outline-variant px-1.5 py-1.5 text-xs font-space tabular-nums text-on-surface focus:border-secondary focus:outline-none"
                    />
                    <span className="text-[10px] text-outline">s</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeExerciseRow(idx)}
                    disabled={exercises.length <= 1}
                    className="col-span-1 text-center text-outline hover:text-error disabled:opacity-30 cursor-pointer"
                    title="Quitar ejercicio"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
              {error}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 bg-surface-container border border-outline-variant text-on-surface-variant py-2.5 px-4 font-space font-bold text-xs hover:border-primary cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-primary text-on-primary py-2.5 px-4 font-space font-bold text-xs hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Guardando..." : "Guardar rutina"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TrainingRoutineForm;
