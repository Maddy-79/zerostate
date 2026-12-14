import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { soundEngine } from "../engine/soundEngine.js";

const GLYPHS = Array.from("ᔑʖᓵ↸ᒷ⎓⊣⍑╎⋮ꖌꖎᒲリ𝙹!¡ᑑ∷ᓭℸ⚍⍊∴⨅");
const Q_SYMBOLS = ["ψ", "ħ", "|0⟩", "|1⟩", "|+⟩", "⟨ψ|", "⊗", "H", "σₓ", "†", "φ", "∑"];
const SCREEN_COLORS = ["#ffb347", "#7fe7ff", "#c9a2ff", "#9dff9a"];

function centerMesh(mesh) {
  mesh.geometry.computeBoundingBox();
  const center = new THREE.Vector3();
  mesh.geometry.boundingBox.getCenter(center);
  mesh.geometry.translate(-center.x, -center.y, -center.z);
  mesh.position.add(center);
}

export default function VoidBootScreen({
  unlocked,
  onToggleUnlock,
  onBoot,
  soundOn,
  onToggleSound,
}) {
  const canvasRef = useRef(null);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [stickerUrl, setStickerUrl] = useState("");
  const [loadingModel, setLoadingModel] = useState(true);

  const stateRef = useRef({
    yaw: 0,
    yawV: 0,
    col: 0,
    mode: unlocked ? "secret" : "normal",
    modeT: 0,
    superT: 0,
    booting: false,
    bootT: 0,
    unlocked,
  });

  useEffect(() => {
    stateRef.current.unlocked = unlocked;
    stateRef.current.mode = unlocked ? "secret" : "normal";
  }, [unlocked]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    const scene = new THREE.Scene();
    const CZ = 0.52;
    const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.01, 10);
    camera.position.set(0, 0.005, CZ);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const torch = new THREE.PointLight(0xffd9b0, 1.8, 0.35, 1.6);
    torch.position.set(0.08, 0.06, 0.09);
    scene.add(torch);

    const rim = new THREE.PointLight(0x7f6cff, 0.4, 2);
    rim.position.set(-0.2, 0.08, -0.2);
    scene.add(rim);
    scene.add(new THREE.HemisphereLight(0x9aa6ff, 0x120a18, 0.25));

    const pivot = new THREE.Group();
    pivot.rotation.y = Math.PI;
    scene.add(pivot);

    // Screen Canvas Texture
    const fc = document.createElement("canvas");
    fc.width = 256;
    fc.height = 144;
    const fx = fc.getContext("2d");
    const screenTex = new THREE.CanvasTexture(fc);
    screenTex.colorSpace = THREE.SRGBColorSpace;

    // Sticker Texture
    const sc = document.createElement("canvas");
    sc.width = 256;
    sc.height = 160;
    const sx = sc.getContext("2d");
    sx.fillStyle = "#f3e6bd";
    sx.fillRect(0, 0, 256, 160);
    sx.strokeStyle = "#2b1d12";
    sx.lineWidth = 4;
    sx.beginPath();
    sx.arc(68, 82, 48, 0, Math.PI * 2);
    sx.stroke();
    sx.strokeStyle = "#d4561e";
    sx.beginPath();
    sx.moveTo(68, 82);
    sx.lineTo(68, 28);
    sx.stroke();
    sx.fillStyle = "#2b1d12";
    sx.font = "bold 42px VT323, monospace";
    sx.fillText("|0⟩", 132, 70);
    sx.font = "22px VT323, monospace";
    sx.fillText("spin up • zero state", 132, 108);
    const stickerTex = new THREE.CanvasTexture(sc);
    stickerTex.colorSpace = THREE.SRGBColorSpace;
    setStickerUrl(sc.toDataURL());

    let screenMesh = null;
    let knobMesh = null;
    let copperBtn = null;
    let secretBtn = null;
    let stickerMesh = null;
    let kTarget = 0;
    let kAng = 0;
    let press = 0;
    let sPress = 0;

    const loader = new GLTFLoader();
    loader.load(
      "/retro-computer.glb",
      (gltf) => {
        const inner = gltf.scene;
        let darkMat = null;

        inner.traverse((o) => {
          if (o.isCamera) o.visible = false;
          if (!o.isMesh) return;
          const m = o.material;
          m.envMapIntensity = 0.2;
          if (m.name === "polished copper") {
            copperBtn = o;
            centerMesh(o);
            m.envMapIntensity = 0.6;
            m.color.setRGB(1, 0.5, 0.25);
            m.roughness = 0.14;
          }
          if (m.name === "cream soft touch plastic") {
            knobMesh = o;
            centerMesh(o);
          }
          if (m.name === "black low gloss plastic") {
            darkMat = m;
          }
        });

        inner.position.z = -0.03;

        if (knobMesh) {
          const ind = new THREE.Mesh(
            new THREE.BoxGeometry(0.0012, 0.0038, 0.0008),
            darkMat || new THREE.MeshStandardMaterial({ color: 0x151515 })
          );
          ind.position.set(0, 0.0022, -0.0034);
          knobMesh.add(ind);
        }

        // Secret red button on the back
        secretBtn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 24),
          new THREE.MeshStandardMaterial({ color: 0x8a1f22, roughness: 0.45, metalness: 0.2 })
        );
        secretBtn.rotation.x = Math.PI / 2;
        secretBtn.position.set(0, -0.014, 0.06);
        inner.add(secretBtn);

        // Bloch sticker on front-right bezel
        stickerMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(0.019, 0.0126),
          new THREE.MeshBasicMaterial({ map: stickerTex })
        );
        stickerMesh.position.set(-0.0385, -0.031, -0.0003);
        stickerMesh.rotation.set(0, Math.PI, 0.08);
        inner.add(stickerMesh);

        // CRT Display plane
        screenMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(0.08, 0.045),
          new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })
        );
        screenMesh.position.set(0, 0.0095, 0.0018 - 0.03);
        screenMesh.rotation.y = Math.PI;

        pivot.add(inner, screenMesh);
        setLoadingModel(false);
      },
      undefined,
      (err) => {
        console.error("Failed to load /retro-computer.glb:", err);
        setLoadingModel(false);
      }
    );

    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const mouse = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };
    let dragging = false;
    let lastX = 0;
    let moved = 0;
    let downObj = null;

    const pick = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      ray.setFromCamera(pointer, camera);
      const targets = [screenMesh, knobMesh, copperBtn, secretBtn, stickerMesh].filter(Boolean);
      return ray.intersectObjects(targets, false)[0]?.object || null;
    };

    const onDown = (e) => {
      dragging = true;
      lastX = e.clientX;
      moved = 0;
      downObj = pick(e);
    };

    const onMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      if (dragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        moved += Math.abs(dx);
        stateRef.current.yawV = dx * 0.012;
        stateRef.current.yaw += stateRef.current.yawV;
      } else {
        canvas.style.cursor = pick(e) ? "pointer" : "grab";
      }
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      if (moved < 6 && downObj) {
        const st = stateRef.current;
        if (downObj === screenMesh && !st.booting) {
          st.booting = true;
          st.bootT = 0;
          st.mode = "happy";
          soundEngine.sfx("boot");
        } else if (downObj === knobMesh) {
          kTarget -= Math.PI / 2;
          st.col = (st.col + 1) % SCREEN_COLORS.length;
          st.mode = "happy";
          st.modeT = 0.8;
          soundEngine.sfx("tick");
        } else if (downObj === copperBtn) {
          press = 1;
          st.superT = 1.4;
          soundEngine.sfx("super");
        } else if (downObj === secretBtn) {
          sPress = 1;
          soundEngine.sfx("secret");
          onToggleUnlock(!st.unlocked);
        } else if (downObj === stickerMesh) {
          soundEngine.sfx("peel");
          setStickerOpen(true);
        }
      }
      downObj = null;
    };

    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let last = performance.now();
    let blink = 0;
    let nextBlink = 2.5;
    const tv = new THREE.Vector3();

    const drawFace = (t) => {
      const st = stateRef.current;
      const c = st.unlocked ? "#ffd27a" : SCREEN_COLORS[st.col];
      fx.fillStyle = "#120a06";
      fx.fillRect(0, 0, 256, 144);
      const grad = fx.createRadialGradient(128, 72, 10, 128, 72, 145);
      grad.addColorStop(0, c + "33");
      grad.addColorStop(1, "#0000");
      fx.fillStyle = grad;
      fx.fillRect(0, 0, 256, 144);

      const renderEyes = (ox, alpha) => {
        fx.globalAlpha = alpha;
        const lx = 128 + look.x * 24 + ox;
        const ly = 70 - look.y * 16;
        if (st.mode === "secret") {
          fx.fillStyle = c;
          fx.font = "64px VT323, monospace";
          fx.textAlign = "center";
          fx.fillText("|ψ⟩", lx, ly + 20);
          fx.textAlign = "start";
        } else if (st.mode === "happy") {
          fx.strokeStyle = c;
          fx.lineWidth = 7;
          [-38, 38].forEach((d) => {
            fx.beginPath();
            fx.moveTo(lx + d - 14, ly + 8);
            fx.lineTo(lx + d, ly - 8);
            fx.lineTo(lx + d + 14, ly + 8);
            fx.stroke();
          });
        } else {
          const h = blink > 0 ? 4 : 38;
          fx.fillStyle = c;
          fx.fillRect(lx - 49, ly - h / 2, 22, h);
          fx.fillRect(lx + 27, ly - h / 2, 22, h);
        }
        fx.globalAlpha = 1;
      };

      if (st.superT > 0) {
        const j = Math.sin(t * 40) * 6;
        renderEyes(-18 + j, 0.5);
        renderEyes(18 - j, 0.5);
      } else {
        renderEyes(0, 1);
      }

      fx.fillStyle = "rgba(0,0,0,0.28)";
      for (let y = Math.floor(t * 20) % 3; y < 144; y += 3) {
        fx.fillRect(0, y, 256, 1);
      }
      screenTex.needsUpdate = true;
    };

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - last) / 1000, 0.05);
      const t = now / 1000;
      last = now;
      const st = stateRef.current;

      look.x += (mouse.x - look.x) * 0.08;
      look.y += (mouse.y - look.y) * 0.08;

      ray.setFromCamera(pointer.set(mouse.x, mouse.y), camera);
      ray.ray.at((0.075 - camera.position.z) / ray.ray.direction.z, tv);
      torch.position.lerp(tv, 0.15);

      nextBlink -= dt;
      if (nextBlink < 0) {
        blink = 0.12;
        nextBlink = 2 + Math.random() * 4;
      }
      blink -= dt;

      if (st.modeT > 0) {
        st.modeT -= dt;
        if (st.modeT <= 0) st.mode = st.unlocked ? "secret" : "normal";
      }
      if (st.superT > 0) st.superT -= dt;

      if (!dragging) {
        st.yawV *= 0.94;
        st.yaw += st.yawV;
      }

      pivot.position.y = Math.sin(t * 1.3) * 0.004;
      pivot.rotation.y = Math.PI + st.yaw + look.x * 0.25;
      pivot.rotation.x = -look.y * 0.12;

      if (knobMesh) {
        kAng += (kTarget - kAng) * 0.15;
        knobMesh.rotation.z = kAng;
      }
      if (copperBtn) {
        press = Math.max(0, press - dt * 4);
        copperBtn.userData.z0 ??= copperBtn.position.z;
        copperBtn.position.z = copperBtn.userData.z0 + press * 0.0015;
      }
      if (secretBtn) {
        sPress = Math.max(0, sPress - dt * 4);
        secretBtn.userData.z0 ??= secretBtn.position.z;
        secretBtn.position.z = secretBtn.userData.z0 + sPress * 0.0012;
      }

      if (st.booting) {
        st.bootT += dt;
        const k = Math.min(st.bootT / 1.1, 1);
        camera.position.z = CZ - k * (CZ - 0.05);
        if (k >= 1) {
          st.booting = false;
          onBoot();
          return;
        }
      }

      if (screenMesh) drawFace(t);
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", onResize);
      pmrem.dispose();
      renderer.dispose();
    };
  }, [onBoot, onToggleUnlock]);

  const glyphs = useRef(
    Array.from({ length: 24 }, (_, i) => ({
      id: i,
      char: Math.random() < 0.35 ? Q_SYMBOLS[i % Q_SYMBOLS.length] : GLYPHS[i % GLYPHS.length],
      left: `${(i * 17) % 96}%`,
      top: `${(i * 29) % 92}%`,
      size: `${12 + (i % 7)}px`,
      dx: `${((i % 5) - 2) * 35}px`,
      dy: `${((i % 3) - 1) * 35}px`,
      r: `${((i % 4) - 2) * 20}deg`,
      dur: `${32 + (i % 15)}s`,
    }))
  );

  return (
    <>
      <div className={`glyphs ${unlocked ? "awake" : ""}`} aria-hidden="true">
        {glyphs.current.map((g) => (
          <span
            key={g.id}
            style={{
              left: g.left,
              top: g.top,
              fontSize: g.size,
              opacity: 0.14,
              animationDuration: g.dur,
              "--dx": g.dx,
              "--dy": g.dy,
              "--r": g.r,
            }}
          >
            {g.char}
          </span>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        className="void-canvas"
        tabIndex={0}
        aria-label="Floating retro computer. Drag to spin. Click screen to boot."
      />

      {loadingModel && (
        <div style={{ position: "fixed", inset: 0, display: "grid", placeItems: "center", fontSize: 24 }}>
          waking up…
        </div>
      )}

      <header className="title-header">
        <h1>ketbox</h1>
        <p>a zero state machine • track 7</p>
      </header>

      <button className="snd-btn" onClick={onToggleSound} aria-pressed={soundOn}>
        {soundOn ? "sound on" : "sound off"}
      </button>

      <p className="hint">
        {unlocked
          ? "Something woke up. Click the screen to enter."
          : "Drag to spin • Turn knob • Click screen to start."}
      </p>

      {stickerOpen && (
        <div className="peek-modal" onClick={() => setStickerOpen(false)}>
          <img src={stickerUrl} alt="Zero State Bloch sphere sticker" />
          <button onClick={() => setStickerOpen(false)}>Put it back</button>
        </div>
      )}
    </>
  );
}