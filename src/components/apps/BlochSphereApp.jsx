import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { getBlochVector } from "../../engine/quantumEngine.js";

export default function BlochSphereApp({ simResult }) {
  const [selectedQubit, setSelectedQubit] = useState(0);
  const mountRef = useRef(null);
  const arrowRef = useRef(null);

  const bloch = getBlochVector(simResult.re, simResult.im, selectedQubit, 3);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = 310;
    const height = 220;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(2.1, 1.5, 2.3);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Wireframe Sphere
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x3b6ef5, wireframe: true, transparent: true, opacity: 0.25 })
    );
    scene.add(sphere);

    // Equator Ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.99, 1.01, 48),
      new THREE.MeshBasicMaterial({ color: 0x3fd08a, side: THREE.DoubleSide })
    );
    ring.rotation.x = Math.PI / 2;
    scene.add(ring);

    // Z-axis (|0> North to |1> South)
    const zMat = new THREE.LineBasicMaterial({ color: 0x8a99c0 });
    const zGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -1.2, 0),
      new THREE.Vector3(0, 1.2, 0),
    ]);
    scene.add(new THREE.Line(zGeo, zMat));

    // State Vector Arrow
    const arrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 0),
      1,
      0xf28c52,
      0.22,
      0.14
    );
    scene.add(arrow);
    arrowRef.current = arrow;

    let raf = 0;
    const renderLoop = () => {
      raf = requestAnimationFrame(renderLoop);
      sphere.rotation.y += 0.004;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, []);

  // Sync arrow orientation whenever statevector or selected qubit updates
  useEffect(() => {
    const arrow = arrowRef.current;
    if (!arrow) return;
    // Map Bloch (x, y, z) -> Three.js (x, z, y) so +Z is North Pole (up)
    const dir = new THREE.Vector3(bloch.x, bloch.z, bloch.y);
    const len = dir.length();
    if (len < 0.03) {
      arrow.setLength(0.05);
    } else {
      arrow.setDirection(dir.normalize());
      arrow.setLength(Math.min(1, len), 0.22, 0.14);
    }
  }, [bloch.x, bloch.y, bloch.z]);

  return (
    <div>
      <div className="row" style={{ marginTop: 0, marginBottom: 8 }}>
        {[0, 1, 2].map((q) => (
          <button
            key={q}
            className={`btn ${selectedQubit === q ? "sel" : ""}`}
            onClick={() => setSelectedQubit(q)}
          >
            Qubit q{q}
          </button>
        ))}
      </div>

      <div
        ref={mountRef}
        style={{
          background: "#0a0f24",
          borderRadius: 6,
          display: "grid",
          placeItems: "center",
          border: "1px solid #2b4480",
        }}
      />

      <p className="note" style={{ marginTop: 8 }}>
        North Pole = <b>|0⟩</b> • South Pole = <b>|1⟩</b> • Equator = <b>|+⟩ / |-⟩</b>
        <br />
        Vector: ({bloch.x.toFixed(2)}, {bloch.y.toFixed(2)}, {bloch.z.toFixed(2)})
        {bloch.isEntangled && (
          <span style={{ display: "block", color: "#d1401d", fontWeight: "bold", marginTop: 4 }}>
            ⚠ Qubit q{selectedQubit} is ENTANGLED — reduced Bloch vector shrinks inside the sphere!
          </span>
        )}
      </p>
    </div>
  );
}