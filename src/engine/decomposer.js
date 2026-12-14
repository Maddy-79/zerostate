// Z-Y-Z Euler Decomposition of standard and parameterized single-qubit gates
// U = exp(i * alpha) * Rz(beta) * Ry(gamma) * Rz(delta)

export function decomposeGate(gate, theta = Math.PI / 2) {
  const fmt = (rad) => {
    const deg = Math.round((rad * 180) / Math.PI);
    return `${deg}° (${rad.toFixed(2)} rad)`;
  };

  const presets = {
    H: {
      name: "Hadamard (H)",
      alpha: Math.PI / 2,
      beta: Math.PI,
      gamma: Math.PI / 2,
      delta: 0,
      nativeSteps: ["Rz(0°)", "Ry(90°)", "Rz(180°)"],
      explanation:
        "Real quantum hardware cannot execute H directly. It rotates 90° around Y to reach the equator, then 180° around Z to flip the |1⟩ phase.",
    },
    X: {
      name: "Pauli-X (NOT)",
      alpha: Math.PI / 2,
      beta: 0,
      gamma: Math.PI,
      delta: 0,
      nativeSteps: ["Ry(180°)"],
      explanation:
        "A bit-flip is a 180° rotation around the Y-axis (up to global phase i), swapping the North Pole |0⟩ and South Pole |1⟩.",
    },
    Y: {
      name: "Pauli-Y",
      alpha: Math.PI / 2,
      beta: Math.PI,
      gamma: Math.PI,
      delta: 0,
      nativeSteps: ["Ry(180°)", "Rz(180°)"],
      explanation:
        "Pauli-Y decomposes into a 180° Y-rotation followed by a 180° Z-phase rotation.",
    },
    Z: {
      name: "Pauli-Z",
      alpha: Math.PI / 2,
      beta: Math.PI,
      gamma: 0,
      delta: 0,
      nativeSteps: ["Rz(180°)"],
      explanation:
        "Pauli-Z is already a native virtual-Z gate on superconducting hardware: a 180° phase shift around the Z-axis.",
    },
    S: {
      name: "Phase Gate (S)",
      alpha: Math.PI / 4,
      beta: Math.PI / 2,
      gamma: 0,
      delta: 0,
      nativeSteps: ["Rz(90°)"],
      explanation:
        "S applies a quarter-turn (90°) phase shift around the Z-axis.",
    },
    T: {
      name: "π/8 Gate (T)",
      alpha: Math.PI / 8,
      beta: Math.PI / 4,
      gamma: 0,
      delta: 0,
      nativeSteps: ["Rz(45°)"],
      explanation:
        "T applies an eighth-turn (45°) phase rotation around the Z-axis.",
    },
    Rx: {
      name: `Rx(${fmt(theta)})`,
      alpha: 0,
      beta: -Math.PI / 2,
      gamma: theta,
      delta: Math.PI / 2,
      nativeSteps: ["Rz(90°)", `Ry(${fmt(theta)})`, "Rz(-90°)"],
      explanation:
        "Hardware without native X-rotations conjugates Ry(θ) between two 90° Z-rotations to tilt the rotation axis onto X.",
    },
    Ry: {
      name: `Ry(${fmt(theta)})`,
      alpha: 0,
      beta: 0,
      gamma: theta,
      delta: 0,
      nativeSteps: [`Ry(${fmt(theta)})`],
      explanation:
        "Ry(θ) is a native pulse rotation directly supported by hardware basis sets.",
    },
    Rz: {
      name: `Rz(${fmt(theta)})`,
      alpha: 0,
      beta: theta,
      gamma: 0,
      delta: 0,
      nativeSteps: [`Rz(${fmt(theta)})`],
      explanation:
        "Rz(θ) is executed in software/microwave frame tracking with zero physical gate error.",
    },
  };

  return presets[gate] || presets.H;
}