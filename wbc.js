/* Moving white cells (code only, no images, works offline)
   1) Background layer: neutrophils, monocytes, eosinophils and lymphocytes drift behind the text and
      engulf small bacteria (cocci and rods) they meet (phagocytosis).
   2) Page change: a neutrophil sweeps across and engulfs the old page title,
      then the new title appears. Body text is never touched.
   3) Red cells: 3D biconcave discs tumble gently in the background flow and stream across the
      screen on page change; white cells push through them.
   4) Red-cell chapters: part of the red cells take the shape typical of that chapter (sickle, target,
      spherocyte...). 5) Tap a cell in empty page space for a one-line fact with its textbook page.
   Setting: localStorage 'wbcFx' = auto | on | always | off.
   auto/on = "2 seconds" (default): cells move only for 2 s after each page change, then fade
   out (gone by 1.9 s) and the drawing loop stops, leaving a still page. always = never stop.
   "auto" switches itself off when the device asks for reduced motion, data saver, or the
   battery is low. Paused when hidden. */
(function(){'use strict';
const KEY='wbcFx',mqR=matchMedia('(prefers-reduced-motion: reduce)'),TAU=Math.PI*2;
let batLow=false,saveData=false;
try{saveData=!!(navigator.connection&&navigator.connection.saveData)}catch(e){}
function pref(){try{return localStorage.getItem(KEY)||'auto'}catch(e){return'auto'}}
function enabled(){const p=pref();return p==='on'||p==='always'||(p==='auto'&&!mqR.matches&&!saveData&&!batLow)}
const brief=()=>pref()!=='always';
const SHOW_MS=2000,FADE_AT=1500;
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- colours (Wright-Giemsa look) ---------- */
const COL={neut:{cyt:'#efd3e0',edge:'#c99ab4',gran:'#a77aa8',nuc:'#4e2a78',nucHi:'#6c48a0'},
  mono:{cyt:'#c9d0e6',edge:'#9aa5c9',vac:'#f6f7fb',nuc:'#5d4791',nucHi:'#7d67b0'},
  /* eosinophil: two nuclear lobes, cytoplasm packed with orange granules over pale blue (Dacie 12e p. 86) */
  eos:{cyt:'#dfe6f3',edge:'#c39a8c',gran:'#e0743f',granHi:'#f3a070',nuc:'#4e2a78',nucHi:'#6c48a0'},
  /* small lymphocyte: round dense nucleus, thin rim of blue cytoplasm (Dacie 12e p. 87) */
  lymph:{cyt:'#bccdea',edge:'#8ea3cd',nuc:'#3d2470',nucHi:'#5a3d92'},
  coccus:'#33266e',rod:'#c0405f'};

/* ---------- shapes ---------- */
function blob(c,x,y,r,ph,ang,bulge,bAng,n){n=n||26;const p=[];
  for(let i=0;i<n;i++){const t=i/n*TAU;let d=Math.atan2(Math.sin(t-bAng),Math.cos(t-bAng));
    const k=1+.055*Math.sin(3*t+ph)+.035*Math.sin(5*t-1.3*ph)+.02*Math.sin(7*t+2.1*ph)+bulge*Math.exp(-d*d/.18);
    p.push([x+Math.cos(t+ang)*r*k,y+Math.sin(t+ang)*r*k])}
  c.beginPath();for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
    if(i===0){const z=p[n-1];c.moveTo((z[0]+a[0])/2,(z[1]+a[1])/2)}c.quadraticCurveTo(a[0],a[1],mx,my)}c.closePath()}
function microbe(c,m,x,y,s,a){const k=m.kind;c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  if(k==='rod'){c.fillStyle=COL.rod;rrect(c,-7,-2.4,14,4.8,2.4);c.fill();if(m.pair){rrect(c,8,-2.4,14,4.8,2.4);c.fill()}}
  else{c.fillStyle=COL.coccus;const pts=k==='diplo'?[[-2.6,0],[2.6,0]]:k==='chain'?[[-7.8,0],[-2.6,.6],[2.6,-.4],[7.8,.5]]:[[-2.6,-1.5],[2.6,-1.5],[0,2.6],[5.2,2.2],[-5,2.3]];
    for(const q of pts){c.beginPath();c.arc(q[0],q[1],2.5,0,TAU);c.fill()}}
  c.restore()}
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}

function drawCell(c,o,now){const r=o.r*(1+o.grow),ph=now*.0011*o.sp+o.ph0,col=COL[o.type];
  /* membrane + cytoplasm with pseudopod toward the prey */
  blob(c,o.x,o.y,r,ph,o.ang,o.reach*.42,o.bAng);
  const g=c.createRadialGradient(o.x-r*.3,o.y-r*.35,r*.1,o.x,o.y,r*1.15);g.addColorStop(0,'#fff');g.addColorStop(.35,col.cyt);g.addColorStop(1,col.edge);
  c.fillStyle=g;c.fill();c.lineWidth=1.2;c.strokeStyle=col.edge;c.stroke();
  c.save();c.translate(o.x,o.y);c.rotate(o.ang);
  if(o.type==='neut'){c.fillStyle=col.gran;for(const q of o.gr){c.globalAlpha=.55;c.beginPath();c.arc(q[0]*r,q[1]*r,1.1,0,TAU);c.fill()}c.globalAlpha=1}
  else if(o.type==='eos'){for(const q of o.eg){c.globalAlpha=.85;c.beginPath();c.arc(q[0]*r,q[1]*r,r*.075,0,TAU);c.fillStyle=col.gran;c.fill();
      c.beginPath();c.arc(q[0]*r-r*.018,q[1]*r-r*.018,r*.025,0,TAU);c.fillStyle=col.granHi;c.fill()}c.globalAlpha=1}
  else if(o.type==='mono'){for(const q of o.vac){c.beginPath();c.arc(q[0]*r,q[1]*r,q[2]*r,0,TAU);c.fillStyle=col.vac;c.fill();c.lineWidth=.6;c.strokeStyle=col.edge;c.stroke()}}
  /* phagosomes: engulfed microbes in a pale vacuole, fading as they are digested */
  for(const e of o.eaten){const a=Math.max(0,1-e.t/e.life);c.globalAlpha=.55*a+.15;c.beginPath();c.arc(e.ox*r,e.oy*r,7,0,TAU);c.fillStyle='#fbf3f7';c.fill();
    c.globalAlpha=a;microbe(c,e.m,e.ox*r,e.oy*r,.55,e.a);c.globalAlpha=1}
  /* nucleus */
  const wob=Math.sin(ph*.7)*.04;
  if(o.type==='lymph'){/* round, slightly eccentric, dense nucleus filling most of the cell */
    const gn=c.createRadialGradient(-r*.2,-r*.2,r*.05,r*.04,0,r*.8);gn.addColorStop(0,col.nucHi);gn.addColorStop(1,col.nuc);c.fillStyle=gn;
    c.beginPath();c.ellipse(r*.05,r*.02,r*.76*(1+wob*.3),r*.72,wob,0,TAU);c.fill();
    c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=.8;for(let i=0;i<3;i++){c.beginPath();c.arc(-r*.1+i*r*.15,-r*.05+(i%2)*r*.15,r*.18,.4+i,1.7+i);c.stroke()}}
  else if(o.type==='neut'||o.type==='eos'){const n=o.lobes,L=[];for(let i=0;i<n;i++){const t=(i/(n-1)-.5)*2.4+wob;L.push([Math.sin(t)*r*.5,-Math.cos(t)*r*.4+r*.2,o.ls[i]])}
    c.strokeStyle=col.nuc;c.lineWidth=Math.max(1,r*.045);c.beginPath();L.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();
    for(const q of L){const rr=r*.165*q[2];const gn=c.createRadialGradient(q[0]-rr*.3,q[1]-rr*.3,rr*.1,q[0],q[1],rr);gn.addColorStop(0,col.nucHi);gn.addColorStop(1,col.nuc);c.fillStyle=gn;c.beginPath();c.ellipse(q[0],q[1],rr*1.12,rr*.92,q[0]*.03,0,TAU);c.fill()}}
  else{/* kidney / horseshoe nucleus, eccentric */c.save();c.translate(r*.08,r*.05);c.rotate(wob);const gn=c.createRadialGradient(-r*.15,-r*.12,r*.05,0,0,r*.6);gn.addColorStop(0,col.nucHi);gn.addColorStop(1,col.nuc);
    c.fillStyle=gn;c.beginPath();c.ellipse(0,0,r*.5,r*.4,0,0,TAU);c.fill();
    c.fillStyle=col.cyt;c.beginPath();c.ellipse(r*.42,-r*.05,r*.2,r*.16,0,0,TAU);c.fill();
    c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=.8;for(let i=0;i<4;i++){c.beginPath();c.arc(-r*.12+i*r*.08,-r*.02+(i%2)*r*.08,r*.16,.3+i,1.6+i);c.stroke()}c.restore()}
  c.restore()}

