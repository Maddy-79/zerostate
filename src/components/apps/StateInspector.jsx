import React from "react";

export default function StateInspector({ simResult }) {
  return (
    <div>
      <p className="note">
        Live probability |α|² of each basis state |q0 q1 q2⟩. Bar hue shifts with relative phase.
      </p>
      <div className="bars">
        {simResult.basis.map((s) => (
          <div key={s.k}>
            <span>|{s.k}⟩</span>
            <em
              style={{
                width: `${Math.max(1, s.p * 100)}%`,
                filter: `hue-rotate(${Math.round(s.ph * 57)}deg)`,
              }}
            />
            <span>{(s.p * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}