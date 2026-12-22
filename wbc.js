/* Moving white cells (code only, no images, works offline)
   1) Background layer: a few neutrophils and monocytes drift behind the text and
      engulf small bacteria (cocci and rods) they meet (phagocytosis).
   2) Page change: a neutrophil sweeps across and engulfs the old page title,
      then the new title appears. Body text is never touched.
   3) Red cells: 3D biconcave discs tumble gently in the background flow and stream across the
      screen on page change; white cells push through them.
   Setting: localStorage 'wbcFx' = auto | on | off. "auto" switches itself off when the
   device asks for reduced motion, data saver, or the battery is low. Paused when hidden. */
(function(){'use strict';
const KEY='wbcFx',mqR=matchMedia('(prefers-reduced-motion: reduce)'),TAU=Math.PI*2;
let batLow=false,saveData=false;
try{saveData=!!(navigator.connection&&navigator.connection.saveData)}catch(e){}
function pref(){try{return localStorage.getItem(KEY)||'auto'}catch(e){return'auto'}}
function enabled(){const p=pref();return p==='on'||(p==='auto'&&!mqR.matches&&!saveData&&!batLow)}
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- colours (Wright-Giemsa look) ---------- */
const COL={neut:{cyt:'#efd3e0',edge:'#c99ab4',gran:'#a77aa8',nuc:'#4e2a78',nucHi:'#6c48a0'},
  mono:{cyt:'#c9d0e6',edge:'#9aa5c9',vac:'#f6f7fb',nuc:'#5d4791',nucHi:'#7d67b0'},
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
  else{for(const q of o.vac){c.beginPath();c.arc(q[0]*r,q[1]*r,q[2]*r,0,TAU);c.fillStyle=col.vac;c.fill();c.lineWidth=.6;c.strokeStyle=col.edge;c.stroke()}}
  /* phagosomes: engulfed microbes in a pale vacuole, fading as they are digested */
  for(const e of o.eaten){const a=Math.max(0,1-e.t/e.life);c.globalAlpha=.55*a+.15;c.beginPath();c.arc(e.ox*r,e.oy*r,7,0,TAU);c.fillStyle='#fbf3f7';c.fill();
    c.globalAlpha=a;microbe(c,e.m,e.ox*r,e.oy*r,.55,e.a);c.globalAlpha=1}
  /* nucleus */
  const wob=Math.sin(ph*.7)*.04;
  if(o.type==='neut'){const n=o.lobes,L=[];for(let i=0;i<n;i++){const t=(i/(n-1)-.5)*2.4+wob;L.push([Math.sin(t)*r*.5,-Math.cos(t)*r*.4+r*.2,o.ls[i]])}
    c.strokeStyle=col.nuc;c.lineWidth=Math.max(1,r*.045);c.beginPath();L.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();
    for(const q of L){const rr=r*.165*q[2];const gn=c.createRadialGradient(q[0]-rr*.3,q[1]-rr*.3,rr*.1,q[0],q[1],rr);gn.addColorStop(0,col.nucHi);gn.addColorStop(1,col.nuc);c.fillStyle=gn;c.beginPath();c.ellipse(q[0],q[1],rr*1.12,rr*.92,q[0]*.03,0,TAU);c.fill()}}
  else{/* kidney / horseshoe nucleus, eccentric */c.save();c.translate(r*.08,r*.05);c.rotate(wob);const gn=c.createRadialGradient(-r*.15,-r*.12,r*.05,0,0,r*.6);gn.addColorStop(0,col.nucHi);gn.addColorStop(1,col.nuc);
    c.fillStyle=gn;c.beginPath();c.ellipse(0,0,r*.5,r*.4,0,0,TAU);c.fill();
    c.fillStyle=col.cyt;c.beginPath();c.ellipse(r*.42,-r*.05,r*.2,r*.16,0,0,TAU);c.fill();
    c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=.8;for(let i=0;i<4;i++){c.beginPath();c.arc(-r*.12+i*r*.08,-r*.02+(i%2)*r*.08,r*.16,.3+i,1.6+i);c.stroke()}c.restore()}
  c.restore()}

function mkCell(type,W,H,sc){const neut=type==='neut',r=(neut?rnd(26,30):rnd(34,38))*sc,n=Math.random()<.6?3:4;
  return{type,r,x:rnd(0,W),y:rnd(0,H),ang:rnd(0,TAU),head:rnd(0,TAU),v:rnd(7,11)*sc,sp:rnd(.8,1.2),ph0:rnd(0,9),grow:0,reach:0,bAng:0,
    lobes:n,ls:Array.from({length:n},()=>rnd(.85,1.1)),
    gr:Array.from({length:22},()=>{const t=rnd(0,TAU),d=Math.sqrt(Math.random())*.8;return[Math.cos(t)*d,Math.sin(t)*d]}),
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
  const NR=150,NA=620;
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
  /* soft copy for far cells: down then up */
  const t=document.createElement('canvas');t.width=t.height=S/4;t.getContext('2d').drawImage(cv,0,0,S/4,S/4);
  const sf=document.createElement('canvas');sf.width=sf.height=S;const h2=sf.getContext('2d');h2.imageSmoothingQuality='high';h2.drawImage(t,0,0,S,S);
  RB.spr[k]=cv;RB.soft[k]=sf}
function rbcPrep(){if(RB.busy||RB.done>=RB.n)return;RB.busy=true;
  /* one tilt per slice so the page never stalls; face-on and edge-on first, then the rest */
  const order=[0,15,8,4,12,2,6,10,14,1,3,5,7,9,11,13];
  const next=()=>{if(RB.done>=RB.n){RB.busy=false;return}rbcSprite(order[RB.done]);RB.done++;setTimeout(next,16)};next()}
function rbcPick(arr,k){if(arr[k])return arr[k];for(let d=1;d<RB.n;d++){if(arr[k-d])return arr[k-d];if(arr[k+d])return arr[k+d]}return null}
/* tilt follows |sin| of the tumble phase: face-on -> edge-on -> face-on (other face) */
function drawRbc(c,b,soft){const tl=Math.abs(Math.sin(b.tum)),k=Math.min(RB.n-1,Math.round(tl*(RB.n-1))),im=rbcPick(soft?RB.soft:RB.spr,k);if(!im)return;
  const s=b.r*2/.94;c.save();c.translate(b.x,b.y);c.rotate(b.rot);c.drawImage(im,-s/2,-s/2,s,s);c.restore()}
function mkRbc(W,H,sc,x){const z=Math.random();return{x:x==null?rnd(-40,W+40):x,y:rnd(-30,H+30),z,r:(10+9*z)*sc,v:(10+16*z)*sc,
  tum:rnd(0,TAU),tumSp:rnd(.25,.55)*(Math.random()<.5?-1:1),rot:rnd(0,TAU),rotSp:rnd(-.25,.25),wy:rnd(0,TAU),dx:0,dy:0}}

/* ---------- 1) background layer ---------- */
const cv=document.createElement('canvas');cv.id='wbcBg';cv.setAttribute('aria-hidden','true');document.body.prepend(cv);
const ctx=cv.getContext('2d');let W=0,H=0,cells=[],mics=[],rbcs=[],raf=0,last=0,phone=false;
function size(){const d=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*d|0;cv.height=H*d|0;ctx.setTransform(d,0,0,d,0,0);phone=W<760;
  const sc=phone?.85:1,nc=phone?3:Math.max(4,Math.min(6,Math.round(W*H/300000))),nm=phone?7:Math.round(nc*2.6);
  while(cells.length<nc)cells.push(mkCell(cells.length%3===2?'mono':'neut',W,H,sc));cells.length=nc;
  while(mics.length<nm)mics.push(mkMicrobe(W,H,false));mics.length=nm;
  const nr=phone?12:Math.max(14,Math.min(28,Math.round(W*H/55000)));
  while(rbcs.length<nr)rbcs.push(mkRbc(W,H,sc));rbcs.length=nr;rbcs.sort((a,b)=>a.z-b.z);
  for(const o of cells){o.x=Math.min(o.x,W);o.y=Math.min(o.y,H)}}
const FA=.14,FC=Math.cos(FA),FS=Math.sin(FA);
function stepRbc(dt,t){for(const b of rbcs){b.tum+=b.tumSp*dt;b.rot+=b.rotSp*dt;
    b.x+=b.v*FC*dt;b.y+=(b.v*FS+Math.sin(t*.0006+b.wy)*5)*dt;
    /* white cells push through the stream: red cells slide aside and drift back */
    for(const o of cells){const dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy)||1,m=o.r*(1+o.grow)+b.r*.8+4;
      if(d<m){const k=(m-d)/m*90*dt;b.dx+=dx/d*k;b.dy+=dy/d*k;b.tumSp+=(Math.sign(b.tumSp)*.9-b.tumSp)*dt}}
    b.x+=b.dx;b.y+=b.dy;b.dx*=.82;b.dy*=.82;b.tumSp+=(Math.sign(b.tumSp)*.4-b.tumSp)*dt*.3;
    if(b.x>W+50){b.x=-50;b.y=rnd(-30,H)}if(b.y>H+50){b.y=-50;b.x=rnd(-50,W)}if(b.y<-60)b.y=H+50}}
function drawRbcs(c,near){for(const b of rbcs){if((b.z>.82)!==near)continue;c.globalAlpha=.5+.5*b.z;drawRbc(c,b,b.z<.35)}c.globalAlpha=1}
function step(dt){const pad=40;stepRbc(dt,performance.now());
  for(const m of mics){m.x+=m.vx*dt+rnd(-1,1)*6*dt;m.y+=m.vy*dt+rnd(-1,1)*6*dt;m.a+=m.spin*dt;
    if(m.x<-pad)m.x=W+pad;if(m.x>W+pad)m.x=-pad;if(m.y<-pad)m.y=H+pad;if(m.y>H+pad)m.y=-pad}
  for(const o of cells){
    /* chemotaxis: sense the nearest free microbe */
    if(!o.prey||o.prey.taken&&o.prey.by!==o){o.prey=null;let best=210*210;for(const m of mics){if(m.taken)continue;const dx=m.x-o.x,dy=m.y-o.y,d=dx*dx+dy*dy;if(d<best){best=d;o.prey=m}}}
    let tx=Math.cos(o.head),ty=Math.sin(o.head),spd=o.v;
    if(o.prey){const dx=o.prey.x-o.x,dy=o.prey.y-o.y,d=Math.hypot(dx,dy)||1;tx=dx/d;ty=dy/d;spd=o.v*1.8;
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
function draw(now){ctx.clearRect(0,0,W,H);drawRbcs(ctx,false);for(const m of mics)microbe(ctx,m,m.x,m.y,1.3,m.a);for(const o of cells)drawCell(ctx,o,now);drawRbcs(ctx,true)}
function loop(t){raf=requestAnimationFrame(loop);if(t-last<33)return;const dt=Math.min(.1,(t-last)/1000);last=t;
  if(document.body.classList.contains('fe-full'))return;step(dt);draw(t)}
function start(){if(raf)return;last=performance.now();raf=requestAnimationFrame(loop)}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0}
function apply(){const on=enabled();if(on)rbcPrep();cv.hidden=!on;document.documentElement.classList.toggle('wbc-on',on);if(on&&!document.hidden)start();else stop();sync()}
addEventListener('resize',()=>{size();if(!raf&&enabled())draw(performance.now())});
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
  const find=()=>{const n=viewH1();if(n&&n!==old.el){n.classList.add('wbc-hold');run(old,n);return}
    if(performance.now()-t0<1500)setTimeout(find,40)};
  find()}
addEventListener('hashchange',onHash);

function run(snap,nh1){const nr=nh1.getBoundingClientRect(),r={left:nr.left,top:nr.top,width:Math.max(nr.width,snap.el.offsetWidth||0,40)};
  if(r.top<0||r.top>innerHeight-30){nh1.classList.remove('wbc-hold');return}
  const g=document.createElement('div');g.className='wbc-ghost';g.setAttribute('aria-hidden','true');Object.assign(g.style,snap.st,{left:r.left+'px',top:r.top+'px',width:r.width+'px'});
  const arabic=/[\u0600-\u06ff]/.test(snap.txt),parts=[];
  const clear=/rgba\(.*,\s*0\)$|transparent/.test(snap.st.color);if(clear)g.style.color='var(--haem)';
  for(const w of snap.txt.split(' ')){const ws=document.createElement('span');ws.className='w';
    for(const ch of arabic?[w]:Array.from(w)){const s=document.createElement('span');s.textContent=ch;ws.appendChild(s);parts.push(s)}
    g.appendChild(ws);g.appendChild(document.createTextNode(' '))}
  document.body.appendChild(g);
  if(clear){const n=parts.length;parts.forEach((s,i)=>{s.style.color=`color-mix(in srgb, var(--haem) ${Math.round(100-100*i/Math.max(1,n-1))}%, var(--stain))`})}
  const gr=g.getBoundingClientRect(),lr=parts.map(s=>{const b=s.getBoundingClientRect();return{s,x:b.left+b.width/2,y:b.top+b.height/2,t:0}});
  /* text may end before the box edge: sweep only over the letters */
  const minX=Math.min(...lr.map(l=>l.x)),maxX=Math.max(...lr.map(l=>l.x));
  const lh=parseFloat(snap.st.lineHeight)||parseFloat(snap.st.fontSize)*1.2||48,R=Math.max(30,Math.min(70,lh*.85)),cy=gr.top+gr.height/2,x0=minX-R*2.2,x1=maxX+R*2.4;
  const T=Math.min(2600,1500+(x1-x0)*.72);
  const d=Math.min(devicePixelRatio||1,2);fx.width=innerWidth*d|0;fx.height=innerHeight*d|0;fc.setTransform(d,0,0,d,0,0);fx.hidden=false;
  const cell={type:'neut',r:R,x:x0,y:cy,ang:-.25,ph0:1,sp:1.4,grow:0,reach:.9,bAng:.25,lobes:4,ls:[1,.92,1.05,.95],
    gr:Array.from({length:30},()=>{const t=rnd(0,TAU),q=Math.sqrt(Math.random())*.8;return[Math.cos(t)*q,Math.sin(t)*q]}),vac:[],eaten:[]};
  /* a stream of 3D red cells flows across the screen; the neutrophil swims in the middle of it */
  const VW=innerWidth,band=Math.max(R*2.3,80),ns=VW<760?22:Math.min(44,Math.round(VW/34)),vs=Math.max(260,VW*.32),st=[];
  const mkS=x=>{const z=Math.random(),u=(Math.random()+Math.random()+Math.random())/1.5-1;return{x,y:cy+u*band,y0:cy+u*band,z,r:R*(.36+.24*z),v:vs*(.75+.5*z),
    tum:rnd(0,TAU),tumSp:rnd(1,1.8)*(Math.random()<.5?-1:1),rot:rnd(0,TAU),rotSp:rnd(-.6,.6),dy:0}};
  for(let i=0;i<ns;i++)st.push(mkS(rnd(-VW*.35,VW*.95)));st.sort((a,b)=>a.z-b.z);
  let lastF=performance.now();
  const stream=(now,p,front)=>{for(const b of st){if((b.z>=.5)!==front)continue;fc.globalAlpha=Math.min(1,p/.1,(1-p)/.2)*(.45+.43*b.z);drawRbc(fc,b,b.z<.3)}fc.globalAlpha=1};
  const moveS=(dt,p)=>{for(const b of st){b.x+=b.v*dt;b.tum+=b.tumSp*dt;b.rot+=b.rotSp*dt;
      const dx=b.x-cell.x,dy=b.y-cell.y,d=Math.hypot(dx,dy)||1,m=R*(1+cell.grow)*1.05+b.r;
      /* part around the neutrophil, then close behind it */
      const want=d<m*1.25&&dx>-m*1.6?(dy>=0?1:-1)*Math.max(0,m*1.25-Math.abs(dy)):0;b.dy+=(want-b.dy)*Math.min(1,dt*7);b.y=b.y0+b.dy;
      if(b.x>VW+b.r*2&&p<.62){b.x=-b.r*2-rnd(0,60);b.y0=cy+((Math.random()+Math.random()+Math.random())/1.5-1)*band;b.dy=0}}};
  const start=performance.now();let shown=false;
  const ease=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
  const end=()=>{g.remove();fc.clearRect(0,0,innerWidth,innerHeight);fx.hidden=true;reveal();busy=null};
  const reveal=()=>{if(shown)return;shown=true;nh1.classList.remove('wbc-hold');nh1.classList.add('wbc-in');setTimeout(()=>nh1.classList.remove('wbc-in'),700)};
  busy=requestAnimationFrame(function f(now){const p=Math.min(1,(now-start)/T),e=ease(p);
    cell.x=x0+(x1-x0)*e;cell.y=cy+Math.sin(p*TAU*1.5)*R*.08;
    for(const l of lr){if(!l.t&&cell.x+R*1.05>=l.x)l.t=now;
      if(l.t){const q=Math.min(1,(now-l.t)/520),k=q*q;
        l.s.style.transform=`translate(${(cell.x-l.x)*k}px,${(cell.y-l.y)*k}px) scale(${1-.85*q})`;l.s.style.opacity=String(1-q);
        if(q>=1&&!l.done){l.done=1;if(cell.eaten.length<10){const a=rnd(0,TAU),dd=rnd(.15,.5);cell.eaten.push({m:{kind:'coccus'},ox:Math.cos(a)*dd,oy:Math.sin(a)*dd,a:0,t:0,life:2.2})}cell.grow=Math.min(.12,cell.grow+.006)}}}
    for(const q of cell.eaten)q.t+=.016;
    const dt=Math.min(.05,(now-lastF)/1000);lastF=now;moveS(dt,p);
    fc.clearRect(0,0,innerWidth,innerHeight);stream(now,p,false);fc.globalAlpha=Math.min(.93,p/.1,(1-p)/.14);drawCell(fc,cell,now);fc.globalAlpha=1;stream(now,p,true);
    if(p>.72)reveal();
    if(p<1)busy=requestAnimationFrame(f);else end()})}

/* ---------- settings: Display menu + More sheet ---------- */
function setPref(v){try{localStorage.setItem(KEY,v)}catch(e){}apply()}
function sync(){const on=enabled();
  document.querySelectorAll('[data-wbc]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.wbc==='on')===on)));
  const t=document.getElementById('msWbc');if(t){t.setAttribute('aria-pressed',String(on));const s=t.querySelector('span');if(s)s.textContent='Moving cells: '+(on?'On':'Off')}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-wbc],#msWbc');if(!b)return;
  setPref(b.id==='msWbc'?(enabled()?'off':'on'):b.dataset.wbc)});

size();apply();
window.__wbc={cells,mics,rbcs,RB,step,draw,enabled,pref}; /* for tests */
})();
