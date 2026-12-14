// Desktop: window manager, mini state-vector simulator (3 qubits), apps, glossary tooltips, Qlippy tutor, relic mode. Exposes window.OS.
(()=>{
let noise=0,gold=false,osOn=false,raf=0;
const $=id=>document.getElementById(id),osEl=$('os'),play=k=>{try{window.sfx&&window.sfx(k);}catch(e){}};
const A=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
// ---------- glossary: hover anything underlined to learn what it is ----------
const GL={qubit:'Qubit||The quantum version of a bit. Instead of being only 0 or 1, it can be in a blend of both until you measure it.',
 superposition:'Superposition||A blend of 0 and 1 at once, each with its own amplitude. Measuring forces it to pick one.',
 entanglement:'Entanglement||Two qubits linked so tightly that their results always agree (or disagree) in a fixed way, even though each result alone looks random.',
 measurement:'Measurement||Looking at a qubit. It stops being a blend and snaps to a plain 0 or 1, chosen at random with the right odds.',
 shot:'Shot||One complete run of the circuit followed by one measurement. Real experiments repeat many shots to see the odds.',
 amplitude:'Amplitude||A complex number attached to each outcome. Square its size to get the probability. Amplitudes can cancel each other out; probabilities cannot.',
 probability:'Probability (Born rule)||The chance of an outcome equals the amplitude squared: P = |α|².',
 phase:'Phase||The hidden angle of an amplitude. It does not change odds directly, but decides whether paths add up or cancel when they meet.',
 interference:'Interference||When two routes to the same outcome meet, their amplitudes add (constructive) or cancel (destructive).',
 bloch:'Bloch sphere||A globe that shows one qubit as an arrow. North pole = |0⟩, south pole = |1⟩, the equator = even superpositions.',
 noise:'Noise||Stray heat and signals that flip bits by accident on real hardware. Simulators are perfect; real chips are not.',
 gate:'Gate||An operation on qubits, written as a small matrix. Every gate is reversible.',
 ket:'Ket |ψ⟩||Dirac notation for a quantum state. |0⟩ and |1⟩ are the two basic states of a qubit.',
 basis:'Basis state||One exact bit pattern such as |010⟩ (q0=0, q1=1, q2=0). A circuit is a recipe for a blend of these.',
 transpiler:'Transpiler||Software that rewrites your gates into the few physical pulses a real chip can actually perform.'};
const T=(k,l)=>`<abbr tabindex="0" data-tip="${A(GL[k])}">${l||k}</abbr>`;
const GATES={H:['Hadamard (H)','Turns a definite 0 or 1 into a perfect 50/50 superposition. On the Bloch sphere it swings the arrow from a pole to the equator. Matrix: 1/√2 [[1, 1],[1, −1]].'],
 X:['Pauli-X (quantum NOT)','Flips |0⟩ into |1⟩ and |1⟩ into |0⟩, like a classical NOT. A half-turn around the X axis.'],
 Y:['Pauli-Y','Flips 0 and 1 and adds a phase of ±i. A half-turn around the Y axis.'],
 Z:['Pauli-Z (phase flip)','Leaves |0⟩ alone and flips the sign of |1⟩. Odds stay the same, but the hidden phase changes, which matters when you interfere paths with a second H.'],
 S:['S gate','A quarter-turn (90°) of phase around the Z axis. Two S gates make one Z.'],
 T:['T gate','An eighth-turn (45°) of phase around the Z axis. Two T gates make one S. H, T and CNOT together can build any quantum computation.'],
 Rx:['Rx(θ) rotation','Rotates the qubit by any angle θ around the X axis. Use the angle slider to choose exactly how far.'],
 Ry:['Ry(θ) rotation','Rotates by any angle θ around the Y axis. This dials in any odds between 0 and 1.'],
 Rz:['Rz(θ) rotation','Spins the qubit around the Z axis by θ. Only the phase moves, so the odds stay put.'],
 CX:['CNOT (controlled-NOT)','Flips the target qubit (⊕) only when the control qubit (●) is |1⟩. Put an H on the control first and the pair becomes entangled.'],
 '':['Eraser','Click a gate on a wire to remove it and watch the state rewind.']};
const tipOf=g=>A(GATES[g].join('||'));
// ---------- tiny state-vector engine (3 qubits, big-endian; swap in the full engine later) ----------
const N=3,COLS=6,SQ=Math.SQRT1_2,rad=d=>d*Math.PI/180;
function mat(t,th){const c=Math.cos(th/2),s=Math.sin(th/2);return{H:[SQ,0,SQ,0,SQ,0,-SQ,0],X:[0,0,1,0,1,0,0,0],Y:[0,0,0,-1,0,1,0,0],Z:[1,0,0,0,0,0,-1,0],S:[1,0,0,0,0,0,0,1],T:[1,0,0,0,0,0,SQ,SQ],Rx:[c,0,0,-s,0,-s,c,0],Ry:[c,0,-s,0,s,0,c,0],Rz:[c,-s,0,0,0,0,c,s]}[t];}
function run(grid){const re=new Float64Array(8),im=new Float64Array(8);re[0]=1;
 for(let c=0;c<COLS;c++)for(let q=0;q<N;q++){const g=grid[q][c];if(!g)continue;
  if(g.t==='CX'){const cb=1<<(N-1-q),tb=1<<(N-1-g.tg);for(let i=0;i<8;i++)if(i&cb&&!(i&tb)){const j=i|tb;[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}continue;}
  const m=mat(g.t,rad(g.th||0)),b=1<<(N-1-q);for(let i=0;i<8;i++)if(!(i&b)){const j=i|b,ar=re[i],ai=im[i],br=re[j],bi=im[j];
   re[i]=m[0]*ar-m[1]*ai+m[2]*br-m[3]*bi;im[i]=m[0]*ai+m[1]*ar+m[2]*bi+m[3]*br;
   re[j]=m[4]*ar-m[5]*ai+m[6]*br-m[7]*bi;im[j]=m[4]*ai+m[5]*ar+m[6]*bi+m[7]*br;}}
 return [...re].map((r,i)=>({k:i.toString(2).padStart(3,'0'),p:r*r+im[i]*im[i],ph:Math.atan2(im[i],r),re:r,im:im[i]}));}
const blank=()=>[...Array(N)].map(()=>Array(COLS).fill(null));
let grid=blank(),sel='H',theta=90,cxDown=true,state=run(grid);
function blochVec(q){const b=1<<(N-1-q);let x=0,y=0,z=0;for(let i=0;i<8;i++)if(!(i&b)){const a=state[i],c=state[i|b];z+=a.p-c.p;x+=2*(a.re*c.re+a.im*c.im);y-=2*(a.im*c.re-a.re*c.im);}return[x,y,z];}
// ---------- window manager ----------
let z=10,wins={};const tasks=$('tasks');
function openApp(id){const a=APPS[id];if(wins[id]){wins[id].hidden=false;focusW(wins[id]);return;}
 const w=document.createElement('section');w.className='win';w.setAttribute('aria-label',a.t);const n=Object.keys(wins).length;
 w.style.left=Math.min(120+n*34,innerWidth-320)+'px';w.style.top=(40+n*30)+'px';w.style.width=a.w+'px';
 w.innerHTML=`<div class="tb"><span>${a.t}</span><button aria-label="Minimise">_</button><button class="x" aria-label="Close">×</button></div><div class="body"></div>`;
 osEl.appendChild(w);wins[id]=w;a.render(w.querySelector('.body'));
 const[mn,cl]=w.querySelectorAll('.tb button');mn.onclick=()=>{w.hidden=true;syncTasks();};cl.onclick=()=>{w.remove();delete wins[id];syncTasks();};
 drag(w);w.addEventListener('pointerdown',()=>focusW(w));focusW(w);play('tick');if(!tourOn)say(a.tip,a.t);}
function focusW(w){w.style.zIndex=++z;for(const k in wins)wins[k].classList.toggle('inactive',wins[k]!==w);syncTasks();}
function syncTasks(){tasks.innerHTML='';for(const k in wins){const b=document.createElement('button'),w=wins[k];b.textContent=APPS[k].t;b.className=!w.hidden&&!w.classList.contains('inactive')?'on':'';b.onclick=()=>{w.hidden=false;focusW(w);};tasks.appendChild(b);}}
function drag(w){const tb=w.querySelector('.tb');let d=null;
 tb.addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;d={x:e.clientX-w.offsetLeft,y:e.clientY-w.offsetTop};tb.setPointerCapture(e.pointerId);});
 tb.addEventListener('pointermove',e=>{if(!d)return;w.style.left=Math.max(0,Math.min(innerWidth-80,e.clientX-d.x))+'px';w.style.top=Math.max(0,Math.min(innerHeight-80,e.clientY-d.y))+'px';});
 tb.addEventListener('pointerup',()=>d=null);}
// ---------- tooltips (hover or keyboard focus) ----------
const tip=document.createElement('div');tip.id='tip';tip.setAttribute('role','tooltip');osEl.appendChild(tip);
function showTip(el){const[h,b]=el.dataset.tip.includes('||')?el.dataset.tip.split('||'):['',el.dataset.tip];tip.innerHTML=(h?`<b>${h}</b>`:'')+b;tip.classList.add('on');
 const r=el.getBoundingClientRect(),tw=tip.offsetWidth,th=tip.offsetHeight;let x=Math.max(8,Math.min(innerWidth-tw-8,r.left+r.width/2-tw/2)),y=r.bottom+10;if(y+th>innerHeight-50)y=r.top-th-10;tip.style.left=x+'px';tip.style.top=Math.max(8,y)+'px';}
const hideTip=()=>tip.classList.remove('on');
osEl.addEventListener('mouseover',e=>{const t=e.target.closest('[data-tip]');t?showTip(t):hideTip();});
osEl.addEventListener('focusin',e=>{const t=e.target.closest('[data-tip]');t?showTip(t):hideTip();});
osEl.addEventListener('mouseleave',hideTip);osEl.addEventListener('focusout',hideTip);osEl.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-tip]'))hideTip();});
// ---------- Qlippy ----------
const bub=$('bub');
function say(t,h,btn){bub.innerHTML=(h?`<b class="h">${h}</b>`:'')+t;if(btn){const b=document.createElement('button');b.className='btn qb';b.textContent=btn.label;b.onclick=btn.fn;bub.appendChild(b);}}
const IDLE=[['Nothing is built yet, so all three qubits sit at |0⟩. Open the Circuit Composer and drop in an H gate!','Empty circuit'],['A qubit is a bit like a spinning coin. H sets it spinning; measuring makes it land on 0 or 1.','Quick idea'],['Try Experiments, then pick Bell state. Two qubits get linked, so measuring one tells you the other.','Want a trick?']];let idleI=0;
const qq=$('q');setInterval(()=>{qq.classList.add('blink');setTimeout(()=>qq.classList.remove('blink'),150);},4200);
setInterval(()=>{qq.classList.add('stare');setTimeout(()=>qq.classList.remove('stare'),2200);},17000);
function analyze(){const tl=[];let cx=false;
 for(let c=0;c<COLS;c++){const ops=[];for(let q=0;q<N;q++){const g=grid[q][c];if(!g)continue;if(g.t==='CX'){cx=true;ops.push(`CNOT(q${q}→q${g.tg})`);}else ops.push(/^R/.test(g.t)?`${g.t}(${g.th}°) on q${q}`:`${g.t} on q${q}`);}if(ops.length)tl.push(ops.join(' + '));}
 if(!tl.length){const[t,h]=IDLE[idleI++%IDLE.length];return say(t,h,idleI%3===1?{label:'Take the tour',fn:()=>tour(0)}:null);}
 const ent=[0,1,2].filter(q=>Math.hypot(...blochVec(q))<.98).map(q=>'q'+q),on=state.filter(s=>s.p>1e-5),nH=grid.flat().filter(g=>g&&g.t==='H').length;
 const ket=on.slice(0,4).map(s=>`${s.re<-1e-4?'−':''}${Math.sqrt(s.p).toFixed(2)}|${s.k}⟩`).join(' + ').replace('+ −','− ')+(on.length>4?' + …':'');
 let m;if(ent.length)m=`${ent.join(' and ')} are entangled: a CNOT tied their fates together, so measuring one tells you the other.`;
 else if(on.length===1&&nH>=2)m=`Interference! The Hadamards made routes that cancel each other, leaving only |${on[0].k}⟩.`;
 else if(on.length===1)m=`No randomness: the gates steered the state onto exactly |${on[0].k}⟩.`;
 else if(cx)m='The CNOT ran, but its control was not in superposition, so nothing got entangled. Put an H before it!';
 else m=`A superposition over ${on.length} outcomes. Phase gates (Z, S, T, Rz) twist the hidden angles without changing bar heights, until an H turns them into odds.`;
 say(`${tl.map((s,i)=>`${i+1}. ${s}`).join('<br>')}<br><br>State ≈ ${ket}<br>${m}`,'Your circuit');}
