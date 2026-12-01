export type BellMode = 'SILENT' | 'WARNING' | 'CRITICAL';

export interface AlarmController {
  start: (mode: Exclude<BellMode, 'SILENT'>) => void;
  stop: () => void;
  setVolume: (muted: boolean) => void;
  isSupported: () => boolean;
  isSuspended: () => boolean;
  resume: () => Promise<boolean>;
  dispose: () => void;
}

export function createAlarmController(): AlarmController {
  let audioCtx: AudioContext | null = null;
  let intervalId: number | null = null;
  let currentMode: BellMode = 'SILENT';
  let isMuted = false;

  const isSupported = (): boolean => {
    try {
      if (typeof window === 'undefined') return false;
      const w = window as unknown as {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      return Boolean(w.AudioContext || w.webkitAudioContext);
    } catch {
      return false;
    }
  };

  const ensureContext = (): AudioContext | null => {
    if (!isSupported()) return null;
    try {
      if (!audioCtx) {
        const w = window as unknown as {
          AudioContext?: typeof AudioContext;
          webkitAudioContext?: typeof AudioContext;
        };
        const Ctor = w.AudioContext || w.webkitAudioContext;
        if (Ctor) {
          audioCtx = new Ctor();
        }
      }
      return audioCtx;
    } catch {
      return null;
    }
  };

  const playTone = (
    freq: number,
    startTimeOffset: number,
    durationSec: number,
    gainPeak: number,
    wave: OscillatorType
  ) => {
    const ctx = audioCtx;
    if (!ctx || ctx.state !== 'running' || isMuted) return;
    try {
      const now = ctx.currentTime + startTimeOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore Web Audio scheduling errors
    }
  };

  const triggerPulse = (mode: Exclude<BellMode, 'SILENT'>) => {
    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Autoplay blocked until user gesture
      });
    }
    if (ctx.state !== 'running' || isMuted) return;

    if (mode === 'CRITICAL') {
      // Two-tone industrial alarm: 880 Hz & 660 Hz, 180 ms each
      playTone(880, 0, 0.18, 0.14, 'sawtooth');
      playTone(660, 0.2, 0.18, 0.14, 'square');
    } else {
      // Softer single 660 Hz pulse
      playTone(660, 0, 0.18, 0.075, 'triangle');
    }
  };

  const clearTimer = () => {
    if (intervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };

  const start = (mode: Exclude<BellMode, 'SILENT'>) => {
    if (typeof window === 'undefined') return;
    if (currentMode === mode && intervalId !== null) return;

    clearTimer();
    currentMode = mode;
    ensureContext();
    triggerPulse(mode);

    const periodMs = mode === 'CRITICAL' ? 1200 : 2500;
    intervalId = window.setInterval(() => {
      if (currentMode !== 'SILENT') {
        triggerPulse(currentMode);
      }
    }, periodMs);
  };

  const stop = () => {
    clearTimer();
    currentMode = 'SILENT';
  };

  const setVolume = (muted: boolean) => {
    isMuted = muted;
  };

  const isSuspended = (): boolean => {
    if (!audioCtx) return false;
    return audioCtx.state === 'suspended';
  };

  const resume = async (): Promise<boolean> => {
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (ctx.state === 'running' && currentMode !== 'SILENT') {
        triggerPulse(currentMode);
      }
      return ctx.state === 'running';
    } catch {
      return false;
    }
  };

  const dispose = () => {
    stop();
    if (audioCtx) {
      try {
        audioCtx.close().catch(() => {});
      } catch {
        // Ignore close error
      }
      audioCtx = null;
    }
  };

  return {
    start,
    stop,
    setVolume,
    isSupported,
    isSuspended,
    resume,
    dispose,
  };
}