function mkCell(type,W,H,sc){const r=(type==='neut'?rnd(26,30):type==='eos'?rnd(28,32):type==='lymph'?rnd(18,21):rnd(34,38))*sc,n=type==='eos'?2:Math.random()<.6?3:4;
  return{type,r,x:rnd(0,W),y:rnd(0,H),ang:rnd(0,TAU),head:rnd(0,TAU),v:rnd(7,11)*sc,sp:rnd(.8,1.2),ph0:rnd(0,9),grow:0,reach:0,bAng:0,
    lobes:n,ls:type==='eos'?[rnd(1.45,1.6),rnd(1.45,1.6)]:Array.from({length:n},()=>rnd(.85,1.1)),
    gr:Array.from({length:22},()=>{const t=rnd(0,TAU),d=Math.sqrt(Math.random())*.8;return[Math.cos(t)*d,Math.sin(t)*d]}),
    eg:type==='eos'?Array.from({length:80},()=>{const t=rnd(0,TAU),d=Math.sqrt(Math.random())*.88;return[Math.cos(t)*d,Math.sin(t)*d]}):[],
    vac:Array.from({length:4},()=>{const t=rnd(0,TAU),d=rnd(.55,.75);return[Math.cos(t)*d,Math.sin(t)*d,rnd(.05,.09)]}),
    eaten:[],prey:null}}
const KINDS=['coccus','diplo','chain','rod','rod','diplo'];
function mkMicrobe(W,H,edge){const m={kind:KINDS[Math.random()*KINDS.length|0],a:rnd(0,TAU),spin:rnd(-.4,.4),vx:rnd(-5,5),vy:rnd(-5,5),pair:Math.random()<.3,taken:false};
  if(edge){const s=Math.random()*4|0;m.x=s===0?-12:s===1?W+12:rnd(0,W);m.y=s===2?-12:s===3?H+12:rnd(0,H)}else{m.x=rnd(0,W);m.y=rnd(0,H)}return m}


/* ---------- 3D red cells ----------
   Each red cell is a real biconcave disc (Evans-Fung shape: thin centre, thick rim, no nucleus),
   lit in 3D and pre-rendered once at 16 tilt angles. A cell tumbles by moving through the tilts
   while it turns in the plane, so it reads as a solid disc rotating in depth. Far cells are smaller,
   paler and softer (blurred copy of the same sprite); near cells are larger and sharp. */
const RB={n:16,S:96,spr:[],soft:[],done:0,busy:false};
function rbcH(r2){return Math.sqrt(Math.max(0,1-r2))*(.81+7.83*r2-4.39*r2*r2)/3.91*.5*1.12} /* half thickness, R = 1 */
function rbcSprite(k){const S=RB.S,S2=S*2,th=k/(RB.n-1)*Math.PI*.47,ct=Math.cos(th),st=Math.sin(th),sc=S2*.47,c0=S2/2;
  const zb=new Float32Array(S2*S2).fill(-9),px=new Uint8ClampedArray(S2*S2*4);
  const L=[-.42,-.58,.7],ll=Math.hypot(...L);L[0]/=ll;L[1]/=ll;L[2]/=ll;const Hh=[L[0],L[1],L[2]+1],hl=Math.hypot(...Hh);
  const NR=90,NA=380; /* enough samples for 2x2 splats to cover the 192 px canvas; 60% less work than before */
  for(let i=0;i<=NR;i++){const u=i/NR*Math.PI/2,rho=Math.sin(u),r2=rho*rho,h=rbcH(r2),e=.002,
      dh=(rbcH(Math.min(1,(rho+e)**2))-rbcH(Math.max(0,(rho-e)**2)))/(2*e),thin=1-Math.min(1,h/.33);
    for(let j=0;j<NA;j++){const a=j/NA*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),x=rho*ca,y=rho*sa;
      for(let s=-1;s<=1;s+=2){const z=s*h;let nx=-s*dh*ca,ny=-s*dh*sa,nz=s;
        if(rho>.995){nx=ca;ny=sa;nz=0}const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
        /* tilt about the horizontal axis, then project (viewer looks along -z) */
        const Y=y*ct-z*st,Z=y*st+z*ct,NY=ny*ct-nz*st,NZ=ny*st+nz*ct;
        const X0=Math.round(c0+x*sc),Y0=Math.round(c0+Y*sc);
        const dif=Math.max(0,(nx*L[0]+NY*L[1]+NZ*L[2]+.3)/1.3),sp=Math.pow(Math.max(0,(nx*Hh[0]+NY*Hh[1]+NZ*Hh[2])/hl),30),fr=Math.pow(1-Math.abs(NZ),2.2);
        /* haemoglobin red; thin centre lets more light through (central pallor) */
        let R=150+80*dif+40*thin*dif,G=22+38*dif+44*thin*dif,B=34+30*dif+34*thin*dif;
        R=R*(1-.3*fr)+255*sp*.55;G=G*(1-.3*fr)+235*sp*.55;B=B*(1-.3*fr)+235*sp*.55;
        for(let oy=0;oy<2;oy++)for(let ox=0;ox<2;ox++){const X=X0+ox,YY=Y0+oy;if(X<0||YY<0||X>=S2||YY>=S2)continue;const q=YY*S2+X;
          if(Z>zb[q]){zb[q]=Z;const p=q*4;px[p]=R;px[p+1]=G;px[p+2]=B;px[p+3]=255}}}}}
  const big=document.createElement('canvas');big.width=big.height=S2;big.getContext('2d').putImageData(new ImageData(px,S2,S2),0,0);
  const cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(big,0,0,S,S);
  rbcSet(k,cv)}
