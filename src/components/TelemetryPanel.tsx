import React, { useState } from 'react';
import {
  Activity,
  BellOff,
  CheckCircle2,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
  AlertCircle,
  X,
} from 'lucide-react';
import { EvaluationResult } from '../analytical';
import { AlarmLogEntry, AlarmState } from '../hooks/useAlarmSystem';
import { StatusPill } from './StatusPill';

interface TelemetryPanelProps {
  evaluation: EvaluationResult;
  alarmState: AlarmState;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  audioSuspended: boolean;
  speechSupported: boolean;
  latestInstruction: { text: string; timestamp: string } | null;
  alarmLog: AlarmLogEntry[];
  onEnableSound: () => void;
  onStopAlarm: () => void;
  onReplayInstruction: () => void;
  onTestAlarm: () => void;
}

const PressureGauge: React.FC<{ alarmState: AlarmState }> = ({ alarmState }) => {
  const pressureBar =
    alarmState === 'NOMINAL' ? 3.5 : alarmState === 'WARNING' ? 2.8 : 0.0;
  const maxBar = 6.0;
  const ratio = Math.max(0, Math.min(1, pressureBar / maxBar));
  // Semicircle from -180 deg (left) to 0 deg (right)
  const angleDeg = -180 + ratio * 180;

  const needleColor =
    alarmState === 'NOMINAL'
      ? '#14B8A6'
      : alarmState === 'WARNING'
        ? '#EAB308'
        : '#DC2626';

  return (
    <div className="rounded-lg border border-white/5 bg-marine-inner/90 p-3">
      <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-ink-muted">
        <span>Cooling-Water Loop Pressure</span>
        <span className="font-mono text-ink-primary tabular-nums">
          {pressureBar.toFixed(1)} bar
        </span>
      </div>

      <div className="mt-2 flex justify-center">
        <svg viewBox="0 0 200 115" className="w-full max-w-[210px] overflow-visible">
          {/* Background arc 0..6 bar */}
          <path
            d="M 20 95 A 80 80 0 0 1 180 95"
            fill="none"
            stroke="#1e293b"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Red danger arc 0..1.5 bar (first 45 deg of 180) */}
          <path
            d="M 20 95 A 80 80 0 0 1 43.4 38.4"
            fill="none"
            stroke="#DC2626"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.75"
          />
          {/* Nominal operating band 3.0..4.5 bar */}
          <path
            d="M 100 15 A 80 80 0 0 1 156.6 38.4"
            fill="none"
            stroke="#14B8A6"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Scale labels */}
          <text x="14" y="110" fill="#94A3B8" fontSize="9" fontFamily="monospace">
            0
          </text>
          <text x="95" y="10" fill="#94A3B8" fontSize="9" fontFamily="monospace">
            3
          </text>
          <text x="176" y="110" fill="#94A3B8" fontSize="9" fontFamily="monospace">
            6 bar
          </text>

          {/* Animated Needle */}
          <g
            style={{
              transform: `rotate(${angleDeg + 90}deg)`,
              transformOrigin: '100px 95px',
              transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <line
              x1="100"
              y1="95"
              x2="100"
              y2="25"
              stroke={needleColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
          <circle cx="100" cy="95" r="6" fill="#D97706" stroke="#0B1220" strokeWidth="2" />
        </svg>
      </div>
    </div>
  );
};

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({
  evaluation,
  alarmState,
  muted,
  setMuted,
  audioSuspended,
  speechSupported,
  latestInstruction,
  alarmLog,
  onEnableSound,
  onStopAlarm,
  onReplayInstruction,
  onTestAlarm,
}) => {
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  return (
    <section
      className={`industrial-panel flex h-full flex-col rounded-xl p-4 no-print ${
        alarmState === 'CRITICAL'
          ? 'border-status-critical/70 animate-border-shake'
          : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-teal-accent" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Pump Telemetry & AI Alarm Status
          </h2>
        </div>
      </div>

      <div className="h-px bg-white/10" />

      <div className="mt-3 flex flex-1 flex-col gap-3">
        {/* Main Status Pill */}
        <div className="flex items-center justify-between rounded-lg border border-white/5 bg-marine-inner/90 px-3 py-2.5">
          <span className="text-xs font-medium text-ink-muted">System State</span>
          <StatusPill state={alarmState} size="lg" />
        </div>

        {/* Cooling-Water Pressure Gauge */}
        <PressureGauge alarmState={alarmState} />

        {/* Design Target Pills */}
        <div className="grid grid-cols-2 gap-2">
          <div
            className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-mono text-xs tabular-nums ${
              evaluation.passFos
                ? 'border-status-nominal/30 bg-status-nominal/10 text-status-nominal'
                : 'border-status-critical/40 bg-status-critical/10 text-status-critical'
            }`}
          >
            <div>
              <span className="block text-[10px] opacity-80">FoS ≥ 2.0</span>
              <span className="font-semibold">
                {evaluation.fos >= 99 ? '99+' : evaluation.fos.toFixed(2)}
              </span>
            </div>
            {evaluation.passFos ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0" />
            )}
          </div>

          <div
            className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-mono text-xs tabular-nums ${
              evaluation.passDeflection
                ? 'border-status-nominal/30 bg-status-nominal/10 text-status-nominal'
                : 'border-status-warning/40 bg-status-warning/10 text-status-warning'
            }`}
          >
            <div>
              <span className="block text-[10px] opacity-80">δ ≤ 1.0 mm</span>
              <span className="font-semibold">{evaluation.delta.toFixed(2)}</span>
            </div>
            {evaluation.passDeflection ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0" />
            )}
          </div>
        </div>

        {/* Speech fallback notice */}
        {!speechSupported && !noticeDismissed && (
          <div className="flex items-start justify-between gap-2 rounded-lg border border-brass/40 bg-brass/10 p-2.5 text-xs text-brass-light">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Voice guidance unavailable in this browser — bell and on-screen
                instructions still active.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              aria-label="Dismiss voice notice"
              className="rounded p-0.5 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Latest AI Instruction Card */}
        <div className="rounded-lg border border-white/10 bg-marine-inner p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brass-light">
              <Volume2 className="h-3.5 w-3.5" />
              Latest AI Instruction
            </span>
            {latestInstruction && (
              <button
                type="button"
                onClick={onReplayInstruction}
                className="inline-flex items-center gap-1 rounded border border-white/10 bg-marine-base px-2 py-0.5 text-[10px] text-ink-muted hover:border-white/25 hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent"
              >
                <RotateCcw className="h-3 w-3" />
                Replay
              </button>
            )}
          </div>
          {latestInstruction ? (
            <>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-primary">
                "{latestInstruction.text}"
              </p>
              <p className="mt-1 font-mono text-[10px] text-ink-muted">
                Issued at {latestInstruction.timestamp}
              </p>
            </>
          ) : (
            <p className="mt-1.5 text-xs text-ink-muted">
              No transition instructions issued yet.
            </p>
          )}
        </div>

        {/* Audio Controls */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent ${
              muted
                ? 'border-brass/50 bg-brass/15 text-brass-light'
                : 'border-white/10 bg-marine-inner text-ink-primary hover:border-white/25'
            }`}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {muted ? 'Unmute Voice' : 'Mute Voice'}
          </button>

          <button
            type="button"
            onClick={onStopAlarm}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-marine-inner px-2.5 py-2 text-xs font-medium text-ink-primary transition hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent"
          >
            <BellOff className="h-3.5 w-3.5" />
            Stop Alarm
          </button>

          <button
            type="button"
            onClick={onTestAlarm}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-accent/40 bg-teal-accent/10 px-2.5 py-2 text-xs font-medium text-teal-accent transition hover:bg-teal-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent"
          >
            <Play className="h-3.5 w-3.5" />
            Test Alarm
          </button>

          {audioSuspended && (
            <button
              type="button"
              onClick={onEnableSound}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brass bg-brass/25 px-2.5 py-2 text-xs font-semibold text-brass-light transition hover:bg-brass/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Enable Sound
            </button>
          )}
        </div>

        {/* Alarm Log */}
        <div className="flex flex-1 flex-col rounded-lg border border-white/5 bg-marine-inner/70 p-2.5">
          <div className="flex items-center justify-between pb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Alarm Log (Last 20)
            </span>
            <span className="font-mono text-[10px] text-ink-muted tabular-nums">
              {alarmLog.length}/20
            </span>
          </div>
          <div className="max-h-36 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {alarmLog.length === 0 ? (
              <p className="py-3 text-center text-xs text-ink-muted">
                No alarm events recorded.
              </p>
            ) : (
              alarmLog.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded border border-white/5 bg-marine-base/70 px-2 py-1.5 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-ink-muted">
                      {entry.timestamp}
                    </span>
                    <StatusPill state={entry.state} size="sm" />
                  </div>
                  <p className="mt-1 line-clamp-2 text-ink-primary">{entry.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
