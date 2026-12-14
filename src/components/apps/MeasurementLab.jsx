import React, { useState } from "react";

export default function MeasurementLab({ simResult, noise }) {
  const [counts, setCounts] = useState({});
  const [totalShots, setTotalShots] = useState(0);

  const runShots = (n) => {
    const nextCounts = {};
    for (let i = 0; i < n; i++) {
      let r = Math.random();
      let idx = simResult.basis.length - 1;
      for (let j = 0; j < simResult.basis.length; j++) {
        r -= simResult.basis[j].p;
        if (r < 0) {
          idx = j;
          break;
        }
      }
      let key = simResult.basis[idx].k;
      if (noise > 0) {
        key = [...key]
          .map((b) => (Math.random() < noise ? (b === "0" ? "1" : "0") : b))
          .join("");
      }
      nextCounts[key] = (nextCounts[key] || 0) + 1;
    }
    setCounts(nextCounts);
    setTotalShots(n);
  };

  return (
    <div>
      <p className="note">
        Each shot collapses superposition into a single classical bitstring. Error scales as 1/√N.
      </p>
      <div className="row" style={{ marginTop: 0, marginBottom: 8 }}>
        {[100, 1000, 10000].map((n) => (
          <button key={n} className="btn" onClick={() => runShots(n)}>
            {n.toLocaleString()} shots
          </button>
        ))}
      </div>

      {totalShots > 0 && (
        <div className="bars">
          {simResult.basis.map((s) => {
            const c = counts[s.k] || 0;
            return (
              <div key={s.k}>
                <span>|{s.k}⟩</span>
                <em style={{ width: `${(c / totalShots) * 100}%` }} />
                <span>{c}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}