// guided tour
let tourOn=false;
const TOUR=[['composer','The quantum wires','Each wire is a qubit that starts at |0⟩. Pick a gate, then click a wire slot. Hover any gate to see what it does.'],
 ['bloch','Seeing one qubit','The Bloch sphere shows a qubit as an arrow. Put an H on q0 and watch it swing from the north pole to the equator.'],
 ['state','Odds and hidden phase','The State Inspector shows the odds of all 8 outcomes. Add a Z after H: the bars stay 50/50 but the hidden phase flips.'],
 ['decomp','What real chips can do','Real hardware only runs a few physical rotations. The Transpiler rewrites each gate into them.'],
 ['measure','Looking at the qubits','Measurement collapses the state into plain 0s and 1s. The red ticks show what the math predicts.']];
function tour(i){tourOn=true;if(i>=TOUR.length){tourOn=false;return say('That is the whole desktop. Try Experiments next: guess first, then see.','Tour complete!');}
 const[a,h,b]=TOUR[i];openApp(a);say(b,`Tour ${i+1}/${TOUR.length}: ${h}`,{label:i<TOUR.length-1?'Next ▶':'Finish',fn:()=>tour(i+1)});play('tick');}
// ---------- Transpiler data (corrected: listed in the order the pulses are played) ----------
const fmt=d=>`${Math.round(d)}°`;
function decomp(g,th){const R={H:{n:'Hadamard (H)',s:['Rz(180°)','Ry(90°)'],w:'Real chips cannot play H directly. A half-turn of phase around Z, then a quarter-turn around Y, lands on exactly the same state (up to a global phase nobody can measure).'},
 X:{n:'Pauli-X (NOT)',s:['Ry(180°)','Rz(180°)'],w:'A bit-flip is a half-turn around Y followed by a half-turn of phase. Together they swap the poles, up to a global phase.'},
 Y:{n:'Pauli-Y',s:['Ry(180°)'],w:'Pauli-Y is just a half-turn around the Y axis, up to a global phase.'},
 Z:{n:'Pauli-Z',s:['Rz(180°)'],w:'Already native: on superconducting chips Z is a free software shift of the phase reference ("virtual Z").'},
 S:{n:'S gate',s:['Rz(90°)'],w:'A quarter-turn of phase around Z. Also a free virtual rotation.'},
 T:{n:'T gate',s:['Rz(45°)'],w:'An eighth-turn of phase around Z. Also a free virtual rotation.'},
 Rx:{n:`Rx(${fmt(th)})`,s:['Rz(90°)',`Ry(${fmt(th)})`,'Rz(-90°)'],w:'Without native X rotations, a chip twists its axes with a Z turn, rotates around Y, then twists back.'},
 Ry:{n:`Ry(${fmt(th)})`,s:[`Ry(${fmt(th)})`],w:'Ry is a physical microwave pulse, directly supported by the hardware.'},
 Rz:{n:`Rz(${fmt(th)})`,s:[`Rz(${fmt(th)})`],w:'Rz costs nothing: the chip just changes the timing of later pulses, so it has no physical error.'}};return R[g];}