function rbcSet(k,cv){const S=RB.S;
  /* soft copy for far cells: down then up */
  const t=document.createElement('canvas');t.width=t.height=S/4;t.getContext('2d').drawImage(cv,0,0,S/4,S/4);
  const sf=document.createElement('canvas');sf.width=sf.height=S;const h2=sf.getContext('2d');h2.imageSmoothingQuality='high';h2.drawImage(t,0,0,S,S);
  RB.spr[k]=cv;RB.soft[k]=sf}
/* the 16 lit tilts are worked out once and kept on the device (one small PNG strip), so later
   visits only decode a picture instead of recomputing every disc, which used to stall phones for 2-3 s */
const RBK='wbcRbc1';
function rbcSave(){try{const S=RB.S,a=document.createElement('canvas');a.width=S*RB.n;a.height=S;const g=a.getContext('2d');
  RB.spr.forEach((c,k)=>g.drawImage(c,k*S,0));localStorage.setItem(RBK,a.toDataURL('image/png'))}catch(e){}}
function rbcPrep(){if(RB.busy||RB.done>=RB.n)return;RB.busy=true;
  let url=null;try{url=localStorage.getItem(RBK)}catch(e){}
  if(url){const im=new Image();im.onload=()=>{const S=RB.S;for(let k=0;k<RB.n;k++){const c=document.createElement('canvas');c.width=c.height=S;c.getContext('2d').drawImage(im,k*S,0,S,S,0,0,S,S);rbcSet(k,c)}RB.done=RB.n;RB.busy=false};
    im.onerror=()=>{try{localStorage.removeItem(RBK)}catch(e){}compute()};im.src=url;return}
  compute();
  function compute(){
  /* one tilt per idle slice so the page never stalls; face-on and edge-on first, then the rest */
  const order=[0,15,8,4,12,2,6,10,14,1,3,5,7,9,11,13];
  const idle=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:120}):f=>setTimeout(f,16);
  const next=()=>{if(RB.done>=RB.n){RB.busy=false;rbcSave();return}rbcSprite(order[RB.done]);RB.done++;idle(next)};next()}}
function rbcPick(arr,k){if(arr[k])return arr[k];for(let d=1;d<RB.n;d++){if(arr[k-d])return arr[k-d];if(arr[k+d])return arr[k+d]}return null}
/* tilt follows |sin| of the tumble phase: face-on -> edge-on -> face-on (other face) */
function drawRbc(c,b,soft){const tl=Math.abs(Math.sin(b.tum)),k=Math.min(RB.n-1,Math.round(tl*(RB.n-1))),im=rbcPick(soft?RB.soft:RB.spr,k);if(!im)return;
  const s=b.r*2/.94;c.save();c.translate(b.x,b.y);c.rotate(b.rot);c.drawImage(im,-s/2,-s/2,s,s);c.restore()}
function mkRbc(W,H,sc,x){const z=Math.random();return{x:x==null?rnd(-40,W+40):x,y:rnd(-30,H+30),z,r:(10+9*z)*sc,v:(10+16*z)*sc,
  tum:rnd(0,TAU),tumSp:rnd(.25,.55)*(Math.random()<.5?-1:1),rot:rnd(0,TAU),rotSp:rnd(-.25,.25),wy:rnd(0,TAU),dx:0,dy:0}}

/* ---------- 4) disease-shaped red cells per chapter ----------
   When a red-cell chapter opens, part of the background red cells slowly change to the
   shape typical of that chapter's diseases; elsewhere they return to normal discs.
   Every mapping is from Dacie & Lewis 12e ch.5 (Bain) and Williams Red Cell 2022 Table 1-7 (see FACTS). */
const CHMAP={2:['hypo','hypo','ellipto'],3:['macro','macro','tear'],4:['poly','sphero'],5:['sickle','target'],
  6:['sphero','sphero','ellipto'],7:['blister','bite'],8:['sphero','schisto'],10:['hj','target','acantho'],
  13:['tear'],30:['schisto'],41:['sickle','target']};
