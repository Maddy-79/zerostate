import { getBlochVector } from "./quantumEngine.js";

export const GATE_LESSONS = {
  H: {
    heading: "Hadamard Gate (H) — Superposition",
    body: "Splits a definite |0⟩ or |1⟩ state into an equal 50/50 superposition (|+⟩ or |-⟩). On the Bloch Sphere, it swings the arrow from a pole onto the equator.",
  },
  X: {
    heading: "Pauli-X Gate (X) — Quantum NOT",
    body: "Flips |0⟩ to |1⟩ and |1⟩ to |0⟩—just like a classical NOT gate. On the Bloch Sphere, it rotates the state 180° around the X-axis.",
  },
  Y: {
    heading: "Pauli-Y Gate (Y) — Bit + Phase Flip",
    body: "Rotates the qubit 180° around the Y-axis, swapping |0⟩ and |1⟩ while also multiplying by complex phase ±i.",
  },
  Z: {
    heading: "Pauli-Z Gate (Z) — Phase Flip",
    body: "Leaves |0⟩ unchanged but flips the sign of |1⟩ to -|1⟩. Measurement probabilities stay the same, yet the hidden relative phase reverses!",
  },
  S: {
    heading: "Phase Gate (S) — 90° Z-Rotation",
    body: "Applies a quarter-turn (π/2) phase shift to |1⟩ (multiplying it by i). Two S gates in a row equal one Z gate.",
  },
  T: {
    heading: "π/8 Gate (T) — 45° Z-Rotation",
    body: "Applies a fine 45° (π/4) phase twist around the Z-axis. Combined with H and CNOT, T unlocks universal quantum computing.",
  },
  Rx: {
    heading: "Rx(θ) — Continuous X-Rotation",
    body: "Smoothly tilts the qubit arrow around the X-axis by angle θ instead of a full 180° flip. Drag the θ slider to watch probabilities morph live.",
  },
  Ry: {
    heading: "Ry(θ) — Continuous Y-Rotation",
    body: "Rotates the state smoothly around the Y-axis by angle θ, letting you dial any probability split between |0⟩ and |1⟩.",
  },
  Rz: {
    heading: "Rz(θ) — Continuous Z-Rotation",
    body: "Spins the qubit's relative phase around the equator by angle θ. Notice the Bloch arrow orbits horizontally while probabilities stay locked.",
  },
  CX: {
    heading: "CNOT Gate — Entangler",
    body: "Controlled-NOT: if the control qubit (●) is |1⟩, it flips the target qubit (⊕). Place H first, then CNOT, to entangle two qubits!",
  },
  "": {
    heading: "Eraser Tool",
    body: "Click any gate on a wire to remove it and watch the quantum state rewind immediately.",
  },
};

export const APP_LESSONS = {
  composer: {
    heading: "Circuit Composer",
    body: "Build your quantum circuit left-to-right here. All three qubits begin at |0⟩. Every gate you place updates the entire OS in real time.",
  },
  bloch: {
    heading: "3D Bloch Sphere",
    body: "Visualizes a single qubit's geometry: North Pole is |0⟩, South Pole is |1⟩, and the equator holds superpositions. Watch it shrink if entangled!",
  },
  state: {
    heading: "State Inspector",
    body: "Shows exact mathematical probabilities |α|² for all 8 basis states (|000⟩ to |111⟩). Bar colors shift with complex phase angles.",
  },
  decomposer: {
    heading: "Gate Decomposer (Transpiler)",
    body: "Breaks high-level gates down into native physical hardware pulses (Rz–Ry–Rz) that real quantum processors execute.",
  },
  measure: {
    heading: "Measurement Lab",
    body: "Simulates collapsing the wavefunction over 100 to 10,000 shots—demonstrating why real quantum experiments have statistical shot noise.",
  },
  experiments: {
    heading: "Classic Experiments",
    body: "One-click textbook circuits from Track 7: test coin-flip superposition, H-Z-H phase interference, Bell pairs, and 3-qubit GHZ entanglement.",
  },
  relic: {
    heading: "⟁ Relic Noise Module",
    body: "Injects realistic hardware bit-flip errors into shots—showing how thermal noise disturbs fragile entangled states on real chips.",
  },
};

