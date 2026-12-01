# DME49A Group 11 — Harbour-Service Auxiliary Cooling-Water Pump Support Bracket Simulator

Interactive 3D structural engineering simulator and verification dashboard for the **DME49A — Diploma in Marine Engineering** case study:
*"Static Structural Redesign of a Harbour-Service Auxiliary Cooling-Water Pump Support Bracket"*.

## Case-Study Context
- **Equipment**: Support bracket for a harbour-service auxiliary cooling-water pump in a ship's engine room
- **Assigned Load**: 1,000 N vertical downward on a 50 × 120 mm free-end load patch
- **Geometry**: Continuous L-shaped steel bracket (200 mm horizontal projection × 150 mm vertical height × 120 mm width × 10 mm baseline thickness), rear face fixed to bulkhead
- **Design Targets**:
  - Factor of Safety: `FoS ≥ 2.0`
  - Maximum Total Deformation: `δ ≤ 1.0 mm`

## Tech Stack
- **Vite 6** + **React 18** + **TypeScript** (strict mode)
- **Tailwind CSS 3** ("Deep Sea Industrial" design system)
- **Three.js**, **@react-three/fiber**, **@react-three/drei** (procedural 3D CAD geometry & live cantilever deformation)
- **Recharts** (mesh convergence plot)
- **Web Audio API** & **Web Speech API** (zero-asset industrial alarm bell & spoken repair guidance)

## Editing Team Details
Update **only** [`src/config.ts`](src/config.ts) to fill in Group 11 member names and matriculation numbers (`S1`, `S2`, `S3`). All UI panels, headers, and printed reports read directly from `TEAM`.

## Local Setup & Build
```bash
npm install
npm run dev
```

To typecheck and build for production:
```bash
npm run typecheck
npm run build
npm run preview
```

## Deployment
`vite.config.ts` is configured with `base: './'` so the built `dist/` folder works anywhere:
- **Netlify Drop**: Run `npm run build` and drag the `dist/` folder into [app.netlify.com/drop](https://app.netlify.com/drop).
- **Vercel**: Import the repository, select the **Vite** framework preset, and set the output directory to `dist`.

## Analytical Math Engine (`src/analytical.ts`)
Uses cantilever beam theory in consistent mm-N-MPa-kg units:
- Bending moment `M = P · L` (`L = 200 mm` default, `140 mm` with gusset)
- Second moment of area `I = (b · t³) / 12` (`b = 120 mm`)
- Bending stress `σ_bend = M · (t / 2) / I`, transverse shear `τ = 1.5 · P / (b · t)`
- Von Mises stress `σ_vm = √(σ_bend² + 3τ²)`
- Tip deflection `δ = (P · L³) / (3 · E · I)`
- Factor of safety `FoS = σ_y / σ_vm`

At the baseline (`P = 1000 N`, `t = 10 mm`, Structural Steel, no gusset), `σ_vm ≈ 100.0 MPa`, `FoS ≈ 2.50` (PASS), and `δ ≈ 1.33 mm` (FAIL), triggering a `WARNING` state.

## AI Alarm States & Voice Scripts
- **NOMINAL** (`δ ≤ 1.0 mm` and `FoS ≥ 2.0`): Silent bell, confirms recovery when returning from an alarm state.
- **WARNING** (one target violated and `utilisation ≤ 1.5`): Single 660 Hz pulse every 2.5 s + spoken guidance to increase thickness or activate the gusset.
- **CRITICAL** (both targets violated, `utilisation > 1.5`, or `FoS < 1.2`): Two-tone 880/660 Hz industrial bell every 1.2 s + urgent engine-room leakage alert.

## Ansys Verification Data Notice
All Ansys mesh convergence values and reaction forces in the **Verification Panel** are pre-populated with plausible baseline entries and **must be replaced with your team's own Ansys Workbench results** before final submission.

## Browser Support Note
- **Web Audio API** (alarm bell): Supported in all modern Chromium, Firefox, and Safari browsers. Browsers block autoplay until a user gesture; click **Enable Sound** or **Test Alarm** if audio is suspended.
- **Web Speech API** (`window.speechSynthesis`): Supported in Chrome, Edge, and Safari; if unavailable in a browser, a dismissible notice appears while the bell and on-screen instructions remain active.