const SH={},SHS={};
function shapeSprite(k){const S=RB.S,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),c=S/2,R=S*.4;
  const red=(r,pale,x,y)=>{const gr=g.createRadialGradient(c-r*.3+(x||0),c-r*.35+(y||0),r*.1,c,c,r*1.05);
    gr.addColorStop(0,pale?'#ec8f97':'#ef5a66');gr.addColorStop(.6,pale?'#d4505e':'#c8283c');gr.addColorStop(1,'#841424');return gr};
  const pallor=(rx,ry,a,x,y)=>{const gr=g.createRadialGradient(c+(x||0),c+(y||0),0,c+(x||0),c+(y||0),Math.max(rx,ry));
    gr.addColorStop(0,`rgba(250,226,226,${a})`);gr.addColorStop(.75,`rgba(246,205,208,${a*.55})`);gr.addColorStop(1,'rgba(246,205,208,0)');
    g.save();g.translate(c+(x||0),c+(y||0));g.scale(1,ry/rx);g.translate(-c-(x||0),-c-(y||0));g.fillStyle=gr;g.beginPath();g.arc(c+(x||0),c+(y||0),rx,0,TAU);g.fill();g.restore()};
  const edge=()=>{g.strokeStyle='rgba(120,24,40,.55)';g.lineWidth=1.6;g.stroke()};
  g.save();
  switch(k){
  case 'sphero':{const r=R*.74;g.beginPath();g.arc(c,c,r,0,TAU);g.fillStyle=red(r);g.fill();edge();break}
  case 'ellipto':{g.beginPath();g.ellipse(c,c,R,R*.52,0,0,TAU);g.fillStyle=red(R);g.fill();edge();pallor(R*.55,R*.2,.55);break}
  case 'sickle':{g.beginPath();g.moveTo(c-R*1.05,c+R*.3);g.quadraticCurveTo(c,c-R*1.15,c+R*1.05,c+R*.3);g.quadraticCurveTo(c,c-R*.05,c-R*1.05,c+R*.3);g.closePath();
    g.fillStyle=red(R*.9,0,0,-R*.3);g.fill();edge();break}
  case 'target':{g.beginPath();g.arc(c,c,R*.96,0,TAU);g.fillStyle=red(R);g.fill();edge();
    g.beginPath();g.arc(c,c,R*.66,0,TAU);g.fillStyle='rgba(248,222,222,.88)';g.fill();
    g.beginPath();g.arc(c,c,R*.3,0,TAU);g.fillStyle=red(R*.4);g.fill();break}
  case 'tear':{g.beginPath();g.arc(c-R*.25,c,R*.7,Math.PI*.3,Math.PI*1.7);g.quadraticCurveTo(c+R*.5,c-R*.28,c+R*1.15,c);g.quadraticCurveTo(c+R*.5,c+R*.28,c-R*.25+R*.7*Math.cos(Math.PI*.3),c+R*.7*Math.sin(Math.PI*.3));
    g.closePath();g.fillStyle=red(R*.8);g.fill();edge();pallor(R*.32,R*.28,.5,-R*.25,0);break}
  case 'schisto':{g.beginPath();g.moveTo(c-R*.75,c+R*.18);g.lineTo(c-R*.5,c-R*.5);g.quadraticCurveTo(c,c-R*.85,c+R*.55,c-R*.45);g.lineTo(c+R*.78,c+R*.16);g.quadraticCurveTo(c,c-R*.12,c-R*.75,c+R*.18);
    g.closePath();g.fillStyle=red(R*.6,0,0,-R*.2);g.fill();edge();break}
  case 'bite':{g.beginPath();g.arc(c,c,R*.95,Math.PI*.18,Math.PI*1.82);g.arc(c+R*.98,c,R*.42,Math.PI*1.38,Math.PI*.62,true);g.closePath();
    g.fillStyle=red(R);g.fill();edge();pallor(R*.38,R*.36,.5,-R*.12,0);break}
  case 'blister':{g.beginPath();g.arc(c,c,R*.95,0,TAU);g.fillStyle='rgba(246,214,216,.75)';g.fill();edge();
    g.beginPath();g.arc(c-R*.18,c+R*.05,R*.7,0,TAU);g.fillStyle=red(R*.7,0,-R*.2,0);g.fill();break}
  case 'hypo':{const r=R*.78;g.beginPath();g.arc(c,c,r,0,TAU);g.fillStyle=red(r,1);g.fill();edge();
    g.beginPath();g.arc(c,c,r*.78,0,TAU);g.fillStyle='rgba(250,232,232,.92)';g.fill();break}
  case 'macro':{g.beginPath();g.ellipse(c,c,R*1.18,R*.95,0,0,TAU);g.fillStyle=red(R*1.1);g.fill();edge();break}
  case 'poly':{const r=R*1.08;g.beginPath();g.arc(c,c,r,0,TAU);const gr=g.createRadialGradient(c-r*.3,c-r*.35,r*.1,c,c,r*1.05);
    gr.addColorStop(0,'#c6b2cf');gr.addColorStop(.6,'#a2849f');gr.addColorStop(1,'#6f5070');g.fillStyle=gr;g.fill();g.strokeStyle='rgba(80,50,90,.5)';g.lineWidth=1.6;g.stroke();pallor(r*.36,r*.34,.35);break}
  case 'hj':{g.beginPath();g.arc(c,c,R*.95,0,TAU);g.fillStyle=red(R);g.fill();edge();pallor(R*.45,R*.43,.6);
    g.beginPath();g.arc(c+R*.5,c-R*.32,R*.15,0,TAU);g.fillStyle='#3b2470';g.fill();break}
  case 'acantho':{const r=R*.72,n=7;g.beginPath();for(let i=0;i<n;i++){const a=i/n*TAU+(i%3)*.12,L=r*(1.25+.22*((i*7)%3)),a1=a-.17,a2=a+.17;
      g.lineTo(c+Math.cos(a1)*r,c+Math.sin(a1)*r);g.lineTo(c+Math.cos(a)*L,c+Math.sin(a)*L);g.lineTo(c+Math.cos(a2)*r,c+Math.sin(a2)*r);
      g.arc(c,c,r,a2,a+TAU/n-.17)}g.closePath();g.fillStyle=red(r);g.fill();edge();break}
  }
  g.restore();SH[k]=cv;
  const t=document.createElement('canvas');t.width=t.height=S/4;t.getContext('2d').drawImage(cv,0,0,S/4,S/4);
  const sf=document.createElement('canvas');sf.width=sf.height=S;sf.getContext('2d').drawImage(t,0,0,S,S);SHS[k]=sf}
function drawShape(c,b,k,soft){if(!SH[k])shapeSprite(k);const im=soft?SHS[k]:SH[k],s=b.r*2/.8;
  /* tumble: the flat shape foreshortens as it turns */
  const f=.32+.68*Math.abs(Math.cos(b.tum));c.save();c.translate(b.x,b.y);c.rotate(b.rot);c.scale(1,f);c.drawImage(im,-s/2,-s/2,s,s);c.restore()}
function drawOne(c,b,k,soft){if(k)drawShape(c,b,k,soft);else drawRbc(c,b,soft)}
let disList=null;
const chOf=h=>{const m=/^#ch(\d+)/.exec(h||'');return m?+m[1]:0};
function setDisease(n){const L=CHMAP[n]||null;if(L===disList)return;disList=L;
  for(const b of rbcs)pickShape(b,true)}
function pickShape(b,slow){const to=disList&&Math.random()<.62?disList[Math.random()*disList.length|0]:null;
  if(to===(b.sh||null)&&b.to===undefined)return;b.to=to;b.m=0;b.dl=slow?rnd(0,2.5):0;if(!slow){b.sh=to;b.to=undefined}}
function stepShapes(dt){for(const b of rbcs){if(b.to===undefined)continue;if(b.dl>0){b.dl-=dt;continue}
    b.m+=dt*.8;if(b.m>=1){b.sh=b.to;b.to=undefined;b.m=0}}}

/* ---------- 1) background layer ---------- */
const cv=document.createElement('canvas');cv.id='wbcBg';cv.setAttribute('aria-hidden','true');document.body.prepend(cv);
const ctx=cv.getContext('2d');let W=0,H=0,cells=[],mics=[],rbcs=[],raf=0,last=0,phone=false;
function size(){const d=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*d|0;cv.height=H*d|0;ctx.setTransform(d,0,0,d,0,0);phone=W<760;
  /* white cells: neutrophils, monocytes, eosinophils and lymphocytes in turn (phone 5, desktop 7-10) */
  const sc=phone?.85:1,nc=phone?5:Math.max(7,Math.min(10,Math.round(W*H/150000))),nm=phone?7:Math.round(nc*1.8);
  const TY=['neut','mono','eos','lymph','lymph','neut','mono','eos','lymph','mono'];
  while(cells.length<nc)cells.push(mkCell(TY[cells.length%TY.length],W,H,sc));cells.length=nc;
  while(mics.length<nm)mics.push(mkMicrobe(W,H,false));mics.length=nm;
  const nr=phone?12:Math.max(14,Math.min(28,Math.round(W*H/55000)));
  while(rbcs.length<nr)rbcs.push(mkRbc(W,H,sc));rbcs.length=nr;rbcs.sort((a,b)=>a.z-b.z);
  for(const o of cells){o.x=Math.min(o.x,W);o.y=Math.min(o.y,H)}}
const FA=.14,FC=Math.cos(FA),FS=Math.sin(FA);
function stepRbc(dt,t){for(const b of rbcs){if(b.hold)continue;b.tum+=b.tumSp*dt;b.rot+=b.rotSp*dt;
    b.x+=b.v*FC*dt;b.y+=(b.v*FS+Math.sin(t*.0006+b.wy)*5)*dt;
    /* white cells push through the stream: red cells slide aside and drift back */
    for(const o of cells){const dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy)||1,m=o.r*(1+o.grow)+b.r*.8+4;
      if(d<m){const k=(m-d)/m*90*dt;b.dx+=dx/d*k;b.dy+=dy/d*k;b.tumSp+=(Math.sign(b.tumSp)*.9-b.tumSp)*dt}}
    b.x+=b.dx;b.y+=b.dy;b.dx*=.82;b.dy*=.82;b.tumSp+=(Math.sign(b.tumSp)*.4-b.tumSp)*dt*.3;
    if(b.x>W+50){b.x=-50;b.y=rnd(-30,H);pickShape(b,false)}if(b.y>H+50){b.y=-50;b.x=rnd(-50,W)}if(b.y<-60)b.y=H+50}}
