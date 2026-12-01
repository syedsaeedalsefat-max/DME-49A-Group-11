export type MaterialKey = 'structural-steel' | 'stainless-steel' | 'aluminium-6061';

export interface MaterialPreset {
  readonly key: MaterialKey;
  readonly name: string;
  readonly shortName: string;
  /** Young's modulus in MPa */
  readonly E: number;
  /** Yield strength in MPa */
  readonly sigmaY: number;
  /** Density in kg/mm³ */
  readonly rho: number;
  /** Density in kg/m³ for display */
  readonly rhoKgM3: number;
}

export const MATERIALS: Record<MaterialKey, MaterialPreset> = {
  'structural-steel': {
    key: 'structural-steel',
    name: 'Structural Steel',
    shortName: 'Steel',
    E: 200000,
    sigmaY: 250,
    rho: 7.85e-6,
    rhoKgM3: 7850,
  },
  'stainless-steel': {
    key: 'stainless-steel',
    name: 'Stainless Steel',
    shortName: 'Stainless',
    E: 193000,
    sigmaY: 215,
    rho: 8.0e-6,
    rhoKgM3: 8000,
  },
  'aluminium-6061': {
    key: 'aluminium-6061',
    name: 'Aluminium 6061',
    shortName: 'Al 6061',
    E: 69000,
    sigmaY: 95,
    rho: 2.7e-6,
    rhoKgM3: 2700,
  },
};

export const BRACKET_WIDTH_MM = 120;
export const HORIZONTAL_PROJECTION_MM = 200;
export const VERTICAL_HEIGHT_MM = 150;
export const SPAN_DEFAULT_MM = 200;
export const SPAN_GUSSET_MM = 140;
export const LOAD_PATCH_LENGTH_MM = 50;
export const LOAD_PATCH_AREA_MM2 = LOAD_PATCH_LENGTH_MM * BRACKET_WIDTH_MM;
export const TARGET_MAX_DEFLECTION_MM = 1.0;
export const TARGET_MIN_FOS = 2.0;

export interface BracketInputs {
  /** Applied vertical downward load in N */
  P: number;
  /** Plate thickness in mm */
  t: number;
  /** Selected material preset key */
  materialKey: MaterialKey;
  /** Whether triangular gusset reinforcement is active */
  gusset: boolean;
}

export const DEFAULT_INPUTS: BracketInputs = {
  P: 1000,
  t: 10,
  materialKey: 'structural-steel',
  gusset: false,
};

export interface EvaluationResult {
  /** Effective span L in mm (200 default, 140 with gusset) */
  L: number;
  /** Bending moment M in N·mm */
  M: number;
  /** Second moment of area I in mm⁴ */
  I: number;
  /** Elastic section modulus S in mm³ */
  sectionModulus: number;
  /** Maximum bending stress in MPa */
  sigmaBend: number;
  /** Maximum transverse shear stress in MPa */
  tau: number;
  /** Equivalent von Mises stress in MPa */
  sigmaVm: number;
  /** Tip vertical deflection delta in mm */
  delta: number;
  /** Factor of Safety against yield */
  fos: number;
  /** Total bracket mass in kg */
  mass: number;
  /** Design limit utilisation ratio (1.0 = exactly at limit) */
  utilisation: number;
  /** Uniform pressure on the 50 × 120 mm load patch in MPa (N/mm²) */
  patchPressureMpa: number;
  passDeflection: boolean;
  passFos: boolean;
  passAll: boolean;
  minThicknessToPass: number | null;
  targetMessages: string[];
}

export interface SuggestedFix {
  possible: boolean;
  action: 'gusset' | 'thickness' | 'none';
  nextInputs: BracketInputs;
  description: string;
}

function computeCore(
  P: number,
  t: number,
  L: number,
  E: number,
  sigmaY: number,
  rho: number,
  gusset: boolean
) {
  const b = BRACKET_WIDTH_MM;
  const M = P * L;
  const I = (b * t ** 3) / 12;
  const sectionModulus = I / (t / 2);
  const sigmaBend = (M * (t / 2)) / I;
  const tau = (1.5 * P) / (b * t);
  const sigmaVm = Math.sqrt(sigmaBend ** 2 + 3 * tau ** 2);
  const delta = (P * L ** 3) / (3 * E * I);
  const fos = sigmaVm > 0 ? sigmaY / sigmaVm : 999.9;
  const volume =
    (HORIZONTAL_PROJECTION_MM * b + VERTICAL_HEIGHT_MM * b) * t +
    (gusset ? 5000 * t : 0);
  const mass = volume * rho;
  const utilisation = Math.max(
    delta / TARGET_MAX_DEFLECTION_MM,
    fos > 0 ? TARGET_MIN_FOS / fos : 999
  );
  const passDeflection = delta <= TARGET_MAX_DEFLECTION_MM;
  const passFos = fos >= TARGET_MIN_FOS;
  const passAll = passDeflection && passFos;

  return {
    L,
    M,
    I,
    sectionModulus,
    sigmaBend,
    tau,
    sigmaVm,
    delta,
    fos,
    mass,
    utilisation,
    passDeflection,
    passFos,
    passAll,
  };
}

