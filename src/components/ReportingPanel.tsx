import React from 'react';
import {
  Bot,
  FileText,
  Plus,
  Printer,
  Trash2,
  Users,
} from 'lucide-react';
import { TEAM } from '../config';

export interface AiUseRow {
  id: string;
  tool: string;
  purpose: string;
  outputUsed: string;
  verification: string;
}

export const DEFAULT_REFLECTIONS: Record<string, string> = Object.fromEntries(
  TEAM.members.map((m) => [m.role, ''])
);

export const DEFAULT_AI_RECORDS: AiUseRow[] = TEAM.members.map((m, idx) => ({
  id: `ai-row-${idx + 1}`,
  tool: 'AI Engineering Assistant',
  purpose: `${m.role} (${m.duty})`,
  outputUsed: 'Interactive CAD/analytical dashboard & parametric checks',
  verification: 'Verified against hand calculations and Ansys Workbench results',
}));

interface ReportingPanelProps {
  reflections: Record<string, string>;
  setReflections: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  aiRecords: AiUseRow[];
  setAiRecords: React.Dispatch<React.SetStateAction<AiUseRow[]>>;
  onResetAll: () => void;
}

export const ReportingPanel: React.FC<ReportingPanelProps> = ({
  reflections,
  setReflections,
  aiRecords,
  setAiRecords,
  onResetAll,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const handleReset = () => {
    if (
      window.confirm(
        'Reset all saved inputs, mesh data, reaction checks, alarm logs, reflections, and AI-use records? This cannot be undone.'
      )
    ) {
      onResetAll();
    }
  };

  const updateAiRow = (
    id: string,
    field: keyof Omit<AiUseRow, 'id'>,
    value: string
  ) => {
    setAiRecords((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const addAiRow = () => {
    setAiRecords((prev) => [
      ...prev,
      {
        id: `ai-row-${Date.now()}`,
        tool: '',
        purpose: '',
        outputUsed: '',
        verification: '',
      },
    ]);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-brass-light" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">
            Case Study Reporting & Disclosure
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-accent/50 bg-teal-accent/15 px-3.5 py-2 text-xs font-semibold text-teal-accent transition hover:bg-teal-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent"
          >
            <Printer className="h-3.5 w-3.5" />
            Export Report (PDF)
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-status-critical/40 bg-status-critical/10 px-3.5 py-2 text-xs font-semibold text-status-critical transition hover:bg-status-critical/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-critical"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset All Data
          </button>
        </div>
      </div>

      {/* Contribution Record Table */}
      <div className="industrial-panel rounded-xl p-4 print-avoid-break">
        <div className="flex items-center gap-2 pb-2.5">
          <Users className="h-4 w-4 text-teal-accent" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Team Contribution Record ({TEAM.group})
          </h3>
        </div>
        <div className="h-px bg-white/10" />

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] text-ink-muted">
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 px-3">Full Name</th>
                <th className="py-2 px-3">Matric No.</th>
                <th className="py-2 pl-3">Assigned Duty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {TEAM.members.map((m) => (
                <tr key={m.role}>
                  <td className="py-2 pr-3 font-mono font-semibold text-brass-light">
                    {m.role}
                  </td>
                  <td className="py-2 px-3 font-medium text-ink-primary">{m.name}</td>
                  <td className="py-2 px-3 font-mono text-teal-accent">{m.id}</td>
                  <td className="py-2 pl-3 text-ink-muted">{m.duty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Reflections */}
      <div className="industrial-panel rounded-xl p-4 print-avoid-break">
        <div className="flex items-center gap-2 pb-2.5">
          <FileText className="h-4 w-4 text-brass-light" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Individual Engineering Reflections
          </h3>
        </div>
        <div className="h-px bg-white/10" />

        <div
          className={`mt-3 grid grid-cols-1 gap-3 ${
            TEAM.members.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          }`}
        >
          {TEAM.members.map((m) => (
            <div key={m.role} className="space-y-1.5">
              <label
                htmlFor={`reflection-${m.role}`}
                className="block text-xs font-semibold text-ink-primary"
              >
                {m.role} — {m.name}
              </label>
              <textarea
                id={`reflection-${m.role}`}
                rows={4}
                value={reflections[m.role] ?? ''}
                onChange={(e) =>
                  setReflections((prev) => ({ ...prev, [m.role]: e.target.value }))
                }
                placeholder="Contribution / problem encountered / how it was checked / how AI assisted and how you verified it."
                className="w-full rounded-lg border border-white/10 bg-marine-inner p-2.5 text-xs text-ink-primary placeholder:text-ink-muted/60 focus:border-teal-accent focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* AI-Use Record Table */}
      <div className="industrial-panel rounded-xl p-4 print-avoid-break">
        <div className="flex items-center justify-between gap-2 pb-2.5">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-teal-accent" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              AI-Use Disclosure Record
            </h3>
          </div>
          <button
            type="button"
            onClick={addAiRow}
            className="no-print inline-flex items-center gap-1 rounded-md border border-white/15 bg-marine-inner px-2.5 py-1 text-[11px] font-medium text-ink-primary hover:border-teal-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent"
          >
            <Plus className="h-3 w-3" />
            Add Row
          </button>
        </div>
        <div className="h-px bg-white/10" />

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] text-ink-muted">
                <th className="py-2 pr-2">Tool</th>
                <th className="py-2 px-2">Purpose</th>
                <th className="py-2 px-2">Output Used</th>
                <th className="py-2 pl-2">Verification or Correction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {aiRecords.map((row) => (
                <tr key={row.id}>
                  <td className="py-2 pr-2">
                    <input
                      type="text"
                      aria-label="AI tool"
                      value={row.tool}
                      onChange={(e) => updateAiRow(row.id, 'tool', e.target.value)}
                      className="w-full min-w-[120px] rounded border border-white/10 bg-marine-inner px-2 py-1 text-xs text-ink-primary focus:border-teal-accent focus:outline-none"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      aria-label="Purpose"
                      value={row.purpose}
                      onChange={(e) => updateAiRow(row.id, 'purpose', e.target.value)}
                      className="w-full min-w-[140px] rounded border border-white/10 bg-marine-inner px-2 py-1 text-xs text-ink-primary focus:border-teal-accent focus:outline-none"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      aria-label="Output used"
                      value={row.outputUsed}
                      onChange={(e) => updateAiRow(row.id, 'outputUsed', e.target.value)}
                      className="w-full min-w-[160px] rounded border border-white/10 bg-marine-inner px-2 py-1 text-xs text-ink-primary focus:border-teal-accent focus:outline-none"
                    />
                  </td>
                  <td className="py-2 pl-2">
                    <input
                      type="text"
                      aria-label="Verification or correction"
                      value={row.verification}
                      onChange={(e) =>
                        updateAiRow(row.id, 'verification', e.target.value)
                      }
                      className="w-full min-w-[160px] rounded border border-white/10 bg-marine-inner px-2 py-1 text-xs text-ink-primary focus:border-teal-accent focus:outline-none"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