// ---------- apps ----------
const APPS={
 composer:{t:'Circuit Composer',w:470,ico:'H',tip:'Pick a gate, then click a spot on a wire. Hover any gate to learn what it does.',
  render(el){el.innerHTML=`<p class="note">Each wire is a ${T('qubit')} that starts at |0⟩. Pick a ${T('gate')}, then click a spot on a wire. Time flows left to right.</p>
   <div class="pal">${Object.keys(GATES).map(g=>`<button data-g="${g}" data-tip="${tipOf(g)}" class="${g===sel?'sel':''}">${g==='CX'?'CNOT':g===''?'Erase':g}</button>`).join('')}</div><div class="row" id="opt"></div><div class="grid"></div>
   <div class="row"><button class="btn" id="clr">Clear</button><button class="btn" id="go" data-tip="Run||Recalculate and ask Qlippy to explain what your circuit just did.">Run ▶</button></div>`;
   el.querySelectorAll('.pal button').forEach(b=>b.onclick=()=>{sel=b.dataset.g;el.querySelectorAll('.pal button').forEach(x=>x.classList.toggle('sel',x===b));opts(el);play('tick');say(GATES[sel][1],GATES[sel][0]);});
   el.querySelector('#clr').onclick=()=>{grid=blank();drawGrid();update();};el.querySelector('#go').onclick=()=>{update();analyze();openApp('state');play('run');};opts(el);drawGrid();}},
 state:{t:'State Inspector',w:360,ico:'|ψ⟩',tip:'Each bar is the chance of one outcome. Hover a bar for its amplitude and phase.',render(el){el.innerHTML=`<p class="note">Chance of each ${T('basis','basis state')} |q0 q1 q2⟩. Bar colour shows the ${T('phase')}.</p><div class="bars" id="sv"></div>`;drawState();}},
 bloch:{t:'Bloch Sphere',w:320,ico:'◍',tip:'Each arrow is one qubit. Watch it move as you add gates, and shrink when qubits get entangled.',render(el){bloch(el);}},
 decomp:{t:'Transpiler',w:380,ico:'Rz',tip:'See how each gate becomes the few physical pulses a real chip can play.',
  render(el){let g='H';el.innerHTML=`<p class="note">Real chips only play a few physical rotations. A ${T('transpiler')} rewrites every ${T('gate')} into them. Pick one:</p><div class="pal">${['H','X','Y','Z','S','T','Rx','Ry','Rz'].map(k=>`<button data-g="${k}" data-tip="${tipOf(k)}" class="${k===g?'sel':''}">${k}</button>`).join('')}</div><div id="dc"></div>`;
   const draw=()=>{const D=decomp(g,theta);el.querySelector('#dc').innerHTML=`<div class="dcard"><b>${D.n}</b><div class="chips">${D.s.map(s=>`<span class="chip">${s}</span>`).join('<i>→</i>')}</div><p class="note">Played left to right. ${D.w}</p></div>`;};
   el.querySelectorAll('.pal button').forEach(b=>b.onclick=()=>{g=b.dataset.g;el.querySelectorAll('.pal button').forEach(x=>x.classList.toggle('sel',x===b));draw();play('tick');});draw();}},
 measure:{t:'Measurement Lab',w:360,ico:'▮▮',tip:'One shot = one random outcome. More shots, closer to the true odds.',
  render(el){el.innerHTML=`<p class="note">Run the circuit many times and count what comes out. Each run is one ${T('shot')}. The red tick is what the math predicts.</p><div class="row"><button class="btn" data-n="100">100 shots</button><button class="btn" data-n="1000">1,000</button><button class="btn" data-n="10000">10,000</button></div><div class="bars" id="hist"></div>`;
   el.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>shots(+b.dataset.n));}},
 experiments:{t:'Experiments',w:340,ico:'⊗',tip:'Guess what will happen first, then the computer shows you.',
  render(el){el.innerHTML='<p class="note">Pick an experiment. First you guess, then the computer shows you.</p>'+Object.keys(PRE).map(k=>`<div class="row"><button class="btn" data-p="${k}">${k}</button></div>`).join('');
   el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const name=b.dataset.p,E=EXPL[name];
    el.innerHTML=`<p class="note"><b>${name}</b><br>${E.q}</p><div class="row"><button class="btn" data-a="one">Always the same answer</button><button class="btn" data-a="mix">A random mix</button><button class="btn" data-a="linked">Random, but qubits always match</button></div>`;say(E.q,'Make a guess!');
    el.querySelectorAll('[data-a]').forEach(x=>x.onclick=()=>{grid=blank();PRE[name].forEach(([q,c,cell])=>grid[q][c]={...cell});openApp('composer');drawGrid();update();openApp('state');
     const ok=x.dataset.a===E.a;el.innerHTML=`<p class="note"><b>${ok?'You got it!':'Not quite.'}</b> ${E.why}</p><div class="row"><button class="btn" id="again">Try another</button></div>`;say(E.why,ok?'Nice prediction!':'Surprising, right?');play('run');el.querySelector('#again').onclick=()=>APPS.experiments.render(el);});});}},
 relic:{t:'⟁ Relic',w:340,ico:'⟁',tip:'You found something ancient. It makes the qubits noisy, just like real hardware.',
  render(el){el.innerHTML=`<p class="note">An extinct alien module that leaks ${T('noise')} into every shot: random bit flips, the way heat and stray signals disturb real qubits. Run a Bell state in Measurement Lab and watch |01⟩ and |10⟩ show up where they never should.</p><label>Noise <input type="range" min="0" max="20" value="${Math.round(noise*100)}"> <output>${Math.round(noise*100)}%</output></label>`;
   const r=el.querySelector('input'),o=el.querySelector('output');r.oninput=()=>{noise=r.value/100;o.textContent=r.value+'%';};}}};