export function findMinThicknessToPass(
  P: number,
  materialKey: MaterialKey,
  gusset: boolean
): number | null {
  const mat = MATERIALS[materialKey];
  const L = gusset ? SPAN_GUSSET_MM : SPAN_DEFAULT_MM;

  for (let tenths = 50; tenths <= 200; tenths += 1) {
    const t = tenths / 10;
    const res = computeCore(P, t, L, mat.E, mat.sigmaY, mat.rho, gusset);
    if (res.passAll) {
      return t;
    }
  }
  return null;
}

export function evaluate(inputs: BracketInputs): EvaluationResult {
  const mat = MATERIALS[inputs.materialKey];
  const L = inputs.gusset ? SPAN_GUSSET_MM : SPAN_DEFAULT_MM;
  const core = computeCore(inputs.P, inputs.t, L, mat.E, mat.sigmaY, mat.rho, inputs.gusset);
  const minThicknessToPass = findMinThicknessToPass(
    inputs.P,
    inputs.materialKey,
    inputs.gusset
  );

  const targetMessages: string[] = [];
  if (core.passFos) {
    targetMessages.push(`FoS ${core.fos.toFixed(2)} ≥ ${TARGET_MIN_FOS.toFixed(1)} (PASS)`);
  } else {
    targetMessages.push(`FoS ${core.fos.toFixed(2)} < ${TARGET_MIN_FOS.toFixed(1)} (FAIL)`);
  }

  if (core.passDeflection) {
    targetMessages.push(
      `δ ${core.delta.toFixed(2)} mm ≤ ${TARGET_MAX_DEFLECTION_MM.toFixed(1)} mm (PASS)`
    );
  } else {
    targetMessages.push(
      `δ ${core.delta.toFixed(2)} mm > ${TARGET_MAX_DEFLECTION_MM.toFixed(1)} mm (FAIL)`
    );
  }

  return {
    ...core,
    patchPressureMpa: inputs.P / LOAD_PATCH_AREA_MM2,
    minThicknessToPass,
    targetMessages,
  };
}

export function suggestedFixes(inputs: BracketInputs): SuggestedFix {
  const current = evaluate(inputs);
  if (current.passAll) {
    return {
      possible: false,
      action: 'none',
      nextInputs: inputs,
      description: 'Design already satisfies both FoS and deflection targets.',
    };
  }

  if (!inputs.gusset) {
    const withGusset = evaluate({ ...inputs, gusset: true });
    if (withGusset.passAll) {
      return {
        possible: true,
        action: 'gusset',
        nextInputs: { ...inputs, gusset: true },
        description: 'Activate gusset reinforcement (span 200 → 140 mm).',
      };
    }
  }

  const minT = current.minThicknessToPass;
  if (minT !== null) {
    const targetT = Math.min(20, Math.ceil(minT * 10) / 10);
    return {
      possible: true,
      action: 'thickness',
      nextInputs: { ...inputs, t: targetT },
      description: `Increase plate thickness to ${targetT.toFixed(1)} mm.`,
    };
  }

  return {
    possible: false,
    action: 'none',
    nextInputs: inputs,
    description: 'Targets unreachable within the sliders — reduce load.',
  };
}

// Dev-only analytical self-check against baseline case study values
if (import.meta.env?.DEV) {
  const baseline = evaluate(DEFAULT_INPUTS);
  const checks: Array<[string, number, number]> = [
    ['M', baseline.M, 200000],
    ['I', baseline.I, 10000],
    ['sigmaBend', baseline.sigmaBend, 100.0],
    ['tau', baseline.tau, 1.25],
    ['sigmaVm', baseline.sigmaVm, 100.0],
    ['delta', baseline.delta, 1.333333],
    ['fos', baseline.fos, 2.5],
    ['mass', baseline.mass, 3.297],
  ];

  for (const [label, actual, expected] of checks) {
    const relErr = Math.abs(actual - expected) / expected;
    if (relErr > 0.01) {
      console.warn(
        `[analytical.ts] Baseline drift > 1% for ${label}: got ${actual.toFixed(4)}, expected ${expected}`
      );
    }
  }
}
