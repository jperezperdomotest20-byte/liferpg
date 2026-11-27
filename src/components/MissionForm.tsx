import { useState } from "react";
import type { NewMission } from "../hooks/useMissions";
import {
  QUEST_RANKS,
  WEEKDAY_LABELS,
  type AutoTrigger,
  type MissionType,
  type QuestRank,
  type RecurrenceRule,
} from "../utils/questBalance";

interface MissionFormProps {
  onSubmit: (input: NewMission) => Promise<{ error: string | null }>;
  onCancel: () => void;
}

type RecurrenceKind = RecurrenceRule["kind"];

const TEMPLATES: Array<{ label: string; preset: NewMission }> = [
  {
    label: "⚡ Control diario",
    preset: {
      title: "Registrar movimientos del día",
      description: "Se autocompleta al anotar un ingreso o gasto en Contable.",
      mission_type: "rutina",
      rank: "D",
      recurrence: { kind: "daily" },
      reminder_time: "20:00",
      auto_trigger: "contable_any",
    },
  },
  {
    label: "🏋️ Días fijos (L·M·V)",
    preset: {
      title: "Sesión de entrenamiento",
      description: "Rutina de 3 días por semana como alarma programada.",
      mission_type: "rutina",
      rank: "C",
      recurrence: { kind: "weekdays", days: [1, 3, 5] },
      reminder_time: "08:00",
      auto_trigger: "training_any",
    },
  },
  {
    label: "🌱 Cada 3 días",
    preset: {
      title: "Ordenar escritorio y regar plantas",
      description: "Mantenimiento periódico cada 3 días.",
      mission_type: "rutina",
      rank: "E",
      recurrence: { kind: "interval", everyDays: 3 },
      reminder_time: "18:00",
      auto_trigger: "none",
    },
  },
  {
    label: "🏦 Proyecto en pasos",
    preset: {
      title: "Armar fondo de emergencia",
      description: "Proyecto dividido en hitos concretos.",
      mission_type: "proyecto",
      rank: "A",
      recurrence: { kind: "once" },
      subtasks: [
        "Calcular gastos fijos mensuales",
        "Definir meta del cofre de ahorro",
        "Hacer el primer depósito",
      ],
      auto_trigger: "none",
    },
  },
];

