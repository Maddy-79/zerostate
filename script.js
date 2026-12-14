// drifting glyphs
const GL=Array.from('ᔑʖᓵ↸ᒷ⎓⊣⍑╎⋮ꖌꖎᒲリ𝙹!¡ᑑ∷ᓭℸ⚍⍊∴⨅'),gw=document.getElementById('glyphs'),QS=['ψ','ħ','|0⟩','|1⟩','|+⟩','⟨ψ|','⊗','H','σₓ','†','φ','∑'],QM=['wave function','Planck constant','qubit: zero','qubit: one','superposition','bra (the mirror of a ket)','joins qubits together','Hadamard gate','NOT gate','undo a gate','phase','sum over states'];
for(let i=0;i<28;i++){const e=document.createElement('span');{const q=Math.random()<.35,i=Math.random()*QS.length|0;e.textContent=q?QS[i]:GL[Math.random()*GL.length|0];if(q)e.dataset.m=QM[i];}
 e.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;font-size:${10+Math.random()*7}px;opacity:${.06+Math.random()*.14};animation-duration:${30+Math.random()*40}s;--dx:${(Math.random()-.5)*120}px;--dy:${(Math.random()-.5)*120}px;--r:${(Math.random()-.5)*90}deg`;gw.appendChild(e);}
const cv=document.getElementById('c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(30,1,0.01,10),CZ=0.52;C.position.set(0,0.005,CZ);
const pmrem = new THREE.PMREMGenerator(R);
const envScene = new THREE.RoomEnvironment();
S.environment = pmrem.fromScene(envScene, 0.04).texture;
envScene.dispose();
pmrem.dispose();

cv.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  document.getElementById('hint').textContent = 'Graphics context lost — restart browser or reload.';
});
cv.addEventListener('webglcontextrestored', () => {
  document.getElementById('hint').textContent = unlocked ? 'Something woke up.' : 'Click the screen to start.';
  last = performance.now();
  requestAnimationFrame(loop);
});
// the pointer is the only real light; the rest is faint starlight
const torch=new THREE.PointLight(0xffd9b0,1.6,0.32,1.6);torch.position.set(0.08,0.06,0.09);S.add(torch);
const rim=new THREE.PointLight(0x7f6cff,0.35,2);rim.position.set(-0.2,0.08,-0.2);S.add(rim);
S.add(new THREE.HemisphereLight(0x9aa6ff,0x120a18,0.18));const ENV=0.12;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
// aging shader: blotchy grime + roughness wear, optional patina tint
function age(m,amt,tint){m.onBeforeCompile=s=>{s.uniforms.uAge={value:amt};s.uniforms.uTint={value:new THREE.Color(tint||0)};s.uniforms.uT={value:tint?1:0};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vP;uniform float uAge,uT;uniform vec3 uTint;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
 .replace('#include <color_fragment>','#include <color_fragment>\nfloat bl=n3(vP*120.);diffuseColor.rgb*=1.-uAge*.55*smoothstep(.45,.85,bl);diffuseColor.rgb=mix(diffuseColor.rgb,uTint,uT*uAge*smoothstep(.62,.9,n3(vP*260.+7.)));')
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(n3(vP*180.)*.6+n3(vP*900.)*.4-.4)*uAge,0.,1.);');};m.needsUpdate=true;}
const fc=document.createElement('canvas');fc.width=256;fc.height=144;const fx=fc.getContext('2d');
const tex=new THREE.CanvasTexture(fc);tex.encoding=THREE.sRGBEncoding;
const COLS=['#ffb347','#7fe7ff','#c9a2ff','#9dff9a'];let col=0;const CRACK=[[196,0],[184,22],[192,40],[168,58],[176,80],[150,96],[158,118],[132,144]];
const pivot=new THREE.Group();S.add(pivot);
let screen,knob,button,secret,noteBack,stickerMesh,unlocked=false,mouse={x:0,y:0},look={x:0,y:0},yaw=0,yawV=0,mode='normal',modeT=0,blink=0,nextBlink=2,nextStare=9,hover=null,booting=0,bootT=0,kAng=0,kTarget=0,press=0,sPress=0,superT=0;
function centerMesh(m){m.geometry.computeBoundingBox();const c=new THREE.Vector3();m.geometry.boundingBox.getCenter(c);m.geometry.translate(-c.x,-c.y,-c.z);m.position.add(c);}
function stickerTex(){const W=512,H=340,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const t=new THREE.CanvasTexture(c);
 function paint(){x.clearRect(0,0,W,H);x.fillStyle='#f3e6bd';x.beginPath();x.moveTo(0,0);x.lineTo(440,0);x.lineTo(W,72);x.lineTo(W,H);x.lineTo(0,H);x.fill();
 x.fillStyle='#d4c18e';x.beginPath();x.moveTo(440,0);x.lineTo(440,72);x.lineTo(W,72);x.fill();
 const cx=130,cy=180,r=105;x.strokeStyle='#2b1d12';x.lineWidth=9;x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();
 x.lineWidth=5;x.setLineDash([14,10]);x.beginPath();x.ellipse(cx,cy,r,r*.32,0,0,7);x.stroke();x.setLineDash([]);
 x.strokeStyle=x.fillStyle='#d4561e';x.lineWidth=11;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx,cy-r+24);x.stroke();
 x.beginPath();x.moveTo(cx-20,cy-r+32);x.lineTo(cx,cy-r-4);x.lineTo(cx+20,cy-r+32);x.fill();x.beginPath();x.arc(cx,cy,10,0,7);x.fill();
 x.fillStyle='#2b1d12';x.font='bold 96px VT323,monospace';x.fillText('|0⟩',262,150);x.font='50px VT323,monospace';x.fillText('up quark',262,214);x.fillText('spin ↑',262,262);x.font='36px VT323,monospace';x.fillText('zero state',262,316);
 for(let i=0;i<400;i++){x.fillStyle=`rgba(90,60,20,${Math.random()*.08})`;x.fillRect(Math.random()*W,Math.random()*H,3,3);}t.needsUpdate=true;}
 paint();document.fonts.load('50px VT323').then(paint);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;}
function engraveTex(s){const c=document.createElement('canvas');c.width=704;c.height=132;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c),w=s.split('').join(' ');
 function paint(){x.clearRect(0,0,704,132);x.font='bold 100px VT323,monospace';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffffff55';x.fillText(w,354,70);x.fillStyle='#0a0a0c';x.fillText(w,352,66);t.needsUpdate=true;}
 paint();document.fonts.load('100px VT323').then(paint);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;}
function noteTex(){const W=512,H=384,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c);let sd=7;const r=()=>(sd=(sd*9301+49297)%233280)/233280;
 const L=['THE SKY IS TEARING.','this button feeds the box','a little RANDOMNESS.','measurements will go wrong.','it is not broken. it is','the universe being honest.','press again and it stops.','the sun is dying. we are','out of time. remember us.'];
 function paint(){sd=7;x.clearRect(0,0,W,H);x.fillStyle='#d9ccaa';x.beginPath();x.moveTo(0,14);for(let i=0;i<=16;i++)x.lineTo(i*32,i%2?4:16+r()*6);x.lineTo(W,H);x.lineTo(0,H);x.fill();
  [[40,330,150],[470,300,120],[430,40,90]].forEach(([a,b,rad])=>{const g=x.createRadialGradient(a,b,4,a,b,rad);g.addColorStop(0,'#1a0c0488');g.addColorStop(1,'#1a0c0400');x.fillStyle=g;x.fillRect(0,0,W,H);});
  x.strokeStyle='#8a6a3a55';x.lineWidth=5;x.beginPath();x.arc(360,250,60,0,7);x.stroke();
  x.fillStyle='#24140a';L.forEach((s,i)=>{x.font=`${i==0?44:34}px VT323,monospace`;let px=26+r()*8;const py=62+i*36;[...s].forEach(ch=>{x.save();x.translate(px,py+(r()-.5)*7);x.rotate((r()-.5)*.28);x.fillText(ch,0,0);x.restore();px+=x.measureText(ch).width+r()*1.5;});});
  x.strokeStyle='#24140a';x.lineWidth=3;x.beginPath();x.moveTo(30,372);for(let i=1;i<14;i++)x.lineTo(30+i*22,372+(i%2?-8:6));x.stroke();t.needsUpdate=true;}
 paint();document.fonts.load('34px VT323').then(paint);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;}
const bin=Uint8Array.from(atob(GLB),c=>c.charCodeAt(0)).buffer;
new THREE.GLTFLoader().parse(bin,'',g=>{
  const inner=g.scene;let darkMat;
  inner.traverse(o=>{if(o.isCamera)o.visible=false;if(!o.isMesh)return;const m=o.material,n=m.name;m.envMapIntensity=ENV;
   if(n==='matte steel'){age(m,0.5);}
   if(n==='polished copper'){button=o;centerMesh(o);m.envMapIntensity=0.5;m.color.setRGB(1,0.5,0.25);m.roughness=0.12;m.emissive=new THREE.Color(0x2a0a02);}
   if(n==='cream soft touch plastic'){knob=o;centerMesh(o);age(m,0.35);}
   if(n==='black low gloss plastic')darkMat=m;});
  inner.position.z=-0.03;pivot.rotation.y=Math.PI;
  const dm=darkMat||new THREE.MeshStandardMaterial({color:0x151515,roughness:.7});
  // side vents
  let body;inner.traverse(o=>{if(o.isMesh&&o.material.name==='matte steel')body=o;});inner.updateMatrixWorld(true);
  const rc=new THREE.Raycaster(),X=new THREE.Vector3(1,0,0),L=(a,b,c)=>inner.localToWorld(new THREE.Vector3(a,b,c));
  // snap parts onto the real body surface so they follow its shape
  function stick(origin,dir,mesh,off,axis){rc.set(origin,dir);const h=body&&rc.intersectObject(body,false)[0];if(!h)return false;const n=h.face.normal.clone().transformDirection(body.matrixWorld);mesh.position.copy(inner.worldToLocal(h.point.clone())).addScaledVector(n,off);mesh.quaternion.setFromUnitVectors(axis||X,n);mesh.userData.nrm=n;mesh.userData.p0=mesh.position.clone();inner.add(mesh);return true;}
  for(const sx of[-1,1])for(let i=0;i<6;i++)stick(L(sx*0.2,0.018-i*0.0065,0.026),new THREE.Vector3(-sx,0,0),new THREE.Mesh(new THREE.BoxGeometry(0.0006,0.0026,0.024),dm),0.0002);
  // knob indicator
  if(knob){const ind=new THREE.Mesh(new THREE.BoxGeometry(0.0012,0.0038,0.0008),dm);ind.position.set(0,0.0022,-0.0034);knob.add(ind);}
  // secret button on the back
  secret=new THREE.Mesh(new THREE.CylinderGeometry(0.0035,0.0035,0.002,24),new THREE.MeshStandardMaterial({color:0x8a1f22,roughness:.45,metalness:.2,envMapIntensity:ENV}));
  age(secret.material,0.6);stick(L(0,-0.014,0.2),new THREE.Vector3(0,0,-1),secret,0.0008,new THREE.Vector3(0,1,0));
  // word carved above the red button, and a desperate note stuck beside it
  const Zv=new THREE.Vector3(0,0,1),back=new THREE.Vector3(0,0,-1);
  stick(L(0,-0.0045,0.2),back,new THREE.Mesh(new THREE.PlaneGeometry(0.044,0.0082),new THREE.MeshStandardMaterial({map:engraveTex('RANDOMNESS'),transparent:true,roughness:.7,envMapIntensity:ENV,polygonOffset:true,polygonOffsetFactor:-2})),0.0002,Zv);
  const nb=new THREE.Mesh(new THREE.PlaneGeometry(0.026,0.0195),new THREE.MeshStandardMaterial({map:noteTex(),transparent:true,roughness:.85,envMapIntensity:.35}));
  if(stick(L(-0.028,0.014,0.2),back,nb,0.0003,Zv)){nb.rotateZ(0.1);noteBack=nb;}
  // sticker, bottom-right as seen from the front, stuck on a bit crooked
  const st=new THREE.Mesh(new THREE.PlaneGeometry(0.019,0.0126),new THREE.MeshStandardMaterial({map:stickerTex(),roughness:.8,transparent:true,envMapIntensity:.35}));
  st.position.set(-0.0385,-0.031,-0.0003);st.rotation.set(0,Math.PI,0.08);stickerMesh=st;inner.add(st);
  screen=new THREE.Mesh(new THREE.PlaneGeometry(0.08,0.045),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
  screen.position.set(0,0.0095,0.0018-0.03);screen.rotation.y=Math.PI;pivot.add(inner,screen);
  const glow=new THREE.PointLight(0xffb347,0.25,0.25);glow.position.set(0,0.01,-0.06);pivot.add(glow);pivot.userData.glow=glow;
  document.getElementById('load').remove();
});
function eye(x,y,h,c){fx.fillStyle=c;fx.fillRect(x-11,y-h/2,22,h);}
function face(c,ox,oy,a){
  fx.globalAlpha=a;const lx=128+look.x*26+ox,ly=70-look.y*16+oy;
  if(mode==='secret'){fx.fillStyle=c;fx.font='64px VT323,monospace';fx.textAlign='center';fx.fillText('|ψ⟩',lx,ly+20);fx.textAlign='start';}
  else if(mode==='happy'){fx.strokeStyle=c;fx.lineWidth=7;[-38,38].forEach(d=>{fx.beginPath();fx.moveTo(lx+d-14,ly+8);fx.lineTo(lx+d,ly-8);fx.lineTo(lx+d+14,ly+8);fx.stroke();});}
  else{let h=mode==='stare'?5:mode==='sleepy'?10:38;h*=blink>0?0.1:1;eye(lx-38,ly,h,c);eye(lx+38,ly,h,c);
    if(mode==='stare'){fx.fillRect(lx-50,ly-14,24,4);fx.fillRect(lx+26,ly-14,24,4);}}
  fx.globalAlpha=1;}
function draw(t){
  const c=unlocked?'#ffd27a':COLS[col];fx.fillStyle='#120a06';fx.fillRect(0,0,256,144);
  const g=fx.createRadialGradient(128,72,10,128,72,150);g.addColorStop(0,c+'33');g.addColorStop(1,'#0000');fx.fillStyle=g;fx.fillRect(0,0,256,144);
  if(superT>0){const j=Math.sin(t*40)*6;face(c,-18+j,0,0.5);face(c,18-j,0,0.5);}else face(c,0,0,1);
  if(unlocked){fx.strokeStyle='#ffd27a';fx.lineWidth=2;fx.shadowColor='#ffd27a';fx.shadowBlur=6;fx.beginPath();CRACK.forEach((p,i)=>i?fx.lineTo(p[0],p[1]):fx.moveTo(p[0],p[1]));fx.stroke();fx.shadowBlur=0;if(((t*3)|0)%5===0){fx.fillStyle='#ffd27a33';fx.fillRect(0,(t*97)%144,256,3);}}
  fx.fillStyle='rgba(0,0,0,.28)';for(let y=(t*20|0)%3;y<144;y+=3)fx.fillRect(0,y,256,1);
  tex.needsUpdate=true;}
const ray=new THREE.Raycaster(),v2=new THREE.Vector2();
function pick(e){v2.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(v2,C);const h=ray.intersectObjects([screen,knob,button,secret,stickerMesh,noteBack].filter(Boolean),false)[0];return h&&h.object;}
let down=null;
function kAngle(e){const p=new THREE.Vector3();knob.getWorldPosition(p).project(C);return Math.atan2((-p.y*.5+.5)*innerHeight-e.clientY,e.clientX-(p.x*.5+.5)*innerWidth);}
cv.addEventListener('pointerdown',e=>{startAudio();if(booting)return;const o=pick(e);down={x:e.clientX,last:e.clientX,moved:0,obj:o,k0:kTarget,a:o&&o===knob?kAngle(e):0};cv.setPointerCapture(e.pointerId);});
addEventListener('pointermove',e=>{idle=0;mouse.x=e.clientX/innerWidth*2-1;mouse.y=-(e.clientY/innerHeight)*2+1;
  if(down){const dx=e.clientX-down.last;down.last=e.clientX;down.moved+=Math.abs(dx)+Math.abs(e.movementY||0);
    if(down.obj===knob){const a=kAngle(e);let d=a-down.a;d=Math.atan2(Math.sin(d),Math.cos(d));down.a=a;kTarget-=d;setCol();}else{yawV=dx*0.012;yaw+=yawV;}}
  else{hover=pick(e);cv.style.cursor=hover?'pointer':'grab';}});
addEventListener('pointerup',e=>{if(!down)return;const d=down;down=null;if(d.moved<6)act(d.obj);});
cv.addEventListener('keydown',e=>{if(e.key==='Enter')act(screen);if(e.key==='k')act(knob);if(e.key==='b')act(button);if(e.key==='ArrowLeft')yaw-=.3;if(e.key==='ArrowRight')yaw+=.3;});
function setCol(){const n=COLS.length,c=((Math.round(-kTarget/(Math.PI/2))%n)+n)%n;if(c!==col){col=c;sfx('tick');}}
function act(o){if(!o||booting||peek.classList.contains('on'))return;
  if(o===stickerMesh)openSticker();if(o===noteBack)openSticker(noteBack);
  if(o===screen){booting=1;bootT=0;mode='happy';sfx('boot');}
  if(o===knob){kTarget-=Math.PI/2;setCol();mode='happy';modeT=0.8;}
  if(o===button){press=1;superT=1.4;sfx('super');decode();}
  if(o===secret){sPress=1;sfx('secret');unlocked=!unlocked;OS.secret(unlocked);rip();gw.classList.toggle('awake',unlocked);mode=unlocked?'secret':'stare';modeT=unlocked?0:1.2;
    document.getElementById('hint').textContent=unlocked?'Something woke up.':'Click the screen to start.';}}
window.KB_back=document.getElementById('back').onclick=()=>{OS.hide();document.getElementById('boot').classList.remove('on');booting=0;bootT=0;mode=unlocked?'secret':'normal';last=performance.now();requestAnimationFrame(loop);};
const peek=document.getElementById('peek'),hintEl=document.getElementById('hint'),titleEl=document.getElementById('title'),sndBtn=document.getElementById('snd');
let AC,master,echo,muted=false;
function startAudio(){if(AC||muted)return;AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=0;master.connect(AC.destination);master.gain.linearRampToValueAtTime(0.5,AC.currentTime+3);
 const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;lp.Q.value=6;lp.connect(master);
 [55,55.3,82.4].forEach((f,i)=>{const o=AC.createOscillator();o.type=i<2?'sawtooth':'sine';o.frequency.value=f;const g=AC.createGain();g.gain.value=i<2?0.12:0.08;o.connect(g).connect(lp);o.start();});
 const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=0.05;lg.gain.value=160;lfo.connect(lg).connect(lp.frequency);lfo.start();
 const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const ns=AC.createBufferSource();ns.buffer=nb;ns.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.Q.value=8;bp.frequency.value=700;const ng=AC.createGain();ng.gain.value=0.05;ns.connect(bp).connect(ng).connect(master);ns.start();
 const l2=AC.createOscillator(),l2g=AC.createGain();l2.frequency.value=0.03;l2g.gain.value=500;l2.connect(l2g).connect(bp.frequency);l2.start();
 echo=AC.createDelay(1);echo.delayTime.value=0.45;const fb=AC.createGain();fb.gain.value=0.45;echo.connect(fb).connect(echo);echo.connect(master);
 (function ping(){tone(880*[1,1.5,1.2,2][Math.random()*4|0],0.04,2.5,'sine',true);setTimeout(ping,6000+Math.random()*9000);})();
 sndBtn.textContent='sound on';sndBtn.setAttribute('aria-pressed','true');}
function tone(f,v,dur,type,wet,f2){if(!AC||muted)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g).connect(master);if(wet)g.connect(echo);o.start(t);o.stop(t+dur);}
function openSticker(m){m=m||stickerMesh;peek.querySelector('img').alt=m===stickerMesh?'Zero State qubit sticker':'A shaky handwritten note about the red button';peek.querySelector('img').src=m.material.map.image.toDataURL();peek.classList.add('on');sfx('peel');peek.querySelector('button').focus();}
let decT;function decode(){gw.classList.add('dec');hintEl.textContent='Decoding the ancient script...';clearTimeout(decT);decT=setTimeout(()=>{gw.classList.remove('dec');hintEl.textContent=unlocked?'Something woke up.':'Click the screen to start.';},7000);}
function rip(){const d=document.getElementById('rip'),w=innerWidth,h=innerHeight;let x=w*.5+(Math.random()-.5)*w*.3,p='M'+x+' 0';for(let y=50;y<h+50;y+=55){x+=(Math.random()-.5)*110;p+=' L'+x+' '+y;}
 d.innerHTML=`<svg width="100%" height="100%"><path d="${p}" pathLength="1" fill="none" stroke="#ffd27a" stroke-width="12" opacity=".35"/><path d="${p}" pathLength="1" fill="none" stroke="#fff4d0" stroke-width="3" stroke-linejoin="bevel"/></svg>`;d.className='';void d.offsetWidth;d.className='go';}
function closeSticker(){if(!peek.classList.contains('on'))return;peek.classList.remove('on');cv.focus();}
peek.onclick=e=>{if(e.target.tagName!=='IMG')closeSticker();};
addEventListener('keydown',e=>{if(e.key==='Escape')closeSticker();});
function sfx(k){if(k==='tick')tone(1800,0.08,0.04,'square');
 if(k==='peel')tone(320,0.08,0.18,'triangle',false,180);
 if(k==='boot'){tone(110,0.2,1.4,'sawtooth',false,880);tone(220,0.1,1.4,'sine',true,1760);}
 if(k==='super'){tone(440,0.12,1.3,'sine',true,470);tone(440,0.12,1.3,'sine',true,415);setTimeout(()=>tone(990,0.15,0.25,'triangle',true),1400);}
 if(k==='secret'){tone(55,0.4,2,'sine',false,40);tone(1320,0.06,2.5,'sine',true,1980);}}
sndBtn.onclick=()=>{if(AC){muted=!muted;master.gain.setTargetAtTime(muted?0:0.5,AC.currentTime,0.3);sndBtn.textContent=muted?'sound off':'sound on';sndBtn.setAttribute('aria-pressed',String(!muted));}else{muted=false;startAudio();}};
function size(){R.setSize(innerWidth,innerHeight,false);C.aspect=innerWidth/innerHeight;C.fov=C.aspect<0.8?48:30;C.updateProjectionMatrix();}
addEventListener('resize',size);size();
let last=performance.now(),fr=0,idle=0,drift=0;const tv=new THREE.Vector3();
function loop(now){if(OS.open&&bootT>2.1)return;requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,0.05),t=now/1000;last=now;if(!screen)return;
  look.x+=(mouse.x-look.x)*0.08;look.y+=(mouse.y-look.y)*0.08;
  // light rides the pointer just in front of the computer; drifts slowly when the mouse rests
  idle+=dt;if(idle>3){drift+=dt*0.3;tv.set(0.11*Math.cos(drift),0.03+0.04*Math.sin(drift*1.6),0.075);}
  else{ray.setFromCamera(v2.set(mouse.x,mouse.y),C);ray.ray.at((0.075-C.position.z)/ray.ray.direction.z,tv);}
  torch.position.lerp(tv,1-Math.exp(-dt/(idle>3?0.8:0.07)));
  nextBlink-=dt;if(nextBlink<0){blink=0.12;nextBlink=2+Math.random()*4;}blink-=dt;
  if(modeT>0){modeT-=dt;if(modeT<=0)mode=unlocked?'secret':'normal';}
  nextStare-=dt;if(nextStare<0&&!booting&&!unlocked){mode='stare';modeT=1.6;nextStare=10+Math.random()*10;}
  if(!unlocked){if(hover===screen&&mode==='normal')mode='happy';else if(hover!==screen&&mode==='happy'&&modeT<=0&&!booting)mode='normal';}
  if(superT>0){superT-=dt;if(superT<=0){mode=Math.random()<0.5?'happy':'sleepy';modeT=1.5;}}
  if(!down){yawV*=0.94;yaw+=yawV;}
  const f=reduce?0:1;pivot.position.y=Math.sin(t*1.3)*0.004*f;
  pivot.rotation.y=Math.PI+yaw+look.x*0.25+Math.sin(t*0.7)*0.05*f;pivot.rotation.x=-look.y*0.12+Math.sin(t*0.9)*0.03*f;pivot.rotation.z=Math.sin(t*0.6)*0.02*f;
  if(knob){kAng+=(kTarget-kAng)*0.15;knob.rotation.z=kAng;}
  if(button){press=Math.max(0,press-dt*4);button.userData.z0??=button.position.z;button.position.z=button.userData.z0+press*0.0015;}
  sPress=Math.max(0,sPress-dt*4);if(secret.userData.p0)secret.position.copy(secret.userData.p0).addScaledVector(secret.userData.nrm,-sPress*0.0012);
  pivot.userData.glow.color.set(unlocked?'#ffd27a':COLS[col]);pivot.userData.glow.intensity=0.22+Math.sin(t*3)*0.04;
  if(booting){bootT+=dt;const k=Math.min(bootT/1.4,1),e=k*k*(3-2*k);C.position.z=CZ-e*(CZ-0.05);
    if(k<0.05){yaw=Math.round(yaw/(Math.PI*2))*Math.PI*2;yawV=0;}
    document.documentElement.style.setProperty('--scr',unlocked?'#ffd27a':COLS[col]);if(k>=1&&!OS.open)OS.show();}
  else C.position.z+=(CZ-C.position.z)*0.1;
  hintEl.style.opacity=titleEl.style.opacity=booting?0:1;
  fr^=1;if(!OS.open&&fr)draw(t);if(!(booting&&bootT>2.05))R.render(S,C);}
requestAnimationFrame(loop);

