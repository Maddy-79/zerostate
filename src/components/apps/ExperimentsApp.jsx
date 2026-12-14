import React from "react";
import { createEmptyGrid } from "../../engine/quantumEngine.js";

const PRESETS = {
  "1. Superposition Coin Flip (H)": [[0, 0, { type: "H" }]],
  "2. Reversibility (H → H)": [
    [0, 0, { type: "H" }],
    [0, 1, { type: "H" }],
  ],
  "3. Phase Interference (H → Z → H)": [
    [0, 0, { type: "H" }],
    [0, 1, { type: "Z" }],
    [0, 2, { type: "H" }],
  ],
  "4. Bell Entanglement (|Φ+⟩)": [
    [0, 0, { type: "H" }],
    [0, 1, { type: "CX", target: 1 }],
    [1, 1, { type: "TARGET", ctrl: 0 }],
  ],
  "5. Three-Qubit GHZ State": [
    [0, 0, { type: "H" }],
    [0, 1, { type: "CX", target: 1 }],
    [1, 1, { type: "TARGET", ctrl: 0 }],
    [1, 2, { type: "CX", target: 2 }],
    [2, 2, { type: "TARGET", ctrl: 1 }],
  ],
};

export default function ExperimentsApp({ setGrid }) {
  const loadPreset = (steps, label) => {
    const next = createEmptyGrid(3, 6);
    steps.forEach(([q, c, gateObj]) => {
      next[q][c] = gateObj;
    });
    setGrid(next, label);
  };

  return (
    <div>
      <p className="note">One-click canonical circuits from the Track 7 textbook:</p>
      {Object.entries(PRESETS).map(([label, steps]) => (
        <div key={label} className="row">
          <button className="btn" onClick={() => loadPreset(steps, label)}>
            {label}
          </button>
        </div>
      ))}
    </div>
  );
}