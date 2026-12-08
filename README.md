# Kavin S — Omnitrix-inspired Portfolio

A cinematic, original sci-fi portfolio concept built with Next.js, TypeScript, Three.js, and GSAP.

## Interactive 3D Omnitrix

The intro device is rendered as a real-time Three.js scene with:
- A layered metallic housing, machined rings, perimeter details, and fasteners
- A recessed green energy core with emissive materials and animated lighting
- A separate rotating selector ring with ten original geometric alien glyphs
- A hinged 3D faceplate that lifts to reveal the core
- Pointer drag, mouse wheel, and keyboard selection controls
- Responsive rendering, pixel-ratio limits, and WebGL fallback messaging

The design uses original geometry and symbols rather than franchise artwork.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Quality checks

```bash
npm run typecheck
npm run lint
npm run build
```

## Current milestone

The Three.js model and its first activation interaction are implemented on the `feature/threejs-omnitrix` branch. The next portfolio sequence stages will be developed separately after the 3D model is reviewed.