function drawRbcs(c,near){for(const b of rbcs){if((b.z>.82)!==near)continue;const a=.5+.5*b.z,soft=b.z<.35;
    if(b.to!==undefined&&b.dl<=0){c.globalAlpha=a*(1-b.m);drawOne(c,b,b.sh,soft);c.globalAlpha=a*b.m;drawOne(c,b,b.to,soft)}
    else{c.globalAlpha=a;drawOne(c,b,b.sh,soft)}}c.globalAlpha=1}
function step(dt){const pad=40;stepRbc(dt,performance.now());stepShapes(dt);
  for(const m of mics){m.x+=m.vx*dt+rnd(-1,1)*6*dt;m.y+=m.vy*dt+rnd(-1,1)*6*dt;m.a+=m.spin*dt;
    if(m.x<-pad)m.x=W+pad;if(m.x>W+pad)m.x=-pad;if(m.y<-pad)m.y=H+pad;if(m.y>H+pad)m.y=-pad}
  for(const o of cells){if(o.hold)continue;
    /* chemotaxis: sense the nearest free microbe */
    /* only neutrophils and monocytes hunt bacteria; eosinophils and lymphocytes just drift */
    const hunts=o.type==='neut'||o.type==='mono';
    if(hunts&&(!o.prey||o.prey.taken&&o.prey.by!==o)){o.prey=null;let best=210*210;for(const m of mics){if(m.taken)continue;const dx=m.x-o.x,dy=m.y-o.y,d=dx*dx+dy*dy;if(d<best){best=d;o.prey=m}}}
    let tx=Math.cos(o.head),ty=Math.sin(o.head),spd=o.v;
    if(hunts&&o.prey){const dx=o.prey.x-o.x,dy=o.prey.y-o.y,d=Math.hypot(dx,dy)||1;tx=dx/d;ty=dy/d;spd=o.v*1.8;
      const want=Math.atan2(dy,dx);o.bAng=want-o.ang;o.reach+=(Math.max(0,1-(d-o.r)/120)-o.reach)*Math.min(1,dt*2.5);
      if(d<o.r*(1+o.grow)*.95){/* engulf */const m=o.prey;m.taken=true;m.by=o;mics.splice(mics.indexOf(m),1);
        const lx=(m.x-o.x),ly=(m.y-o.y),ca=Math.cos(-o.ang),sa=Math.sin(-o.ang),R=o.r*(1+o.grow);
        let ox=(lx*ca-ly*sa)/R*.55,oy=(lx*sa+ly*ca)/R*.55;o.eaten.push({m,ox,oy,a:m.a-o.ang,t:0,life:rnd(7,10)});
        o.grow=Math.min(.12,o.grow+.04);o.prey=null;o.reach=0;setTimeout(()=>mics.push(mkMicrobe(W,H,true)),rnd(2500,6000))}}
    else{o.head+=rnd(-1,1)*1.2*dt;o.reach*=1-Math.min(1,dt*2)}
    o.x+=tx*spd*dt;o.y+=ty*spd*dt;o.head=o.prey?Math.atan2(ty,tx):o.head;o.ang+=Math.sin(performance.now()*.0003*o.sp+o.ph0)*.08*dt;
    o.grow=Math.max(0,o.grow-.004*dt);
    for(const e of o.eaten){e.t+=dt;e.ox*=1-dt*.05;e.oy*=1-dt*.05}o.eaten=o.eaten.filter(e=>e.t<e.life);
    const p=o.r+30;if(o.x<-p)o.x=W+p;if(o.x>W+p)o.x=-p;if(o.y<-p)o.y=H+p;if(o.y>H+p)o.y=-p}}
function draw(now){ctx.clearRect(0,0,W,H);drawRbcs(ctx,false);for(const m of mics)microbe(ctx,m,m.x,m.y,1.3,m.a);for(const o of cells)drawCell(ctx,o,now);drawRbcs(ctx,true);drawHeld(ctx)}
function loop(t){raf=requestAnimationFrame(loop);if(t-last<33)return;const dt=Math.min(.1,(t-last)/1000);last=t;
  if(document.body.classList.contains('fe-full'))return;step(dt);draw(t)}
function start(){if(raf)return;last=performance.now();raf=requestAnimationFrame(loop)}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0}
/* "2 seconds" mode: after each page change the background shows for 2 s (fade out from 1.5 s,
   0.4 s long), then it is hidden and the loop stops. quiet = the 2 s have passed. */
let quiet=false,wT1=0,wT2=0;
function apply(){const on=enabled(),show=on&&!(quiet&&brief());if(on)rbcPrep();cv.hidden=!show;document.documentElement.classList.toggle('wbc-on',show);if(show&&!document.hidden)start();else stop();sync()}
function wake(){clearTimeout(wT1);clearTimeout(wT2);cv.classList.remove('wbc-fade');quiet=false;apply();
  if(!brief()||!enabled())return;
  wT1=setTimeout(()=>cv.classList.add('wbc-fade'),FADE_AT);
  wT2=setTimeout(()=>{quiet=true;apply();cv.classList.remove('wbc-fade')},SHOW_MS)}
addEventListener('resize',()=>{size();if(!raf&&!cv.hidden&&enabled())draw(performance.now())});
document.addEventListener('visibilitychange',apply);
if(mqR.addEventListener)mqR.addEventListener('change',apply);
try{navigator.getBattery&&navigator.getBattery().then(b=>{const f=()=>{const lo=!b.charging&&b.level<=.2;if(lo!==batLow){batLow=lo;apply()}};b.addEventListener('levelchange',f);b.addEventListener('chargingchange',f);f()}).catch(()=>{})}catch(e){}