const g1=(t)=>({t}),CX=tg=>({t:'CX',tg});
const PRE={'Coin flip (H)':[[0,0,g1('H')]],'Undo it (H then H)':[[0,0,g1('H')],[0,1,g1('H')]],'Phase trick (H Z H)':[[0,0,g1('H')],[0,1,g1('Z')],[0,2,g1('H')]],'Bell state':[[0,0,g1('H')],[0,1,CX(1)]],'GHZ state':[[0,0,g1('H')],[0,1,CX(1)],[1,2,CX(2)]]};
const EXPL={'Coin flip (H)':{q:'One H gate on a qubit, then measure it. What comes out?',a:'mix',why:'H puts the qubit in a perfect 50/50 superposition, so every measurement is a fair coin flip.'},
'Undo it (H then H)':{q:'Two H gates in a row, then measure. What comes out?',a:'one',why:'The second H undoes the first: the paths to 1 cancel out (destructive interference), so you always get 0. Superposition is not just randomness.'},
'Phase trick (H Z H)':{q:'H, then Z, then H again. What comes out?',a:'one',why:'Z secretly flips a hidden sign you cannot measure directly. The last H turns that hidden sign into a visible answer: always 1.'},
'Bell state':{q:'H on the top qubit, then a CNOT linking it to the one below. Measure both.',a:'linked',why:'Each qubit alone looks random, but the two always match: 00 or 11, never 01 or 10. That is entanglement.'},
'GHZ state':{q:'Three qubits chained together by CNOTs. Measure all three.',a:'linked',why:'All three always agree: 000 or 111. Entanglement scales up to as many qubits as you like.'}};
function bloch(el){let q=0,cur=[0,0,1];el.innerHTML=`<div class="pal">${[0,1,2].map(i=>`<button data-q="${i}" class="${i?'':'sel'}" data-tip="Qubit q${i}||Show the ${GL.bloch.split('||')[0]} arrow for wire q${i}.">q${i}</button>`).join('')}</div><canvas width="280" height="260" style="display:block;margin:auto;max-width:100%" data-tip="${A(GL.bloch)}"></canvas><p class="note" id="bn"></p>`;
 const cv=el.querySelector('canvas'),x=cv.getContext('2d'),bn=el.querySelector('#bn');
 el.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{q=+b.dataset.q;el.querySelectorAll('[data-q]').forEach(k=>k.classList.toggle('sel',k===b));});
 (function frame(t){if(!el.isConnected)return;requestAnimationFrame(frame);const tg=blochVec(q);cur=cur.map((v,i)=>v+(tg[i]-v)*.12);
  const len=Math.hypot(...cur),a=t/4000,ct=Math.cos(.4),st=Math.sin(.4),R=95,cx=140,cy=130,col=getComputedStyle(el).color;
  const P=(X,Y,Z)=>{const xr=X*Math.cos(a)-Y*Math.sin(a),yr=X*Math.sin(a)+Y*Math.cos(a);return[cx+xr*R,cy-(Z*ct+yr*st)*R];};
  x.clearRect(0,0,280,260);const g=x.createRadialGradient(cx-30,cy-35,10,cx,cy,R);g.addColorStop(0,'#ffffff66');g.addColorStop(1,'#1d5fd130');x.fillStyle=g;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();x.strokeStyle=col;x.globalAlpha=.6;x.lineWidth=1.5;x.stroke();
  x.beginPath();for(let k=0;k<=64;k++){const th=k/64*6.2832,p=P(Math.cos(th),Math.sin(th),0);k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]);}x.stroke();x.globalAlpha=1;
  x.fillStyle=col;x.font='16px VT323,monospace';[['|0⟩',0,0,1.2],['|1⟩',0,0,-1.2],['|+⟩',1.25,0,0],['|−⟩',-1.25,0,0]].forEach(([l,X,Y,Z])=>{const p=P(X,Y,Z);x.fillText(l,p[0]-10,p[1]+4);});
  const e=P(...cur);x.strokeStyle='#d4561e';x.lineWidth=4;x.lineCap='round';x.beginPath();x.moveTo(cx,cy);x.lineTo(e[0],e[1]);x.stroke();x.fillStyle='#d4561e';x.beginPath();x.arc(e[0],e[1],6,0,7);x.fill();
  bn.innerHTML=len>.97?'The arrow touches the sphere: this qubit has a definite state. Try H to swing it from |0⟩ (top) to |+⟩ (side).':`The arrow shrank (length ${len.toFixed(2)}). This qubit is ${T('entanglement','entangled')}, so alone it has no definite direction.`;})(0);}
