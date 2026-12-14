import React, { useEffect, useRef, useState } from "react";
import CircuitComposer from "./apps/CircuitComposer.jsx";
import StateInspector from "./apps/StateInspector.jsx";
import BlochSphereApp from "./apps/BlochSphereApp.jsx";
import GateDecomposer from "./apps/GateDecomposer.jsx";
import MeasurementLab from "./apps/MeasurementLab.jsx";
import ExperimentsApp from "./apps/ExperimentsApp.jsx";
import RelicApp from "./apps/RelicApp.jsx";
import { simulateCircuit } from "../engine/quantumEngine.js";
import {
  GATE_LESSONS,
  APP_LESSONS,
  TOUR_STEPS,
  analyzeUniqueCircuit,
} from "../engine/qlippyTutor.js";
import { askGeminiDoubt } from "../engine/geminiTutor.js";

const APP_DEFS = [
  { id: "composer", title: "Circuit Composer", icon: "H", w: 390 },
  { id: "bloch", title: "Bloch Sphere", icon: "◍", w: 345 },
  { id: "state", title: "State Inspector", icon: "|ψ⟩", w: 375 },
  { id: "decomposer", title: "Gate Decomposer", icon: "U†", w: 390 },
  { id: "measure", title: "Measurement Lab", icon: "▮▮", w: 350 },
  { id: "experiments", title: "Experiments", icon: "⊗", w: 320 },
  { id: "relic", title: "⟁ Relic", icon: "⟁", w: 330, secret: true },
];

