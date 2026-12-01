import React, {
  Component,
  ErrorInfo,
  ReactNode,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Grid,
  Html,
  OrbitControls,
  PerspectiveCamera,
} from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Box,
  Camera,
  Eye,
  Layers,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {
  BRACKET_WIDTH_MM,
  EvaluationResult,
  HORIZONTAL_PROJECTION_MM,
  LOAD_PATCH_LENGTH_MM,
  VERTICAL_HEIGHT_MM,
} from '../analytical';

const MM_TO_SCENE = 0.01; // 100 mm = 1.0 scene unit
const DEFORMATION_EXAGGERATION = 20;

type CameraPresetKey = 'isometric' | 'front' | 'side' | 'top';

interface CameraPreset {
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<CameraPresetKey, CameraPreset> = {
  isometric: {
    label: 'Isometric',
    position: [3.4, 2.3, 3.2],
    target: [0.9, 0.65, 0],
  },
  front: {
    label: 'Front',
    position: [1.0, 0.85, 4.2],
    target: [1.0, 0.65, 0],
  },
  side: {
    label: 'Side',
    position: [4.4, 0.85, 0.01],
    target: [1.0, 0.65, 0],
  },
  top: {
    label: 'Top',
    position: [1.0, 4.5, 0.05],
    target: [1.0, 0.2, 0],
  },
};

class WebGLErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMsg: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D Canvas Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-lg border border-white/10 bg-marine-inner p-6 text-center">
          <ShieldAlert className="mb-3 h-10 w-10 text-brass-light" />
          <h3 className="text-sm font-semibold text-ink-primary">
            3D WebGL Viewport Unavailable
          </h3>
          <p className="mt-1 max-w-md text-xs text-ink-muted">
            Your browser or graphics driver could not initialize a WebGL context. All
            analytical calculations, alarms, and verification tables remain active.
          </p>
          <p className="mt-2 font-mono text-[11px] text-ink-muted">
            {this.state.errorMsg}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function cantileverShapeFactor(xi: number): number {
  const clamped = Math.max(0, Math.min(1, xi));
  return 0.5 * clamped * clamped * (3 - clamped);
}

interface BracketMeshProps {
  tMm: number;
  loadN: number;
  gusset: boolean;
  evaluation: EvaluationResult;
  wireframe: boolean;
  stressColoring: boolean;
  showFixedHatch: boolean;
  activePreset: CameraPresetKey | null;
  onPresetArrived: () => void;
}

const BracketAssembly: React.FC<BracketMeshProps> = ({
  tMm,
  loadN,
  gusset,
  evaluation,
  wireframe,
  stressColoring,
  showFixedHatch,
  activePreset,
  onPresetArrived,
}) => {
  const t = tMm * MM_TO_SCENE;
  const hProj = HORIZONTAL_PROJECTION_MM * MM_TO_SCENE; // 2.0
  const vHeight = VERTICAL_HEIGHT_MM * MM_TO_SCENE; // 1.5
  const width = BRACKET_WIDTH_MM * MM_TO_SCENE; // 1.2
  const patchLen = LOAD_PATCH_LENGTH_MM * MM_TO_SCENE; // 0.5

  const bracketMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const pumpGroupRef = useRef<THREE.Group>(null);
  const loadPatchRef = useRef<THREE.Group>(null);
  const gussetMeshRef = useRef<THREE.Mesh>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const animDeltaRef = useRef<number>(evaluation.delta);
  const gussetScaleRef = useRef<number>(gusset ? 1 : 0);
  const targetCamPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.position));
  const targetLookAt = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.target));
  const { camera } = useThree();

  // Continuous L-bracket geometry extruded along Z with subdivided X segments for smooth bending
  const { geometry, basePositions } = useMemo(() => {
    const shape = new THREE.Shape();
    const segments = 24;

    // Start at bottom-rear corner (0, 0)
    shape.moveTo(0, 0);
    // Bottom edge along horizontal plate to free end
    for (let i = 1; i <= segments; i++) {
      const x = t + (hProj * i) / segments;
      shape.lineTo(x, 0);
    }
    // Free-end vertical face
    shape.lineTo(t + hProj, t);
    // Top edge of horizontal plate back to inner corner (t, t)
    for (let i = segments - 1; i >= 0; i--) {
      const x = t + (hProj * i) / segments;
      shape.lineTo(x, t);
    }
    // Front face of vertical plate up to top
    shape.lineTo(t, vHeight);
    // Top edge of vertical plate back to rear face
    shape.lineTo(0, vHeight);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: false,
      steps: 1,
      curveSegments: 1,
    });
    geo.translate(0, 0, -width / 2);
    geo.computeVertexNormals();

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const base = new Float32Array(posAttr.array.length);
    base.set(posAttr.array as Float32Array);

    return { geometry: geo, basePositions: base };
  }, [t, hProj, vHeight, width]);

  // Triangular gusset prism geometry (100 mm x 100 mm x t)
  const gussetGeo = useMemo(() => {
    const gShape = new THREE.Shape();
    gShape.moveTo(0, 0);
    gShape.lineTo(1.0, 0);
    gShape.lineTo(0, 1.0);
    gShape.closePath();

    const geo = new THREE.ExtrudeGeometry(gShape, {
      depth: t,
      bevelEnabled: false,
      steps: 1,
    });
    geo.translate(0, 0, -t / 2);
    geo.computeVertexNormals();
    return geo;
  }, [t]);

  // Fixed-support hatch lines on bulkhead rear face
  const hatchGeo = useMemo(() => {
    const points: number[] = [];
    const rows = 9;
    for (let i = 0; i < rows; i++) {
      const z = -width / 2 - 0.1 + (i / (rows - 1)) * (width + 0.2);
      points.push(-0.015, 0.05, z, -0.015, vHeight + 0.1, z - 0.18);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geo;
  }, [width, vHeight]);

  // Pre-allocated color objects to avoid GC in useFrame
  const steelColor = useMemo(() => new THREE.Color('#64748b'), []);
  const amberColor = useMemo(() => new THREE.Color('#d97706'), []);
  const redColor = useMemo(() => new THREE.Color('#dc2626'), []);
  const blackColor = useMemo(() => new THREE.Color('#000000'), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // 1. Smoothly interpolate deformation toward target delta
    animDeltaRef.current = THREE.MathUtils.lerp(
      animDeltaRef.current,
      evaluation.delta,
      1 - Math.exp(-8 * dt)
    );

    const deltaScene = animDeltaRef.current * MM_TO_SCENE * DEFORMATION_EXAGGERATION;
    const posAttr = geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    for (let i = 0; i < arr.length; i += 3) {
      const bx = basePositions[i];
      const by = basePositions[i + 1];
      const bz = basePositions[i + 2];
      arr[i] = bx;
      arr[i + 2] = bz;
      if (bx > t + 0.0001) {
        const xi = (bx - t) / hProj;
        arr[i + 1] = by - deltaScene * cantileverShapeFactor(xi);
      } else {
        arr[i + 1] = by;
      }
    }
    posAttr.needsUpdate = true;

    // 2. Keep pump & load patch riding on the deformed horizontal plate
    const pumpX = t + 0.95;
    const pumpDeflection = deltaScene * cantileverShapeFactor((pumpX - t) / hProj);
    if (pumpGroupRef.current) {
      pumpGroupRef.current.position.set(pumpX, t - pumpDeflection, 0);
      pumpGroupRef.current.rotation.z = -Math.min(0.25, deltaScene * 0.35);
    }
    if (loadPatchRef.current) {
      const patchCenterX = t + hProj - patchLen / 2;
      const patchDeflection =
        deltaScene * cantileverShapeFactor((patchCenterX - t) / hProj);
      loadPatchRef.current.position.set(
        patchCenterX,
        t + 0.006 - patchDeflection,
        0
      );
      loadPatchRef.current.rotation.z = -Math.min(0.3, deltaScene * 0.45);
    }

    // 3. Gusset build-in animation
    const targetGussetScale = gusset ? 1 : 0;
    gussetScaleRef.current = THREE.MathUtils.lerp(
      gussetScaleRef.current,
      targetGussetScale,
      1 - Math.exp(-10 * dt)
    );
    if (gussetMeshRef.current) {
      const s = gussetScaleRef.current;
      gussetMeshRef.current.visible = s > 0.01;
      gussetMeshRef.current.scale.set(s, s, 1);
    }

    // 4. Stress colour mapping driven by utilisation
    if (bracketMatRef.current) {
      const mat = bracketMatRef.current;
      if (!stressColoring) {
        mat.color.copy(steelColor);
        mat.emissive.copy(blackColor);
        mat.emissiveIntensity = 0;
      } else if (evaluation.utilisation <= 0.85) {
        mat.color.copy(steelColor);
        mat.emissive.copy(blackColor);
        mat.emissiveIntensity = 0;
      } else if (evaluation.utilisation <= 1.0) {
        mat.color.copy(amberColor);
        mat.emissive.copy(amberColor);
        mat.emissiveIntensity = 0.14;
      } else {
        const pulse = 0.3 + 0.25 * Math.sin(state.clock.elapsedTime * 5.0);
        mat.color.copy(redColor);
        mat.emissive.copy(redColor);
        mat.emissiveIntensity = pulse;
      }
    }

    // 5. Camera preset smooth lerp
    if (activePreset && controlsRef.current) {
      const preset = CAMERA_PRESETS[activePreset];
      targetCamPos.current.set(...preset.position);
      targetLookAt.current.set(...preset.target);

      camera.position.lerp(targetCamPos.current, 1 - Math.exp(-7 * dt));
      controlsRef.current.target.lerp(targetLookAt.current, 1 - Math.exp(-7 * dt));
      controlsRef.current.update();

      if (camera.position.distanceTo(targetCamPos.current) < 0.03) {
        onPresetArrived();
      }
    }
  });

  const labelClass =
    'pointer-events-none select-none whitespace-nowrap rounded border-l-2 border-brass bg-marine-base/90 px-2 py-1 font-mono text-[10px] text-ink-primary shadow-lg backdrop-blur-md';

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={1.6}
        maxDistance={9.0}
        maxPolarAngle={Math.PI / 2 + 0.18}
        target={[0.9, 0.65, 0]}
      />

      <ambientLight intensity={0.45} />
      <directionalLight
        position={[4, 6, 4]}
        intensity={1.35}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-2, 2, -2]} intensity={0.4} color="#14B8A6" />

      <Environment preset="city" />

      {/* Bulkhead wall at rear face x = 0 */}
      <mesh position={[-0.03, vHeight / 2 + 0.1, 0]} receiveShadow>
        <boxGeometry args={[0.05, vHeight + 0.7, width + 0.8]} />
        <meshStandardMaterial color="#162238" metalness={0.4} roughness={0.85} />
      </mesh>

      {showFixedHatch && (
        <lineSegments geometry={hatchGeo}>
          <lineBasicMaterial color="#14B8A6" transparent opacity={0.75} />
        </lineSegments>
      )}

      {/* Continuous L-bracket solid body */}
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          ref={bracketMatRef}
          color="#64748b"
          metalness={0.72}
          roughness={0.34}
          wireframe={wireframe}
        />
      </mesh>

      {/* Optional Gusset Prism */}
      <mesh
        ref={gussetMeshRef}
        geometry={gussetGeo}
        position={[t, t, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#475569"
          metalness={0.72}
          roughness={0.35}
          wireframe={wireframe}
        />
      </mesh>

      {/* Brass/Copper Pump Body */}
      <group ref={pumpGroupRef} position={[t + 0.95, t, 0]}>
        {/* Mounting base flange */}
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[0.56, 0.08, 0.56]} />
          <meshStandardMaterial color="#B45309" metalness={0.88} roughness={0.35} />
        </mesh>
        {/* Main cylindrical pump casing */}
        <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.46, 28]} />
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.32} />
        </mesh>
        {/* Coupling */}
        <mesh position={[-0.28, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.14, 20]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.9} roughness={0.28} />
        </mesh>
        {/* Top discharge pipe stub */}
        <mesh position={[0.04, 0.54, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.26, 20]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0.04, 0.67, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.03, 20]} />
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.32} />
        </mesh>

        <Html position={[0, 0.85, 0]} center style={{ pointerEvents: 'none' }}>
          <div className={labelClass}>
            Auxiliary Cooling-Water Pump — {loadN.toLocaleString()} N
          </div>
        </Html>
      </group>

      {/* Load Patch (50 x 120 mm) at free end */}
      <group ref={loadPatchRef} position={[t + hProj - patchLen / 2, t + 0.006, 0]}>
        <mesh>
          <boxGeometry args={[patchLen, 0.012, width]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#D97706"
            emissiveIntensity={0.45}
            transparent
            opacity={0.85}
          />
        </mesh>
        {/* Downward load indicator arrow */}
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.28, 12]} />
          <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.06, 0.14, 14]} />
          <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.4} />
        </mesh>
        <Html position={[0.15, 0.44, 0]} center style={{ pointerEvents: 'none' }}>
          <div className={labelClass}>Load Patch 50 × 120 mm</div>
        </Html>
      </group>

      {/* Floating Dimensional & Boundary Labels */}
      <Html
        position={[-0.08, vHeight * 0.72, 0]}
        center
        style={{ pointerEvents: 'none' }}
      >
        <div className={labelClass}>Fixed Rear Face (Bulkhead)</div>
      </Html>

      <Html
        position={[t + hProj * 0.5, -0.18, width / 2 + 0.08]}
        center
        style={{ pointerEvents: 'none' }}
      >
        <div className={labelClass}>200 mm projection</div>
      </Html>

      <Html
        position={[t + 0.1, vHeight * 0.92, -width / 2 - 0.1]}
        center
        style={{ pointerEvents: 'none' }}
      >
        <div className={labelClass}>150 mm height</div>
      </Html>

      <Html
        position={[t + hProj * 0.18, t + 0.08, width / 2 + 0.16]}
        center
        style={{ pointerEvents: 'none' }}
      >
        <div className={labelClass}>120 mm width · t = {tMm.toFixed(1)} mm (live)</div>
      </Html>

      <ContactShadows
        position={[1.0, -0.35, 0]}
        opacity={0.4}
        scale={7}
        blur={2.2}
        far={3}
      />

      <Grid
        position={[1.0, -0.36, 0]}
        args={[10, 10]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#1e293b"
        sectionSize={2.0}
        sectionThickness={1}
        sectionColor="#334155"
        fadeDistance={10}
      />
    </>
  );
};

