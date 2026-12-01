import { useEffect, useRef, useState, useCallback } from 'react';
import { EvaluationResult } from '../analytical';
import { createAlarmController, AlarmController } from '../alarm';
import { useLocalStorage } from './useLocalStorage';

export type AlarmState = 'NOMINAL' | 'WARNING' | 'CRITICAL';

export interface AlarmLogEntry {
  id: string;
  timestamp: string;
  state: AlarmState;
  message: string;
}

export function deriveAlarmState(evaluation: EvaluationResult): AlarmState {
  if (evaluation.passAll) return 'NOMINAL';
  if (
    (!evaluation.passDeflection && !evaluation.passFos) ||
    evaluation.utilisation > 1.5 ||
    evaluation.fos < 1.2
  ) {
    return 'CRITICAL';
  }
  return 'WARNING';
}

function buildVoiceScript(
  nextState: AlarmState,
  evaluation: EvaluationResult
): string {
  const deltaStr = evaluation.delta.toFixed(1);
  const fosStr = evaluation.fos.toFixed(1);
  const minTStr =
    evaluation.minThicknessToPass !== null
      ? evaluation.minThicknessToPass.toFixed(1)
      : '20.0';

  if (nextState === 'NOMINAL') {
    return `System nominal. Bracket deflection ${deltaStr} millimetres and factor of safety ${fosStr}. Both design targets satisfied.`;
  }

  if (nextState === 'CRITICAL') {
    return `Critical alert. Cooling-water pump bracket out of specification. Deflection ${deltaStr} millimetres and factor of safety ${fosStr}. Risk of pump misalignment and cooling-water leakage in the engine room. Increase plate thickness to ${minTStr} millimetres and enable the gusset reinforcement immediately.`;
  }

  // WARNING state
  if (!evaluation.passDeflection && evaluation.passFos) {
    return `Caution. Deflection is ${deltaStr} millimetres, exceeding the one millimetre limit. Increase plate thickness to at least ${minTStr} millimetres, or activate the gusset to shorten the span by sixty millimetres.`;
  }

  return `Caution. Factor of safety is ${fosStr}, below the required two point zero. Increase plate thickness to at least ${minTStr} millimetres, or select a higher strength material.`;
}

function formatNow(): string {
  const d = new Date();
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function useAlarmSystem(evaluation: EvaluationResult) {
  const alarmState = deriveAlarmState(evaluation);
  const [muted, setMuted] = useLocalStorage<boolean>('dme49a_g11_muted', false);
  const [alarmLog, setAlarmLog] = useLocalStorage<AlarmLogEntry[]>(
    'dme49a_g11_alarm_log',
    []
  );
  const [audioSuspended, setAudioSuspended] = useState<boolean>(false);
  const [speechSupported] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && 'speechSynthesis' in window;
    } catch {
      return false;
    }
  });
  const [latestInstruction, setLatestInstruction] = useState<{
    text: string;
    timestamp: string;
  } | null>(() => {
    if (alarmLog.length > 0) {
      return { text: alarmLog[0].message, timestamp: alarmLog[0].timestamp };
    }
    return null;
  });

  const controllerRef = useRef<AlarmController | null>(null);
  const prevStateRef = useRef<AlarmState | null>(null);
  const lastSpokenAtRef = useRef<number>(0);
  const debounceTimerRef = useRef<number | null>(null);

  // Initialize alarm controller once
  if (!controllerRef.current) {
    controllerRef.current = createAlarmController();
  }

  const speakMessage = useCallback(
    (text: string, forceImmediate = false) => {
      if (!speechSupported || muted) return;
      try {
        const now = Date.now();
        const elapsed = now - lastSpokenAtRef.current;

        if (debounceTimerRef.current !== null) {
          window.clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }

        const executeSpeak = () => {
          try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            const voices = window.speechSynthesis.getVoices();
            const enVoice = voices.find((v) =>
              v.lang.toLowerCase().startsWith('en')
            );
            if (enVoice) utterance.voice = enVoice;
            utterance.rate = 0.98;
            utterance.pitch = 0.95;
            utterance.volume = muted ? 0 : 1;
            window.speechSynthesis.speak(utterance);
            lastSpokenAtRef.current = Date.now();
          } catch {
            // Ignore speech synthesis errors
          }
        };

        if (forceImmediate || elapsed >= 4000) {
          executeSpeak();
        } else {
          const waitMs = 4000 - elapsed;
          debounceTimerRef.current = window.setTimeout(() => {
            debounceTimerRef.current = null;
            executeSpeak();
          }, waitMs);
        }
      } catch {
        // Ignore speech synthesis errors
      }
    },
    [speechSupported, muted]
  );

  // Sync mute state with audio controller & speech
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.setVolume(muted);
    if (muted && speechSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, [muted, speechSupported]);

  // React to state transitions (and initial non-nominal mount)
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;

    const prev = prevStateRef.current;
    const isInitialMount = prev === null;
    const hasTransitioned = prev !== null && prev !== alarmState;

    if (alarmState === 'NOMINAL') {
      ctrl.stop();
      if (speechSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    } else {
      ctrl.start(alarmState);
    }

    setAudioSuspended(ctrl.isSuspended());

    if ((isInitialMount && alarmState !== 'NOMINAL') || hasTransitioned) {
      const script = buildVoiceScript(alarmState, evaluation);
      const ts = formatNow();
      setLatestInstruction({ text: script, timestamp: ts });

      setAlarmLog((current) => {
        const entry: AlarmLogEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: ts,
          state: alarmState,
          message: script,
        };
        return [entry, ...current].slice(0, 20);
      });

      if (alarmState === 'NOMINAL') {
        // Speak the recovery confirmation message
        speakMessage(script, true);
      } else {
        speakMessage(script);
      }
    }

    prevStateRef.current = alarmState;
  }, [alarmState, evaluation, setAlarmLog, speakMessage, speechSupported]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      controllerRef.current?.dispose();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  const enableSound = useCallback(async () => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    const ok = await ctrl.resume();
    setAudioSuspended(!ok && ctrl.isSuspended());
    if (ok && alarmState !== 'NOMINAL') {
      ctrl.start(alarmState);
    }
  }, [alarmState]);

  const stopAlarm = useCallback(() => {
    controllerRef.current?.stop();
    if (speechSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, [speechSupported]);

  const replayInstruction = useCallback(() => {
    if (!latestInstruction) return;
    speakMessage(latestInstruction.text, true);
  }, [latestInstruction, speakMessage]);

  const testAlarm = useCallback(async () => {
    const ctrl = controllerRef.current;
    if (ctrl) {
      await ctrl.resume();
      setAudioSuspended(ctrl.isSuspended());
      ctrl.start(alarmState === 'CRITICAL' ? 'CRITICAL' : 'WARNING');
    }
    const sample =
      latestInstruction?.text ??
      'Alarm test active. Monitoring harbour-service cooling-water pump support bracket.';
    speakMessage(sample, true);
  }, [alarmState, latestInstruction, speakMessage]);

  const clearLog = useCallback(() => {
    setAlarmLog([]);
  }, [setAlarmLog]);

  return {
    alarmState,
    muted,
    setMuted,
    audioSuspended,
    speechSupported,
    latestInstruction,
    alarmLog,
    enableSound,
    stopAlarm,
    replayInstruction,
    testAlarm,
    clearLog,
  };
}
