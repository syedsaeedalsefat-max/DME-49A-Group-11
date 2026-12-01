import React from 'react';
import { Anchor, ArrowDown, CheckCircle2, ShieldAlert, Users } from 'lucide-react';
import { TEAM } from '../config';

interface HeroProps {
  passFos: boolean;
  passDeflection: boolean;
}

export const Hero: React.FC<HeroProps> = ({ passFos, passDeflection }) => {
  return (
    <header className="industrial-panel rounded-xl p-5 md:p-6 print-avoid-break">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wider text-teal-accent">
            <Anchor className="h-3.5 w-3.5" />
            <span>
              {TEAM.course} · {TEAM.group}
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink-primary md:text-2xl">
            {TEAM.title}
          </h1>
          <p className="text-sm text-ink-muted">{TEAM.equipment}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
          <div className="inline-flex items-center gap-2 rounded-lg border border-brass/40 bg-brass/15 px-3.5 py-2 font-mono text-xs font-semibold text-brass-light">
            <span>Assigned load {TEAM.loadN.toLocaleString()} N</span>
            <ArrowDown className="h-4 w-4" />
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-xs font-semibold ${
              passFos
                ? 'border-status-nominal/35 bg-status-nominal/10 text-status-nominal'
                : 'border-status-critical/40 bg-status-critical/10 text-status-critical'
            }`}
          >
            {passFos ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" />
            )}
            FoS ≥ 2.0
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-xs font-semibold ${
              passDeflection
                ? 'border-status-nominal/35 bg-status-nominal/10 text-status-nominal'
                : 'border-status-warning/45 bg-status-warning/10 text-status-warning'
            }`}
          >
            {passDeflection ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" />
            )}
            δ ≤ 1.0 mm
          </span>
        </div>
      </div>

      {/* Team Member Cards */}
      <div
        className={`mt-5 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 ${
          TEAM.members.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
        }`}
      >
        {TEAM.members.map((member) => (
          <div
            key={member.role}
            className="flex items-start gap-3 rounded-lg border border-white/5 bg-marine-inner/80 px-3.5 py-2.5"
          >
            <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-brass/40 bg-brass/15 font-mono text-xs font-bold text-brass-light">
              {member.role}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-ink-primary">
                  {member.name}
                </p>
              </div>
              <p className="font-mono text-[11px] text-teal-accent">{member.id}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                <Users className="h-3 w-3 shrink-0 opacity-70" />
                <span className="truncate">{member.duty}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </header>
  );
};
