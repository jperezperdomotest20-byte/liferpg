import { useState } from "react";
import { formatDurationSeconds } from "../utils/trainingBuilds";
import { parsePrescriptionDefaults } from "../utils/trainingAudio";
import {
  evaluateExerciseMark,
  findExerciseDefinition,
  formatSetSummary,
  MARKS_BONUS_RATES,
  suggestProgressiveOverload,
  type PersonalRecord,
  type SetLog,
} from "../utils/trainingDomain";

export interface ActiveWorkTimerState {
  exerciseKey: string;
  exerciseName: string;
  setIndex: number;
  restSeconds: number;
  mode: "countdown" | "stopwatch";
  totalSeconds: number;
  startedAtMs: number;
  endsAtMs: number | null;
  remainingSeconds: number;
  elapsedSeconds: number;
}

interface ExerciseSessionCardProps {
  exerciseKey: string;
  index: number;
  exerciseId?: string;
  exerciseName: string;
  prescription: string;
  restSeconds: number;
  note?: string;
  done: boolean;
  isCurrentExercise?: boolean;
  sets: SetLog[];
  lastSession: { date: string; sets: SetLog[] } | null;
  personalRecord?: PersonalRecord;
  bodyWeightKg: number;
  activeWorkTimer: ActiveWorkTimerState | null;
  onToggleDone: () => void;
  onChangeSets: (nextSets: SetLog[]) => void;
  onCompleteSet: (setIndex: number, committedSet: SetLog) => void;
  onStartSetTimer: (setIndex: number, targetSeconds: number | null) => void;
  onStopSetTimer: (completeAndRest: boolean) => void;
  onStartRest: (seconds: number, label?: string) => void;
  onOpenHistory: (exerciseId: string, exerciseName: string) => void;
}

function formatDaysAgo(isoDate: string): string {
  const diffDays = Math.max(
    0,
    Math.floor(
      (Date.now() - new Date(isoDate).getTime()) / (1000 * 60 * 60 * 24)
    )
  );
  if (diffDays === 0) return "hoy";
  if (diffDays === 1) return "hace 1 día";
  return `hace ${diffDays} días`;
}

function stepNumber(current: number | undefined, delta: number, min = 0): number {
  const next = Math.round(((current ?? 0) + delta) * 10) / 10;
  return Math.max(min, next);
}