/* ---------- 2) page change: a neutrophil engulfs the old title ---------- */
const fx=document.createElement('canvas');fx.id='wbcFx';fx.setAttribute('aria-hidden','true');fx.hidden=true;document.body.prepend(fx);
const fc=fx.getContext('2d');
const key=h=>{h=(h||'').replace(/^#/,'');if(!h||h==='home'||/^part-\d+$/.test(h))return'home';return h.split('/')[0]};
let curKey=key(location.hash),busy=null,cur=null,prev=null;
const viewH1=()=>document.querySelector('#view h1');
const STY=['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','color','textAlign','textTransform'];
function snap(h){const cs=getComputedStyle(h);return{el:h,key:key(location.hash),txt:h.textContent.replace(/\s+/g,' ').trim(),st:STY.reduce((a,p)=>(a[p]=cs[p],a),{})}}
/* remember the title of each page while it is on screen (the old page is gone by the time hashchange reaches us) */
function track(){const h=viewH1();if(h&&(!cur||h!==cur.el)){prev=cur;cur=snap(h)}}
const view=document.getElementById('view');if(view)new MutationObserver(track).observe(view,{childList:true,subtree:true});
track();
function onHash(){const k=key(location.hash);if(k===curKey)return;curKey=k;
  if(!enabled()||busy)return;const old=cur&&cur.key!==k?cur:prev&&prev.key!==k?prev:null;if(!old||!old.txt)return;
  const t0=performance.now();
  const find=()=>{const n=viewH1();if(n&&n!==old.el){n.classList.add('wbc-hold');run(old,n,t0);return}
    if(performance.now()-t0<1500)setTimeout(find,40)};
  find()}
addEventListener('hashchange',onHash);
addEventListener('hashchange',()=>{closeCard();setDisease(chOf(location.hash))});
/* every real page change wakes the background for its 2 s (same page key rule as the title pass) */
let wakeKey=key(location.hash);addEventListener('hashchange',()=>{const k=key(location.hash);if(k!==wakeKey){wakeKey=k;wake()}});

function run(snap,nh1,t0){const nr=nh1.getBoundingClientRect(),r={left:nr.left,top:nr.top,width:Math.max(nr.width,snap.el.offsetWidth||0,40)};
  if(r.top<0||r.top>innerHeight-30){nh1.classList.remove('wbc-hold');return}
  const g=document.createElement('div');g.className='wbc-ghost';g.setAttribute('aria-hidden','true');Object.assign(g.style,snap.st,{left:r.left+'px',top:r.top+'px',width:r.width+'px'});
  const arabic=/[\u0600-\u06ff]/.test(snap.txt),parts=[];
  if(arabic||getComputedStyle(snap.el).direction==='rtl')g.dir='rtl';
  const clear=/rgba\(.*,\s*0\)$|transparent/.test(snap.st.color);if(clear)g.style.color='var(--haem)';
  for(const w of snap.txt.split(' ')){const ws=document.createElement('span');ws.className='w';
    for(const ch of arabic?[w]:Array.from(w)){const s=document.createElement('span');s.textContent=ch;ws.appendChild(s);parts.push(s)}
    g.appendChild(ws);g.appendChild(document.createTextNode(' '))}
  document.body.appendChild(g);
  if(clear){const n=parts.length;parts.forEach((s,i)=>{s.style.color=`color-mix(in srgb, var(--haem) ${Math.round(100-100*i/Math.max(1,n-1))}%, var(--stain))`})}
  const gr=g.getBoundingClientRect(),lr=parts.map(s=>{const b=s.getBoundingClientRect();return{s,x:b.left+b.width/2,y:b.top+b.height/2,t:0}});
  /* text may end before the box edge: the neutrophil and the red-cell stream travel only along the
     title itself, entering just before its first letter and stopping at its last (right to left for Arabic) */
  const dir=arabic||getComputedStyle(snap.el).direction==='rtl'?-1:1;
  const minX=Math.min(...lr.map(l=>l.x)),maxX=Math.max(...lr.map(l=>l.x));
  const lh=parseFloat(snap.st.lineHeight)||parseFloat(snap.st.fontSize)*1.2||48,R=Math.max(30,Math.min(70,lh*.85)),cy=gr.top+gr.height/2;
  const lo=minX-R*1.5,hi=maxX+R*1.3,x0=dir>0?lo:hi,x1=dir>0?hi:lo,span=hi-lo;
  /* the whole pass lasts 2 s on every title length: cells enter before the first letter, eat along the
     title, fade out over the last 0.3 s; the new title starts fading in at 1.4 s and is fully shown by ~1.95 s */
  /* counted from the page change itself: if the new page took a moment to load, the pass is shorter (never under 1.2 s) */
  const T=Math.max(1200,2000-(performance.now()-(t0||performance.now())));
  const d=Math.min(devicePixelRatio||1,2);fx.width=innerWidth*d|0;fx.height=innerHeight*d|0;fc.setTransform(d,0,0,d,0,0);fx.hidden=false;
  const cell={type:'neut',r:R,x:x0,y:cy,ang:dir>0?-.25:Math.PI+.25,ph0:1,sp:1.1,grow:0,reach:.9,bAng:.25,lobes:4,ls:[1,.92,1.05,.95],
    gr:Array.from({length:30},()=>{const t=rnd(0,TAU),q=Math.sqrt(Math.random())*.8;return[Math.cos(t)*q,Math.sin(t)*q]}),vac:[],eaten:[]};
  /* a short stream of 3D red cells flows along the title only; the neutrophil swims in the middle of it */
  const band=Math.max(R*1.9,70),sLo=lo-R*.6,sHi=hi+R*.4,sSpan=sHi-sLo,ns=Math.max(8,Math.min(innerWidth<760?16:30,Math.round(sSpan/32))),vs=Math.max(70,span/T*1000*1.7),st=[];
  const mkS=f=>{const z=Math.random(),u=(Math.random()+Math.random()+Math.random())/1.5-1;return{f,x:0,y:cy+u*band,y0:cy+u*band,z,r:R*(.36+.24*z),v:vs*(.75+.5*z),
    tum:rnd(0,TAU),tumSp:rnd(.7,1.3)*(Math.random()<.5?-1:1),rot:rnd(0,TAU),rotSp:rnd(-.5,.5),dy:0}};
  /* f = 0..1 position along the title in reading direction; cells start bunched near the entry and spread out */
  for(let i=0;i<ns;i++)st.push(mkS(-Math.random()*.9));st.sort((a,b)=>a.z-b.z);
  const posX=f=>dir>0?sLo+f*sSpan:sHi-f*sSpan;
  let lastF=performance.now();
  /* each red cell fades in as it enters before the title and fades out at the title's end */
  const edge=b=>b.f<0?0:Math.max(0,Math.min(1,b.f/.12,(1-b.f)/.16));
  const stream=(now,p,front)=>{for(const b of st){if((b.z>=.5)!==front)continue;const a=edge(b);if(a<=0)continue;fc.globalAlpha=a*Math.min(1,p/.08,(1-p)/.2)*(.45+.43*b.z);drawRbc(fc,b,b.z<.3)}fc.globalAlpha=1};
  const moveS=(dt,p)=>{for(const b of st){b.f+=b.v*dt/sSpan;b.x=posX(b.f);b.tum+=b.tumSp*dt;b.rot+=b.rotSp*dt;
      const dx=(b.x-cell.x)*dir,dy=b.y-cell.y,d=Math.hypot(dx,dy)||1,m=R*(1+cell.grow)*1.05+b.r;
      /* part around the neutrophil, then close behind it */
      const want=d<m*1.25&&dx>-m*1.6?(dy>=0?1:-1)*Math.max(0,m*1.25-Math.abs(dy)):0;b.dy+=(want-b.dy)*Math.min(1,dt*7);b.y=b.y0+b.dy;
      if(b.f>1&&p<.6){b.f=-rnd(0,.15);b.y0=cy+((Math.random()+Math.random()+Math.random())/1.5-1)*band;b.dy=0}}};
  const start=performance.now();let shown=false;
  const ease=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
  const end=()=>{g.remove();fc.clearRect(0,0,innerWidth,innerHeight);fx.hidden=true;reveal();busy=null};
  const reveal=()=>{if(shown)return;shown=true;nh1.classList.remove('wbc-hold');nh1.classList.add('wbc-in');setTimeout(()=>nh1.classList.remove('wbc-in'),700)};
  busy=requestAnimationFrame(function f(now){const p=Math.min(1,(now-start)/T),e=ease(p);
    cell.x=x0+(x1-x0)*e;cell.y=cy+Math.sin(p*TAU*1.2)*R*.08;
    for(const l of lr){if(!l.t&&(cell.x-l.x)*dir+R*1.05>=0)l.t=now;
      if(l.t){const q=Math.min(1,(now-l.t)/300),k=q*q;
        l.s.style.transform=`translate(${(cell.x-l.x)*k}px,${(cell.y-l.y)*k}px) scale(${1-.85*q})`;l.s.style.opacity=String(1-q);
        if(q>=1&&!l.done){l.done=1;if(cell.eaten.length<10){const a=rnd(0,TAU),dd=rnd(.15,.5);cell.eaten.push({m:{kind:'coccus'},ox:Math.cos(a)*dd,oy:Math.sin(a)*dd,a:0,t:0,life:2.2})}cell.grow=Math.min(.12,cell.grow+.006)}}}
    for(const q of cell.eaten)q.t+=.016;
    const dt=Math.min(.05,(now-lastF)/1000);lastF=now;moveS(dt,p);
    fc.clearRect(0,0,innerWidth,innerHeight);stream(now,p,false);fc.globalAlpha=Math.min(.93,p/.06,(1-p)/.15);drawCell(fc,cell,now);fc.globalAlpha=1;stream(now,p,true);
    if(p>.7)reveal();
    if(p<1)busy=requestAnimationFrame(f);else end()})}

/* ---------- settings: Display menu + More sheet ---------- */
function setPref(v){try{localStorage.setItem(KEY,v)}catch(e){}apply()}
const mode=()=>!enabled()?'off':brief()?'on':'always';
function sync(){const m=mode();
  document.querySelectorAll('[data-wbc]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.wbc===m)));
  const t=document.getElementById('msWbc');if(t){t.setAttribute('aria-pressed',String(m!=='off'));const s=t.querySelector('span');if(s)s.textContent='Moving cells: '+({on:'2 seconds',always:'Always',off:'Off'})[m]}}
/* More sheet tile cycles 2 seconds -> Always -> Off; choosing a moving mode shows it at once */
document.addEventListener('click',e=>{const b=e.target.closest('[data-wbc],#msWbc');if(!b)return;
  const m=mode(),v=b.id==='msWbc'?({on:'always',always:'off',off:'on'})[m]:b.dataset.wbc;setPref(v);if(v!=='off')wake()});

/* ---------- 5) tap a background cell = one-sentence fact with its reference ----------
   The canvas never takes clicks. A document click is checked only when it lands on empty
   page space: not on a link, button, form field, image, video, 3D scene or text, and no text
   is selected. Then the nearest cell under the finger opens a small card. */
const DA='Dacie & Lewis Practical Haematology 12e (2017), ch. 5',WI='Williams Hematology: The Red Cell 2022, ch. 1';
const FACTS={
  neut:{n:'Neutrophil',ar:'خلية متعادلة',t:'The main defence against pyogenic bacteria; about 13 µm across on a film, with a nucleus of usually three lobes.',r:DA+', p. 82'},
  eos:{n:'Eosinophil',ar:'خلية حمضية',t:'A little larger than a neutrophil, 12–17 µm, usually with two nuclear lobes and cytoplasm packed with gold-orange granules.',r:DA+', p. 86'},
  lymph:{n:'Lymphocyte',ar:'خلية لمفاوية',t:'Most are small cells with a thin rim of cytoplasm and a uniform nucleus of about 9 µm, a handy guide to red cell size.',r:DA+', p. 87'},
  mono:{n:'Monocyte',ar:'خلية وحيدة',t:'The largest circulating leucocyte, 15–18 µm, with bluish-grey cytoplasm and a large curved nucleus.',r:DA+', p. 87'},
  rbc:{n:'Red cell',ar:'كرية حمراء',t:'At rest a red cell is a biconcave disc, so its centre looks paler than its rim on a stained film.',r:WI+', pp. 10–11'},
  sphero:{n:'Spherocyte',ar:'كرية كروية',t:'Smaller and thicker than a normal red cell with no central pallor; seen in hereditary spherocytosis and immune haemolysis.',r:DA+', p. 68; '+WI+', Table 1-7, p. 15'},
  ellipto:{n:'Elliptocyte',ar:'كرية بيضاوية',t:'An oval to elongated red cell; often present in large numbers in hereditary elliptocytosis, and also seen in iron deficiency.',r:DA+', pp. 65, 71; '+WI+', Table 1-7, p. 15'},
  sickle:{n:'Sickle cell',ar:'خلية منجلية',t:'A red cell distorted by polymerised haemoglobin S; almost always present in fresh blood films of adults with sickle cell anaemia.',r:DA+', p. 76; '+WI+', Table 1-7, p. 15'},
  target:{n:'Target cell',ar:'خلية هدفية',t:'A central stained spot inside a pale ring, because the surface is too large for the volume; seen in thalassaemia, Hb C, liver disease and after splenectomy.',r:DA+', p. 75; '+WI+', Table 1-7, p. 15'},
  tear:{n:'Teardrop cell',ar:'خلية دمعية',t:'A red cell with a single pointed tail; typical of primary myelofibrosis and also seen in megaloblastic anaemia.',r:DA+', pp. 64, 79; '+WI+', Table 1-7, p. 15'},
  schisto:{n:'Schistocyte (fragment)',ar:'شظية كرية حمراء',t:'A small red cell fragment, often with sharp angles; a feature of microangiopathic haemolysis such as TTP.',r:DA+', pp. 72–73; '+WI+', Table 1-7, p. 15'},
  bite:{n:'Bite cell (keratocyte)',ar:'خلية معضوضة',t:'A cell with a "bite" taken out, which can follow splenic removal of a Heinz body; seen in G6PD deficiency haemolysis.',r:DA+', p. 73'},
  blister:{n:'Blister cell (hemi-ghost)',ar:'خلية فقاعية',t:'Haemoglobin pulled away from part of the membrane; typical of an acute haemolytic episode in G6PD deficiency, such as favism.',r:DA+', p. 70'},
  hypo:{n:'Hypochromic microcyte',ar:'كرية صغيرة ناقصة الصبغة',t:'A small red cell with a wide pale centre; iron deficiency is the most common cause, but not the only one.',r:DA+', p. 67'},
  macro:{n:'Oval macrocyte',ar:'كرية كبيرة بيضاوية',t:'A large oval red cell; a typical film finding in megaloblastic (B12 or folate deficiency) anaemia.',r:DA+', pp. 64–65'},
  poly:{n:'Polychromatic cell',ar:'كرية متعددة الصبغات',t:'A larger, bluish-grey red cell; these are reticulocytes and show the marrow is making red cells faster.',r:DA+', pp. 78–79'},
  hj:{n:'Howell–Jolly body',ar:'جسيم هاول جولي',t:'A small round purple nuclear remnant inside a red cell; regularly present after splenectomy or splenic atrophy.',r:DA+', p. 77'},
  acantho:{n:'Acanthocyte',ar:'خلية شوكية',t:'A red cell with a few irregular spikes of varying length; seen after splenectomy and in liver disease.',r:DA+', p. 80; '+WI+', Table 1-7, p. 14'}};
const BLOCK='a,button,input,select,textarea,label,summary,details,img,video,audio,canvas:not(#wbcBg),svg,iframe,object,[role=button],[role=link],[role=dialog],[role=tab],[role=menuitem],[role=slider],[role=switch],[role=checkbox],[role=group],[tabindex]:not([tabindex="-1"]),[contenteditable],[onclick],.lb,.fe-frame,.wbc-card,header,nav,dialog';
function overText(x,y){let n=null,o=0;
  if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);if(p){n=p.offsetNode;o=p.offset}}
  else if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(x,y);if(r){n=r.startContainer;o=r.startOffset}}
  if(!n||n.nodeType!==3||!n.data.trim())return false;
  const r=document.createRange();for(const i of [o-1,o]){if(i<0||i>=n.data.length)continue;r.setStart(n,i);r.setEnd(n,i+1);
    for(const b of r.getClientRects())if(x>=b.left-3&&x<=b.right+3&&y>=b.top-3&&y<=b.bottom+3)return true}
  /* also treat the whole line box of a text block as text, so tapping between words never opens a card */
  const el=n.parentElement;if(el){for(const b of el.getClientRects())if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom&&getComputedStyle(el).display.startsWith('inline'))return true}
  return false}
