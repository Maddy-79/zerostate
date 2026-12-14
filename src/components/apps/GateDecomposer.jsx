import React from "react";
import { decomposeGate } from "../../engine/decomposer.js";

export default function GateDecomposer({ selectedGate, theta }) {
  const activeGate = selectedGate && selectedGate !== "CX" ? selectedGate : "H";
  const info = decomposeGate(activeGate, theta);

  return (
    <div>
      <p className="note">
        <b>Hardware Transpiler (Z–Y–Z Euler Decomposition):</b> High-level gates break down into
        native physical pulses <code>U = e^(iα) Rz(β) Ry(γ) Rz(δ)</code>.
      </p>

      <div
        style={{
          background: "#0d1633",
          color: "#eef2fb",
          padding: 10,
          borderRadius: 6,
          marginBottom: 8,
          fontFamily: "VT323, monospace",
          fontSize: 18,
        }}
      >
        <div>Selected Gate: <span style={{ color: "#f2b37c" }}>{info.name}</span></div>
        <div style={{ marginTop: 6 }}>
          Native Basis Sequence:{" "}
          <span style={{ color: "#3fd08a" }}>{info.nativeSteps.join("  →  ")}</span>
        </div>
        <div style={{ fontSize: 15, color: "#9cc4ff", marginTop: 6 }}>
          α = {info.alpha.toFixed(2)} rad | β = {info.beta.toFixed(2)} rad | γ = {info.gamma.toFixed(2)} rad | δ = {info.delta.toFixed(2)} rad
        </div>
      </div>

      <p className="note">{info.explanation}</p>
    </div>
  );
}