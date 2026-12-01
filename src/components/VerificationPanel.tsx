import React, { useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  GitCompare,
  Layers,
  Scale,
  XCircle,
} from 'lucide-react';
import { BracketInputs, evaluate, MATERIALS } from '../analytical';

export interface MeshRow {
  mesh: 'Coarse' | 'Medium' | 'Fine';
  elements: number;
  stressMpa: number;
  deformationMm: number;
}

export const DEFAULT_MESH_ROWS: MeshRow[] = [
  { mesh: 'Coarse', elements: 38200, stressMpa: 92.4, deformationMm: 1.21 },
  { mesh: 'Medium', elements: 96500, stressMpa: 97.8, deformationMm: 1.3 },
  { mesh: 'Fine', elements: 214000, stressMpa: 99.6, deformationMm: 1.32 },
];

interface VerificationPanelProps {
  inputs: BracketInputs;
  meshRows: MeshRow[];
  setMeshRows: React.Dispatch<React.SetStateAction<MeshRow[]>>;
  reactionN: number;
  setReactionN: (n: number) => void;
}

export function computeMeshDeltas(rows: MeshRow[]) {
  return rows.map((row, idx) => {
    if (idx === 0) {
      return { ...row, stressDeltaPct: null as number | null, defDeltaPct: null as number | null };
    }
    const prev = rows[idx - 1];
    const stressDeltaPct =
      prev.stressMpa !== 0
        ? (Math.abs(row.stressMpa - prev.stressMpa) / Math.abs(prev.stressMpa)) * 100
        : 0;
    const defDeltaPct =
      prev.deformationMm !== 0
        ? (Math.abs(row.deformationMm - prev.deformationMm) / Math.abs(prev.deformationMm)) * 100
        : 0;
    return { ...row, stressDeltaPct, defDeltaPct };
  });
}