function MissionForm({ onSubmit, onCancel }: MissionFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [missionType, setMissionType] = useState<MissionType>("rutina");
  const [rank, setRank] = useState<QuestRank>("D");

  const [recurrenceKind, setRecurrenceKind] = useState<RecurrenceKind>("daily");
  const [weekdays, setWeekdays] = useState<number[]>([1, 3, 5]);
  const [everyDays, setEveryDays] = useState("3");
  const [dayOfMonth, setDayOfMonth] = useState("1");
  const [reminderTime, setReminderTime] = useState("");

  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [autoTrigger, setAutoTrigger] = useState<AutoTrigger>("none");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const selectedRankSpec = QUEST_RANKS[rank];

  function handleSelectType(nextType: MissionType) {
    setMissionType(nextType);
    if (nextType === "rutina" && recurrenceKind === "once") {
      setRecurrenceKind("daily");
    } else if (nextType !== "rutina" && recurrenceKind !== "once") {
      setRecurrenceKind("once");
    }
  }

  function toggleWeekday(dayIdx: number) {
    setWeekdays((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx].sort((a, b) => a - b)
    );
  }

  function addSubtask() {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, trimmed]);
    setSubtaskDraft("");
  }

  function removeSubtask(idx: number) {
    setSubtasks((prev) => prev.filter((_, i) => i !== idx));
  }

  function applyTemplate(preset: NewMission) {
    setTitle(preset.title);
    setDescription(preset.description ?? "");
    setMissionType(preset.mission_type);
    setRank(preset.rank);
    setRecurrenceKind(preset.recurrence.kind);
    if (preset.recurrence.kind === "weekdays") {
      setWeekdays(preset.recurrence.days);
    } else if (preset.recurrence.kind === "interval") {
      setEveryDays(String(preset.recurrence.everyDays));
    } else if (preset.recurrence.kind === "monthly_day") {
      setDayOfMonth(String(preset.recurrence.dayOfMonth));
    }
    setReminderTime(preset.reminder_time ?? "");
    setSubtasks(preset.subtasks ?? []);
    setAutoTrigger(preset.auto_trigger ?? "none");
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("El título de la misión es obligatorio");
      return;
    }

    let rule: RecurrenceRule = { kind: "once" };
    if (recurrenceKind === "daily") {
      rule = { kind: "daily" };
    } else if (recurrenceKind === "weekdays") {
      if (weekdays.length === 0) {
        setError("Elegí al menos un día de la semana para repetir la misión");
        return;
      }
      rule = { kind: "weekdays", days: weekdays };
    } else if (recurrenceKind === "interval") {
      const n = parseInt(everyDays, 10);
      if (isNaN(n) || n < 2) {
        setError("El intervalo debe ser de al menos 2 días");
        return;
      }
      rule = { kind: "interval", everyDays: n };
    } else if (recurrenceKind === "monthly_day") {
      const dom = parseInt(dayOfMonth, 10);
      if (isNaN(dom) || dom < 1 || dom > 31) {
        setError("El día del mes debe estar entre 1 y 31");
        return;
      }
      rule = { kind: "monthly_day", dayOfMonth: dom };
    }

    setLoading(true);
    const { error: err } = await onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      mission_type: missionType,
      rank,
      recurrence: rule,
      reminder_time: reminderTime || null,
      subtasks,
      auto_trigger: autoTrigger,
    });
    setLoading(false);

    if (err) {
      setError(err);
    } else {
      onCancel();
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onCancel}
    >
      <div
        className="bg-surface-container-lowest border-2 border-primary/80 shadow-[0_0_32px_rgba(93,230,255,0.2)] p-6 w-full max-w-xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-space font-bold text-primary text-sm tracking-wider mb-3">
          📜 NUEVA MISIÓN EN EL TABLERO
        </h2>

        {/* Plantillas rápidas */}
        <div className="mb-4">
          <div className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1.5">
            PLANTILLAS DEL GREMIO
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => applyTemplate(tpl.preset)}
                className="px-2.5 py-1 bg-surface-container border border-outline-variant/60 text-on-surface-variant hover:border-secondary hover:text-secondary font-space text-[10px] transition-colors cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tipo */}
          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              TIPO DE MISIÓN
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleSelectType("rutina")}
                className={`py-2 border text-xs font-space font-bold transition-all cursor-pointer ${
                  missionType === "rutina"
                    ? "bg-secondary text-on-secondary border-secondary"
                    : "bg-surface-container border-outline-variant text-outline"
                }`}
              >
                ↻ RUTINA
              </button>
              <button
                type="button"
                onClick={() => handleSelectType("proyecto")}
                className={`py-2 border text-xs font-space font-bold transition-all cursor-pointer ${
                  missionType === "proyecto"
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container border-outline-variant text-outline"
                }`}
              >
                📌 PROYECTO
              </button>
              <button
                type="button"
                onClick={() => handleSelectType("epica")}
                className={`py-2 border text-xs font-space font-bold transition-all cursor-pointer ${
                  missionType === "epica"
                    ? "bg-tertiary-container text-on-tertiary border-tertiary"
                    : "bg-surface-container border-outline-variant text-outline"
                }`}
              >
                ⚔️ ÉPICA
              </button>
            </div>
          </div>

          {/* Título + Detalles */}
          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              TÍTULO DE LA MISIÓN
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Entrenar fuerza, ahorrar para reserva..."
              maxLength={80}
              className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              DETALLES <span className="opacity-60">(opcional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Condiciones o notas..."
              maxLength={140}
              className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
            />
          </div>

          {/* Calibrated Rank Selector (Replaces arbitrary XP/Gold inputs) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
                DIFICULTAD DEL GREMIO (RECOMPENSA CALIBRADA)
              </label>
              <span className="font-space font-bold text-[10px] text-primary">
                +{selectedRankSpec.baseXp} XP · +{selectedRankSpec.baseGold} G
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {(["E", "D", "C", "B", "A", "S"] as QuestRank[]).map((r) => {
                const isSelected = rank === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRank(r)}
                    className={`py-2 border font-space font-bold text-xs transition-all cursor-pointer ${
                      isSelected
                        ? "bg-primary text-on-primary border-primary shadow-[0_0_10px_rgba(255,226,133,0.4)]"
                        : "bg-surface-container border-outline-variant text-on-surface-variant hover:border-secondary"
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-on-surface-variant mt-1.5 flex items-center justify-between bg-surface-container px-2.5 py-1 border border-outline-variant/30">
              <span>{selectedRankSpec.label}</span>
              <span className="text-outline">{selectedRankSpec.effortHint}</span>
            </div>
          </div>

          {/* Recurrence / Alarm Scheduler */}
          <div className="bg-surface-container border border-outline-variant/40 p-3 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="font-space font-bold text-[10px] tracking-widest text-secondary">
                ⏰ PROGRAMACIÓN / REPETICIÓN
              </label>
              <div className="flex items-center gap-2">
                <span className="font-space text-[10px] text-outline">
                  HORA (OPCIONAL):
                </span>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="bg-surface-container-lowest border border-outline-variant px-2 py-0.5 text-xs font-space text-on-surface focus:border-secondary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { kind: "daily", label: "Todos los días" },
                  { kind: "weekdays", label: "Días fijos" },
                  { kind: "interval", label: "Cada N días" },
                  { kind: "monthly_day", label: "Día del mes" },
                  { kind: "once", label: "Una sola vez" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.kind}
                  type="button"
                  onClick={() => setRecurrenceKind(opt.kind)}
                  className={`px-2.5 py-1 border font-space font-bold text-[10px] transition-colors cursor-pointer ${
                    recurrenceKind === opt.kind
                      ? "bg-secondary text-on-secondary border-secondary"
                      : "bg-surface-container-lowest border-outline-variant text-outline hover:text-on-surface"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {recurrenceKind === "weekdays" && (
              <div className="flex items-center gap-1.5 pt-1">
                {WEEKDAY_LABELS.map((label, idx) => {
                  const active = weekdays.includes(idx);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleWeekday(idx)}
                      className={`w-8 h-8 border font-space font-bold text-xs transition-all cursor-pointer ${
                        active
                          ? "bg-primary text-on-primary border-primary"
                          : "bg-surface-container-lowest border-outline-variant text-outline hover:border-secondary"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            {recurrenceKind === "interval" && (
              <div className="flex items-center gap-2 text-xs text-on-surface">
                <span className="font-space text-[11px]">Repetir cada</span>
                <input
                  type="number"
                  min="2"
                  max="90"
                  value={everyDays}
                  onChange={(e) => setEveryDays(e.target.value)}
                  className="w-16 bg-surface-container-lowest border border-outline-variant px-2 py-1 text-xs font-space text-primary text-center"
                />
                <span className="font-space text-[11px]">
                  días desde la última vez completada.
                </span>
              </div>
            )}

            {recurrenceKind === "monthly_day" && (
              <div className="flex items-center gap-2 text-xs text-on-surface">
                <span className="font-space text-[11px]">Activar cada día</span>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={dayOfMonth}
                  onChange={(e) => setDayOfMonth(e.target.value)}
                  className="w-16 bg-surface-container-lowest border border-outline-variant px-2 py-1 text-xs font-space text-primary text-center"
                />
                <span className="font-space text-[11px]">de cada mes.</span>
              </div>
            )}
          </div>

          {/* Subtasks Builder (ideal for Proyectos / Épicas) */}
          <div className="bg-surface-container border border-outline-variant/40 p-3 space-y-2">
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
              SUBTAREAS / PASOS CONCRETOS{" "}
              <span className="opacity-60">(opcional)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSubtask();
                  }
                }}
                placeholder="Agregar paso (ej: Cotizar precio)..."
                className="flex-1 bg-surface-container-lowest border border-outline-variant px-3 py-1.5 text-xs text-on-surface focus:border-secondary focus:outline-none"
              />
              <button
                type="button"
                onClick={addSubtask}
                className="px-3 py-1.5 bg-surface-container-high border border-secondary/50 text-secondary font-space font-bold text-[10px] cursor-pointer hover:bg-secondary hover:text-on-secondary"
              >
                + PASO
              </button>
            </div>
            {subtasks.length > 0 && (
              <ul className="space-y-1 pt-1">
                {subtasks.map((st, idx) => (
                  <li
                    key={`${st}-${idx}`}
                    className="flex items-center justify-between bg-surface-container-lowest px-2.5 py-1 text-xs text-on-surface"
                  >
                    <span>
                      {idx + 1}. {st}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSubtask(idx)}
                      className="text-outline hover:text-error font-space text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Auto-completion Link */}
          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              AUTOCOMPLETAR CON ACTIVIDAD DE LA APP
            </label>
            <select
              value={autoTrigger}
              onChange={(e) => setAutoTrigger(e.target.value as AutoTrigger)}
              className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-xs font-space text-on-surface focus:border-secondary focus:outline-none"
            >
              <option value="none">Manual (marcar desde el tablero)</option>
              <option value="contable_any">
                ⚡ Automático al registrar movimiento o deuda en Contable
              </option>
              <option value="inventory_repair">
                ⚡ Automático al reparar o reponer un ítem en Inventario
              </option>
              <option value="training_any">
                ⚡ Automático al completar una sesión en Entrenamiento
              </option>
            </select>
          </div>

          {error && (
            <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
              ⚠ {error}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 bg-surface-container border border-outline-variant text-on-surface-variant py-2 font-space font-bold text-xs hover:border-primary cursor-pointer"
            >
              CANCELAR
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-primary text-on-primary py-2 font-space font-bold text-xs tracking-wider hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "..." : "PUBLICAR MISIÓN"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default MissionForm;
