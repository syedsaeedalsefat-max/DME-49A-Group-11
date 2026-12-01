import React from 'react';
import {
  CheckCircle2,
  Sliders,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  BracketInputs,
  EvaluationResult,
  MATERIALS,
  MaterialKey,
  suggestedFixes,
} from '../analytical';

interface ControlsPanelProps {
  inputs: BracketInputs;
  onChange: (next: BracketInputs) => void;
  evaluation: EvaluationResult;
}

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  inputs,
  onChange,
  evaluation,
}) => {
  const fix = suggestedFixes(inputs);
  const pPercent = (inputs.P / 2000) * 100;
  const tPercent = ((inputs.t - 5) / (20 - 5)) * 100;

  return (
    <section className="industrial-panel flex h-full flex-col rounded-xl p-4 no-print">
      <div className="flex items-center gap-2 pb-3">
        <Sliders className="h-4 w-4 text-brass-light" />
        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Structural Controls
        </h2>
      </div>

      <div className="h-px bg-white/10" />

      <div className="mt-3 flex flex-1 flex-col gap-4">
        {/* Applied Load P */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="load-input"
              className="text-xs font-medium text-ink-primary"
            >
              Applied Load P
            </label>
            <div className="flex items-center gap-1">
              <input
                id="load-input"
                type="number"
                min={0}
                max={2000}
                step={10}
                value={inputs.P}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(2000, Number(e.target.value) || 0));
                  onChange({ ...inputs, P: val });
                }}
                className="w-20 rounded border border-white/15 bg-marine-inner px-2 py-1 text-right font-mono text-xs text-ink-primary tabular-nums focus:border-teal-accent focus:outline-none"
              />
              <span className="font-mono text-xs text-ink-muted">N</span>
            </div>
          </div>
          <input
            aria-label="Applied load P slider"
            type="range"
            min={0}
            max={2000}
            step={10}
            value={inputs.P}
            onChange={(e) => onChange({ ...inputs, P: Number(e.target.value) })}
            style={{
              background: `linear-gradient(to right, #14B8A6 ${pPercent}%, #1E293B ${pPercent}%)`,
            }}
            className="industrial-slider w-full"
          />
          <div className="flex justify-between font-mono text-[10px] text-ink-muted">
            <span>0 N</span>
            <span>1,000 N</span>
            <span>2,000 N</span>
          </div>
        </div>

        {/* Plate Thickness t */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="thickness-input"
              className="text-xs font-medium text-ink-primary"
            >
              Plate Thickness t
            </label>
            <div className="flex items-center gap-1">
              <input
                id="thickness-input"
                type="number"
                min={5}
                max={20}
                step={0.5}
                value={inputs.t}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  const val = Number.isFinite(raw)
                    ? Math.max(5, Math.min(20, raw))
                    : 5;
                  onChange({ ...inputs, t: val });
                }}
                className="w-20 rounded border border-white/15 bg-marine-inner px-2 py-1 text-right font-mono text-xs text-ink-primary tabular-nums focus:border-teal-accent focus:outline-none"
              />
              <span className="font-mono text-xs text-ink-muted">mm</span>
            </div>
          </div>
          <input
            aria-label="Plate thickness t slider"
            type="range"
            min={5}
            max={20}
            step={0.5}
            value={inputs.t}
            onChange={(e) => onChange({ ...inputs, t: Number(e.target.value) })}
            style={{
              background: `linear-gradient(to right, #14B8A6 ${tPercent}%, #1E293B ${tPercent}%)`,
            }}
            className="industrial-slider w-full"
          />
          <div className="flex justify-between font-mono text-[10px] text-ink-muted">
            <span>5 mm</span>
            <span>10 mm</span>
            <span>20 mm</span>
          </div>
        </div>

        {/* Material Segmented Control */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-ink-primary">
            Material Preset
          </span>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-marine-inner p-1">
            {(Object.keys(MATERIALS) as MaterialKey[]).map((key) => {
              const active = inputs.materialKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChange({ ...inputs, materialKey: key })}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent ${
                    active
                      ? 'bg-brass/25 text-brass-light shadow-sm ring-1 ring-brass/50'
                      : 'text-ink-muted hover:text-ink-primary'
                  }`}
                >
                  {MATERIALS[key].shortName}
                </button>
              );
            })}
          </div>
          <p className="font-mono text-[10px] text-ink-muted tabular-nums">
            E = {(MATERIALS[inputs.materialKey].E / 1000).toFixed(0)} GPa · σy ={' '}
            {MATERIALS[inputs.materialKey].sigmaY} MPa · ρ ={' '}
            {MATERIALS[inputs.materialKey].rhoKgM3.toLocaleString()} kg/m³
          </p>
        </div>

        {/* Gusset Reinforcement Toggle */}
        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-marine-inner px-3 py-2.5">
          <div>
            <span className="block text-xs font-medium text-ink-primary">
              Gusset Reinforcement
            </span>
            <span className="block font-mono text-[10px] text-ink-muted">
              Span {inputs.gusset ? '140 mm (Active)' : '200 mm (Unreinforced)'}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={inputs.gusset}
            onClick={() => onChange({ ...inputs, gusset: !inputs.gusset })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent ${
              inputs.gusset ? 'bg-teal-accent' : 'bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                inputs.gusset ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Load Patch Read-Only */}
        <div className="rounded-lg border border-white/5 bg-marine-inner/70 px-3 py-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">Load Patch (Free End)</span>
            <span className="font-mono text-ink-primary">50 × 120 mm</span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-ink-muted">Uniform Pressure</span>
            <span className="font-mono text-teal-accent tabular-nums">
              {evaluation.patchPressureMpa.toFixed(4)} N/mm²
            </span>
          </div>
        </div>

        {/* Live Derived Block */}
        <div className="space-y-2 rounded-lg border border-white/10 bg-marine-inner p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">Effective Span L</span>
            <span className="font-mono text-ink-primary tabular-nums">
              {evaluation.L} mm
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">2nd Moment of Area I</span>
            <span className="font-mono text-ink-primary tabular-nums">
              {evaluation.I.toLocaleString(undefined, { maximumFractionDigits: 0 })} mm⁴
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">Section Modulus S</span>
            <span className="font-mono text-ink-primary tabular-nums">
              {evaluation.sectionModulus.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}{' '}
              mm³
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">Bracket Mass</span>
            <span className="font-mono text-ink-primary tabular-nums">
              {evaluation.mass.toFixed(2)} kg
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-2">
            <span className="text-ink-muted">Min Thickness to Pass</span>
            {evaluation.minThicknessToPass !== null ? (
              <span
                className={`font-mono font-semibold tabular-nums ${
                  evaluation.passAll ? 'text-status-nominal' : 'text-brass-light'
                }`}
              >
                Needs ≥ {evaluation.minThicknessToPass.toFixed(1)} mm
              </span>
            ) : (
              <span className="font-mono text-status-critical">Unreachable</span>
            )}
          </div>
        </div>

        {/* Target Pills */}
        <div className="space-y-1.5">
          <div
            className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 font-mono text-xs tabular-nums ${
              evaluation.passFos
                ? 'border-status-nominal/30 bg-status-nominal/10 text-status-nominal'
                : 'border-status-critical/40 bg-status-critical/10 text-status-critical'
            }`}
          >
            <span>
              FoS {evaluation.fos >= 99 ? '99+' : evaluation.fos.toFixed(2)} ≥ 2.0
            </span>
            {evaluation.passFos ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
          </div>
          <div
            className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 font-mono text-xs tabular-nums ${
              evaluation.passDeflection
                ? 'border-status-nominal/30 bg-status-nominal/10 text-status-nominal'
                : 'border-status-warning/40 bg-status-warning/10 text-status-warning'
            }`}
          >
            <span>δ {evaluation.delta.toFixed(2)} mm ≤ 1.0 mm</span>
            {evaluation.passDeflection ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
          </div>
        </div>

        {/* Apply Recommended Fix */}
        <div className="mt-auto">
          <button
            type="button"
            disabled={!fix.possible}
            onClick={() => {
              if (fix.possible) {
                onChange(fix.nextInputs);
              }
            }}
            className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent ${
              fix.possible
                ? 'border-brass bg-brass/20 text-brass-light hover:bg-brass/30'
                : 'cursor-not-allowed border-white/10 bg-marine-inner text-ink-muted opacity-70'
            }`}
          >
            {fix.possible ? (
              <Sparkles className="h-4 w-4" />
            ) : (
              <Wrench className="h-4 w-4" />
            )}
            <span>Apply Recommended Fix</span>
          </button>
          <p className="mt-1.5 text-center text-[11px] text-ink-muted">
            {fix.description}
          </p>
        </div>
      </div>
    </section>
  );
};
