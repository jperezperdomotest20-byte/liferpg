import type { MetricType, SetLog } from "./trainingDomain";

// Synthesized Web Audio API alarm cues + Screen Wake Lock + Prescription parser

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Unlocks / resumes Web Audio inside a direct user click so timers that expire
 * 30-180s later can sound reliably on iOS Safari and Android Chrome.
 */
export function unlockTrainingAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
  } catch {
    // Ignore audio context errors on restricted environments
  }
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  volume = 0.24,
  type: OscillatorType = "triangle"
) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/** Subtle pip played at 3s / 2s / 1s remaining before an exercise or rest ends. */
export function playCountdownTick(enabled = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();
    playTone(ctx, 660, 0, 0.06, 0.12, "sine");
  } catch {
    // ignore
  }
}

/** Distinct ascending victory chime when a timed set/exercise finishes. */
export function playSetDoneAlarm(enabled = true): void {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([180, 70, 220]);
    }
    if (!enabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();

    playTone(ctx, 587.33, 0, 0.13, 0.26, "triangle");
    playTone(ctx, 783.99, 0.13, 0.13, 0.28, "triangle");
    playTone(ctx, 1046.5, 0.26, 0.28, 0.3, "square");
  } catch {
    // ignore
  }
}

/** Urgent double-bell RPG alarm when rest countdown expires. */
export function playRestDoneAlarm(enabled = true): void {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([260, 100, 260, 100, 340]);
    }
    if (!enabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();

    playTone(ctx, 880, 0, 0.14, 0.3, "square");
    playTone(ctx, 1174.66, 0.15, 0.16, 0.32, "square");
    playTone(ctx, 880, 0.38, 0.14, 0.3, "square");
    playTone(ctx, 1174.66, 0.53, 0.3, 0.34, "square");
  } catch {
    // ignore
  }
}

export interface ParsedPrescriptionDefaults {
  setCount: number;
  defaultSet: Partial<SetLog>;
}

/**
 * Extracts planned set count and default target values (reps / time_s / distance_m)
 * from Spanish/English prescriptions such as:
 * - "4 series × 8-10 reps" -> setCount: 4, defaultSet: { reps: 8 }
 * - "3 series × 45 seg" -> setCount: 3, defaultSet: { time_s: 45 }
 * - "5 × 30-45s" -> setCount: 5, defaultSet: { time_s: 30 }
 * - "6 × 100 m" -> setCount: 6, defaultSet: { distance_m: 100 }
 */
export function parsePrescriptionDefaults(
  prescription: string,
  metricType: MetricType
): ParsedPrescriptionDefaults {
  const normalized = prescription.toLowerCase();

  let setCount = 3;
  const setsMatch =
    normalized.match(/(\d+)\s*(?:series|rondas|sets|vueltas|tramos)\b/) ??
    normalized.match(/^(\d+)\s*[×x]\s*\d+/);
  if (setsMatch) {
    const parsed = parseInt(setsMatch[1], 10);
    if (!isNaN(parsed) && parsed >= 1 && parsed <= 12) {
      setCount = parsed;
    }
  }

  const defaultSet: Partial<SetLog> = {};

  // Check minutes first (e.g. "20 min" or "2 × 3 min")
  const minMatch = normalized.match(/[×x·]?\s*(\d+(?:\.\d+)?)\s*(?:min|minutos)\b/);
  const secMatch = normalized.match(/(\d+)\s*(?:-\s*\d+\s*)?(?:s|seg|segundos)\b/);

  if (secMatch) {
    const secs = parseInt(secMatch[1], 10);
    if (!isNaN(secs) && secs > 0) {
      defaultSet.time_s = secs;
    }
  } else if (minMatch) {
    const mins = parseFloat(minMatch[1]);
    if (!isNaN(mins) && mins > 0 && mins <= 120) {
      defaultSet.time_s = Math.round(mins * 60);
    }
  }

  // Distance in km or m
  const kmMatch = normalized.match(/(\d+(?:\.\d+)?)\s*km\b/);
  const mMatch = normalized.match(/(\d+)\s*m\b/);
  if (kmMatch) {
    const km = parseFloat(kmMatch[1]);
    if (!isNaN(km) && km > 0) {
      defaultSet.distance_m = Math.round(km * 1000);
    }
  } else if (mMatch) {
    const meters = parseInt(mMatch[1], 10);
    if (!isNaN(meters) && meters > 0) {
      defaultSet.distance_m = meters;
    }
  }

  // Reps
  if (metricType === "reps_only" || metricType === "reps_weight") {
    const repsMatch =
      normalized.match(/(\d+)\s*(?:-\s*\d+\s*)?(?:reps|repeticiones|por pierna|c\/lado)/) ??
      normalized.match(/[×x]\s*(\d+)/);
    if (repsMatch) {
      const r = parseInt(repsMatch[1], 10);
      if (!isNaN(r) && r > 0) {
        defaultSet.reps = r;
      }
    }
  }

  if (metricType === "time" && !defaultSet.time_s) {
    defaultSet.time_s = 30;
  }

  return { setCount, defaultSet };
}

export function isWakeLockSupported(): boolean {
  return typeof navigator !== "undefined" && "wakeLock" in navigator;
}