function hitCell(x,y){let best=null,bd=1e9;const tol=phone?14:8;
  for(const o of cells){const d=Math.hypot(x-o.x,y-o.y);if(d<o.r*1.1+tol&&d<bd){bd=d;best={o,k:o.type}}}
  if(best)return best;
  for(let i=rbcs.length-1;i>=0;i--){const b=rbcs[i];if(b.z<.25)continue;const d=Math.hypot(x-b.x,y-b.y);if(d<b.r*1.15+tol&&d<bd){bd=d;best={o:b,k:b.to!==undefined&&b.m>.5?b.to||'rbc':b.sh||'rbc'}}}
  return best}
let card=null,held=null,cardT=0;
function closeCard(){const was=!!card;if(card){card.remove();card=null}if(held){held.hold=false;held=null}clearTimeout(cardT);
  /* "2 seconds" mode: the cells stayed while the card was open; now fade them out (0.4 s) */
  if(was&&brief()&&!quiet&&!cv.hidden){clearTimeout(wT1);clearTimeout(wT2);cv.classList.add('wbc-fade');wT2=setTimeout(()=>{quiet=true;apply();cv.classList.remove('wbc-fade')},400)}}
function openCard(h,x,y){closeCard();const f=FACTS[h.k];if(!f)return;held=h.o;held.hold=true;
  card=document.createElement('div');card.className='wbc-card';card.setAttribute('role','status');card.setAttribute('aria-live','polite');
  const b=document.createElement('b');b.textContent=f.n;const a=document.createElement('span');a.className='ar';a.dir='rtl';a.lang='ar';a.textContent=f.ar;
  const p=document.createElement('p');p.textContent=f.t;const s=document.createElement('small');s.textContent='Source: '+f.r;
  const x2=document.createElement('button');x2.type='button';x2.className='x';x2.setAttribute('aria-label','Close');x2.textContent='×';x2.addEventListener('click',ev=>{ev.stopPropagation();closeCard()});
  card.append(x2,b,a,p,s);document.body.appendChild(card);
  const w=card.offsetWidth,hh=card.offsetHeight,m=10;let L=x+18,T=y-hh/2;if(L+w>innerWidth-m)L=x-18-w;L=Math.max(m,Math.min(L,innerWidth-w-m));T=Math.max(m,Math.min(T,innerHeight-hh-m));
  card.style.left=L+'px';card.style.top=T+'px';cardT=setTimeout(closeCard,12000);
  /* a tapped cell keeps the background on (and still) until the card closes */
  clearTimeout(wT1);clearTimeout(wT2);cv.classList.remove('wbc-fade');if(!raf)draw(performance.now())}
