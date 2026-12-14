(() => {
  // ---------- tiny state-vector engine (3 qubits, big-endian; swap in your team's engine later) ----------
  let noise = 0, gold = false, osOn = false, raf = 0;
  const N = 3, S = Math.SQRT1_2;
  const G = {
    H: [S, 0, S, 0, S, 0, -S, 0],
    X: [0, 0, 1, 0, 1, 0, 0, 0],
    Z: [1, 0, 0, 0, 0, 0, -1, 0],
    S: [1, 0, 0, 0, 0, 0, 0, 1],
    T: [1, 0, 0, 0, 0, 0, S, S]
  };

  function run(grid) {
    const re = new Float64Array(8), im = new Float64Array(8);
    re[0] = 1;
    for (let c = 0; c < 6; c++) {
      for (let q = 0; q < N; q++) {
        const g = grid[q][c];
        if (!g) continue;
        if (g === 'CX') {
          if (q === N - 1) continue;
          const cb = 1 << (N - 1 - q), tb = 1 << (N - 2 - q);
          for (let i = 0; i < 8; i++) {
            if ((i & cb) && !(i & tb)) {
              const j = i | tb;
              [re[i], re[j]] = [re[j], re[i]];
              [im[i], im[j]] = [im[j], im[i]];
            }
          }
          continue;
        }
        const m = G[g], b = 1 << (N - 1 - q);
        for (let i = 0; i < 8; i++) {
          if (!(i & b)) {
            const j = i | b, ar = re[i], ai = im[i], br = re[j], bi = im[j];
            re[i] = m[0] * ar - m[1] * ai + m[2] * br - m[3] * bi;
            im[i] = m[0] * ai + m[1] * ar + m[2] * bi + m[3] * br;
            re[j] = m[4] * ar - m[5] * ai + m[6] * br - m[7] * bi;
            im[j] = m[4] * ai + m[5] * ar + m[6] * bi + m[7] * br;
          }
        }
      }
    }
    return [...re].map((r, i) => ({
      k: i.toString(2).padStart(3, '0'),
      p: r * r + im[i] * im[i],
      ph: Math.atan2(im[i], r),
      re: r,
      im: im[i]
    }));
  }

  let grid = [...Array(N)].map(() => Array(6).fill(null)), sel = 'H', state = run(grid);

  // ---------- window manager ----------
  let z = 10, wins = {};
  const tasks = document.getElementById('tasks');

  function openApp(id) {
    const a = APPS[id];
    if (wins[id]) {
      focusW(wins[id]);
      wins[id].hidden = false;
      return;
    }
    const w = document.createElement('section');
    w.className = 'win';
    w.setAttribute('aria-label', a.t);
    const n = Object.keys(wins).length;
    w.style.left = Math.min(120 + n * 34, innerWidth - 320) + 'px';
    w.style.top = (40 + n * 30) + 'px';
    w.style.width = a.w + 'px';
    w.innerHTML = `<div class="tb"><span>${a.t}</span><button aria-label="Minimise">_</button><button class="x" aria-label="Close">×</button></div><div class="body"></div>`;
    document.getElementById('os').appendChild(w);
    wins[id] = w;
    a.render(w.querySelector('.body'));
    const [mn, cl] = w.querySelectorAll('.tb button');
    mn.onclick = () => { w.hidden = true; syncTasks(); };
    cl.onclick = () => { w.remove(); delete wins[id]; syncTasks(); };
    drag(w);
    w.addEventListener('pointerdown', () => focusW(w));
    focusW(w);
    say(a.tip);
  }

  function focusW(w) {
    w.style.zIndex = ++z;
    for (const k in wins) wins[k].classList.toggle('inactive', wins[k] !== w);
    syncTasks();
  }

  function syncTasks() {
    tasks.innerHTML = '';
    for (const k in wins) {
      const b = document.createElement('button');
      b.textContent = APPS[k].t;
      const w = wins[k];
      b.className = !w.hidden && !w.classList.contains('inactive') ? 'on' : '';
      b.onclick = () => { w.hidden = false; focusW(w); };
      tasks.appendChild(b);
    }
  }

  function drag(w) {
    const tb = w.querySelector('.tb');
    let d = null;
    tb.addEventListener('pointerdown', e => {
      if (e.target.tagName === 'BUTTON') return;
      d = { x: e.clientX - w.offsetLeft, y: e.clientY - w.offsetTop };
      tb.setPointerCapture(e.pointerId);
    });
    tb.addEventListener('pointermove', e => {
      if (!d) return;
      w.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - d.x)) + 'px';
      w.style.top = Math.max(0, Math.min(innerHeight - 80, e.clientY - d.y)) + 'px';
    });
    tb.addEventListener('pointerup', () => d = null);
  }

  // ---------- Qlippy ----------
  const bub = document.getElementById('bub');
  function say(t, h) {
    bub.innerHTML = (h ? `<b class="h">${h}</b>` : '') + t;
  }

  const IDLE = [
    ['Nothing’s built yet, so all three qubits are just sitting at |0⟩. Open the Circuit Composer and drop in an H gate!', 'Empty circuit'],
    ['A qubit is a bit like a spinning coin. H sets it spinning; measuring makes it land on 0 or 1.', 'Quick idea'],
    ['Try Experiments → Bell state. Two qubits get linked, so measuring one tells you the other.', 'Want a trick?']
  ];
  let idleI = 0;

  const qq = document.getElementById('q');
  setInterval(() => {
    qq.classList.add('blink');
    setTimeout(() => qq.classList.remove('blink'), 150);
  }, 4200);

  // every so often he opens his eyes a little too wide and stares
  setInterval(() => {
    qq.classList.add('stare');
    setTimeout(() => qq.classList.remove('stare'), 2200);
  }, 17000);

  function explain() {
    if (!grid.some(r => r.some(Boolean))) {
      const [t, h] = IDLE[idleI++ % IDLE.length];
      return say(t, h);
    }
    const on = state.filter(s => s.p > 1e-9);
    if (on.length === 1) {
      return say(`Every run gives <b>|${on[0].k}⟩</b> with no randomness at all. Add an H gate to create superposition.`, 'Deterministic!');
    }
    if (on.length === 2 && on.every(s => /^(0+|1+)$/.test(s.k) || s.k[0] === s.k[1] && !grid[2].some(Boolean))) {
      return say('The qubits are linked: measure one and you instantly know the other. That’s entanglement.', 'You made an entangled pair!');
    }
    if (on.every(s => Math.abs(s.p - on[0].p) < 1e-6)) {
      return say(`${on.length} outcomes, all equally likely. Try Measurement Lab to see the randomness.`, 'Superposition!');
    }
    say('Some outcomes are more likely than others. Amplitudes interfered before you measured.', 'Interference at work');
  }

  // ---------- apps ----------
  const APPS = {
    composer: {
      t: 'Circuit Composer',
      w: 420,
      ico: 'H',
      tip: 'Pick a gate, then click a spot on a wire. CNOT goes on the control qubit and targets the wire below.',
      render(el) {
        el.innerHTML = `<p class="note">Qubits start in |0⟩. Time flows left to right.</p><div class="pal">${['H', 'X', 'Z', 'S', 'T', 'CX'].map(g => `<button data-g="${g}" class="${g === sel ? 'sel' : ''}">${g === 'CX' ? 'CNOT' : g}</button>`).join('')}<button data-g="">Erase</button></div><div class="grid"></div><div class="row"><button class="btn" id="clr">Clear</button><button class="btn" id="go">Run ▶</button></div>`;
        el.querySelectorAll('.pal button').forEach(b => b.onclick = () => {
          sel = b.dataset.g || null;
          el.querySelectorAll('.pal button').forEach(x => x.classList.toggle('sel', x === b));
        });
        el.querySelector('#clr').onclick = () => {
          grid = grid.map(r => r.fill(null));
          drawGrid();
          update();
        };
        el.querySelector('#go').onclick = () => {
          update();
          explain();
          openApp('state');
        };
        drawGrid();
      }
    },
    state: {
      t: 'State Inspector',
      w: 340,
      ico: '|ψ⟩',
      tip: 'Each bar is the probability of one outcome. Colour hints at the hidden phase.',
      render(el) {
        el.innerHTML = '<p class="note">Probability of each basis state |q0 q1 q2⟩.</p><div class="bars" id="sv"></div>';
        drawState();
      }
    },
    measure: {
      t: 'Measurement Lab',
      w: 340,
      ico: '▮▮',
      tip: 'One shot = one random outcome. More shots, closer to the true probabilities.',
      render(el) {
        el.innerHTML = '<p class="note">Run the circuit many times and count what comes out.</p><div class="row"><button class="btn" data-n="100">100 shots</button><button class="btn" data-n="1000">1,000</button><button class="btn" data-n="10000">10,000</button></div><div class="bars" id="hist"></div>';
        el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => shots(+b.dataset.n));
      }
    },
    experiments: {
      t: 'Experiments',
      w: 320,
      ico: '⊗',
      tip: 'Each experiment loads a famous circuit into the Composer.',
      render(el) {
        el.innerHTML = '<p class="note">Pick an experiment. First you guess what will happen, then the computer shows you.</p>' + Object.keys(PRE).map(k => `<div class="row"><button class="btn" data-p="${k}">${k}</button></div>`).join('');
        el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
          const name = b.dataset.p, E = EXPL[name];
          el.innerHTML = `<p class="note"><b>${name}</b><br>${E.q}</p><div class="row"><button class="btn" data-a="one">Always the same answer</button><button class="btn" data-a="mix">A random mix</button><button class="btn" data-a="linked">Random, but qubits always match</button></div>`;
          say(E.q, 'Make a guess!');
          el.querySelectorAll('[data-a]').forEach(x => x.onclick = () => {
            grid = [...Array(N)].map(() => Array(6).fill(null));
            PRE[name].forEach(([q, c, g]) => grid[q][c] = g);
            openApp('composer');
            drawGrid();
            update();
            openApp('state');
            const ok = x.dataset.a === E.a;
            el.innerHTML = `<p class="note"><b>${ok ? 'You got it!' : 'Not quite.'}</b> ${E.why}</p><div class="row"><button class="btn" id="again">Try another</button></div>`;
            say(E.why, ok ? 'Nice prediction!' : 'Surprising, right?');
            el.querySelector('#again').onclick = () => APPS.experiments.render(el);
          });
        });
      }
    },
    bloch: {
      t: 'Bloch Sphere',
      w: 300,
      ico: '◍',
      tip: 'Each arrow is one qubit. Watch it move as you add gates, and watch it shrink when qubits get entangled.',
      render(el) {
        bloch(el);
      }
    },
    relic: {
      t: '⟁ Relic',
      w: 330,
      ico: '⟁',
      tip: 'You found something ancient. It makes the qubits noisy, just like real hardware.',
      render(el) {
        el.innerHTML = `<p class="note">An extinct alien module that leaks noise into every shot: random bit flips, the way heat and stray signals disturb real qubits. Run a Bell state in Measurement Lab and watch |01⟩ and |10⟩ show up where they never should.</p><label>Noise <input type="range" min="0" max="20" value="${Math.round(noise * 100)}"> <output>${Math.round(noise * 100)}%</output></label>`;
        const r = el.querySelector('input'), o = el.querySelector('output');
        r.oninput = () => {
          noise = r.value / 100;
          o.textContent = r.value + '%';
        };
      }
    }
  };

  const PRE = {
    'Coin flip (H)': [[0, 0, 'H']],
    'Undo it (H then H)': [[0, 0, 'H'], [0, 1, 'H']],
    'Phase trick (H Z H)': [[0, 0, 'H'], [0, 1, 'Z'], [0, 2, 'H']],
    'Bell state': [[0, 0, 'H'], [0, 1, 'CX']],
    'GHZ state': [[0, 0, 'H'], [0, 1, 'CX'], [1, 2, 'CX']]
  };

  const EXPL = {
    'Coin flip (H)': {
      q: 'One H gate on a qubit, then measure it. What comes out?',
      a: 'mix',
      why: 'H puts the qubit in a perfect 50/50 superposition, so every measurement is a fair coin flip.'
    },
    'Undo it (H then H)': {
      q: 'Two H gates in a row, then measure. What comes out?',
      a: 'one',
      why: 'The second H undoes the first: the paths to 1 cancel out (destructive interference), so you always get 0. Superposition is not just randomness.'
    },
    'Phase trick (H Z H)': {
      q: 'H, then Z, then H again. What comes out?',
      a: 'one',
      why: 'Z secretly flips a hidden sign you cannot measure directly. The last H turns that hidden sign into a visible answer: always 1.'
    },
    'Bell state': {
      q: 'H on the top qubit, then a CNOT linking it to the one below. Measure both.',
      a: 'linked',
      why: 'Each qubit alone looks random, but the two always match: 00 or 11, never 01 or 10. That is entanglement.'
    },
    'GHZ state': {
      q: 'Three qubits chained together by CNOTs. Measure all three.',
      a: 'linked',
      why: 'All three always agree: 000 or 111. Entanglement scales up to as many qubits as you like.'
    }
  };

  function blochVec(q) {
    const b = 1 << (N - 1 - q);
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < 8; i++) {
      if (!(i & b)) {
        const a = state[i], c = state[i | b];
        z += a.p - c.p;
        x += 2 * (a.re * c.re + a.im * c.im);
        y -= 2 * (a.im * c.re - a.re * c.im);
      }
    }
    return [x, y, z];
  }

  function bloch(el) {
    let q = 0, cur = [0, 0, 1];
    el.innerHTML = `<div class="pal">${[0, 1, 2].map(i => `<button data-q="${i}" class="${i ? '' : 'sel'}">q${i}</button>`).join('')}</div><canvas width="280" height="260" style="display:block;margin:auto;max-width:100%"></canvas><p class="note" id="bn"></p>`;
    const cv = el.querySelector('canvas'), x = cv.getContext('2d'), bn = el.querySelector('#bn');
    el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
      q = +b.dataset.q;
      el.querySelectorAll('[data-q]').forEach(k => k.classList.toggle('sel', k === b));
    });
    (function frame(t) {
      if (!el.isConnected) return;
      requestAnimationFrame(frame);
      const tg = blochVec(q);
      cur = cur.map((v, i) => v + (tg[i] - v) * .12);
      const len = Math.hypot(...cur), a = t / 4000, ct = Math.cos(.4), st = Math.sin(.4), R = 95, cx = 140, cy = 130, col = getComputedStyle(el).color;
      const P = (X, Y, Z) => {
        const xr = X * Math.cos(a) - Y * Math.sin(a), yr = X * Math.sin(a) + Y * Math.cos(a);
        return [cx + xr * R, cy - (Z * ct + yr * st) * R];
      };
      x.clearRect(0, 0, 280, 260);
      const g = x.createRadialGradient(cx - 30, cy - 35, 10, cx, cy, R);
      g.addColorStop(0, '#ffffff66');
      g.addColorStop(1, '#1d5fd130');
      x.fillStyle = g;
      x.beginPath();
      x.arc(cx, cy, R, 0, 7);
      x.fill();
      x.strokeStyle = col;
      x.globalAlpha = .6;
      x.lineWidth = 1.5;
      x.stroke();
      x.beginPath();
      for (let k = 0; k <= 64; k++) {
        const th = k / 64 * 6.2832, p = P(Math.cos(th), Math.sin(th), 0);
        k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]);
      }
      x.stroke();
      x.globalAlpha = 1;
      x.fillStyle = col;
      x.font = '16px VT323,monospace';
      [['|0⟩', 0, 0, 1.2], ['|1⟩', 0, 0, -1.2], ['|+⟩', 1.25, 0, 0], ['|−⟩', -1.25, 0, 0]].forEach(([l, X, Y, Z]) => {
        const p = P(X, Y, Z);
        x.fillText(l, p[0] - 10, p[1] + 4);
      });
      const e = P(...cur);
      x.strokeStyle = '#d4561e';
      x.lineWidth = 4;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(e[0], e[1]);
      x.stroke();
      x.fillStyle = '#d4561e';
      x.beginPath();
      x.arc(e[0], e[1], 6, 0, 7);
      x.fill();
      bn.textContent = len > .97
        ? 'The arrow touches the sphere: this qubit has a definite state. Try H to swing it from |0⟩ (top) to |+⟩ (side).'
        : `The arrow shrank (length ${len.toFixed(2)}). This qubit is entangled, so alone it has no definite direction.`;
    })(0);
  }

  function drawGrid() {
    const g = wins.composer?.querySelector('.grid');
    if (!g) return;
    g.innerHTML = '';
    for (let q = 0; q < N; q++) {
      g.insertAdjacentHTML('beforeend', `<span class="lbl">q${q} |0⟩</span>`);
      for (let c = 0; c < 6; c++) {
        const b = document.createElement('button');
        b.className = 'cell';
        const v = grid[q][c];
        b.setAttribute('aria-label', `qubit ${q}, step ${c + 1}: ${v || 'empty'}`);
        b.innerHTML = v ? `<i class="${v === 'CX' ? 'c' : ''}">${v === 'CX' ? '●' : v}</i>` : '';
        if (q > 0 && grid[q - 1][c] === 'CX') b.innerHTML = '<i class="c">⊕</i>';
        b.onclick = () => {
          if (sel === 'CX' && q === N - 1) return say('CNOT needs a qubit below it to target.');
          grid[q][c] = grid[q][c] === sel ? null : sel;
          drawGrid();
          update();
        };
        g.appendChild(b);
      }
    }
  }

  function update() {
    state = run(grid);
    drawState();
  }

  function drawState() {
    const el = document.getElementById('sv');
    if (!el) return;
    el.innerHTML = state.map(s => `<div><span>|${s.k}⟩</span><em style="width:${s.p * 100}%;filter:hue-rotate(${s.ph * 57}deg)"></em><span>${(s.p * 100).toFixed(1)}%</span></div>`).join('');
  }

  function shots(n) {
    const c = {};
    for (let i = 0; i < n; i++) {
      let r = Math.random(), k = state.length - 1;
      for (let j = 0; j < state.length; j++) {
        r -= state[j].p;
        if (r < 0) {
          k = j;
          break;
        }
      }
      let key = state[k].k;
      if (noise) key = [...key].map(b => Math.random() < noise ? (b === '0' ? '1' : '0') : b).join('');
      c[key] = (c[key] || 0) + 1;
    }
    let f = 0;
    const h = document.getElementById('hist');
    const id = setInterval(() => {
      f++;
      const t = Math.min(1, f / 18);
      h.innerHTML = state.map(s => `<div><span>|${s.k}⟩</span><em style="width:${(c[s.k] || 0) / n * 100 * t}%"></em><span>${Math.round((c[s.k] || 0) * t)}</span></div>`).join('');
      if (t >= 1) clearInterval(id);
    }, 50);
    say(`${n.toLocaleString()} shots. Notice the counts wobble around the exact probabilities, and wobble less as shots go up.`, 'Measured!');
  }

  // ---------- desktop ----------
  const icons = document.getElementById('icons');
  function drawIcons() {
    icons.innerHTML = '';
    for (const k in APPS) {
      if (k !== 'relic' || gold) {
        icons.insertAdjacentHTML('beforeend', `<button class="ico" data-a="${k}"><b>${APPS[k].ico}</b><span>${APPS[k].t}</span></button>`);
      }
    }
    icons.querySelectorAll('.ico').forEach(b => b.onclick = () => openApp(b.dataset.a));
  }
  drawIcons();

  document.getElementById('start').onclick = () => openApp('experiments');

  // Qlippy: drag him anywhere; a quick tap asks him to explain; his eyes follow you
  const qw = document.getElementById('q'), qs = qw.querySelector('svg');
  let qd = null;
  qs.addEventListener('pointerdown', e => {
    e.preventDefault();
    const r = qw.getBoundingClientRect();
    qd = { dx: e.clientX - r.left, dy: e.clientY - r.top, m: 0 };
    qs.setPointerCapture(e.pointerId);
  });
  qs.addEventListener('pointermove', e => {
    if (!qd) return;
    qd.m++;
    qw.style.right = qw.style.bottom = 'auto';
    qw.style.left = Math.max(0, Math.min(innerWidth - qw.offsetWidth, e.clientX - qd.dx)) + 'px';
    qw.style.top = Math.max(0, Math.min(innerHeight - qw.offsetHeight, e.clientY - qd.dy)) + 'px';
  });
  qs.addEventListener('pointerup', () => {
    if (qd && qd.m < 3) explain();
    qd = null;
  });
  qs.addEventListener('lostpointercapture', () => qd = null);
  qs.addEventListener('pointercancel', () => qd = null);
  qs.ondragstart = () => false;

  addEventListener('pointermove', e => {
    const r = qs.getBoundingClientRect();
    const dx = Math.max(-3, Math.min(3, (e.clientX - r.left - 32) / 80));
    const dy = Math.max(-3, Math.min(3, (e.clientY - r.top - 46) / 80));
    ['e1', 'e2', 'e3'].forEach(i => document.getElementById(i).setAttribute('transform', `translate(${dx} ${dy})`));
  });

  const ck = document.getElementById('clock');
  (function t() {
    ck.textContent = new Date().toTimeString().slice(0, 5);
    setTimeout(t, 10000);
  })();

  // low-res sky: twinkling stars + a slow rain of alien and quantum glyphs, drawn at 1/3 size and scaled up for chunky pixels
  const sc = document.getElementById('stars'), sx = sc.getContext('2d');
  const RG = Array.from('ᔑʖᓵ↸ᒷ⎓⊣⍑╎⋮ψ01⟩⊗H');
  let W, H, cols = [], last = 0;
  const st = [...Array(120)].map(() => [Math.random(), Math.random() * .7, Math.random() * 9]);

  function sizeR() {
    W = sc.width = Math.ceil(innerWidth / 3);
    H = sc.height = Math.ceil(innerHeight / 3);
    cols = Array(Math.ceil(W / 7)).fill(0).map(() => Math.random() * H);
  }

  function tick(t) {
    if (!osOn) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
    if (t - last < 80) return;
    last = t;
    sx.clearRect(0, 0, W, H);
    st.forEach(s => {
      sx.fillStyle = `rgba(255,255,255,${.25 + .5 * Math.abs(Math.sin(t / 900 + s[2]))})`;
      sx.fillRect(s[0] * W | 0, s[1] * H | 0, 1, 1);
    });
    sx.font = '7px monospace';
    const c = gold ? '255,210,122' : '63,208,138';
    cols.forEach((y, i) => {
      for (let k = 0; k < 8; k++) {
        sx.fillStyle = `rgba(${c},${(8 - k) / 8 * .3})`;
        sx.fillText(RG[(i * 7 + k + (y / 7 | 0)) % RG.length], i * 7, y - k * 7);
      }
      cols[i] = y > H + 60 && Math.random() > .97 ? 0 : y + 2.5;
    });
  }

  addEventListener('resize', sizeR);

  window.OS = {
    open: false,
    show() {
      const o = document.getElementById('os');
      o.hidden = false;
      requestAnimationFrame(() => o.classList.add('on'));
      this.open = osOn = true;
      sizeR();
      if (!raf) raf = requestAnimationFrame(tick);
      if (gold) say('The relic is awake. Your measurements feel… less certain.', 'Something woke up.');
    },
    hide() {
      const o = document.getElementById('os');
      o.classList.remove('on');
      this.open = osOn = false;
      setTimeout(() => { if (!this.open) o.hidden = true; }, 600);
    },
    secret(on) {
      gold = on;
      noise = on ? 0.05 : 0;
      if (!on && wins.relic) {
        wins.relic.remove();
        delete wins.relic;
        syncTasks();
      }
      drawIcons();
      document.getElementById('os').classList.toggle('relic', on);
    }
  };

  document.getElementById('osoff').onclick = () => window.KB_back && window.KB_back();
})();