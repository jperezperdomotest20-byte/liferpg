import type { LevelUpInfo, XpEvent } from "../hooks/usePlayerStats";

interface XpFeedbackProps {
  events: XpEvent[];
  levelUp: LevelUpInfo | null;
  onDismissLevelUp: () => void;
}

function XpFeedback({ events, levelUp, onDismissLevelUp }: XpFeedbackProps) {
  return (
    <>
      {/* Floating XP Notification Stack */}
      {events.length > 0 && (
        <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-xs w-full sm:w-auto">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="bg-surface-container-lowest/95 border-2 border-secondary px-3.5 py-2.5 shadow-[0_0_20px_rgba(93,230,255,0.35)] flex items-center justify-between gap-4 animate-bounce"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-secondary text-[18px]">
                  bolt
                </span>
                <span className="font-space text-xs text-on-surface truncate">
                  {ev.reason}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-space font-bold text-xs">
                <span className="text-secondary">+{ev.xpAmount} XP</span>
                {ev.goldAmount > 0 && (
                  <span className="text-primary">+{ev.goldAmount}G</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Level Up Celebration Modal */}
      {levelUp && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={onDismissLevelUp}
        >
          <div
            className="bg-surface-container-lowest border-2 border-primary shadow-[0_0_40px_rgba(255,226,133,0.4)] p-6 w-full max-w-md text-center relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="font-space font-bold text-[10px] tracking-widest text-secondary mb-2">
              ◆ DETERMINACIÓN DEL AVENTURERO ◆
            </div>
            <div className="w-16 h-16 mx-auto mb-3 bg-surface-container-high border-2 border-primary flex items-center justify-center shadow-[0_0_20px_rgba(255,226,133,0.4)]">
              <span className="material-symbols-outlined text-primary text-[36px]">
                military_tech
              </span>
            </div>
            <h2 className="font-pixel text-lg text-primary drop-shadow-[0_0_10px_rgba(255,226,133,0.5)] mb-2">
              ¡NIVEL {levelUp.newLevel}!
            </h2>
            <p className="text-sm text-on-surface mb-4">
              Has alcanzado un nuevo rango en el gremio financiero.
            </p>

            <div className="bg-surface-container border border-outline-variant/50 p-3 mb-5 space-y-1.5">
              <div className="font-space font-bold text-xs text-tertiary tracking-wider">
                RANGO: {levelUp.title}
              </div>
              <div className="font-space font-bold text-xs text-primary">
                RECOMPENSA: +{levelUp.bonusGold} ORO DE AVENTURERO
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissLevelUp}
              className="w-full py-2.5 bg-primary text-on-primary font-space font-bold text-xs tracking-wider shadow-[0_4px_0_#98907b] active:translate-y-0.5 cursor-pointer"
            >
              [ CONTINUAR AVENTURA ]
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default XpFeedback;
