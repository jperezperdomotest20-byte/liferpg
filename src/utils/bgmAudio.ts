// Synthesized Neo-Retro Dark World BGM loop using Web Audio API (no external dependencies)

const BGM_STORAGE_KEY = "liferpg_bgm_enabled_v1";

// Cozy D Dorian / minor pentatonic arpeggio (Hz) — calm retro town mood
const MELODY_NOTES = [
  293.66, // D4
  349.23, // F4
  440.0,  // A4
  523.25, // C5
  440.0,  // A4
  392.0,  // G4
  349.23, // F4
  329.63, // E4
  293.66, // D4
  349.23, // F4
  392.0,  // G4
  440.0,  // A4
  587.33, // D5
  523.25, // C5
  440.0,  // A4
  349.23, // F4
];

const BASS_NOTES = [
  146.83, // D3
  146.83,
  174.61, // F3
  174.61,
  130.81, // C3
  130.81,
  164.81, // E3
  146.83, // D3
];

const STEP_MS = 420; // ~142 BPM eighth feel, relaxed

let bgmAudioCtx: AudioContext | null = null;
let bgmMasterGain: GainNode | null = null;
let bgmFilter: BiquadFilterNode | null = null;
let bgmTimerId: number | null = null;
let bgmStepIndex = 0;
let bgmRunning = false;

export function loadBgmPreference(): boolean {
  try {
    const raw = localStorage.getItem(BGM_STORAGE_KEY);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    // ignore storage read errors
  }
  return false;
}

export function saveBgmPreference(enabled: boolean): void {
  try {
    localStorage.setItem(BGM_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // ignore storage write errors
  }
}

function ensureBgmGraph(): { ctx: AudioContext; destination: AudioNode } | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!bgmAudioCtx) {
    bgmAudioCtx = new AudioCtx();
  }

  if (!bgmMasterGain || !bgmFilter) {
    bgmFilter = bgmAudioCtx.createBiquadFilter();
    bgmFilter.type = "lowpass";
    bgmFilter.frequency.setValueAtTime(1450, bgmAudioCtx.currentTime);

    bgmMasterGain = bgmAudioCtx.createGain();
    bgmMasterGain.gain.setValueAtTime(0.055, bgmAudioCtx.currentTime);

    bgmFilter.connect(bgmMasterGain);
    bgmMasterGain.connect(bgmAudioCtx.destination);
  }

  return { ctx: bgmAudioCtx, destination: bgmFilter };
}

function scheduleBgmStep(): void {
  if (!bgmRunning || !bgmAudioCtx || !bgmFilter) return;
  if (bgmAudioCtx.state !== "running") return;

  const now = bgmAudioCtx.currentTime;
  const leadFreq = MELODY_NOTES[bgmStepIndex % MELODY_NOTES.length];

  // Lead soft chiptune triangle
  const leadOsc = bgmAudioCtx.createOscillator();
  const leadEnv = bgmAudioCtx.createGain();
  leadOsc.type = "triangle";
  leadOsc.frequency.setValueAtTime(leadFreq, now);

  leadEnv.gain.setValueAtTime(0.0001, now);
  leadEnv.gain.linearRampToValueAtTime(0.32, now + 0.025);
  leadEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

  leadOsc.connect(leadEnv);
  leadEnv.connect(bgmFilter);
  leadOsc.start(now);
  leadOsc.stop(now + 0.38);

  // Soft warm sine bass every 2 steps
  if (bgmStepIndex % 2 === 0) {
    const bassFreq = BASS_NOTES[(bgmStepIndex / 2) % BASS_NOTES.length];
    const bassOsc = bgmAudioCtx.createOscillator();
    const bassEnv = bgmAudioCtx.createGain();
    bassOsc.type = "sine";
    bassOsc.frequency.setValueAtTime(bassFreq, now);

    bassEnv.gain.setValueAtTime(0.0001, now);
    bassEnv.gain.linearRampToValueAtTime(0.28, now + 0.04);
    bassEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

    bassOsc.connect(bassEnv);
    bassEnv.connect(bgmFilter);
    bassOsc.start(now);
    bassOsc.stop(now + 0.8);
  }

  bgmStepIndex = (bgmStepIndex + 1) % MELODY_NOTES.length;
}

export async function startBgmLoop(): Promise<boolean> {
  try {
    const graph = ensureBgmGraph();
    if (!graph) return false;

    if (graph.ctx.state === "suspended") {
      await graph.ctx.resume();
    }

    if (graph.ctx.state !== "running") {
      return false;
    }

    if (bgmMasterGain) {
      bgmMasterGain.gain.cancelScheduledValues(graph.ctx.currentTime);
      bgmMasterGain.gain.setTargetAtTime(0.055, graph.ctx.currentTime, 0.05);
    }

    if (!bgmRunning) {
      bgmRunning = true;
      scheduleBgmStep();
      bgmTimerId = window.setInterval(scheduleBgmStep, STEP_MS);
    }
    return true;
  } catch {
    return false;
  }
}

export function stopBgmLoop(): void {
  bgmRunning = false;
  if (bgmTimerId !== null) {
    window.clearInterval(bgmTimerId);
    bgmTimerId = null;
  }
  if (bgmAudioCtx && bgmMasterGain) {
    try {
      bgmMasterGain.gain.cancelScheduledValues(bgmAudioCtx.currentTime);
      bgmMasterGain.gain.setTargetAtTime(0.0001, bgmAudioCtx.currentTime, 0.04);
    } catch {
      // ignore audio stop errors
    }
  }
}

export function isBgmAudioRunning(): boolean {
  return bgmRunning && bgmAudioCtx?.state === "running";
}
