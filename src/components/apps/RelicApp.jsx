import React from "react";

export default function RelicApp({ noise, setNoise }) {
  return (
    <div>
      <p className="note">
        An ancient quantum module that injects hardware bit-flip noise into Measurement Lab shots—run a
        Bell state and watch |01⟩ and |10⟩ leak into the results.
      </p>
      <label>
        Hardware Bit-Flip Noise:{" "}
        <input
          type="range"
          min="0"
          max="20"
          value={Math.round(noise * 100)}
          onChange={(e) => setNoise(Number(e.target.value) / 100)}
        />{" "}
        <b>{Math.round(noise * 100)}%</b>
      </label>
    </div>
  );
}