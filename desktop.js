// ---------- tiny state-vector engine (3 qubits, big-endian; swap in your team's engine later) ----------
const N=3,S=Math.SQRT1_2,G={H:[S,0,S,0,S,0,-S,0],X:[0,0,1,0,1,0,0,0],Z:[1,0,0,0,0,0,-1,0],S:[1,0,0,0,0,0,0,1],T:[1,0,0,0,0,0,S,S]};
function run(grid){const re=new Float64Array(8),im=new Float64Array(8);re[0]=1;
 for(let c=0;c<6;c++)for(let q=0;q<N;q++){const g=grid[q][c];if(!g)continue;
  if(g==='CX'){if(q===N-1)continue;const cb=1<<(N-1-q),tb=1<<(N-2-q);for(let i=0;i<8;i++)if(i&cb&&!(i&tb)){const j=i|tb;[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}continue;}
  const m=G[g],b=1<<(N-1-q);for(let i=0;i<8;i++)if(!(i&b)){const j=i|b,ar=re[i],ai=im[i],br=re[j],bi=im[j];
   re[i]=m[0]*ar-m[1]*ai+m[2]*br-m[3]*bi;im[i]=m[0]*ai+m[1]*ar+m[2]*bi+m[3]*br;
   re[j]=m[4]*ar-m[5]*ai+m[6]*br-m[7]*bi;im[j]=m[4]*ai+m[5]*ar+m[6]*bi+m[7]*br;}}
 return [...re].map((r,i)=>({k:i.toString(2).padStart(3,'0'),p:r*r+im[i]*im[i],ph:Math.atan2(im[i],r)}));}
let grid=[...Array(N)].map(()=>Array(6).fill(null)),sel='H',state=run(grid);
// ---------- window manager ----------
let z=10,wins={};const tasks=document.getElementById('tasks');
function openApp(id){const a=APPS[id];if(wins[id]){focusW(wins[id]);wins[id].hidden=false;return;}
 const w=document.createElement('section');w.className='win';w.setAttribute('aria-label',a.t);const n=Object.keys(wins).length;
 w.style.left=Math.min(120+n*34,innerWidth-320)+'px';w.style.top=(40+n*30)+'px';w.style.width=a.w+'px';
 w.innerHTML=`<div class="tb"><span>${a.t}</span><button aria-label="Minimise">_</button><button class="x" aria-label="Close">×</button></div><div class="body"></div>`;
 document.body.appendChild(w);wins[id]=w;a.render(w.querySelector('.body'));
 const [mn,cl]=w.querySelectorAll('.tb button');mn.onclick=()=>{w.hidden=true;syncTasks();};cl.onclick=()=>{w.remove();delete wins[id];syncTasks();};
 drag(w);w.addEventListener('pointerdown',()=>focusW(w));focusW(w);say(a.tip);}
function focusW(w){w.style.zIndex=++z;for(const k in wins)wins[k].classList.toggle('inactive',wins[k]!==w);syncTasks();}
function syncTasks(){tasks.innerHTML='';for(const k in wins){const b=document.createElement('button');b.textContent=APPS[k].t;const w=wins[k];
 b.className=!w.hidden&&!w.classList.contains('inactive')?'on':'';b.onclick=()=>{w.hidden=false;focusW(w);};tasks.appendChild(b);}}
function drag(w){const tb=w.querySelector('.tb');let d=null;
 tb.addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;d={x:e.clientX-w.offsetLeft,y:e.clientY-w.offsetTop};tb.setPointerCapture(e.pointerId);});
 tb.addEventListener('pointermove',e=>{if(!d)return;w.style.left=Math.max(0,Math.min(innerWidth-80,e.clientX-d.x))+'px';w.style.top=Math.max(0,Math.min(innerHeight-80,e.clientY-d.y))+'px';});
 tb.addEventListener('pointerup',()=>d=null);}
// ---------- Qlippy ----------
const bub=document.getElementById('bub');function say(t,h){bub.innerHTML=(h?`<b>${h}</b>`:'')+t;}
setInterval(()=>{['e1','e2'].forEach(i=>{const e=document.getElementById(i);e.setAttribute('height',2);e.setAttribute('y',41);setTimeout(()=>{e.setAttribute('height',12);e.setAttribute('y',36);},140);});},4200);
function explain(){const on=state.filter(s=>s.p>1e-9);
 if(on.length===1)return say(`Every run gives <b>|${on[0].k}⟩</b> with no randomness at all. Add an H gate to create superposition.`,'Deterministic!');
 if(on.length===2&&on.every(s=>/^(0+|1+)$/.test(s.k)||s.k[0]===s.k[1]&&!grid[2].some(Boolean)))return say('The qubits are linked: measure one and you instantly know the other. That’s entanglement.','You made an entangled pair!');
 if(on.every(s=>Math.abs(s.p-on[0].p)<1e-6))return say(`${on.length} outcomes, all equally likely. Try Measurement Lab to see the randomness.`,'Superposition!');
 say('Some outcomes are more likely than others. Amplitudes interfered before you measured.','Interference at work');}
