import { getBlochVector } from "./quantumEngine.js";

function buildCircuitContext(grid, simResult) {
  const steps = [];
  for (let c = 0; c < grid[0].length; c++) {
    const colOps = [];
    for (let q = 0; q < grid.length; q++) {
      const cell = grid[q][c];
      if (!cell || cell.type === "TARGET") continue;
      if (cell.type === "CX") {
        colOps.push(`CNOT(control=q${q}, target=q${cell.target})`);
      } else if (cell.theta !== undefined) {
        const deg = Math.round((cell.theta * 180) / Math.PI);
        colOps.push(`${cell.type}(${deg}°) on q${q}`);
      } else {
        colOps.push(`${cell.type} on q${q}`);
      }
    }
    if (colOps.length > 0) steps.push(`Step ${c + 1}: ${colOps.join(", ")}`);
  }

  const activeStates = simResult.basis
    .filter((s) => s.p > 1e-4)
    .map(
      (s) =>
        `|${s.k}⟩: ${(s.p * 100).toFixed(1)}% (amp=${s.re.toFixed(2)}${
          s.im >= 0 ? "+" : ""
        }${s.im.toFixed(2)}i)`
    )
    .join("; ");

  const blochSummary = [0, 1, 2]
    .map((q) => {
      const b = getBlochVector(simResult.re, simResult.im, q, 3);
      return `q${q}: (${b.x.toFixed(2)}, ${b.y.toFixed(2)}, ${b.z.toFixed(2)}) ${
        b.isEntangled ? "[ENTANGLED]" : "[PURE]"
      }`;
    })
    .join(" | ");

  return [
    `Circuit Timeline: ${steps.length ? steps.join(" -> ") : "Empty (all qubits in |000>)"}`,
    `Non-zero Basis Probabilities: ${activeStates || "|000>: 100%"}`,
    `Bloch Vectors: ${blochSummary}`,
  ].join("\n");
}

export async function askGeminiDoubt({ question, grid, simResult }) {
  const circuitContext = buildCircuitContext(grid, simResult);

  const res = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, circuitContext }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Server error (${res.status})`);
  }
  return data.reply;
}