/* the cell must really be visible there: nothing opaque (card, table, panel) between the finger and the background */
function covered(t){for(let el=t;el&&el!==document.body&&el!==document.documentElement;el=el.parentElement){const cs=getComputedStyle(el);
    if(cs.backgroundImage!=='none')return true;const m=/rgba?\(([^)]+)\)/.exec(cs.backgroundColor);if(m){const v=m[1].split(/[\s,\/]+/).filter(Boolean);if(v.length<4||+v[3]>.05)return true}}return false}
function emptySpot(e){const t=e.target;if(!(t instanceof Element))return false;if(t.closest(BLOCK)||covered(t))return false;
  const sel=getSelection&&getSelection();if(sel&&!sel.isCollapsed&&String(sel).trim())return false;return !overText(e.clientX,e.clientY)}
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0)return;
  if(card&&!e.target.closest('.wbc-card')){closeCard();return}
  if(!enabled()||cv.hidden||!emptySpot(e))return;const h=hitCell(e.clientX,e.clientY);if(h)openCard(h,e.clientX,e.clientY)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCard()});
addEventListener('scroll',()=>{if(card)closeCard()},{passive:true});
/* desktop hint: pointer cursor only over a cell in empty space */
let hovT=0;document.addEventListener('mousemove',e=>{const n=performance.now();if(n-hovT<120)return;hovT=n;
  const on=enabled()&&!cv.hidden&&emptySpot(e)&&!!hitCell(e.clientX,e.clientY);document.documentElement.classList.toggle('wbc-hov',on)},{passive:true});
function drawHeld(c){if(!held)return;const o=held,r=(o.r*(1+(o.grow||0)))+7;c.save();c.strokeStyle='rgba(91,63,140,.9)';c.lineWidth=2.5;c.setLineDash([5,4]);
  c.beginPath();c.arc(o.x,o.y,r,0,TAU);c.stroke();c.restore()}

size();setDisease(chOf(location.hash));for(const b of rbcs)if(b.to!==undefined){b.sh=b.to;b.to=undefined}
wake();
window.__wbc={cells,mics,rbcs,RB,step,draw,enabled,pref,setDisease,CHMAP,FACTS,hitCell,openCard,closeCard}; /* for tests */
})();