export default function DesktopOS({
  grid,
  setGrid,
  selectedGate,
  setSelectedGate,
  theta,
  setTheta,
  simResult,
  relicAwake,
  noise,
  setNoise,
  onShutdown,
}) {
  const [openWins, setOpenWins] = useState([
    { id: "composer", x: 106, y: 16, w: 390, z: 12, minimized: false },
    { id: "bloch", x: 510, y: 16, w: 345, z: 11, minimized: false },
    { id: "state", x: 868, y: 16, w: 375, z: 10, minimized: false },
  ]);
  const [topZ, setTopZ] = useState(15);
  const [clock, setClock] = useState(() => new Date().toTimeString().slice(0, 5));
  const starCanvasRef = useRef(null);

  // Qlippy Tutor, Tour & AI Doubt State
  const [qlippyPos, setQlippyPos] = useState(null);
  const [qlippyAnim, setQlippyAnim] = useState("");
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [lesson, setLesson] = useState({
    heading: "Hi, I’m Qlippy!",
    body: "Click any gate, window, or hit 'Explain My Circuit' and I'll teach you the quantum math behind what you build!",
  });
  const [tourIndex, setTourIndex] = useState(-1);
  const [doubtText, setDoubtText] = useState("");
  const [askingAi, setAskingAi] = useState(false);
  const qlippyRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setClock(new Date().toTimeString().slice(0, 5)), 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const blinkId = setInterval(() => {
      setQlippyAnim("blink");
      setTimeout(() => setQlippyAnim((prev) => (prev === "blink" ? "" : prev)), 150);
    }, 4200);

    const stareId = setInterval(() => {
      setQlippyAnim("stare");
      setTimeout(() => setQlippyAnim((prev) => (prev === "stare" ? "" : prev)), 2200);
    }, 17000);

    const onPointerMove = (e) => {
      if (!qlippyRef.current) return;
      const r = qlippyRef.current.getBoundingClientRect();
      const dx = Math.max(-3, Math.min(3, (e.clientX - r.left - 34) / 80));
      const dy = Math.max(-3, Math.min(3, (e.clientY - r.top - 46) / 80));
      setEyeOffset({ x: dx, y: dy });
    };

    window.addEventListener("pointermove", onPointerMove);
    return () => {
      clearInterval(blinkId);
      clearInterval(stareId);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  useEffect(() => {
    const sc = starCanvasRef.current;
    if (!sc) return;
    const sx = sc.getContext("2d");
    const glyphs = Array.from("ᔑʖᓵ↸ᒷ⎓⊣⍑╎⋮ψ01⟩⊗H");
    let W = (sc.width = Math.ceil(window.innerWidth / 3));
    let H = (sc.height = Math.ceil(window.innerHeight / 3));
    let cols = Array.from({ length: Math.ceil(W / 7) }, () => Math.random() * H);
    const stars = Array.from({ length: 110 }, () => [Math.random(), Math.random() * 0.7, Math.random() * 9]);

    const onResize = () => {
      W = sc.width = Math.ceil(window.innerWidth / 3);
      H = sc.height = Math.ceil(window.innerHeight / 3);
      cols = Array.from({ length: Math.ceil(W / 7) }, () => Math.random() * H);
    };
    window.addEventListener("resize", onResize);

    let raf = 0;
    let last = 0;
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 80) return;
      last = t;
      sx.clearRect(0, 0, W, H);
      stars.forEach((s) => {
        sx.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * Math.abs(Math.sin(t / 900 + s[2]))})`;
        sx.fillRect((s[0] * W) | 0, (s[1] * H) | 0, 1, 1);
      });
      sx.font = "7px monospace";
      const rgb = relicAwake ? "255,210,122" : "63,208,138";
      cols.forEach((y, i) => {
        for (let k = 0; k < 8; k++) {
          sx.fillStyle = `rgba(${rgb},${((8 - k) / 8) * 0.3})`;
          sx.fillText(glyphs[(i * 7 + k + ((y / 7) | 0)) % glyphs.length], i * 7, y - k * 7);
        }
        cols[i] = y > H + 60 && Math.random() > 0.97 ? 0 : y + 2.5;
      });
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [relicAwake]);

  const handleSelectGate = (gate) => {
    setSelectedGate(gate);
    setTourIndex(-1);
    if (GATE_LESSONS[gate]) {
      setLesson(GATE_LESSONS[gate]);
    }
  };

  const handleUpdateGrid = (nextGrid, placedGateType = null) => {
    setGrid(nextGrid);
    setTourIndex(-1);
    if (placedGateType && GATE_LESSONS[placedGateType]) {
      setLesson(GATE_LESSONS[placedGateType]);
    }
  };

  const openApp = (id, silent = false) => {
    const nextZ = topZ + 1;
    setTopZ(nextZ);
    if (!silent && APP_LESSONS[id]) {
      setTourIndex(-1);
      setLesson(APP_LESSONS[id]);
    }
    setOpenWins((prev) => {
      const exists = prev.find((w) => w.id === id);
      if (exists) {
        return prev.map((w) => (w.id === id ? { ...w, minimized: false, z: nextZ } : w));
      }
      const def = APP_DEFS.find((d) => d.id === id) || { w: 360 };
      return [
        ...prev,
        {
          id,
          x: Math.min(140 + prev.length * 26, window.innerWidth - def.w - 20),
          y: Math.min(44 + prev.length * 22, window.innerHeight - 280),
          w: def.w,
          z: nextZ,
          minimized: false,
        },
      ];
    });
  };

  const advanceTour = () => {
    const nextStep = tourIndex + 1;
    if (nextStep >= TOUR_STEPS.length) {
      setTourIndex(-1);
      setLesson({
        heading: "Tour Complete!",
        body: "You're ready! Build any circuit on the wires and click 'Explain My Circuit' whenever you want a breakdown.",
      });
      return;
    }
    const stepData = TOUR_STEPS[nextStep];
    setTourIndex(nextStep);
    openApp(stepData.appToOpen, true);
    setLesson({ heading: stepData.heading, body: stepData.body });
  };

  const handleExplainCircuit = () => {
    setTourIndex(-1);
    setLesson(analyzeUniqueCircuit(grid, simResult));
  };

  const handleAskDoubt = async (e) => {
    e.preventDefault();
    if (!doubtText.trim() || askingAi) return;

    const q = doubtText.trim();
    setDoubtText("");
    setAskingAi(true);
    setLesson({ heading: "Qlippy is thinking…", body: `Analyzing your circuit to answer: "${q}"` });

    try {
      const answer = await askGeminiDoubt({ question: q, grid, simResult });
      setLesson({ heading: "Qlippy AI Tutor", body: answer });
    } catch (err) {
      setLesson({ heading: "AI Connection Error", body: err.message });
    } finally {
      setAskingAi(false);
    }
  };

  const handleQlippyDown = (e) => {
    e.preventDefault();
    const el = qlippyRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - r.left;
    const dy = e.clientY - r.top;
    let moved = 0;

    const onMove = (ev) => {
      moved++;
      const nx = Math.max(0, Math.min(window.innerWidth - r.width, ev.clientX - dx));
      const ny = Math.max(0, Math.min(window.innerHeight - r.height - 42, ev.clientY - dy));
      setQlippyPos({ x: nx, y: ny });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (moved < 4) {
        handleExplainCircuit();
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const focusWin = (id) => {
    const nextZ = topZ + 1;
    setTopZ(nextZ);
    setOpenWins((prev) => prev.map((w) => (w.id === id ? { ...w, z: nextZ } : w)));
  };

  const closeWin = (id) => setOpenWins((prev) => prev.filter((w) => w.id !== id));
  const minWin = (id) => setOpenWins((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));

  const startDrag = (e, id) => {
    if (e.target.tagName === "BUTTON") return;
    focusWin(id);
    const win = openWins.find((w) => w.id === id);
    if (!win) return;
    const offsetX = e.clientX - win.x;
    const offsetY = e.clientY - win.y;

    const onMove = (ev) => {
      setOpenWins((prev) =>
        prev.map((w) =>
          w.id === id
            ? {
                ...w,
                x: Math.max(0, Math.min(window.innerWidth - 120, ev.clientX - offsetX)),
                y: Math.max(0, Math.min(window.innerHeight - 90, ev.clientY - offsetY)),
              }
            : w
        )
      );
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startResize = (e, id) => {
    e.stopPropagation();
    e.preventDefault();
    focusWin(id);
    const win = openWins.find((w) => w.id === id);
    if (!win) return;
    const startX = e.clientX;
    const startW = win.w;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      setOpenWins((prev) =>
        prev.map((w) =>
          w.id === id
            ? { ...w, w: Math.max(290, Math.min(window.innerWidth - w.x - 8, startW + dx)) }
            : w
        )
      );
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const visibleDefs = APP_DEFS.filter((a) => !a.secret || relicAwake);
  const highestZ = openWins.reduce((m, w) => (!w.minimized && w.z > m ? w.z : m), 0);

  return (
    <div id="os" className={relicAwake ? "relic" : ""}>
      <canvas id="stars" ref={starCanvasRef} aria-hidden="true" />
      <div id="planet" aria-hidden="true" />
      <div id="hill" aria-hidden="true" />

      <nav id="icons" aria-label="Desktop Icons">
        {visibleDefs.map((app) => (
          <button key={app.id} className="ico" onClick={() => openApp(app.id)}>
            <b>{app.icon}</b>
            <span>{app.title}</span>
          </button>
        ))}
      </nav>

      {openWins.map((w) => {
        if (w.minimized) return null;
        const def = APP_DEFS.find((d) => d.id === w.id);
        if (!def) return null;
        const isInactive = w.z < highestZ;

        return (
          <section
            key={w.id}
            className={`win ${isInactive ? "inactive" : ""}`}
            style={{ left: w.x, top: w.y, width: w.w, zIndex: w.z }}
            onPointerDown={() => focusWin(w.id)}
          >
            <div className="tb" onPointerDown={(e) => startDrag(e, w.id)}>
              <span>{def.title}</span>
              <button onClick={() => minWin(w.id)} aria-label="Minimize">_</button>
              <button className="x" onClick={() => closeWin(w.id)} aria-label="Close">×</button>
            </div>
            <div className="body">
              {w.id === "composer" && (
                <CircuitComposer
                  grid={grid}
                  setGrid={handleUpdateGrid}
                  selectedGate={selectedGate}
                  setSelectedGate={handleSelectGate}
                  theta={theta}
                  setTheta={setTheta}
                  onOpenDecomposer={() => openApp("decomposer")}
                />
              )}
              {w.id === "bloch" && <BlochSphereApp simResult={simResult} />}
              {w.id === "state" && <StateInspector simResult={simResult} />}
              {w.id === "decomposer" && <GateDecomposer selectedGate={selectedGate} theta={theta} />}
              {w.id === "measure" && <MeasurementLab simResult={simResult} noise={noise} />}
              {w.id === "experiments" && (
                <ExperimentsApp
                  setGrid={(nextGrid, presetName) => {
                    setGrid(nextGrid);
                    const freshResult = simulateCircuit(nextGrid, 3);
                    setLesson({
                      heading: `Loaded: ${presetName}`,
                      body: analyzeUniqueCircuit(nextGrid, freshResult).body,
                    });
                  }}
                />
              )}
              {w.id === "relic" && <RelicApp noise={noise} setNoise={setNoise} />}
            </div>

            <div className="resize-handle-e" onPointerDown={(e) => startResize(e, w.id)} />
            <div className="resize-handle-se" onPointerDown={(e) => startResize(e, w.id)} />
          </section>
        );
      })}

      <div
        id="q"
        ref={qlippyRef}
        className={qlippyAnim}
        style={
          qlippyPos
            ? { left: qlippyPos.x, top: qlippyPos.y, right: "auto", bottom: "auto" }
            : undefined
        }
      >
        <div id="bub" role="status" aria-live="polite">
          <b className="h">{lesson.heading}</b>
          <div style={{ fontSize: 12.5 }}>{lesson.body}</div>

          <form onSubmit={handleAskDoubt} style={{ display: "flex", gap: 4, marginTop: 7 }}>
            <input
              type="text"
              placeholder="Ask Qlippy any quantum doubt..."
              value={doubtText}
              onChange={(e) => setDoubtText(e.target.value)}
              style={{
                flex: 1,
                padding: "4px 6px",
                fontSize: 11.5,
                borderRadius: 4,
                border: "1px solid #7a8bb8",
              }}
            />
            <button
              type="submit"
              className="btn"
              disabled={askingAi}
              style={{ padding: "3px 8px", fontSize: 11.5 }}
            >
              {askingAi ? "…" : "Ask"}
            </button>
          </form>

          <div className="row" style={{ marginTop: 6, gap: 5 }}>
            <button className="btn" style={{ padding: "3px 8px", fontSize: 11.5 }} onClick={handleExplainCircuit}>
              Explain My Circuit
            </button>
            <button className="btn" style={{ padding: "3px 8px", fontSize: 11.5 }} onClick={advanceTour}>
              {tourIndex >= 0 ? `Next (${tourIndex + 1}/${TOUR_STEPS.length}) →` : "Guided Tour"}
            </button>
          </div>
        </div>

        <svg
          viewBox="0 0 64 80"
          role="img"
          aria-label="Qlippy, the quantum tutor. Drag to move or click to explain circuit."
          onPointerDown={handleQlippyDown}
        >
          <defs>
            <radialGradient id="qg" cx=".35" cy=".3">
              <stop offset="0" stopColor="#8fc0ff" />
              <stop offset=".55" stopColor="#1d5fd1" />
              <stop offset="1" stopColor="#0a2a70" />
            </radialGradient>
            <radialGradient id="ag" cx=".4" cy=".35">
              <stop offset="0" stopColor="#2a3a24" />
              <stop offset="1" stopColor="#050805" />
            </radialGradient>
            <clipPath id="c1">
              <ellipse cx="22" cy="44" rx="7" ry="8.5" />
            </clipPath>
            <clipPath id="c2">
              <ellipse cx="42" cy="42.5" rx="6" ry="7.5" />
            </clipPath>
            <clipPath id="c3">
              <ellipse cx="32" cy="46" rx="12" ry="8" />
            </clipPath>
          </defs>

          <g className="nice">
            <g transform="rotate(-9 32 26)">
              <line x1="32" y1="26" x2="32" y2="6" stroke="#f2b37c" strokeWidth="3" />
              <path d="M26 12 32 3 38 12" fill="#f2b37c" />
            </g>
            <circle cx="32" cy="50" r="26" fill="url(#qg)" stroke="#9cc4ff" strokeWidth="1.5" />
            <ellipse
              cx="32"
              cy="50"
              rx="26"
              ry="8"
              fill="none"
              stroke="#9cc4ff88"
              strokeDasharray="4 4"
            />
            <g clipPath="url(#c1)">
              <ellipse cx="22" cy="44" rx="7" ry="8.5" fill="#f4efe4" />
              <circle
                className="pup"
                cx="22"
                cy="45"
                r="2.8"
                fill="#16110c"
                transform={`translate(${eyeOffset.x} ${eyeOffset.y})`}
              />
              <rect className="lid" x="14" y="35.5" width="16" height="17" fill="#1a4fb8" />
            </g>
            <g clipPath="url(#c2)">
              <ellipse cx="42" cy="42.5" rx="6" ry="7.5" fill="#f4efe4" />
              <circle
                className="pup"
                cx="42"
                cy="43.5"
                r="2.5"
                fill="#16110c"
                transform={`translate(${eyeOffset.x} ${eyeOffset.y})`}
              />
              <rect className="lid" x="35" y="35" width="14" height="15" fill="#1a4fb8" />
            </g>
            <path
              d="M23 60 Q33 62.5 41 58.5"
              fill="none"
              stroke="#0a2a70"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>

          <g className="alien">
            <path d="M32 24 22 4M32 24 32 2M32 24 42 4" stroke="#3fd08a" strokeWidth="1.6" />
            <circle cx="32" cy="50" r="26" fill="url(#ag)" stroke="#3fd08a" strokeWidth="1.5" />
            <g clipPath="url(#c3)">
              <ellipse cx="32" cy="46" rx="12" ry="8" fill="#ffd27a" />
              <rect
                className="pup"
                x="30.8"
                y="40"
                width="2.4"
                height="12"
                rx="1.2"
                fill="#120804"
                transform={`translate(${eyeOffset.x} ${eyeOffset.y})`}
              />
              <rect className="lid" x="19" y="37.5" width="26" height="17" fill="#0e140c" />
            </g>
            <path d="M22 62h20" stroke="#3fd08a66" />
          </g>
        </svg>
      </div>

      <div id="bar">
        <button id="start" onClick={advanceTour}>
          {tourIndex >= 0 ? `Tour (${tourIndex + 1}/${TOUR_STEPS.length})` : "tour"}
        </button>
        <div id="tasks">
          {openWins.map((w) => {
            const def = APP_DEFS.find((d) => d.id === w.id);
            return (
              <button
                key={w.id}
                className={!w.minimized ? "on" : ""}
                onClick={() => openApp(w.id)}
              >
                {def?.title}
              </button>
            );
          })}
        </div>
        <button id="osoff" onClick={onShutdown} title="Return to void">⏻</button>
        <div id="clock">{clock}</div>
      </div>
    </div>
  );
}