# Ketbox by Zero State

**Ketbox** is an interactive 3D retro alien computer (the *Void* menu) that boots into a space-XP quantum computing desktop. Designed for beginners, it connects visual circuit building, 3D Bloch sphere geometry, statistical shot sampling, and native hardware transpilation with plain-English tooltips and **Qlippy**, an interactive circuit tutor.

- **Live Deployment:** https://ketbox.pages.dev/
- **Repository:** https://github.com/Maddy-79/zerostate/
- **Youtube Link:** https://youtu.be/nySK5iM6-Fg

---

## Highlights & Features

### 1. The Void Boot Experience (`script.js`, `model.js`, `styles/void.css`)
- **3D Retro Hardware (Three.js):** Custom SolidWorks GLTF/GLB model embedded in `model.js` with procedural surface wear, cursor-following point lighting, and animated CRT face states (`normal`, `happy`, `stare`, `sleepy`, `secret`).
- **Interactive Controls & Secrets:**
  - **Screen:** Click to zoom into the CRT and boot the desktop OS.
  - **Cream Tuning Knob:** Drag or click to cycle CRT phosphor colors (`#ffb347`, `#7fe7ff`, `#c9a2ff`, `#9dff9a`).
  - **Orange Copper Button:** Triggers a superposition split animation and **DECODES** floating alien/quantum glyphs with plain-English labels.
  - **Rear Secrets:** Drag to rotate the chassis 180° to inspect the carved `RANDOMNESS` engraving, read the handwritten warning note, and toggle the **red Relic button**—tearing the void sky and awakening Relic mode.
- **Procedural Web Audio:** Synthesized ambient drone, filtered noise, random harmonic pings, and tactile UI sound effects with zero external audio files.

### 2. Space-XP Quantum Desktop (`os.js`, `styles/desktop.css`)
- **Circuit Composer:** 3-qubit (`q0`, `q1`, `q2`), 6-step timeline supporting `H`, `X`, `Y`, `Z`, `S`, `T`, `Rx(θ)`, `Ry(θ)`, `Rz(θ)` (0°–360° slider), and `CNOT` (up/down target selector).
- **State Inspector:** Real-time Born-rule probability bars (`|000⟩` to `|111⟩`) with phase-shifted hue rotation and hoverable complex amplitude readouts.
- **Bloch Sphere:** Smoothly interpolated 3D globe for `q0`, `q1`, or `q2` showing state orientation (`|0⟩`, `|1⟩`, `|+⟩`, `|−⟩`) and vector shrinkage when reduced states become mixed via entanglement.
- **Transpiler:** Rewrites single-qubit gates into physical hardware rotation sequences (`Ry` microwave pulses and zero-error virtual `Rz` phase shifts) in playback order.
- **Measurement Lab:** Simulates `100`, `1,000`, and `10,000` shots with red theoretical probability ticks (`1/√N` convergence) and live Relic noise injection.
- **Predict-First Experiments:** Interactive quizzes for Coin Flip (`H`), Reversibility (`H → H`), Phase Trick (`H → Z → H`), Bell State, and 3-Qubit GHZ State—asking users to predict the outcome before revealing the statevector.
- **Qlippy Tutor & Inline Glossary:** Hover or focus on any underlined quantum term (`abbr[data-tip]`) or gate button for instant definitions, drag Qlippy across the desktop, launch the 5-step Guided Tour from the taskbar, or click **Run ▶** for a step-by-step circuit breakdown.

---

## Project Structure

```text
├── index.html                  # Void menu and desktop OS markup + Three.js r147 CDN scripts
├── model.js                    # Base64-encoded Quantum_Retro_Computer.glb (works offline via file://)
├── script.js                   # Three.js void scene, shaders, raycasting, audio, and easter eggs
├── os.js                       # Window manager, 3-qubit state-vector engine, apps, tooltips & Qlippy
├── styles/
│   ├── void.css                # Void backdrop, drifting glyphs, screen rip, and sticker modal
│   └── desktop.css             # Space-XP chrome, wallpapers, tooltips, Qlippy, and Relic dark theme
└── assets/
    └── wallpapers/
        ├── wp1.jpg             # Standard space-XP desktop wallpaper
        └── wp2.jpg             # Relic awakened desktop wallpaper