export const VerificationPanel: React.FC<VerificationPanelProps> = ({
  inputs,
  meshRows,
  setMeshRows,
  reactionN,
  setReactionN,
}) => {
  const meshWithDeltas = useMemo(() => computeMeshDeltas(meshRows), [meshRows]);
  const fineRow = meshWithDeltas[2];
  const meshConverged =
    fineRow &&
    fineRow.stressDeltaPct !== null &&
    fineRow.defDeltaPct !== null &&
    fineRow.stressDeltaPct < 2.0 &&
    fineRow.defDeltaPct < 2.0;

  const reactionErrorPct = (Math.abs(reactionN - 1000) / 1000) * 100;
  const reactionPass = reactionErrorPct < 1.0;

  const comparisonConfigs = useMemo(() => {
    const specs: Array<{
      name: string;
      t: number;
      gusset: boolean;
      recommended?: boolean;
    }> = [
      { name: 'Original', t: 10, gusset: false },
      { name: 'Gusset only', t: 10, gusset: true },
      { name: 'Thicker plate', t: 14, gusset: false },
      { name: 'Recommended', t: 14, gusset: true, recommended: true },
    ];

    return specs.map((spec) => {
      const res = evaluate({
        ...inputs,
        t: spec.t,
        gusset: spec.gusset,
      });
      return {
        ...spec,
        res,
      };
    });
  }, [inputs]);

  const updateMeshCell = (
    index: number,
    field: 'elements' | 'stressMpa' | 'deformationMm',
    rawValue: string
  ) => {
    const val = Number(rawValue);
    if (!Number.isFinite(val) || val < 0) return;
    setMeshRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: val } : row))
    );
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <ClipboardCheck className="h-4 w-4 text-teal-accent" />
        <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">
          ANSYS Verification & Engineering Checks
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Card A — Mesh Convergence Study */}
        <div className="industrial-panel rounded-xl p-4 print-avoid-break">
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-brass-light" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Mesh Convergence Study (Editable Ansys Entries)
              </h3>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                meshConverged
                  ? 'border-status-nominal/35 bg-status-nominal/10 text-status-nominal'
                  : 'border-status-warning/40 bg-status-warning/10 text-status-warning'
              }`}
            >
              {meshConverged ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <XCircle className="h-3 w-3" />
              )}
              {meshConverged ? '< 2% Converged' : 'Check Δ%'}
            </span>
          </div>
          <div className="h-px bg-white/10" />

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] text-ink-muted">
                  <th className="py-1.5 pr-2">Mesh</th>
                  <th className="py-1.5 px-2">Elements</th>
                  <th className="py-1.5 px-2">Max σvm (MPa)</th>
                  <th className="py-1.5 px-2">Max δ (mm)</th>
                  <th className="py-1.5 px-2">Stress Δ%</th>
                  <th className="py-1.5 pl-2">Deform Δ%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                {meshWithDeltas.map((row, idx) => (
                  <tr key={row.mesh}>
                    <td className="py-2 pr-2 font-sans font-medium text-ink-primary">
                      {row.mesh}
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        aria-label={`${row.mesh} elements`}
                        value={row.elements}
                        onChange={(e) => updateMeshCell(idx, 'elements', e.target.value)}
                        className="w-20 rounded border border-white/10 bg-marine-inner px-1.5 py-1 text-xs text-ink-primary focus:border-teal-accent focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        step="0.1"
                        aria-label={`${row.mesh} stress`}
                        value={row.stressMpa}
                        onChange={(e) => updateMeshCell(idx, 'stressMpa', e.target.value)}
                        className="w-16 rounded border border-white/10 bg-marine-inner px-1.5 py-1 text-xs text-ink-primary focus:border-teal-accent focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        step="0.01"
                        aria-label={`${row.mesh} deformation`}
                        value={row.deformationMm}
                        onChange={(e) =>
                          updateMeshCell(idx, 'deformationMm', e.target.value)
                        }
                        className="w-16 rounded border border-white/10 bg-marine-inner px-1.5 py-1 text-xs text-ink-primary focus:border-teal-accent focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-2 text-ink-muted">
                      {row.stressDeltaPct === null
                        ? '—'
                        : `${row.stressDeltaPct.toFixed(2)}%`}
                    </td>
                    <td className="py-2 pl-2 text-ink-muted">
                      {row.defDeltaPct === null
                        ? '—'
                        : `${row.defDeltaPct.toFixed(2)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-2.5 rounded-md border border-teal-accent/25 bg-teal-accent/10 px-3 py-2 text-xs text-teal-accent">
            {meshConverged
              ? 'Fine mesh selected — change from medium is below 2%, so results are mesh-independent.'
              : 'Mesh refinement delta exceeds 2% — refine mesh or verify Ansys convergence entries.'}
          </p>

          <div className="mt-3 h-44 w-full no-print">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={meshRows} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="mesh" stroke="#94A3B8" fontSize={11} />
                <YAxis
                  yAxisId="left"
                  stroke="#F59E0B"
                  fontSize={11}
                  domain={['auto', 'auto']}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#14B8A6"
                  fontSize={11}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1220',
                    borderColor: 'rgba(255,255,255,0.12)',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="stressMpa"
                  name="Max σvm (MPa)"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="deformationMm"
                  name="Max δ (mm)"
                  stroke="#14B8A6"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Card B — Reaction Force Check & Card D — Integrity Notes */}
        <div className="flex flex-col gap-4">
          <div className="industrial-panel rounded-xl p-4 print-avoid-break">
            <div className="flex items-center justify-between gap-2 pb-2.5">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-teal-accent" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Reaction Force Equilibrium Check
                </h3>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  reactionPass
                    ? 'border-status-nominal/35 bg-status-nominal/10 text-status-nominal'
                    : 'border-status-critical/40 bg-status-critical/10 text-status-critical'
                }`}
              >
                {reactionPass ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <XCircle className="h-3.5 w-3.5" />
                )}
                {reactionPass ? 'PASS (< 1%)' : 'CHECK (> 1%)'}
              </span>
            </div>
            <div className="h-px bg-white/10" />

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reaction-input"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Ansys Vertical Reaction Fy (N)
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    id="reaction-input"
                    type="number"
                    step="0.1"
                    value={reactionN}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) setReactionN(val);
                    }}
                    className="w-32 rounded border border-white/15 bg-marine-inner px-2.5 py-1.5 font-mono text-sm text-ink-primary tabular-nums focus:border-teal-accent focus:outline-none"
                  />
                  <span className="font-mono text-xs text-ink-muted">N upward</span>
                </div>
              </div>

              <div className="rounded-lg border border-white/5 bg-marine-inner px-3 py-2">
                <span className="block text-[11px] text-ink-muted">
                  Equilibrium Error vs 1,000 N
                </span>
                <span
                  className={`font-mono text-lg font-bold tabular-nums ${
                    reactionPass ? 'text-status-nominal' : 'text-status-critical'
                  }`}
                >
                  {reactionErrorPct.toFixed(2)}%
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs text-ink-muted">
              Equilibrium statement: Applied{' '}
              <span className="font-mono text-ink-primary">1,000 N</span> downward on the
              free-end load patch is balanced by{' '}
              <span className="font-mono text-ink-primary">
                ≈ {reactionN.toFixed(1)} N
              </span>{' '}
              upward reaction at the fixed rear bulkhead face (ΣFy = 0).
            </p>
          </div>

          {/* Card D — Status & Integrity Notes */}
          <div className="industrial-panel flex-1 rounded-xl p-4 print-avoid-break">
            <div className="flex items-center gap-2 pb-2.5">
              <FileWarning className="h-4 w-4 text-brass-light" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Status & Integrity Notes
              </h3>
            </div>
            <div className="h-px bg-white/10" />

            <div className="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted">
              <p className="rounded border border-brass/30 bg-brass/10 px-3 py-2 text-ink-primary">
                All stress, deformation and reaction values shown are the team's own Ansys
                results; the interactive model is an analytical check of those results.
              </p>
              <p>
                Deformation visualisation in the 3D viewport is exaggerated (×20) and
                represents the static linear-elastic solution, not dynamic vibration.
              </p>
              <div>
                <span className="font-semibold text-ink-primary">
                  Analysis Limitations:
                </span>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  <li>No harmonic/modal vibration or pump rotational unbalance</li>
                  <li>No cyclic fatigue, marine corrosion, or thermal expansion effects</li>
                  <li>No ship pitching/rolling inertial accelerations (gravity disabled)</li>
                  <li>No detailed bolt-pretension or weld-throat stress concentration</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card C — Modified Design Comparison */}
      <div className="industrial-panel rounded-xl p-4 print-avoid-break">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
          <div className="flex items-center gap-2">
            <GitCompare className="h-4 w-4 text-brass-light" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Modified Design Comparison ({MATERIALS[inputs.materialKey].name} @{' '}
              {inputs.P.toLocaleString()} N)
            </h3>
          </div>
        </div>
        <div className="h-px bg-white/10" />

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] text-ink-muted">
                <th className="py-2 pr-3">Configuration</th>
                <th className="py-2 px-3">σvm (MPa)</th>
                <th className="py-2 px-3">δ (mm)</th>
                <th className="py-2 px-3">FoS</th>
                <th className="py-2 px-3">Mass (kg)</th>
                <th className="py-2 pl-3">Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono tabular-nums">
              {comparisonConfigs.map((cfg) => (
                <tr
                  key={cfg.name}
                  className={
                    cfg.recommended
                      ? 'bg-teal-accent/10 ring-1 ring-inset ring-teal-accent/35'
                      : ''
                  }
                >
                  <td className="py-2.5 pr-3 font-sans font-semibold text-ink-primary">
                    {cfg.name}{' '}
                    <span className="font-mono text-[11px] font-normal text-ink-muted">
                      (t={cfg.t} mm, {cfg.gusset ? 'gusset' : 'no gusset'})
                    </span>
                  </td>
                  <td className="py-2.5 px-3">{cfg.res.sigmaVm.toFixed(1)}</td>
                  <td
                    className={`py-2.5 px-3 ${
                      cfg.res.passDeflection ? 'text-status-nominal' : 'text-status-warning'
                    }`}
                  >
                    {cfg.res.delta.toFixed(2)}
                  </td>
                  <td
                    className={`py-2.5 px-3 ${
                      cfg.res.passFos ? 'text-status-nominal' : 'text-status-critical'
                    }`}
                  >
                    {cfg.res.fos >= 99 ? '99+' : cfg.res.fos.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3">{cfg.res.mass.toFixed(2)}</td>
                  <td className="py-2.5 pl-3 font-sans">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                        cfg.res.passAll
                          ? 'border-status-nominal/35 bg-status-nominal/10 text-status-nominal'
                          : 'border-status-warning/40 bg-status-warning/10 text-status-warning'
                      }`}
                    >
                      {cfg.res.passAll ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3 rounded-lg border border-teal-accent/30 bg-teal-accent/10 px-3.5 py-2.5 text-xs text-ink-primary">
          <span className="font-semibold text-teal-accent">Engineering Trade-off: </span>
          Combining a 14 mm plate with a triangular gusset provides maximum stiffness margin
          (lowest δ and highest FoS) against pump shaft misalignment, at the expense of
          added bracket mass, fillet weld complexity along the gusset edges, and slightly
          tighter under-bracket access in the engine room.
        </div>
      </div>
    </section>
  );
};
