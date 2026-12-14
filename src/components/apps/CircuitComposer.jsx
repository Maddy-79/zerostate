import React, { useState } from "react";
import { createEmptyGrid } from "../../engine/quantumEngine.js";

const GATES = ["H", "X", "Y", "Z", "S", "T", "Rx", "Ry", "Rz", "CX"];

export default function CircuitComposer({
  grid,
  setGrid,
  selectedGate,
  setSelectedGate,
  theta,
  setTheta,
  onOpenDecomposer,
}) {
  const [cnotTarget, setCnotTarget] = useState(1);
  const isParamGate = ["Rx", "Ry", "Rz"].includes(selectedGate);

  const handleCellClick = (q, c) => {
    const next = grid.map((row) => [...row]);

    // If the slot already has a gate, remove it
    if (next[q][c]) {
      const old = next[q][c];
      next[q][c] = null;
      if (old.type === "CX" && old.target !== undefined) next[old.target][c] = null;
      if (old.type === "TARGET" && old.ctrl !== undefined) next[old.ctrl][c] = null;
      setGrid(next, null);
      return;
    }

    if (!selectedGate) return;

    // Place a CNOT gate and tell Qlippy about "CX"
    if (selectedGate === "CX") {
      const targ = cnotTarget === q ? (q + 1) % 3 : cnotTarget;
      if (next[targ][c]) next[targ][c] = null;
      next[q][c] = { type: "CX", target: targ };
      next[targ][c] = { type: "TARGET", ctrl: q };
      setGrid(next, "CX");
    } else {
      // Place a single-qubit gate and tell Qlippy about selectedGate
      next[q][c] = {
        type: selectedGate,
        theta: isParamGate ? theta : undefined,
      };
      setGrid(next, selectedGate);
    }
  };

  return (
    <div>
      <p className="note">
        Qubits start in |0⟩. Click any wire slot to place or remove a gate—all views sync live.
      </p>

      <div className="pal">
        {GATES.map((g) => (
          <button
            key={g}
            className={selectedGate === g ? "sel" : ""}
            onClick={() => setSelectedGate(g)}
          >
            {g === "CX" ? "CNOT" : g}
          </button>
        ))}
        <button
          className={selectedGate === "" ? "sel" : ""}
          onClick={() => setSelectedGate("")}
        >
          Erase
        </button>
      </div>

      {isParamGate && (
        <div className="row" style={{ marginBottom: 8 }}>
          <label style={{ fontSize: 12 }}>
            Angle θ: <b>{Math.round((theta * 180) / Math.PI)}°</b>{" "}
            <input
              type="range"
              min="0"
              max={Math.PI * 2}
              step="0.05"
              value={theta}
              onChange={(e) => setTheta(parseFloat(e.target.value))}
            />
          </label>
        </div>
      )}

      {selectedGate === "CX" && (
        <div className="row" style={{ marginBottom: 8 }}>
          <label style={{ fontSize: 12 }}>
            CNOT Target Wire:{" "}
            <select value={cnotTarget} onChange={(e) => setCnotTarget(Number(e.target.value))}>
              <option value={0}>q0</option>
              <option value={1}>q1</option>
              <option value={2}>q2</option>
            </select>
          </label>
        </div>
      )}

      <div className="grid">
        {grid.map((row, q) => (
          <React.Fragment key={q}>
            <span className="lbl">q{q} |0⟩</span>
            {row.map((cell, c) => (
              <button
                key={c}
                className="cell"
                onClick={() => handleCellClick(q, c)}
                aria-label={`qubit ${q}, step ${c + 1}`}
              >
                {cell && (
                  <i className={cell.type === "CX" || cell.type === "TARGET" ? "c" : ""}>
                    {cell.type === "CX"
                      ? "●"
                      : cell.type === "TARGET"
                      ? "⊕"
                      : cell.type}
                  </i>
                )}
              </button>
            ))}
          </React.Fragment>
        ))}
      </div>

      <div className="row">
        <button className="btn" onClick={() => setGrid(createEmptyGrid(3, 6), null)}>
          Clear Circuit
        </button>
        <button className="btn" onClick={onOpenDecomposer}>
          Inspect Native Decomposition →
        </button>
      </div>
    </div>
  );
}