function opts(el){const o=el.querySelector('#opt');if(!o)return;o.innerHTML='';
 if(/^R/.test(sel)){o.innerHTML=`<label data-tip="Angle θ||How far the rotation turns the qubit. 180° is a full flip.">Angle <input type="range" min="0" max="360" step="15" value="${theta}"> <output>${theta}°</output></label>`;const r=o.querySelector('input'),u=o.querySelector('output');r.oninput=()=>{theta=+r.value;u.textContent=theta+'°';};}
 if(sel==='CX'){o.innerHTML=`<button class="btn" data-tip="CNOT target||Which wire gets flipped when the control is 1: the one below or the one above.">Target: ${cxDown?'wire below ↓':'wire above ↑'}</button>`;o.firstChild.onclick=()=>{cxDown=!cxDown;opts(el);};}}
function drawGrid(){const g=wins.composer?.querySelector('.grid');if(!g)return;g.innerHTML='';
 for(let q=0;q<N;q++){g.insertAdjacentHTML('beforeend',`<span class="lbl" data-tip="Qubit q${q}||A wire carrying one qubit. It starts as |0⟩ on the left.">q${q} |0⟩</span>`);
  for(let c=0;c<COLS;c++){const b=document.createElement('button'),v=grid[q][c];b.className='cell';
   let tgt=false,tg=null;for(let k=0;k<N;k++)if(grid[k][c]?.t==='CX'&&grid[k][c].tg===q){tgt=true;tg=k;}
   b.setAttribute('aria-label',`qubit ${q}, step ${c+1}: ${v?v.t:tgt?'CNOT target':'empty'}`);
   if(v)b.innerHTML=`<i class="${v.t==='CX'?'c':''}">${v.t==='CX'?'●':v.t}</i>`;else if(tgt)b.innerHTML='<i class="c">⊕</i>';
   const gk=v?v.t:tgt?'CX':'';if(v||tgt)b.dataset.tip=GATES[gk].join('||')+(v&&/^R/.test(v.t)?` Angle: ${v.th}°.`:'');
   b.onclick=()=>place(q,c,tgt);g.appendChild(b);}}}