export const TOUR_STEPS = [
  {
    step: 1,
    appToOpen: "composer",
    heading: "Tour (1/5): The Quantum Wires",
    body: "Welcome! Each horizontal wire (q0, q1, q2) is a qubit initialized to |0⟩. Pick any gate from the palette above and click a wire slot to apply it.",
  },
  {
    step: 2,
    appToOpen: "bloch",
    heading: "Tour (2/5): Geometric Intuition",
    body: "The 3D Bloch Sphere maps qubit state to 3D space. Try placing an H gate on q0—the orange arrow swings from the North Pole |0⟩ onto the equator!",
  },
  {
    step: 3,
    appToOpen: "state",
    heading: "Tour (3/5): Statevector & Phase",
    body: "State Inspector displays exact probabilities across all 2³ = 8 outcomes. If you add Z after H, the bars stay 50/50 while the Bloch arrow flips 180°.",
  },
  {
    step: 4,
    appToOpen: "decomposer",
    heading: "Tour (4/5): Hardware Decomposition",
    body: "Real quantum chips only run native physical rotations. Gate Decomposer translates abstract gates like H into native Rz and Ry hardware pulses.",
  },
  {
    step: 5,
    appToOpen: "measure",
    heading: "Tour (5/5): Measurement & Shots",
    body: "Finally, Measurement Lab collapses the quantum state into classical 0s and 1s across many shots. Try running 1,000 shots or load a Bell State from Experiments!",
  },
];

// Algorithmic analyzer that reads the user's unique circuit & statevector and teaches why the outcome occurred
export function analyzeUniqueCircuit(grid, simResult) {
  const numQubits = grid.length;
  const numSteps = grid[0].length;

  // 1. Trace gates in chronological order (column by column)
  const timeline = [];
  const gateCounts = {};
  let hasCNOT = false;

  for (let c = 0; c < numSteps; c++) {
    const colOps = [];
    for (let q = 0; q < numQubits; q++) {
      const cell = grid[q][c];
      if (!cell || cell.type === "TARGET") continue;
      gateCounts[cell.type] = (gateCounts[cell.type] || 0) + 1;
      if (cell.type === "CX") {
        hasCNOT = true;
        colOps.push(`CNOT(q${q}→q${cell.target})`);
      } else if (cell.theta !== undefined) {
        const deg = Math.round((cell.theta * 180) / Math.PI);
        colOps.push(`${cell.type}(${deg}°) on q${q}`);
      } else {
        colOps.push(`${cell.type} on q${q}`);
      }
    }
    if (colOps.length > 0) {
      timeline.push(`Step ${c + 1}: ${colOps.join(", ")}`);
    }
  }

  if (timeline.length === 0) {
    return {
      heading: "Empty Circuit Analysis",
      body: "No gates are placed yet, so all qubits remain in their ground state |000⟩ with 100% probability. Place H or X on any wire and ask me again!",
    };
  }

  // 2. Check entanglement via reduced Bloch sphere radius for each qubit
  const entangledQubits = [];
  for (let q = 0; q < numQubits; q++) {
    const b = getBlochVector(simResult.re, simResult.im, q, numQubits);
    if (b.isEntangled) entangledQubits.push(`q${q}`);
  }

  // 3. Build Dirac ket expression from non-zero basis states
  const active = simResult.basis.filter((s) => s.p > 1e-5);
  const ketTerms = active.slice(0, 4).map((s) => {
    const amp = Math.sqrt(s.p).toFixed(2);
    const sign = s.re < -1e-4 ? "-" : "";
    return `${sign}${amp}|${s.k}⟩`;
  });
  const ketEquation = ketTerms.join(" + ").replace(/\+ -/g, "- ") + (active.length > 4 ? " + …" : "");

  // 4. Diagnose physical mechanism (Entanglement vs Interference vs Superposition vs Deterministic)
  let mechanism = "";
  if (entangledQubits.length > 0) {
    mechanism = `Entanglement detected between ${entangledQubits.join(" & ")}! Because CNOT linked their states, measuring one qubit immediately collapses the other's outcome.`;
  } else if (active.length === 1 && (gateCounts.H || 0) >= 2) {
    mechanism = `Constructive & destructive interference! Multiple Hadamard/phase operations cancelled out every other path, concentrating 100% probability onto |${active[0].k}⟩.`;
  } else if (active.length === 1) {
    mechanism = `Deterministic evolution: your gates rotated the state cleanly onto a single basis state |${active[0].k}⟩ with zero randomness.`;
  } else if (hasCNOT && entangledQubits.length === 0) {
    mechanism = `CNOT ran, but the control qubit wasn't in superposition—so the qubits stayed separable (unentangled). Try placing H before CNOT!`;
  } else {
    mechanism = `Coherent superposition across ${active.length} basis outcomes. Notice how phase gates (Z, S, T, Rz) twist amplitudes without altering raw bar heights unless followed by H.`;
  }

  return {
    heading: `Your Circuit (${timeline.length} active step${timeline.length > 1 ? "s" : ""})`,
    body: `Sequence: ${timeline.join(" → ")}. Resulting state: |ψ⟩ ≈ ${ketEquation}. ${mechanism}`,
  };
}