import React from 'react';
import { CheckCircle2, AlertTriangle, XOctagon } from 'lucide-react';
import { AlarmState } from '../hooks/useAlarmSystem';

interface StatusPillProps {
  state: AlarmState;
  size?: 'sm' | 'lg';
}

export const StatusPill: React.FC<StatusPillProps> = ({ state, size = 'lg' }) => {
  const styles: Record<AlarmState, string> = {
    NOMINAL:
      'bg-status-nominal/15 text-status-nominal border-status-nominal/40 shadow-[0_0_16px_rgba(34,197,94,0.18)]',
    WARNING:
      'bg-status-warning/15 text-status-warning border-status-warning/45 shadow-[0_0_16px_rgba(234,179,8,0.2)] animate-pulse',
    CRITICAL:
      'bg-status-critical/20 text-status-critical border-status-critical/60 shadow-[0_0_20px_rgba(220,38,38,0.3)] animate-[pulse_0.8s_ease-in-out_infinite]',
  };

  const icons: Record<AlarmState, React.ReactNode> = {
    NOMINAL: <CheckCircle2 className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />,
    WARNING: <AlertTriangle className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />,
    CRITICAL: <XOctagon className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />,
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border font-mono font-semibold uppercase tracking-wider ${
        size === 'lg' ? 'px-3.5 py-1.5 text-xs' : 'px-2.5 py-0.5 text-[11px]'
      } ${styles[state]}`}
    >
      {icons[state]}
      {state}
    </span>
  );
};