function place(q,c,tgt){const v=grid[q][c];
 if(tgt)return say('That spot is the target of a CNOT in this step. Erase the CNOT (on the control wire) first.');
 if(sel===''){grid[q][c]=null;}else if(v&&v.t===sel&&!/^R/.test(sel)){grid[q][c]=null;}
 else if(sel==='CX'){const tg=cxDown?q+1:q-1;if(tg<0||tg>=N)return say('There is no wire there for the CNOT to target. Flip its direction.');
  if(grid[tg][c]||grid.some((r,k)=>r[c]?.t==='CX'&&r[c].tg===tg))return say('The target wire is busy in this step. Pick another step.');grid[q][c]={t:'CX',tg};}
 else grid[q][c]=/^R/.test(sel)?{t:sel,th:theta}:{t:sel};
 play('place');drawGrid();update();}
function update(){state=run(grid);drawState();}
function drawState(){const el=$('sv');if(!el)return;el.innerHTML=state.map(s=>`<div data-tip="${A(`|${s.k}⟩ (basis state)||Amplitude ${s.re.toFixed(2)} ${s.im<0?'−':'+'} ${Math.abs(s.im).toFixed(2)}i, phase ${Math.round(s.ph*57.3)}°. Chance = amplitude squared = ${(s.p*100).toFixed(1)}%.`)}"><span>|${s.k}⟩</span><em style="width:${Math.max(.5,s.p*100)}%;filter:hue-rotate(${s.ph*57}deg)"></em><span>${(s.p*100).toFixed(1)}%</span></div>`).join('');}
function shots(n){const c={};for(let i=0;i<n;i++){let r=Math.random(),k=state.length-1;for(let j=0;j<state.length;j++){r-=state[j].p;if(r<0){k=j;break;}}let key=state[k].k;if(noise)key=[...key].map(b=>Math.random()<noise?(b==='0'?'1':'0'):b).join('');c[key]=(c[key]||0)+1;}
 const h=$('hist');let f=0;play('measure');const id=setInterval(()=>{f++;const t=Math.min(1,f/18);h.innerHTML=state.map(s=>`<div data-tip="${A(`|${s.k}⟩||Math predicts ${(s.p*100).toFixed(1)}%. You measured ${((c[s.k]||0)/n*100).toFixed(1)}%. With more shots the two get closer (error shrinks like 1/√N).`)}"><span>|${s.k}⟩</span><span class="trk"><em style="width:${(c[s.k]||0)/n*100*t}%"></em><u style="left:${s.p*100}%"></u></span><span>${Math.round((c[s.k]||0)*t)}</span></div>`).join('');if(t>=1)clearInterval(id);},50);
 say(`${n.toLocaleString()} shots. The counts wobble around the red ticks, and wobble less as shots go up.${noise?' The relic is adding noise, so impossible outcomes leak in.':''}`,'Measured!');}
