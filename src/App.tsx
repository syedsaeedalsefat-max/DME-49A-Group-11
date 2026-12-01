import { useMemo } from 'react';
import {
  BracketInputs,
  DEFAULT_INPUTS,
  evaluate,
  MATERIALS,
} from './analytical';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useAlarmSystem } from './hooks/useAlarmSystem';
import { Hero } from './components/Hero';
import { TelemetryPanel } from './components/TelemetryPanel';
import { BracketScene } from './components/BracketScene';
import { ControlsPanel } from './components/ControlsPanel';
import {
  computeMeshDeltas,
  DEFAULT_MESH_ROWS,
  MeshRow,
  VerificationPanel,
} from './components/VerificationPanel';
import {
  AiUseRow,
  DEFAULT_AI_RECORDS,
  DEFAULT_REFLECTIONS,
  ReportingPanel,
} from './components/ReportingPanel';
import { RubricBadge } from './components/RubricBadge';

export function App() {
  const [inputs, setInputs] = useLocalStorage<BracketInputs>(
    'dme49a_g11_inputs',
    DEFAULT_INPUTS
  );
  const [meshRows, setMeshRows] = useLocalStorage<MeshRow[]>(
    'dme49a_g11_mesh',
    DEFAULT_MESH_ROWS
  );
  const [reactionN, setReactionN] = useLocalStorage<number>(
    'dme49a_g11_reaction',
    998.4
  );
  const [reflections, setReflections] = useLocalStorage<Record<string, string>>(
    'dme49a_g11_reflections',
    DEFAULT_REFLECTIONS
  );
  const [aiRecords, setAiRecords] = useLocalStorage<AiUseRow[]>(
    'dme49a_g11_ai_record',
    DEFAULT_AI_RECORDS
  );

  const evaluation = useMemo(() => evaluate(inputs), [inputs]);
  const alarm = useAlarmSystem(evaluation);

  const meshWithDeltas = useMemo(() => computeMeshDeltas(meshRows), [meshRows]);
  const fineMesh = meshWithDeltas[2];
  const meshConverged = Boolean(
    fineMesh &&
      fineMesh.stressDeltaPct !== null &&
      fineMesh.defDeltaPct !== null &&
      fineMesh.stressDeltaPct < 2.0 &&
      fineMesh.defDeltaPct < 2.0
  );
  const reactionWithinLimit = (Math.abs(reactionN - 1000) / 1000) * 100 < 1.0;
  const aiDisclosed = aiRecords.some((r) => r.tool.trim().length > 0);

  const handleResetAll = () => {
    try {
      if (typeof window !== 'undefined') {
        const keysToRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith('dme49a_g11_')) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      }
    } catch {
      // Ignore storage errors
    }
    setInputs(DEFAULT_INPUTS);
    setMeshRows(DEFAULT_MESH_ROWS);
    setReactionN(998.4);
    setReflections(DEFAULT_REFLECTIONS);
    setAiRecords(DEFAULT_AI_RECORDS);
    alarm.clearLog();
    alarm.setMuted(false);
  };

  return (
    <div className="min-h-screen bg-marine-base text-ink-primary">
      <main className="mx-auto flex max-w-[1600px] flex-col gap-4 p-4 md:p-6">
        {/* TOP: Hero Header */}
        <Hero
          passFos={evaluation.passFos}
          passDeflection={evaluation.passDeflection}
        />

        {/* PRINT-ONLY: Current Inputs, Analytical Results & Alarm Log Summary */}
        <section className="print-only industrial-panel rounded-xl p-4 print-avoid-break">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Analytical Evaluation Summary (Current Configuration)
          </h2>
          <div className="mt-2 grid grid-cols-4 gap-2 text-xs font-mono">
            <div>Load P: {inputs.P} N</div>
            <div>Thickness t: {inputs.t.toFixed(1)} mm</div>
            <div>Material: {MATERIALS[inputs.materialKey].name}</div>
            <div>Gusset: {inputs.gusset ? 'Active (L=140 mm)' : 'Off (L=200 mm)'}</div>
            <div>Max σvm: {evaluation.sigmaVm.toFixed(2)} MPa</div>
            <div>Deflection δ: {evaluation.delta.toFixed(3)} mm</div>
            <div>FoS: {evaluation.fos.toFixed(2)}</div>
            <div>Mass: {evaluation.mass.toFixed(2)} kg</div>
          </div>
          {alarm.alarmLog.length > 0 && (
            <div className="mt-3 border-t border-slate-300 pt-2">
              <h3 className="text-xs font-bold uppercase text-slate-700">
                Recorded Alarm Log
              </h3>
              <ul className="mt-1 space-y-1 text-[10px]">
                {alarm.alarmLog.slice(0, 8).map((entry) => (
                  <li key={entry.id}>
                    [{entry.timestamp}] <strong>{entry.state}</strong>: {entry.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* MIDDLE 3-COLUMN DASHBOARD (25% / 50% / 25% on lg+) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 no-print">
          <div className="lg:col-span-3">
            <TelemetryPanel
              evaluation={evaluation}
              alarmState={alarm.alarmState}
              muted={alarm.muted}
              setMuted={alarm.setMuted}
              audioSuspended={alarm.audioSuspended}
              speechSupported={alarm.speechSupported}
              latestInstruction={alarm.latestInstruction}
              alarmLog={alarm.alarmLog}
              onEnableSound={alarm.enableSound}
              onStopAlarm={alarm.stopAlarm}
              onReplayInstruction={alarm.replayInstruction}
              onTestAlarm={alarm.testAlarm}
            />
          </div>

          <div className="lg:col-span-6">
            <BracketScene
              tMm={inputs.t}
              loadN={inputs.P}
              gusset={inputs.gusset}
              evaluation={evaluation}
            />
          </div>

          <div className="lg:col-span-3">
            <ControlsPanel
              inputs={inputs}
              onChange={setInputs}
              evaluation={evaluation}
            />
          </div>
        </div>

        {/* BOTTOM FULL-WIDTH: ANSYS Verification & Reporting */}
        <VerificationPanel
          inputs={inputs}
          meshRows={meshRows}
          setMeshRows={setMeshRows}
          reactionN={reactionN}
          setReactionN={setReactionN}
        />

        <ReportingPanel
          reflections={reflections}
          setReflections={setReflections}
          aiRecords={aiRecords}
          setAiRecords={setAiRecords}
          onResetAll={handleResetAll}
        />

        {/* FOOTER: Rubric Alignment Badge Strip */}
        <RubricBadge
          status={{
            passFos: evaluation.passFos,
            passDeflection: evaluation.passDeflection,
            meshConverged,
            reactionWithinLimit,
            aiDisclosed,
          }}
        />
      </main>
    </div>
  );
}

export default App;
