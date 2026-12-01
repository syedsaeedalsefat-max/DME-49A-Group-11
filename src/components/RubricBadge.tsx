import React from 'react';
import { CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';

export interface RubricStatus {
  passFos: boolean;
  passDeflection: boolean;
  meshConverged: boolean;
  reactionWithinLimit: boolean;
  aiDisclosed: boolean;
}

interface RubricBadgeProps {
  status: RubricStatus;
}

export const RubricBadge: React.FC<RubricBadgeProps> = ({ status }) => {
  const items = [
    { label: 'FoS ≥ 2.0', ok: status.passFos },
    { label: 'δ ≤ 1.0 mm', ok: status.passDeflection },
    { label: '3-mesh convergence', ok: status.meshConverged },
    { label: 'Reaction check < 1%', ok: status.reactionWithinLimit },
    { label: 'AI use disclosed', ok: status.aiDisclosed },
    { label: 'Assumptions stated', ok: true },
  ];

  return (
    <footer className="industrial-panel rounded-xl px-4 py-3 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          <ShieldCheck className="h-4 w-4 text-teal-accent" />
          <span>Rubric Alignment</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {items.map((item) => (
            <span
              key={item.label}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                item.ok
                  ? 'border-status-nominal/30 bg-status-nominal/10 text-status-nominal'
                  : 'border-status-warning/30 bg-status-warning/10 text-status-warning'
              }`}
            >
              {item.ok ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <XCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
};