// ---------- apps ----------
const APPS={
 composer:{t:'Circuit Composer',w:420,ico:'H',tip:'Pick a gate, then click a spot on a wire. CNOT goes on the control qubit and targets the wire below.',
  render(el){el.innerHTML=`<p class="note">Qubits start in |0⟩. Time flows left to right.</p><div class="pal">${['H','X','Z','S','T','CX'].map(g=>`<button data-g="${g}" class="${g===sel?'sel':''}">${g==='CX'?'CNOT':g}</button>`).join('')}<button data-g="">Erase</button></div><div class="grid"></div><div class="row"><button class="btn" id="clr">Clear</button><button class="btn" id="go">Run ▶</button></div>`;
   el.querySelectorAll('.pal button').forEach(b=>b.onclick=()=>{sel=b.dataset.g||null;el.querySelectorAll('.pal button').forEach(x=>x.classList.toggle('sel',x===b));});
   el.querySelector('#clr').onclick=()=>{grid=grid.map(r=>r.fill(null));drawGrid();update();};el.querySelector('#go').onclick=()=>{update();explain();openApp('state');};drawGrid();}},
 state:{t:'State Inspector',w:340,ico:'|ψ⟩',tip:'Each bar is the probability of one outcome. Colour hints at the hidden phase.',render(el){el.innerHTML='<p class="note">Probability of each basis state |q0 q1 q2⟩.</p><div class="bars" id="sv"></div>';drawState();}},
 measure:{t:'Measurement Lab',w:340,ico:'▮▮',tip:'One shot = one random outcome. More shots, closer to the true probabilities.',
  render(el){el.innerHTML='<p class="note">Run the circuit many times and count what comes out.</p><div class="row"><button class="btn" data-n="100">100 shots</button><button class="btn" data-n="1000">1,000</button><button class="btn" data-n="10000">10,000</button></div><div class="bars" id="hist"></div>';
   el.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>shots(+b.dataset.n));}},
 experiments:{t:'Experiments',w:320,ico:'⊗',tip:'Each experiment loads a famous circuit into the Composer.',
  render(el){el.innerHTML='<p class="note">Classic circuits from the guide, one click each.</p>'+Object.keys(PRE).map(k=>`<div class="row"><button class="btn" data-p="${k}">${k}</button></div>`).join('');
   el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{grid=[...Array(N)].map(()=>Array(6).fill(null));PRE[b.dataset.p].forEach(([q,c,g])=>grid[q][c]=g);openApp('composer');drawGrid();update();explain();openApp('state');});}},
 bloch:{t:'Bloch Sphere',w:300,ico:'◍',tip:'Coming soon: a 3D arrow showing one qubit’s state.',render(el){el.innerHTML='<p class="note">Planned: a 3D sphere where one qubit’s state is an arrow. H swings it from the north pole to the equator.</p>';}}};
const PRE={'Coin flip (H)':[[0,0,'H']],'Undo it (H then H)':[[0,0,'H'],[0,1,'H']],'Phase trick (H Z H)':[[0,0,'H'],[0,1,'Z'],[0,2,'H']],'Bell state':[[0,0,'H'],[0,1,'CX']],'GHZ state':[[0,0,'H'],[0,1,'CX'],[1,2,'CX']]};
function drawGrid(){const g=wins.composer?.querySelector('.grid');if(!g)return;g.innerHTML='';
 for(let q=0;q<N;q++){g.insertAdjacentHTML('beforeend',`<span class="lbl">q${q} |0⟩</span>`);
  for(let c=0;c<6;c++){const b=document.createElement('button');b.className='cell';const v=grid[q][c];b.setAttribute('aria-label',`qubit ${q}, step ${c+1}: ${v||'empty'}`);
   b.innerHTML=v?`<i class="${v==='CX'?'c':''}">${v==='CX'?'●':v}</i>`:'';if(q>0&&grid[q-1][c]==='CX')b.innerHTML='<i class="c">⊕</i>';
   b.onclick=()=>{if(sel==='CX'&&q===N-1)return say('CNOT needs a qubit below it to target.');grid[q][c]=grid[q][c]===sel?null:sel;drawGrid();update();};g.appendChild(b);}}}
function update(){state=run(grid);drawState();}
function drawState(){const el=document.getElementById('sv');if(!el)return;el.innerHTML=state.map(s=>`<div><span>|${s.k}⟩</span><em style="width:${s.p*100}%;filter:hue-rotate(${s.ph*57}deg)"></em><span>${(s.p*100).toFixed(1)}%</span></div>`).join('');}
function shots(n){const c={};for(let i=0;i<n;i++){let r=Math.random(),k=state.length-1;for(let j=0;j<state.length;j++){r-=state[j].p;if(r<0){k=j;break;}}c[state[k].k]=(c[state[k].k]||0)+1;}
 document.getElementById('hist').innerHTML=state.map(s=>`<div><span>|${s.k}⟩</span><em style="width:${(c[s.k]||0)/n*100}%"></em><span>${c[s.k]||0}</span></div>`).join('');
 say(`${n.toLocaleString()} shots. Notice the counts wobble around the exact probabilities, and wobble less as shots go up.`,'Measured!');}
// ---------- desktop ----------
const icons=document.getElementById('icons');for(const k in APPS)icons.insertAdjacentHTML('beforeend',`<button class="ico" data-a="${k}"><b>${APPS[k].ico}</b><span>${APPS[k].t}</span></button>`);
icons.querySelectorAll('.ico').forEach(b=>b.ondblclick=b.onclick=()=>openApp(b.dataset.a));
document.getElementById('start').onclick=()=>openApp('experiments');
document.querySelector('#q svg').onclick=explain;
const ck=document.getElementById('clock');(function t(){ck.textContent=new Date().toTimeString().slice(0,5);setTimeout(t,10000);})();
const sc=document.getElementById('stars'),sx=sc.getContext('2d');function stars(){sc.width=innerWidth;sc.height=innerHeight;for(let i=0;i<160;i++){sx.fillStyle=`rgba(255,255,255,${Math.random()*.7})`;sx.fillRect(Math.random()*sc.width,Math.random()*sc.height*.7,Math.random()<.1?2:1,Math.random()<.1?2:1);}}
addEventListener('resize',stars);stars();
