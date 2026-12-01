import { useState } from "react";
import { useRegisterModalOverlay } from "../context/uiOverlayStore";
import {
  filterWorldLogEntries,
  formatWorldLogTimestamp,
  WORLD_LOG_EVENT_LABELS,
  WORLD_LOG_FILTER_OPTIONS,
  type WorldLogEntry,
  type WorldLogEventType,
  type WorldLogFilter,
} from "../utils/worldLog";
import {
  getDailyJournalVoiceLines,
  markDailyJournalVoiceShown,
  shouldShowDailyJournalVoice,
} from "../utils/worldVoice";
import WorldDialogueBox from "./WorldDialogueBox";

interface WorldLogModalProps {
  userId: string;
  isOpen: boolean;
  entries: WorldLogEntry[];
  loading: boolean;
  onClose: () => void;
}

const EVENT_TYPE_COLOR: Record<WorldLogEventType, string> = {
  mission: "text-primary border-primary/50 bg-primary/10",
  training: "text-error border-error/50 bg-error/10",
  finance: "text-secondary border-secondary/50 bg-secondary/10",
  travel: "text-tertiary border-tertiary/50 bg-tertiary-container/15",
  location: "text-primary border-primary/50 bg-surface-container-high",
  system: "text-on-surface-variant border-outline-variant/50 bg-surface-container",
  guild_mission_accepted: "text-secondary border-secondary/50 bg-secondary/10",
  guild_mission_completed: "text-primary border-primary/60 bg-primary/15",
  guild_mission_failed: "text-error border-error/50 bg-error/10",
  guild_mission_expired: "text-on-surface-variant border-outline-variant/50 bg-surface-container",
  combat_victory: "text-primary border-primary/60 bg-primary/15",
  combat_defeat: "text-error border-error/60 bg-error/15",
  combat_abandon: "text-tertiary border-tertiary/50 bg-tertiary-container/15",
  material_dropped: "text-secondary border-secondary/50 bg-secondary/10",
  vitality_spent: "text-error border-error/50 bg-error/10",
};

function WorldLogModal({
  userId,
  isOpen,
  entries,
  loading,
  onClose,
}: WorldLogModalProps) {
  useRegisterModalOverlay(isOpen);

  const [filter, setFilter] = useState<WorldLogFilter>("all");
  const [dismissedDailyVoice, setDismissedDailyVoice] = useState(false);

  if (!isOpen) return null;

  const showDailyVoice =
    !dismissedDailyVoice && shouldShowDailyJournalVoice(userId);
  const filteredEntries = filterWorldLogEntries(entries, filter);

  function handleDismissDailyVoice() {
    markDailyJournalVoiceShown(userId);
    setDismissedDailyVoice(true);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bitácora del Mundo"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-surface-container-low border-2 border-primary/80 p-4 sm:p-6 shadow-[0_0_32px_rgba(255,226,133,0.22)] flex flex-col gap-4 max-h-[88vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-primary text-[22px] shrink-0">
              menu_book
            </span>
            <div className="min-w-0">
              <h2 className="font-space font-bold text-base sm:text-lg text-primary tracking-wide truncate">
                BITÁCORA DEL MUNDO
              </h2>
              <p className="font-geist text-xs text-on-surface-variant">
                Crónica automática de misiones, entreno, finanzas y viajes ({entries.length}/200).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar bitácora"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-outline-variant/60 text-outline hover:text-error hover:border-error font-space text-sm cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* First daily open dialogue */}
        {showDailyVoice && (
          <WorldDialogueBox
            variant="inline"
            speaker="CRONISTA DEL DARK WORLD"
            lines={getDailyJournalVoiceLines(entries.length)}
            onClose={handleDismissDailyVoice}
          />
        )}

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {WORLD_LOG_FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`min-h-[40px] px-3 py-1.5 font-space font-bold text-[11px] tracking-wider border transition-colors cursor-pointer ${
                  active
                    ? "bg-surface-container-high border-primary text-primary"
                    : "bg-surface-container border-outline-variant/50 text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Entries List */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
          {loading ? (
            <div className="py-8 text-center font-space text-xs text-on-surface-variant animate-pulse">
              Abriendo pergaminos de la bitácora...
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="bg-surface-container border border-outline-variant/40 p-6 text-center space-y-1.5">
              <p className="font-space font-bold text-xs text-primary">
                SIN REGISTROS EN ESTA CATEGORÍA
              </p>
              <p className="font-geist text-xs text-on-surface-variant">
                Completá misiones, entrená, viajá por el mapa o registrá movimientos relevantes para llenar tu bitácora.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {filteredEntries.map((entry) => (
                <li
                  key={entry.id}
                  className="bg-surface-container border border-outline-variant/50 p-3.5 flex flex-col gap-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-space">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 border font-bold tracking-widest uppercase ${EVENT_TYPE_COLOR[entry.event_type]}`}
                      >
                        {WORLD_LOG_EVENT_LABELS[entry.event_type]}
                      </span>
                      {entry.location_name && (
                        <span className="text-secondary font-bold">
                          📍 {entry.location_name}
                        </span>
                      )}
                    </div>
                    <span className="text-outline tabular-nums">
                      {formatWorldLogTimestamp(entry.created_at)}
                    </span>
                  </div>

                  <h3 className="font-space font-bold text-xs sm:text-sm text-on-surface">
                    {entry.title}
                  </h3>
                  <p className="font-geist text-xs text-on-surface-variant leading-relaxed">
                    {entry.narrative}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default WorldLogModal;
