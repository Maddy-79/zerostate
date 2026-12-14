// Big-Endian 3-qubit state-vector engine (|q0 q1 q2>)
// Supports H, X, Y, Z, S, T, Rx(theta), Ry(theta), Rz(theta), and arbitrary CNOT(ctrl, targ)

const SQRT1_2 = Math.SQRT1_2;

export function getGateMatrix(gate, theta = Math.PI / 2) {
  const c = Math.cos(theta / 2);
  const s = Math.sin(theta / 2);

  switch (gate) {
    case "H":
      return [SQRT1_2, 0, SQRT1_2, 0, SQRT1_2, 0, -SQRT1_2, 0];
    case "X":
      return [0, 0, 1, 0, 1, 0, 0, 0];
    case "Y":
      return [0, 0, 0, -1, 0, 1, 0, 0];
    case "Z":
      return [1, 0, 0, 0, 0, 0, -1, 0];
    case "S":
      return [1, 0, 0, 0, 0, 0, 0, 1];
    case "T":
      return [1, 0, 0, 0, 0, 0, SQRT1_2, SQRT1_2];
    case "Rx":
      return [c, 0, 0, -s, 0, -s, c, 0];
    case "Ry":
      return [c, 0, -s, 0, s, 0, c, 0];
    case "Rz":
      return [c, -s, 0, 0, 0, 0, c, s];
    default:
      return [1, 0, 0, 0, 0, 0, 1, 0];
  }
}

export function createEmptyGrid(numQubits = 3, numSteps = 6) {
  return Array.from({ length: numQubits }, () => Array(numSteps).fill(null));
}

export function simulateCircuit(grid, numQubits = 3) {
  const dim = 1 << numQubits;
  const re = new Float64Array(dim);
  const im = new Float64Array(dim);
  re[0] = 1.0;

  const numSteps = grid[0].length;

  for (let col = 0; col < numSteps; col++) {
    for (let q = 0; q < numQubits; q++) {
      const cell = grid[q][col];
      if (!cell || cell.type === "TARGET") continue;

      if (cell.type === "CX") {
        const targ = cell.target ?? (q + 1) % numQubits;
        const ctrlBit = 1 << (numQubits - 1 - q);
        const targBit = 1 << (numQubits - 1 - targ);

        for (let i = 0; i < dim; i++) {
          if ((i & ctrlBit) !== 0 && (i & targBit) === 0) {
            const j = i | targBit;
            [re[i], re[j]] = [re[j], re[i]];
            [im[i], im[j]] = [im[j], im[i]];
          }
        }
        continue;
      }

      const m = getGateMatrix(cell.type, cell.theta);
      const bit = 1 << (numQubits - 1 - q);

      for (let i = 0; i < dim; i++) {
        if ((i & bit) === 0) {
          const j = i | bit;
          const ar = re[i], ai = im[i];
          const br = re[j], bi = im[j];

          re[i] = m[0] * ar - m[1] * ai + m[2] * br - m[3] * bi;
          im[i] = m[0] * ai + m[1] * ar + m[2] * bi + m[3] * br;

          re[j] = m[4] * ar - m[5] * ai + m[6] * br - m[7] * bi;
          im[j] = m[4] * ai + m[5] * ar + m[6] * bi + m[7] * br;
        }
      }
    }
  }

  const basis = Array.from({ length: dim }, (_, i) => {
    const r = re[i];
    const m = im[i];
    return {
      k: i.toString(2).padStart(numQubits, "0"),
      re: r,
      im: m,
      p: r * r + m * m,
      ph: Math.atan2(m, r),
    };
  });

  return { re, im, basis };
}

// Computes reduced Bloch vector (x, y, z) and purity/entanglement status for qubit q
export function getBlochVector(re, im, targetQubit, numQubits = 3) {
  const dim = 1 << numQubits;
  const bit = 1 << (numQubits - 1 - targetQubit);

  let rho00 = 0;
  let rho11 = 0;
  let rho01Re = 0;
  let rho01Im = 0;

  for (let i = 0; i < dim; i++) {
    if ((i & bit) === 0) {
      const j = i | bit;
      rho00 += re[i] * re[i] + im[i] * im[i];
      rho11 += re[j] * re[j] + im[j] * im[j];
      // <0|rho|1> = sum a_i * a_j*
      rho01Re += re[i] * re[j] + im[i] * im[j];
      rho01Im += im[i] * re[j] - re[i] * im[j];
    }
  }

  const x = 2 * rho01Re;
  const y = -2 * rho01Im;
  const z = rho00 - rho11;
  const radius = Math.sqrt(x * x + y * y + z * z);

  return {
    x,
    y,
    z,
    radius,
    isEntangled: radius < 0.98,
  };
}