// ---------- desktop ----------
const icons=$('icons');function drawIcons(){icons.innerHTML='';for(const k in APPS)if(k!=='relic'||gold)icons.insertAdjacentHTML('beforeend',`<button class="ico" data-a="${k}"><b>${APPS[k].ico}</b><span>${APPS[k].t}</span></button>`);icons.querySelectorAll('.ico').forEach(b=>b.onclick=()=>openApp(b.dataset.a));}drawIcons();
$('start').onclick=()=>tour(0);
const qw=$('q'),qs=qw.querySelector('svg');let qd=null;
qs.addEventListener('pointerdown',e=>{e.preventDefault();const r=qw.getBoundingClientRect();qd={dx:e.clientX-r.left,dy:e.clientY-r.top,m:0};qs.setPointerCapture(e.pointerId);});
qs.addEventListener('pointermove',e=>{if(!qd)return;qd.m++;qw.style.right=qw.style.bottom='auto';qw.style.left=Math.max(0,Math.min(innerWidth-qw.offsetWidth,e.clientX-qd.dx))+'px';qw.style.top=Math.max(0,Math.min(innerHeight-qw.offsetHeight,e.clientY-qd.dy))+'px';});
qs.addEventListener('pointerup',()=>{if(qd&&qd.m<3)analyze();qd=null;});qs.addEventListener('lostpointercapture',()=>qd=null);qs.addEventListener('pointercancel',()=>qd=null);qs.ondragstart=()=>false;
addEventListener('pointermove',e=>{const r=qs.getBoundingClientRect(),dx=Math.max(-3,Math.min(3,(e.clientX-r.left-32)/80)),dy=Math.max(-3,Math.min(3,(e.clientY-r.top-46)/80));['e1','e2','e3'].forEach(i=>$(i).setAttribute('transform',`translate(${dx} ${dy})`));});
const ck=$('clock');(function t(){ck.textContent=new Date().toTimeString().slice(0,5);setTimeout(t,10000);})();
// low-res sky: a slow rain of alien and quantum glyphs, drawn at 1/3 size and scaled up for chunky pixels
const sc=$('stars'),sx=sc.getContext('2d'),RG=Array.from('ᔑʖᓵ↸ᒷ⎓⊣⍑╎⋮ψ01⟩⊗H');let W,H,cols=[],last=0;
function sizeR(){W=sc.width=Math.ceil(innerWidth/3);H=sc.height=Math.ceil(innerHeight/3);cols=Array(Math.ceil(W/7)).fill(0).map(()=>Math.random()*H);}
function tick(t){if(!osOn){raf=0;return;}raf=requestAnimationFrame(tick);if(t-last<80)return;last=t;sx.clearRect(0,0,W,H);sx.font='7px monospace';const c=gold?'255,210,122':'63,208,138';
 cols.forEach((y,i)=>{for(let k=0;k<8;k++){sx.fillStyle=`rgba(${c},${(8-k)/8*.3})`;sx.fillText(RG[(i*7+k+(y/7|0))%RG.length],i*7,y-k*7);}cols[i]=y>H+60&&Math.random()>.97?0:y+2.5;});}
addEventListener('resize',sizeR);
say('Open the Circuit Composer to build your first quantum circuit.','Hi, I’m Qlippy!',{label:'Take the tour',fn:()=>tour(0)});
window.OS={open:false,
 show(){osEl.hidden=false;requestAnimationFrame(()=>osEl.classList.add('on'));this.open=osOn=true;sizeR();if(!raf)raf=requestAnimationFrame(tick);if(gold)say('The relic is awake. Your measurements feel… less certain.','Something woke up.');},
 hide(){osEl.classList.remove('on');this.open=osOn=false;hideTip();setTimeout(()=>{if(!this.open)osEl.hidden=true;},600);},
 secret(on){gold=on;noise=on?0.05:0;if(!on&&wins.relic){wins.relic.remove();delete wins.relic;syncTasks();}drawIcons();osEl.classList.toggle('relic',on);}};
$('osoff').onclick=()=>window.KB_back&&window.KB_back();
})();