function ExerciseSessionCard({
  exerciseKey,
  index,
  exerciseId,
  exerciseName,
  prescription,
  restSeconds,
  note,
  done,
  isCurrentExercise = false,
  sets,
  lastSession,
  personalRecord,
  bodyWeightKg,
  activeWorkTimer,
  onToggleDone,
  onChangeSets,
  onCompleteSet,
  onStartSetTimer,
  onStopSetTimer,
  onStartRest,
  onOpenHistory,
}: ExerciseSessionCardProps) {
  const def = findExerciseDefinition(exerciseId, exerciseName);
  const parsedDefaults = parsePrescriptionDefaults(prescription, def.metric_type);
  const [overloadNote, setOverloadNote] = useState<string | null>(null);
  const [showRpeMap, setShowRpeMap] = useState<Record<number, boolean>>({});

  const liveTier = evaluateExerciseMark({
    metricType: def.metric_type,
    sets,
    previousSets: lastSession?.sets,
    personalRecord,
    bodyWeightKg,
  });

  function updateSet(idx: number, patch: Partial<SetLog>) {
    onChangeSets(sets.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function addSet() {
    const lastRow = sets[sets.length - 1];
    const cleanTemplate: SetLog = lastRow
      ? {
          reps: lastRow.reps,
          weight_kg: lastRow.weight_kg,
          time_s: lastRow.time_s,
          distance_m: lastRow.distance_m,
        }
      : {};
    onChangeSets([...sets, cleanTemplate]);
  }

  function removeSet(idx: number) {
    if (sets.length <= 1) return;
    onChangeSets(sets.filter((_, i) => i !== idx));
  }

  function handleRepeatLast() {
    if (!lastSession || lastSession.sets.length === 0) return;
    onChangeSets(
      lastSession.sets.map((s) => ({ ...s, completed: false }))
    );
    setOverloadNote("Valores copiados de tu última sesión.");
  }

  function handleSuggestOverload() {
    const source =
      lastSession && lastSession.sets.length > 0 ? lastSession.sets : sets;
    const suggestion = suggestProgressiveOverload(source, def.metric_type);
    onChangeSets(
      suggestion.sets.map((s) => ({ ...s, completed: false }))
    );
    setOverloadNote(suggestion.reason);
  }

  const lastSummary =
    lastSession && lastSession.sets.length > 0
      ? `${lastSession.sets.length}× ${formatSetSummary(lastSession.sets[0], def.metric_type)} (${formatDaysAgo(lastSession.date)})`
      : "Sin registro previo";

  const prSummary = personalRecord
    ? formatSetSummary(personalRecord.best_set, def.metric_type)
    : "A definir hoy";

  const completedSetsCount = sets.filter((s) => s.completed).length;
  const firstPendingSetIdx = sets.findIndex((s) => !s.completed);
  const hasActiveWorkOnCard = activeWorkTimer?.exerciseKey === exerciseKey;

  const accentBarClass = done
    ? "bg-primary"
    : hasActiveWorkOnCard || isCurrentExercise || completedSetsCount > 0
      ? "bg-secondary"
      : "bg-surface-variant";

  return (
    <li
      className={`relative overflow-hidden p-4 sm:p-5 transition-colors space-y-3.5 shadow-md ${
        done
          ? "bg-surface-container-low border border-primary/50"
          : hasActiveWorkOnCard
            ? "bg-surface-container-high border-2 border-secondary shadow-[0_0_20px_rgba(93,230,255,0.18)]"
            : isCurrentExercise || completedSetsCount > 0
              ? "bg-surface-container-high border border-secondary/60"
              : "bg-surface-container border border-outline-variant/40"
      }`}
    >
      {/* Vertical status strip */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${accentBarClass}`} />

      {/* Top Row: Number/Check + Title + Progress + Quick Rest */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 pl-2">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onToggleDone}
            aria-label={done ? `Desmarcar ${exerciseName}` : `Completar ${exerciseName}`}
            className={`mt-0.5 w-8 h-8 flex items-center justify-center font-space font-bold text-xs shrink-0 transition-colors cursor-pointer ${
              done
                ? "bg-primary text-on-primary"
                : completedSetsCount > 0 || hasActiveWorkOnCard
                  ? "bg-secondary text-on-secondary"
                  : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-secondary"
            }`}
          >
            {done ? "✓" : index + 1}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h4
                className={`font-space font-bold text-sm sm:text-base tracking-wide ${
                  done ? "line-through text-outline" : "text-primary"
                }`}
              >
                {index + 1}. {exerciseName}
              </h4>
              <span className="font-space text-[11px] text-on-surface-variant tabular-nums">
                ({completedSetsCount}/{sets.length} series)
              </span>
              {liveTier !== "none" && (
                <span
                  className={`font-space font-bold text-[11px] uppercase ${
                    liveTier === "pr" ? "text-primary" : "text-secondary"
                  }`}
                >
                  · {MARKS_BONUS_RATES[liveTier].label}
                </span>
              )}
            </div>

            <div className="text-xs font-space text-secondary mt-0.5 tabular-nums">
              Objetivo: {prescription} · Descanso auto: {restSeconds}s
              {note ? ` · ${note}` : ""}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-space text-on-surface-variant mt-1 tabular-nums">
              <span>Última vez: {lastSummary}</span>
              <span aria-hidden="true">·</span>
              <span className="text-primary font-bold">PR: {prSummary}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenHistory(def.id, def.name)}
            className="px-2.5 py-1.5 bg-surface-container-lowest border border-outline-variant/60 hover:border-primary text-[11px] font-space text-on-surface-variant hover:text-primary whitespace-nowrap cursor-pointer"
          >
            Historial ({personalRecord?.last_10.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => onStartRest(restSeconds, exerciseName)}
            className="px-2.5 py-1.5 bg-surface-container-lowest border border-secondary/50 hover:bg-secondary hover:text-on-secondary text-[11px] font-space font-bold text-secondary tabular-nums whitespace-nowrap transition-colors cursor-pointer"
          >
            Descanso {restSeconds}s
          </button>
        </div>
      </div>

      {/* Series Rows with Direct Timer + Auto-Rest Completion */}
      <div className="space-y-2.5 pl-2">
        {sets.map((s, sIdx) => {
          const prevSet = lastSession?.sets[sIdx] ?? lastSession?.sets[0];
          const defaultReps = prevSet?.reps ?? parsedDefaults.defaultSet.reps;
          const defaultWeight = prevSet?.weight_kg;
          const defaultTimeS =
            prevSet?.time_s ?? parsedDefaults.defaultSet.time_s;
          const defaultDistanceM =
            prevSet?.distance_m ?? parsedDefaults.defaultSet.distance_m;

          const isCompleted = Boolean(s.completed);
          const isNextPending = !done && sIdx === firstPendingSetIdx;
          const isTimerRunningHere =
            activeWorkTimer?.exerciseKey === exerciseKey &&
            activeWorkTimer.setIndex === sIdx;

          const effectiveSetSeconds = s.time_s ?? defaultTimeS ?? null;
          const isTimedSet =
            def.metric_type === "time" ||
            def.metric_type === "distance_time" ||
            (effectiveSetSeconds !== null && effectiveSetSeconds > 0);

          const rpeOpen = Boolean(showRpeMap[sIdx]) || s.rpe !== undefined;

          return (
            <div
              key={sIdx}
              className={`border p-3 flex flex-col gap-2.5 text-xs font-space transition-colors ${
                isTimerRunningHere
                  ? "bg-surface-container-lowest border-secondary shadow-[0_0_14px_rgba(93,230,255,0.18)]"
                  : isCompleted
                    ? "bg-surface-container-lowest/70 border-primary/45 opacity-85"
                    : isNextPending
                      ? "bg-surface-container-lowest border-secondary/60"
                      : "bg-surface-container-lowest border-outline-variant/35"
              }`}
            >
              {/* Row Top: Set label + Inputs + Primary Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <span
                    className={`min-w-16 text-[11px] font-bold uppercase tabular-nums shrink-0 ${
                      isTimerRunningHere
                        ? "text-secondary"
                        : isCompleted
                          ? "text-primary"
                          : isNextPending
                            ? "text-secondary"
                            : "text-on-surface-variant"
                    }`}
                  >
                    {isCompleted ? "✓ " : ""}
                    Serie {String(sIdx + 1).padStart(2, "0")}
                  </span>

                  {(def.metric_type === "reps_weight" ||
                    def.metric_type === "reps_only") && (
                    <div className="flex items-center bg-surface-container border border-outline-variant/50">
                      <button
                        type="button"
                        onClick={() =>
                          updateSet(sIdx, {
                            reps: stepNumber(s.reps ?? defaultReps, -1, 0),
                          })
                        }
                        aria-label={`Restar 1 repetición serie ${sIdx + 1}`}
                        className="w-8 h-9 bg-surface-container-high hover:bg-secondary hover:text-on-secondary text-on-surface font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={s.reps ?? ""}
                        onChange={(e) =>
                          updateSet(sIdx, {
                            reps:
                              e.target.value === ""
                                ? undefined
                                : Number(e.target.value),
                          })
                        }
                        placeholder={
                          defaultReps !== undefined ? String(defaultReps) : "0"
                        }
                        aria-label={`Serie ${sIdx + 1} repeticiones`}
                        className="w-12 h-9 bg-transparent text-center text-xs font-bold tabular-nums text-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateSet(sIdx, {
                            reps: stepNumber(s.reps ?? defaultReps ?? 0, 1, 0),
                          })
                        }
                        aria-label={`Sumar 1 repetición serie ${sIdx + 1}`}
                        className="w-8 h-9 bg-surface-container-high hover:bg-secondary hover:text-on-secondary text-on-surface font-bold cursor-pointer"
                      >
                        +
                      </button>
                      <span className="px-2 text-[11px] text-outline">reps</span>
                    </div>
                  )}

                  {(def.metric_type === "reps_weight" ||
                    def.metric_type === "time") && (
                    <div className="flex items-center bg-surface-container border border-outline-variant/50">
                      <button
                        type="button"
                        onClick={() =>
                          updateSet(sIdx, {
                            weight_kg: stepNumber(
                              s.weight_kg ?? defaultWeight,
                              -2.5,
                              0
                            ),
                          })
                        }
                        aria-label={`Restar 2.5 kg serie ${sIdx + 1}`}
                        className="w-8 h-9 bg-surface-container-high hover:bg-secondary hover:text-on-secondary text-on-surface font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={600}
                        step="0.5"
                        value={s.weight_kg ?? ""}
                        onChange={(e) =>
                          updateSet(sIdx, {
                            weight_kg:
                              e.target.value === ""
                                ? undefined
                                : Number(e.target.value),
                          })
                        }
                        placeholder={
                          defaultWeight !== undefined
                            ? String(defaultWeight)
                            : def.metric_type === "time"
                              ? "0"
                              : String(bodyWeightKg)
                        }
                        aria-label={`Serie ${sIdx + 1} peso en kg`}
                        className="w-14 h-9 bg-transparent text-center text-xs font-bold tabular-nums text-secondary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateSet(sIdx, {
                            weight_kg: stepNumber(
                              s.weight_kg ?? defaultWeight ?? 0,
                              2.5,
                              0
                            ),
                          })
                        }
                        aria-label={`Sumar 2.5 kg serie ${sIdx + 1}`}
                        className="w-8 h-9 bg-surface-container-high hover:bg-secondary hover:text-on-secondary text-on-surface font-bold cursor-pointer"
                      >
                        +
                      </button>
                      <span className="px-2 text-[11px] text-outline">
                        {def.metric_type === "time" ? "kg+" : "kg"}
                      </span>
                    </div>
                  )}

                  {(def.metric_type === "distance" ||
                    def.metric_type === "distance_time") && (
                    <div className="flex items-center bg-surface-container border border-outline-variant/50">
                      <button
                        type="button"
                        onClick={() =>
                          updateSet(sIdx, {
                            distance_m: stepNumber(
                              s.distance_m ?? defaultDistanceM,
                              -50,
                              0
                            ),
                          })
                        }
                        aria-label={`Restar 50 metros serie ${sIdx + 1}`}
                        className="w-8 h-9 bg-surface-container-high hover:bg-secondary hover:text-on-secondary text-on-surface font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={100000}
                        step="10"
                        value={s.distance_m ?? ""}
                        onChange={(e) =>
                          updateSet(sIdx, {
                            distance_m:
                              e.target.value === ""
                                ? undefined
                                : Number(e.target.value),
                          })
                        }
                        placeholder={
                          defaultDistanceM !== undefined
                            ? String(defaultDistanceM)
                            : "0"
                        }
                        aria-label={`Serie ${sIdx + 1} distancia en metros`}
                        className="w-16 h-9 bg-transparent text-center text-xs font-bold tabular-nums text-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateSet(sIdx, {
                            distance_m: stepNumber(
                              s.distance_m ?? defaultDistanceM ?? 0,
                              50,
                              0
                            ),
                          })
                        }
                        aria-label={`Sumar 50 metros serie ${sIdx + 1}`}
                        className="w-8 h-9 bg-surface-container-high hover:bg-secondary hover:text-on-secondary text-on-surface font-bold cursor-pointer"
                      >
                        +
                      </button>
                      <span className="px-2 text-[11px] text-outline">m</span>
                    </div>
                  )}

                  {(def.metric_type === "time" ||
                    def.metric_type === "distance_time") && (
                    <div className="flex items-center bg-surface-container border border-outline-variant/50">
                      <button
                        type="button"
                        onClick={() =>
                          updateSet(sIdx, {
                            time_s: stepNumber(s.time_s ?? defaultTimeS, -5, 0),
                          })
                        }
                        aria-label={`Restar 5 segundos serie ${sIdx + 1}`}
                        className="w-8 h-9 bg-surface-container-high hover:bg-secondary hover:text-on-secondary text-on-surface font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={36000}
                        value={s.time_s ?? ""}
                        onChange={(e) =>
                          updateSet(sIdx, {
                            time_s:
                              e.target.value === ""
                                ? undefined
                                : Number(e.target.value),
                          })
                        }
                        placeholder={
                          defaultTimeS !== undefined
                            ? String(defaultTimeS)
                            : "30"
                        }
                        aria-label={`Serie ${sIdx + 1} tiempo en segundos`}
                        className="w-14 h-9 bg-transparent text-center text-xs font-bold tabular-nums text-secondary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateSet(sIdx, {
                            time_s: stepNumber(
                              s.time_s ?? defaultTimeS ?? 0,
                              5,
                              0
                            ),
                          })
                        }
                        aria-label={`Sumar 5 segundos serie ${sIdx + 1}`}
                        className="w-8 h-9 bg-surface-container-high hover:bg-secondary hover:text-on-secondary text-on-surface font-bold cursor-pointer"
                      >
                        +
                      </button>
                      <span className="px-2 text-[11px] text-outline">seg</span>
                    </div>
                  )}
                </div>

                {/* Primary Mobile-Friendly Set Timer & Completion Controls */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isTimerRunningHere && activeWorkTimer ? (
                    <>
                      <span className="px-2.5 py-2 bg-secondary/15 border border-secondary font-space font-bold text-sm text-secondary tabular-nums">
                        {activeWorkTimer.mode === "countdown"
                          ? formatDurationSeconds(
                              activeWorkTimer.remainingSeconds
                            )
                          : formatDurationSeconds(
                              activeWorkTimer.elapsedSeconds
                            )}
                      </span>
                      <button
                        type="button"
                        onClick={() => onStopSetTimer(true)}
                        className="px-3 py-2 bg-primary text-on-primary font-space font-bold text-xs hover:brightness-110 whitespace-nowrap cursor-pointer"
                      >
                        ✓ Terminar y descansar
                      </button>
                      <button
                        type="button"
                        onClick={() => onStopSetTimer(false)}
                        className="px-2.5 py-2 bg-surface-container border border-outline-variant text-outline hover:text-error text-xs cursor-pointer"
                        title="Cancelar temporizador de serie"
                      >
                        ✕
                      </button>
                    </>
                  ) : (
                    <>
                      {isTimedSet ? (
                        <button
                          type="button"
                          onClick={() =>
                            onStartSetTimer(sIdx, effectiveSetSeconds ?? 30)
                          }
                          className="px-3 py-2 bg-secondary text-on-secondary font-space font-bold text-xs hover:brightness-110 tabular-nums whitespace-nowrap cursor-pointer"
                          title="Inicia cuenta regresiva con alarma al terminar y descanso automático"
                        >
                          ▶ Crono {effectiveSetSeconds ?? 30}s
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onStartSetTimer(sIdx, null)}
                          className="px-2.5 py-2 bg-surface-container border border-outline-variant/60 hover:border-secondary text-secondary text-xs tabular-nums cursor-pointer"
                          title="Cronometrar esta serie manualmente"
                        >
                          ⏱ Crono
                        </button>
                      )}

                      {isCompleted ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateSet(sIdx, { completed: false })
                          }
                          className="px-3 py-2 bg-primary/15 border border-primary/60 text-primary font-space font-bold text-xs hover:bg-primary/25 whitespace-nowrap cursor-pointer"
                          title="Toca para desmarcar esta serie"
                        >
                          ✓ Hecha
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onCompleteSet(sIdx, {
                              ...s,
                              reps:
                                s.reps ??
                                (def.metric_type === "reps_only" ||
                                def.metric_type === "reps_weight"
                                  ? defaultReps
                                  : undefined),
                              weight_kg: s.weight_kg ?? defaultWeight,
                              time_s:
                                s.time_s ??
                                (def.metric_type === "time" ||
                                def.metric_type === "distance_time"
                                  ? defaultTimeS
                                  : undefined),
                              distance_m: s.distance_m ?? defaultDistanceM,
                              completed: true,
                            })
                          }
                          className={`px-3 py-2 font-space font-bold text-xs whitespace-nowrap transition-colors cursor-pointer ${
                            isNextPending
                              ? "bg-primary text-on-primary hover:brightness-110"
                              : "bg-surface-container border border-primary/50 text-primary hover:bg-primary hover:text-on-primary"
                          }`}
                          title={`Marca la serie como lista e inicia descanso automático de ${restSeconds}s`}
                        >
                          ✓ Serie lista (+{restSeconds}s)
                        </button>
                      )}
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setShowRpeMap((prev) => ({
                        ...prev,
                        [sIdx]: !rpeOpen,
                      }))
                    }
                    className={`px-2 py-2 border text-[11px] font-space cursor-pointer ${
                      s.rpe
                        ? "bg-surface-container border-secondary/60 text-secondary font-bold"
                        : "bg-surface-container border-outline-variant/40 text-outline hover:text-on-surface"
                    }`}
                    title="Esfuerzo percibido (RPE)"
                  >
                    {s.rpe ? `RPE ${s.rpe}` : "RPE"}
                  </button>

                  {sets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSet(sIdx)}
                      className="text-outline hover:text-error px-1.5 py-2 cursor-pointer"
                      title="Quitar serie"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Optional Collapsible RPE Selector */}
              {rpeOpen && (
                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-outline-variant/25">
                  <span className="text-[10px] text-outline">
                    Esfuerzo percibido:
                  </span>
                  <div className="flex items-center gap-0.5 bg-surface-container p-0.5 border border-outline-variant/40">
                    {[7, 8, 9, 10].map((val) => {
                      const selected = s.rpe === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            updateSet(sIdx, {
                              rpe: selected ? undefined : val,
                            })
                          }
                          className={`px-2.5 py-1 text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                            selected
                              ? "bg-secondary text-on-secondary"
                              : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Card Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addSet}
              className="px-2.5 py-1.5 bg-surface-container-lowest border border-outline-variant/60 hover:border-secondary text-[11px] font-space text-on-surface whitespace-nowrap cursor-pointer"
            >
              + Añadir serie
            </button>
            {lastSession && lastSession.sets.length > 0 && (
              <button
                type="button"
                onClick={handleRepeatLast}
                className="px-2.5 py-1.5 bg-surface-container-lowest border border-outline-variant/60 hover:border-primary text-[11px] font-space text-on-surface whitespace-nowrap cursor-pointer"
              >
                Repetir última
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleSuggestOverload}
            className="px-3 py-1.5 bg-primary/10 border border-primary/40 hover:bg-primary/20 text-[11px] font-space font-bold text-primary whitespace-nowrap cursor-pointer"
          >
            Sugerir sobrecarga
          </button>
        </div>

        {overloadNote && (
          <div className="text-[11px] font-space text-secondary pt-0.5">
            {overloadNote}
          </div>
        )}
      </div>
    </li>
  );
}

export default ExerciseSessionCard;