interface BracketSceneProps {
  tMm: number;
  loadN: number;
  gusset: boolean;
  evaluation: EvaluationResult;
}

export const BracketScene: React.FC<BracketSceneProps> = ({
  tMm,
  loadN,
  gusset,
  evaluation,
}) => {
  const [wireframe, setWireframe] = useState(false);
  const [stressColoring, setStressColoring] = useState(true);
  const [showFixedHatch, setShowFixedHatch] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPresetKey | null>('isometric');

  const utilPercent = Math.min(200, evaluation.utilisation * 100);

  return (
    <section className="industrial-panel flex h-full flex-col rounded-xl p-4 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <Box className="h-4 w-4 text-brass-light" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            3D Bracket Simulator
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActivePreset(key)}
              className={`rounded-md border px-2 py-1 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent ${
                activePreset === key
                  ? 'border-brass bg-brass/20 text-brass-light'
                  : 'border-white/10 bg-marine-inner text-ink-muted hover:border-white/25 hover:text-ink-primary'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* 3D Canvas Container */}
      <div className="relative mt-3 min-h-[430px] flex-1 overflow-hidden rounded-lg border border-white/10 bg-[#080F1C]">
        <WebGLErrorBoundary>
          <Canvas dpr={[1, 2]} shadows>
            <PerspectiveCamera
              makeDefault
              position={CAMERA_PRESETS.isometric.position}
              fov={40}
            />
            <BracketAssembly
              tMm={tMm}
              loadN={loadN}
              gusset={gusset}
              evaluation={evaluation}
              wireframe={wireframe}
              stressColoring={stressColoring}
              showFixedHatch={showFixedHatch}
              activePreset={activePreset}
              onPresetArrived={() => setActivePreset(null)}
            />
          </Canvas>
        </WebGLErrorBoundary>

        {/* Top-left toolbar */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActivePreset('isometric')}
            title="Reset camera view"
            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-marine-base/85 px-2 py-1 text-[11px] text-ink-muted backdrop-blur hover:border-white/25 hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => setWireframe((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent ${
              wireframe
                ? 'border-teal-accent/60 bg-teal-accent/20 text-teal-accent'
                : 'border-white/10 bg-marine-base/85 text-ink-muted hover:text-ink-primary'
            }`}
          >
            <Layers className="h-3 w-3" />
            Wireframe
          </button>
          <button
            type="button"
            onClick={() => setStressColoring((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent ${
              stressColoring
                ? 'border-brass/60 bg-brass/20 text-brass-light'
                : 'border-white/10 bg-marine-base/85 text-ink-muted hover:text-ink-primary'
            }`}
          >
            <Eye className="h-3 w-3" />
            Stress Map
          </button>
          <button
            type="button"
            onClick={() => setShowFixedHatch((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent ${
              showFixedHatch
                ? 'border-teal-accent/60 bg-teal-accent/20 text-teal-accent'
                : 'border-white/10 bg-marine-base/85 text-ink-muted hover:text-ink-primary'
            }`}
          >
            <Camera className="h-3 w-3" />
            Fixed Support
          </button>
        </div>

        {/* Top-right static solution badge */}
        <div className="pointer-events-none absolute right-3 top-3 flex flex-col items-end gap-1">
          {evaluation.delta > 0 && (
            <span className="rounded-md border border-brass/40 bg-marine-base/85 px-2.5 py-1 font-mono text-[10px] text-brass-light backdrop-blur">
              Static structural solution — deformation exaggerated
            </span>
          )}
          <span className="rounded-md border border-white/10 bg-marine-base/85 px-2.5 py-1 font-mono text-[10px] text-ink-muted backdrop-blur">
            Deformation display scale ×{DEFORMATION_EXAGGERATION} — static solution, not vibration
          </span>
        </div>

        {/* Bottom-left utilisation legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/10 bg-marine-base/85 px-3 py-2 backdrop-blur">
          <div className="flex items-center justify-between gap-4 text-[10px] font-medium uppercase tracking-wider text-ink-muted">
            <span>Nominal</span>
            <span className="font-mono text-ink-primary tabular-nums">
              Util {utilPercent.toFixed(0)}%
            </span>
            <span>Over limit</span>
          </div>
          <div className="mt-1.5 h-2 w-40 overflow-hidden rounded-full bg-marine-inner">
            <div className="h-full w-full bg-gradient-to-r from-[#64748b] via-[#d97706] to-[#dc2626]" />
          </div>
        </div>

        {/* Bottom-right live mini readout */}
        <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-3 rounded-lg border border-white/10 bg-marine-base/85 px-3 py-2 font-mono text-xs backdrop-blur tabular-nums">
          <div>
            <span className="block text-[10px] text-ink-muted">σvm</span>
            <span className="font-semibold text-ink-primary">
              {evaluation.sigmaVm.toFixed(1)} MPa
            </span>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div>
            <span className="block text-[10px] text-ink-muted">δ</span>
            <span
              className={`font-semibold ${
                evaluation.passDeflection ? 'text-status-nominal' : 'text-status-critical'
              }`}
            >
              {evaluation.delta.toFixed(2)} mm
            </span>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div>
            <span className="block text-[10px] text-ink-muted">FoS</span>
            <span
              className={`font-semibold ${
                evaluation.passFos ? 'text-status-nominal' : 'text-status-critical'
              }`}
            >
              {evaluation.fos >= 99 ? '99+' : evaluation.fos.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
