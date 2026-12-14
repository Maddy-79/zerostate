const MODEL_URL = 'Quantum_Retro_Computer_GLB.glb';

const cv = document.getElementById('c');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.outputEncoding = THREE.sRGBEncoding;
R.toneMapping = THREE.ACESFilmicToneMapping;

const S = new THREE.Scene();
const C = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
C.position.set(0, 0.005, 0.36);

S.environment = new THREE.PMREMGenerator(R).fromScene(new THREE.RoomEnvironment(), 0.04).texture;

const key = new THREE.PointLight(0xffc68a, 0.6, 2);
key.position.set(0.15, 0.12, 0.25);
S.add(key);

const rim = new THREE.PointLight(0x9a6cff, 0.9, 2);
rim.position.set(-0.2, 0.05, -0.15);
S.add(rim);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Screen face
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

let screen, knob, button;
let mouse = { x: 0, y: 0 };
let look = { x: 0, y: 0 };
let mode = 'normal';
let modeT = 0;
let blink = 0;
let nextBlink = 2;
let nextStare = 9;
let hover = null;
let booting = 0;
let bootT = 0;
let kAng = 0;
let kTarget = 0;
let press = 0;
let superT = 0;

function centerMesh(m) {
  m.geometry.computeBoundingBox();
  const c = new THREE.Vector3();
  m.geometry.boundingBox.getCenter(c);
  m.geometry.translate(-c.x, -c.y, -c.z);
  m.position.add(c);
}

new THREE.GLTFLoader().load(
  MODEL_URL,
  g => {
    const inner = g.scene;
    inner.traverse(o => {
      if (o.isCamera) o.visible = false;
      if (o.isMesh && o.material) {
        const n = o.material.name;
        if (n === 'cream soft touch plastic') {
          knob = o;
          centerMesh(o);
        }
        if (n === 'polished copper') {
          button = o;
          centerMesh(o);
        }
      }
    });

    inner.position.z = -0.03;
    pivot.rotation.y = Math.PI;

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

  if (mode === 'happy') {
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
  const c = COLS[col];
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
  const h = ray.intersectObjects([screen, knob, button].filter(Boolean), false)[0];
  return h && h.object;
}

addEventListener('pointermove', e => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / innerHeight) * 2 + 1;
  hover = pick(e);
  cv.style.cursor = hover ? 'pointer' : 'default';
});

cv.addEventListener('click', e => act(pick(e)));

cv.addEventListener('keydown', e => {
  if (e.key === 'Enter') act(screen);
  if (e.key === 'k') act(knob);
  if (e.key === 'b') act(button);
});

function act(o) {
  if (!o || booting) return;
  if (o === screen) {
    booting = 1;
    bootT = 0;
    mode = 'happy';
  }
  if (o === knob) {
    kTarget -= Math.PI / 2;
    col = (col + 1) % COLS.length;
    mode = 'happy';
    modeT = 0.8;
  }
  if (o === button) {
    press = 1;
    superT = 1.4;
  }
}

document.getElementById('back').onclick = () => {
  document.getElementById('boot').classList.remove('on');
  booting = 0;
  mode = 'normal';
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

  // Eyes follow, blink, occasional ominous stare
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
    if (modeT <= 0) mode = 'normal';
  }

  nextStare -= dt;
  if (nextStare < 0 && !booting) {
    mode = 'stare';
    modeT = 1.6;
    nextStare = 10 + Math.random() * 10;
  }

  if (hover === screen && mode === 'normal') mode = 'happy';
  else if (hover !== screen && mode === 'happy' && modeT <= 0 && !booting) mode = 'normal';

  if (superT > 0) {
    superT -= dt;
    if (superT <= 0) {
      mode = Math.random() < 0.5 ? 'happy' : 'sleepy';
      modeT = 1.5;
    }
  }

  // Float + lean toward cursor
  const f = reduce ? 0 : 1;
  pivot.position.y = Math.sin(t * 1.3) * 0.004 * f;
  pivot.rotation.y = Math.PI + (look.x * 0.25 + Math.sin(t * 0.7) * 0.05 * f);
  pivot.rotation.x = -look.y * 0.12 + Math.sin(t * 0.9) * 0.03 * f;
  pivot.rotation.z = Math.sin(t * 0.6) * 0.02 * f;

  if (knob) {
    kAng += (kTarget - kAng) * 0.15;
    knob.rotation.z = kAng;
  }

  if (button) {
    press = Math.max(0, press - dt * 4);
    button.position.z = button.userData.z0 ?? (button.userData.z0 = button.position.z);
    button.position.z = button.userData.z0 + press * 0.0015;
  }

  pivot.userData.glow.color.set(COLS[col]);
  pivot.userData.glow.intensity = 0.22 + Math.sin(t * 3) * 0.04;

  if (booting) {
    bootT += dt;
    const k = Math.min(bootT / 1.2, 1);
    const e = k * k * (3 - 2 * k);
    C.position.z = 0.36 - e * 0.31;
    document.documentElement.style.setProperty('--scr', COLS[col]);
    if (k >= 1) document.getElementById('boot').classList.add('on');
  } else {
    C.position.z += (0.36 - C.position.z) * 0.1;
  }

  document.getElementById('hint').style.opacity = booting ? 0 : 1;
  draw(t);
  R.render(S, C);
}

requestAnimationFrame(loop);