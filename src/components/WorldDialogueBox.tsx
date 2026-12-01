import { useEffect, useState } from "react";
import { useRegisterModalOverlay } from "../context/uiOverlayStore";

interface WorldDialogueBoxProps {
  lines: string[];
  speaker?: string;
  onClose: () => void;
  variant?: "overlay" | "inline";
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function WorldDialogueBox({
  lines,
  speaker = "VOZ DEL DARK WORLD",
  onClose,
  variant = "overlay",
}: WorldDialogueBoxProps) {
  useRegisterModalOverlay(variant === "overlay");

  const safeLines = lines.length > 0 ? lines : ["* ..."];
  const [lineIndex, setLineIndex] = useState(0);
  const [reducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const currentLine = safeLines[Math.min(lineIndex, safeLines.length - 1)] ?? "";
  const [revealedCount, setRevealedCount] = useState<number>(() =>
    reducedMotion ? currentLine.length : 0
  );

  const isLineComplete = reducedMotion || revealedCount >= currentLine.length;
  const isLastLine = lineIndex >= safeLines.length - 1;

  useEffect(() => {
    if (reducedMotion) return;
    const interval = window.setInterval(() => {
      setRevealedCount((prev) => {
        if (prev >= currentLine.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 2;
      });
    }, 22);
    return () => window.clearInterval(interval);
  }, [currentLine, lineIndex, reducedMotion]);

  function handleAdvance() {
    if (!isLineComplete) {
      setRevealedCount(currentLine.length);
      return;
    }
    if (!isLastLine) {
      const nextIdx = lineIndex + 1;
      setLineIndex(nextIdx);
      setRevealedCount(reducedMotion ? (safeLines[nextIdx]?.length ?? 0) : 0);
      return;
    }
    onClose();
  }

  useEffect(() => {
    if (variant !== "overlay") return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleAdvance();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const visibleText = isLineComplete
    ? currentLine
    : currentLine.slice(0, revealedCount);

  const boxContent = (
    <div
      onClick={handleAdvance}
      className="w-full max-w-2xl bg-surface-container-lowest border-2 border-on-surface p-4 sm:p-5 shadow-[0_0_28px_rgba(93,230,255,0.2)] cursor-pointer select-none"
    >
      <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-outline-variant/50">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-block w-2 h-2 bg-primary rotate-45 shrink-0" />
          <span className="font-space font-bold text-[11px] tracking-widest text-primary truncate">
            {speaker}
          </span>
        </div>
        <span className="font-space text-[10px] text-outline tabular-nums shrink-0">
          {lineIndex + 1}/{safeLines.length}
        </span>
      </div>

      <p className="font-space text-xs sm:text-sm text-on-surface leading-relaxed min-h-[3.25rem]">
        {visibleText}
        {!isLineComplete && (
          <span className="inline-block w-2 h-3.5 bg-secondary ml-1 align-middle animate-pulse" />
        )}
      </p>

      <div className="flex items-center justify-between gap-2 pt-3 mt-2 border-t border-outline-variant/30">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="min-h-[44px] px-3 py-1.5 font-space font-bold text-[10px] tracking-widest text-outline hover:text-error transition-colors cursor-pointer"
        >
          CERRAR
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleAdvance();
          }}
          className="min-h-[44px] px-4 py-1.5 bg-surface-container-high border border-primary/70 text-primary hover:bg-primary hover:text-on-primary font-space font-bold text-[11px] tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <span>
            {!isLineComplete
              ? "COMPLETAR TEXTO"
              : isLastLine
              ? "CONTINUAR"
              : "SIGUIENTE"}
          </span>
          <span aria-hidden="true">{isLastLine ? "✦" : "▶"}</span>
        </button>
      </div>
    </div>
  );

  if (variant === "inline") {
    return boxContent;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={speaker}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl flex justify-center"
      >
        {boxContent}
      </div>
    </div>
  );
}

export default WorldDialogueBox;
