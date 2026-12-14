import React, { useState, useMemo } from "react";
import VoidBootScreen from "./components/VoidBootScreen.jsx";
import DesktopOS from "./components/DesktopOS.jsx";
import { createEmptyGrid, simulateCircuit } from "./engine/quantumEngine.js";
import { soundEngine } from "./engine/soundEngine.js";

export default function App() {
  const [booted, setBooted] = useState(false);
  const [relicAwake, setRelicAwake] = useState(false);
  const [noise, setNoise] = useState(0);
  const [soundOn, setSoundOn] = useState(false);

  // Shared synchronized quantum state across Composer, Bloch Sphere, State Inspector & Decomposer
  const [grid, setGrid] = useState(() => createEmptyGrid(3, 6));
  const [selectedGate, setSelectedGate] = useState("H");
  const [theta, setTheta] = useState(Math.PI / 2);

  const simResult = useMemo(() => simulateCircuit(grid, 3), [grid]);

  const handleToggleSound = () => {
    const active = soundEngine.toggle();
    setSoundOn(active);
  };

  const handleToggleRelic = (nextState) => {
    setRelicAwake(nextState);
    setNoise(nextState ? 0.05 : 0);
  };

  return (
    <>
      {!booted && (
        <VoidBootScreen
          unlocked={relicAwake}
          onToggleUnlock={handleToggleRelic}
          onBoot={() => setBooted(true)}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
        />
      )}

      {booted && (
        <DesktopOS
          grid={grid}
          setGrid={setGrid}
          selectedGate={selectedGate}
          setSelectedGate={setSelectedGate}
          theta={theta}
          setTheta={setTheta}
          simResult={simResult}
          relicAwake={relicAwake}
          noise={noise}
          setNoise={setNoise}
          onShutdown={() => setBooted(false)}
        />
      )}
    </>
  );
}