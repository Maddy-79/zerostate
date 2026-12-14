const MODEL_URL = 'Quantum_Retro_Computer_GLB.glb';

// Drifting glyphs
const GL = '⟟⏃⎎⌇⍜⏚⟒⌰⍀⊑⋏⟊⎅☊⍙⏁⋔⌿⍾⟓⋉⌖⍦⎐⟁';
const gw = document.getElementById('glyphs');

for (let i = 0; i < 34; i++) {
  const e = document.createElement('span');
  e.textContent = GL[Math.random() * GL.length | 0];
  e.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;font-size:${10 + Math.random() * 7}px;opacity:${0.06 + Math.random() * 0.14};animation-duration:${30 + Math.random() * 40}s;--dx:${(Math.random() - 0.5) * 120}px;--dy:${(Math.random() - 0.5) * 120}px;--r:${(Math.random() - 0.5) * 90}deg`;
  gw.appendChild(e);
}

const cv = document.getElementById('c');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.outputEncoding = THREE.sRGBEncoding;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.3;

const S = new THREE.Scene();
const C = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
const CZ = 0.52;
C.position.set(0, 0.005, CZ);

S.environment = new THREE.PMREMGenerator(R).fromScene(new THREE.RoomEnvironment(), 0.04).texture;

const key = new THREE.PointLight(0xffd2a0, 1.1, 2);
key.position.set(0.18, 0.14, 0.3);
S.add(key);

const rim = new THREE.PointLight(0x9a6cff, 1.2, 2);
rim.position.set(-0.2, 0.05, -0.2);
S.add(rim);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Aging shader: blotchy grime + roughness wear, optional patina tint
function age(m, amt, tint) {
  m.onBeforeCompile = s => {
    s.uniforms.uAge = { value: amt };
    s.uniforms.uTint = { value: new THREE.Color(tint || 0) };
    s.uniforms.uT = { value: tint ? 1 : 0 };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vP;uniform float uAge,uT;uniform vec3 uTint;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat bl=n3(vP*120.);diffuseColor.rgb*=1.-uAge*.55*smoothstep(.45,.85,bl);diffuseColor.rgb=mix(diffuseColor.rgb,uTint,uT*uAge*smoothstep(.62,.9,n3(vP*260.+7.)));')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(n3(vP*180.)*.6+n3(vP*900.)*.4-.4)*uAge,0.,1.);');
  };
  m.needsUpdate = true;
}

const fc = document.createElement('canvas');
fc.width = 256;
fc.height = 144;
const fx = fc.getContext('2d');

const tex = new THREE.CanvasTexture(fc);
tex.encoding = THREE.sRGBEncoding;

const COLS = ['#ffb347', '#7fe7ff', '#c9a2ff', '#9dff9a'];
let col = 0;

const pivot = new THREE.Group();
S.add(pivot);

let screen, knob, button, secret;
let unlocked = false;
let mouse = { x: 0, y: 0 };
let look = { x: 0, y: 0 };
let yaw = 0, yawV = 0;
let mode = 'normal', modeT = 0;
let blink = 0, nextBlink = 2, nextStare = 9;
let hover = null;
let booting = 0, bootT = 0;
let kAng = 0, kTarget = 0;
let press = 0, sPress = 0, superT = 0;

function centerMesh(m) {
  m.geometry.computeBoundingBox();
  const c = new THREE.Vector3();
  m.geometry.boundingBox.getCenter(c);
  m.geometry.translate(-c.x, -c.y, -c.z);
  m.position.add(c);
}

function stickerTex() {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#ecdca8';
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(160, 0);
  x.lineTo(192, 32);
  x.lineTo(192, 128);
  x.lineTo(0, 128);
  x.fill();

  x.fillStyle = '#c9b887';
  x.beginPath();
  x.moveTo(160, 0);
  x.lineTo(160, 32);
  x.lineTo(192, 32);
  x.fill();

  x.fillStyle = '#3a2a1a';
  x.font = 'bold 40px VT323,monospace';
  x.fillText('Q-01', 14, 52);
  x.font = '24px VT323,monospace';
  x.fillText('handle with', 14, 84);
  x.fillText('superposition', 14, 108);

  for (let i = 0; i < 300; i++) {
    x.fillStyle = `rgba(90,60,20,${Math.random() * 0.12})`;
    x.fillRect(Math.random() * 192, Math.random() * 128, 2, 2);
  }

  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
}

new THREE.GLTFLoader().load(
  MODEL_URL,
  g => {
    const inner = g.scene;
    let darkMat;

    inner.traverse(o => {
      if (o.isCamera) o.visible = false;
      if (!o.isMesh) return;
      const m = o.material;
      const n = m.name;
      if (n === 'matte steel') {
        m.envMapIntensity = 0.85;
        age(m, 0.9);
      }
      if (n === 'polished copper') {
        button = o;
        centerMesh(o);
        m.envMapIntensity = 2.4;
        m.color.setRGB(1, 0.62, 0.38);
        age(m, 0.7, 0x3f8f76);
      }
      if (n === 'cream soft touch plastic') {
        knob = o;
        centerMesh(o);
        age(m, 0.6);
      }
      if (n === 'black low gloss plastic') darkMat = m;
    });

    inner.position.z = -0.03;
    pivot.rotation.y = Math.PI;

    const dm = darkMat || new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 });

    // Side vents
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const v = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0028, 0.034), dm);
        v.position.set(sx * 0.0501, 0.02 - i * 0.007, 0.03);
        inner.add(v);
      }
    }

    // Knob indicator
    if (knob) {
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0038, 0.0008), dm);
      ind.position.set(0, 0.0022, -0.0034);
      knob.add(ind);
    }

    // Secret button on the back
    secret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 24),
      new THREE.MeshStandardMaterial({ color: 0x8a1f22, roughness: 0.45, metalness: 0.2 })
    );
    age(secret.material, 0.6);
    secret.rotation.x = Math.PI / 2;
    secret.position.set(0.03, -0.028, 0.0608);
    inner.add(secret);

    // Sticker, bottom-right as seen from the front, stuck on a bit crooked
    const st = new THREE.Mesh(
      new THREE.PlaneGeometry(0.016, 0.0107),
      new THREE.MeshStandardMaterial({ map: stickerTex(), roughness: 0.8, transparent: true })
    );
    st.position.set(-0.039, -0.031, -0.0003);
    st.rotation.set(0, Math.PI, 0.13);
    inner.add(st);

    screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.08, 0.045),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    screen.position.set(0, 0.0095, 0.0018 - 0.03);
    screen.rotation.y = Math.PI;
    pivot.add(inner, screen);

    const glow = new THREE.PointLight(0xffb347, 0.25, 0.25);
    glow.position.set(0, 0.01, -0.06);
    pivot.add(glow);
    pivot.userData.glow = glow;

    const loadEl = document.getElementById('load');
    if (loadEl) loadEl.remove();
  },
  undefined,
  err => {
    console.error('Failed to load GLB:', err);
    const loadEl = document.getElementById('load');
    if (loadEl) loadEl.textContent = 'could not load model';
  }
);

function eye(x, y, h, c) {
  fx.fillStyle = c;
  fx.fillRect(x - 11, y - h / 2, 22, h);
}

function face(c, ox, oy, a) {
  fx.globalAlpha = a;
  const lx = 128 + look.x * 26 + ox;
  const ly = 70 - look.y * 16 + oy;

  if (mode === 'secret') {
    fx.fillStyle = c;
    fx.font = '64px VT323,monospace';
    fx.textAlign = 'center';
    fx.fillText('|ψ⟩', lx, ly + 20);
    fx.textAlign = 'start';
  } else if (mode === 'happy') {
    fx.strokeStyle = c;
    fx.lineWidth = 7;
    [-38, 38].forEach(d => {
      fx.beginPath();
      fx.moveTo(lx + d - 14, ly + 8);
      fx.lineTo(lx + d, ly - 8);
      fx.lineTo(lx + d + 14, ly + 8);
      fx.stroke();
    });
  } else {
    let h = mode === 'stare' ? 5 : mode === 'sleepy' ? 10 : 38;
    h *= blink > 0 ? 0.1 : 1;
    eye(lx - 38, ly, h, c);
    eye(lx + 38, ly, h, c);
    if (mode === 'stare') {
      fx.fillRect(lx - 50, ly - 14, 24, 4);
      fx.fillRect(lx + 26, ly - 14, 24, 4);
    }
  }

  fx.globalAlpha = 1;
}

function draw(t) {
  const c = unlocked ? '#ffd27a' : COLS[col];
  fx.fillStyle = '#120a06';
  fx.fillRect(0, 0, 256, 144);

  const g = fx.createRadialGradient(128, 72, 10, 128, 72, 150);
  g.addColorStop(0, c + '33');
  g.addColorStop(1, '#0000');
  fx.fillStyle = g;
  fx.fillRect(0, 0, 256, 144);

  if (superT > 0) {
    const j = Math.sin(t * 40) * 6;
    face(c, -18 + j, 0, 0.5);
    face(c, 18 - j, 0, 0.5);
  } else {
    face(c, 0, 0, 1);
  }

  fx.fillStyle = 'rgba(0,0,0,.28)';
  for (let y = ((t * 20) | 0) % 3; y < 144; y += 3) {
    fx.fillRect(0, y, 256, 1);
  }

  tex.needsUpdate = true;
}

const ray = new THREE.Raycaster();
const v2 = new THREE.Vector2();

function pick(e) {
  v2.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(v2, C);
  const h = ray.intersectObjects([screen, knob, button, secret].filter(Boolean), false)[0];
  return h && h.object;
}

let down = null;

cv.addEventListener('pointerdown', e => {
  if (booting) return;
  down = { x: e.clientX, last: e.clientX, moved: 0, obj: pick(e), k0: kTarget };
  cv.setPointerCapture(e.pointerId);
});

addEventListener('pointermove', e => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / innerHeight) * 2 + 1;
  if (down) {
    const dx = e.clientX - down.last;
    down.last = e.clientX;
    down.moved += Math.abs(dx);
    if (down.obj === knob) {
      kTarget = down.k0 - (e.clientX - down.x) * 0.03;
      setCol();
    } else {
      yawV = dx * 0.012;
      yaw += yawV;
    }
  } else {
    hover = pick(e);
    cv.style.cursor = hover ? 'pointer' : 'grab';
  }
});

addEventListener('pointerup', e => {
  if (!down) return;
  const d = down;
  down = null;
  if (d.moved < 6) act(d.obj);
});

cv.addEventListener('keydown', e => {
  if (e.key === 'Enter') act(screen);
  if (e.key === 'k') act(knob);
  if (e.key === 'b') act(button);
  if (e.key === 'ArrowLeft') yaw -= 0.3;
  if (e.key === 'ArrowRight') yaw += 0.3;
});

function setCol() {
  const n = COLS.length;
  col = ((Math.round(-kTarget / (Math.PI / 2)) % n) + n) % n;
}

function act(o) {
  if (!o || booting) return;
  if (o === screen) {
    booting = 1;
    bootT = 0;
    mode = 'happy';
  }
  if (o === knob) {
    kTarget -= Math.PI / 2;
    setCol();
    mode = 'happy';
    modeT = 0.8;
  }
  if (o === button) {
    press = 1;
    superT = 1.4;
  }
  if (o === secret) {
    sPress = 1;
    unlocked = !unlocked;
    gw.classList.toggle('awake', unlocked);
    mode = unlocked ? 'secret' : 'stare';
    modeT = unlocked ? 0 : 1.2;
    document.getElementById('hint').textContent = unlocked
      ? 'Something woke up.'
      : 'Click the screen to start. Drag to look around it.';
  }
}

document.getElementById('back').onclick = () => {
  document.getElementById('boot').classList.remove('on');
  booting = 0;
  mode = unlocked ? 'secret' : 'normal';
};

function size() {
  R.setSize(innerWidth, innerHeight, false);
  C.aspect = innerWidth / innerHeight;
  C.fov = C.aspect < 0.8 ? 48 : 30;
  C.updateProjectionMatrix();
}

addEventListener('resize', size);
size();

let last = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.05);
  const t = now / 1000;
  last = now;
  if (!screen) return;

  look.x += (mouse.x - look.x) * 0.08;
  look.y += (mouse.y - look.y) * 0.08;

  nextBlink -= dt;
  if (nextBlink < 0) {
    blink = 0.12;
    nextBlink = 2 + Math.random() * 4;
  }
  blink -= dt;

  if (modeT > 0) {
    modeT -= dt;
    if (modeT <= 0) mode = unlocked ? 'secret' : 'normal';
  }

  nextStare -= dt;
  if (nextStare < 0 && !booting && !unlocked) {
    mode = 'stare';
    modeT = 1.6;
    nextStare = 10 + Math.random() * 10;
  }

  if (!unlocked) {
    if (hover === screen && mode === 'normal') mode = 'happy';
    else if (hover !== screen && mode === 'happy' && modeT <= 0 && !booting) mode = 'normal';
  }

  if (superT > 0) {
    superT -= dt;
    if (superT <= 0) {
      mode = Math.random() < 0.5 ? 'happy' : 'sleepy';
      modeT = 1.5;
    }
  }

  if (!down) {
    yawV *= 0.94;
    yaw += yawV;
  }

  const f = reduce ? 0 : 1;
  pivot.position.y = Math.sin(t * 1.3) * 0.004 * f;
  pivot.rotation.y = Math.PI + yaw + look.x * 0.25 + Math.sin(t * 0.7) * 0.05 * f;
  pivot.rotation.x = -look.y * 0.12 + Math.sin(t * 0.9) * 0.03 * f;
  pivot.rotation.z = Math.sin(t * 0.6) * 0.02 * f;

  if (knob) {
    kAng += (kTarget - kAng) * 0.15;
    knob.rotation.z = kAng;
  }

  if (button) {
    press = Math.max(0, press - dt * 4);
    button.userData.z0 ??= button.position.z;
    button.position.z = button.userData.z0 + press * 0.0015;
  }

  if (secret) {
    sPress = Math.max(0, sPress - dt * 4);
    secret.position.z = 0.0608 - sPress * 0.0012;
  }

  pivot.userData.glow.color.set(unlocked ? '#ffd27a' : COLS[col]);
  pivot.userData.glow.intensity = 0.22 + Math.sin(t * 3) * 0.04;

  if (booting) {
    bootT += dt;
    const k = Math.min(bootT / 1.4, 1);
    const e = k * k * (3 - 2 * k);
    C.position.z = CZ - e * (CZ - 0.05);
    if (k < 0.05) {
      yaw = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
      yawV = 0;
    }
    document.documentElement.style.setProperty('--scr', unlocked ? '#ffd27a' : COLS[col]);
    if (k >= 1) document.getElementById('boot').classList.add('on');
  } else {
    C.position.z += (CZ - C.position.z) * 0.1;
  }

  document.getElementById('hint').style.opacity = booting ? 0 : 1;
  draw(t);
  R.render(S, C);
}

requestAnimationFrame(loop);