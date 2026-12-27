/* Narrated image explanations: a moving pointer + highlight frame and spoken commentary (English / Egyptian Arabic). Data: explain.json (image src -> steps + audio). */
(function(){
const lb=document.getElementById('lb'),img=document.getElementById('lbImg');if(!lb||!img)return;
const fig=img.closest('figure');const stage=img.parentElement.classList.contains('lbstage')?img.parentElement:fig;stage.style.position='relative';
let DATA=null,cur=null,lang=localStorage.getItem('exlang')||'en',au=null,step=-1,on=false;
const STY=['frame','spot','laser','arrow','flag'],STN={frame:'Frame',laser:'Laser dot',arrow:'Arrow',spot:'Spotlight',flag:'Egypt flag'},SUB=['under','on','off'],SBN={under:'Subtitles: below',on:'Subtitles: on image',off:'Subtitles: off'};
let sty=localStorage.getItem('exsty')||'frame',sub=localStorage.getItem('exsub')||'under',az=localStorage.getItem('exaz')!=='0',z=1,tx=0,ty=0;
if(!STY.includes(sty))sty='frame';if(!SUB.includes(sub))sub='under';
fetch('explain.json').then(r=>r.json()).then(d=>{DATA=d;refresh()}).catch(()=>{});
const bar=document.createElement('div');bar.className='exbar';bar.hidden=true;
bar.innerHTML='<button type="button" class="btn exgo">▶ Explain this image</button><button type="button" class="btn exgo2" hidden>▶ How it differs from look-alikes</button><span class="exl" role="group" aria-label="Narration language"><button type="button" data-l="en">English</button><button type="button" data-l="ar" lang="ar">عربي</button></span><button type="button" class="exo exsty" aria-label="Pointer style"></button><button type="button" class="exo exsub" aria-label="Subtitles"></button><button type="button" class="exo exaz" aria-label="Zoom to each point"></button>';
const say=document.createElement('div');say.className='exsay';say.hidden=true;say.setAttribute('aria-live','polite');
(stage.closest('.lbpanes')||stage).after(bar);bar.after(say);
const ptr=document.createElement('div');ptr.className='exptr';ptr.hidden=true;
ptr.innerHTML='<svg class="exar" viewBox="0 0 64 64" aria-hidden="true"><circle cx="5" cy="5" r="11" fill="rgba(255,40,40,.35)"/><path d="M5 5 L18 32 L24 23 L33 21 Z" fill="rgba(255,255,255,.85)" stroke="#111" stroke-width="3" stroke-linejoin="round"/><circle cx="5" cy="5" r="2.6" fill="#ff3030"/></svg><svg class="exfl" viewBox="0 0 64 64" aria-hidden="true"><defs><clipPath id="exhd"><path d="M2 2 L22 52 L31 31 L52 22 Z"/></clipPath></defs><g clip-path="url(#exhd)"><rect width="64" height="18.67" fill="#CE1126"/><rect y="18.67" width="64" height="16.67" fill="#fff"/><rect y="35.33" width="64" height="30" fill="#000"/><g transform="translate(25.5 27) scale(.68)" fill="#C09300"><path d="M-3 -1.5H3V3Q3 6 0 7Q-3 6-3 3Z"/><path d="M-3-2.5L-10.5-7.5-10.5-4-9.5-2.5-10-.5-8.5 1-9 3.5-6.5 4-3 3.2Z"/><path d="M3-2.5L10.5-7.5 10.5-4 9.5-2.5 10-.5 8.5 1 9 3.5 6.5 4 3 3.2Z"/><circle cy="-4.6" r="1.7"/></g></g><path d="M2 2 L22 52 L31 31 L52 22 Z" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M2 2 L22 52 L31 31 L52 22 Z" fill="none" stroke="#222" stroke-width="1" stroke-linejoin="round"/></svg>';
const frm=document.createElement('div');frm.className='exfrm';frm.hidden=true;
const ovs=document.createElement('div');ovs.className='exsay exsay-on';ovs.hidden=true;ovs.setAttribute('aria-hidden','true');
const zc=document.createElement('div');zc.className='exzc';zc.setAttribute('role','group');zc.setAttribute('aria-label','Zoom');
zc.innerHTML='<button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Reset zoom">1:1</button>';
const zh=document.createElement('div');zh.className='exzh';zh.textContent=matchMedia('(pointer:coarse)').matches?'Pinch or double-tap to zoom · swipe for next':'Scroll or double-click to zoom · ← → next image';
stage.append(frm,ptr,ovs,zc,zh);let zht=0;
function hint(){zh.classList.add('on');clearTimeout(zht);zht=setTimeout(()=>zh.classList.remove('on'),3200)}
zc.addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b)return;manual();const d=+b.dataset.z;if(!d)resetZoom();else{z*=d>0?1.5:1/1.5;clamp()}});
function applyUI(){fig.dataset.exsty=sty;bar.querySelector('.exsty').textContent='Pointer: '+STN[sty];bar.querySelector('.exsub').textContent=SBN[sub];bar.querySelector('.exaz').textContent='Zoom to each point: '+(az?'on':'off');bar.querySelector('.exaz').setAttribute('aria-pressed',az);if(on&&step>=0)show(step)}
function clamp(){z=Math.min(5,Math.max(1,z));const mx=(z-1)*img.offsetWidth/2,my=(z-1)*img.offsetHeight/2;tx=Math.min(mx,Math.max(-mx,tx));ty=Math.min(my,Math.max(-my,ty));if(z===1){tx=0;ty=0}
  img.style.transformOrigin='50% 50%';img.style.transform=z===1?'':'translate('+tx+'px,'+ty+'px) scale('+z+')';stage.classList.toggle('exzoomed',z>1);zc.querySelector('[data-z="0"]').textContent=z>1.01?Math.round(z*10)/10+'×':'1:1';if(on&&step>=0){const L=NAR();if(L)place(L.steps[step])}}
function resetZoom(){z=1;tx=0;ty=0;clamp()}
/* camera: glide in on the region the narration is talking about, then back out (ported from the Marrow Course viewer) */
function manual(){stage.classList.remove('exanim')}
function camTo(s){if(!az||!s||s.x==null||(mode==='cmp'&&s.on&&s.on!==msrc()))return;stage.classList.add('exanim');
  if(!s.box||s.box[2]*s.box[3]>.42){z=1;tx=0;ty=0}else{const[bx,by,bw,bh]=s.box;z=Math.min(2.2,Math.max(1,Math.min(.72/bw,.72/bh)));tx=-(bx-.5)*img.offsetWidth*z;ty=-(by-.5)*img.offsetHeight*z}clamp()}
const key=()=>{const s=img.getAttribute('src')||'';return s.replace(/^\.\//,'').split('?')[0]};
let CMP=null,mode='ex',pr=null,ul='en';
fetch('cmp.json').then(r=>r.json()).then(d=>{CMP=d;refresh()}).catch(()=>{});
const LBV=()=>window.LBV||null;
const msrc=()=>{const v=LBV();return v&&v.src()||key()};
function pairs(){const s=msrc();if(!CMP||!s)return[];return CMP.pairs.filter(p=>(p.a===s||p.b===s)&&(p.en||p.ar))}
const NAR=()=>{const o=mode==='cmp'?pr:cur;if(!o)return null;ul=o[lang]?lang:(o.en?'en':'ar');return o[ul]};
let ptr2=null,frm2=null;
function xvEls(){const v=LBV();if(!v)return null;if(!ptr2){ptr2=ptr.cloneNode(true);frm2=frm.cloneNode(true);ptr2.hidden=frm2.hidden=true;v.xv.append(frm2,ptr2);v.xv.dataset.exsty=sty}return v}
function refresh(){stop();manual();resetZoom();if(!lb.hidden&&img.getAttribute('src'))hint();stage.classList.toggle('exok',!!(DATA&&DATA[key()]));cur=DATA&&DATA[key()]||null;const P=pairs();bar.hidden=!cur&&!P.length;
  bar.querySelector('.exgo').hidden=!cur;bar.querySelector('.exgo2').hidden=!P.length;
  /* the saved choice is kept; an image without that language only shows the other one (NAR() falls back) */
  const has=l=>!!(cur&&cur[l])||P.some(p=>p[l]),eff=has(lang)?lang:has('en')?'en':'ar';
  bar.querySelectorAll('[data-l]').forEach(x=>{x.hidden=!has(x.dataset.l);x.setAttribute('aria-pressed',x.dataset.l===eff)})}
function box(el,f,s,X,Y,W,H){if(s.box&&sty!=='arrow'){f.hidden=false;const[bx,by,bw,bh]=s.box;f.style.left=X(bx-bw/2)+'px';f.style.top=Y(by-bh/2)+'px';f.style.width=W(bw)+'px';f.style.height=H(bh)+'px'}else f.hidden=true}
function place(s){if(ptr2){ptr2.hidden=true;frm2.hidden=true}
  if(s.x==null){ptr.hidden=true;frm.hidden=true;return}
  const v=LBV();if(mode==='cmp'&&s.on&&s.on!==msrc()&&v&&xvEls()){ptr.hidden=true;frm.hidden=true;const xi=v.xi,w=xi.offsetWidth,h=xi.offsetHeight,l=xi.offsetLeft,t=xi.offsetTop;
    ptr2.hidden=sty==='spot';ptr2.style.left=l+s.x*w+'px';ptr2.style.top=t+s.y*h+'px';box(xi,frm2,s,a=>l+a*w,a=>t+a*h,a=>a*w,a=>a*h);return}
  const w=img.offsetWidth,h=img.offsetHeight,l=img.offsetLeft,t=img.offsetTop,cx=l+w/2,cy=t+h/2;
  const X=v=>cx+(l+v*w-cx)*z+tx,Y=v=>cy+(t+v*h-cy)*z+ty;
  ptr.hidden=sty==='spot';ptr.style.left=X(s.x)+'px';ptr.style.top=Y(s.y)+'px';box(img,frm,s,X,Y,a=>a*w*z,a=>a*h*z)}
function show(i){const L=NAR();if(!L)return;step=i;const s=L.steps[i];camTo(s);const d=ul==='ar'?'rtl':'ltr';say.textContent=s.say;say.dir=d;ovs.textContent=s.say;ovs.dir=d;const sb=mode==='cmp'&&sub==='on'?'under':sub;say.hidden=sb!=='under';ovs.hidden=sb!=='on';if(sb==='on'){ovs.style.left=img.offsetLeft+8+'px';ovs.style.right='auto';ovs.style.width=img.offsetWidth-16+'px';ovs.style.top=Math.max(0,img.offsetTop+img.offsetHeight-ovs.offsetHeight-8)+'px'}place(s)}
function tick(){if(!au)return;const L=NAR().steps;let i=0;for(let k=0;k<L.length;k++)if(au.currentTime>=L[k].t)i=k;if(i!==step)show(i)}
const LBL={ex:'▶ Explain this image',cmp:'▶ How it differs from look-alikes'};
function labels(){bar.querySelector('.exgo').textContent=on&&mode==='ex'?'■ Stop':LBL.ex;bar.querySelector('.exgo2').textContent=on&&mode==='cmp'?'■ Stop':LBL.cmp}
function start(m){m=m||mode;if(m==='ex'&&!cur)return;stop();mode=m;
  if(m==='cmp'){const P=pairs();if(!P.length)return;const v=LBV(),cs=v&&!v.xv.hidden?v.xi.getAttribute('src'):'',s=msrc();
    pr=P.find(p=>(p.a===s?p.b:p.a)===cs)||P[0];const other=pr.a===s?pr.b:pr.a;if(v&&cs!==other)v.setCmp(other);resetZoom();xvEls()}
  const L=NAR();if(!L)return;on=true;au=new Audio(L.audio);au.ontimeupdate=tick;au.onended=()=>finish();au.onerror=()=>{say.hidden=false;say.dir='ltr';say.textContent='Audio not available offline yet.'};
  labels();show(0);au.play().catch(()=>{})}
function finish(){if(az&&z>1){stage.classList.add('exanim');resetZoom()}on=false;ptr.hidden=true;frm.hidden=true;if(ptr2){ptr2.hidden=true;frm2.hidden=true}ovs.hidden=true;step=-1;au=null;labels()}
function stop(){if(au){au.pause();au=null}if(on&&z>1&&stage.classList.contains('exanim'))resetZoom();on=false;step=-1;ptr.hidden=true;frm.hidden=true;if(ptr2){ptr2.hidden=true;frm2.hidden=true}say.hidden=true;ovs.hidden=true;if(bar.querySelector('.exgo2'))labels()}
bar.addEventListener('click',e=>{if(e.target.closest('.exaz')){az=!az;localStorage.setItem('exaz',az?'1':'0');if(!az&&on){manual();resetZoom()}applyUI();return}
  if(e.target.closest('.exsty')){sty=STY[(STY.indexOf(sty)+1)%STY.length];localStorage.setItem('exsty',sty);if(LBV())LBV().xv.dataset.exsty=sty;applyUI();return}
  if(e.target.closest('.exsub')){sub=SUB[(SUB.indexOf(sub)+1)%SUB.length];localStorage.setItem('exsub',sub);applyUI();return}
  if(e.target.closest('.exgo')){on&&mode==='ex'?stop():start('ex');return}
  if(e.target.closest('.exgo2')){on&&mode==='cmp'?stop():start('cmp');return}
  const b=e.target.closest('[data-l]');if(b){lang=b.dataset.l;localStorage.setItem('exlang',lang);bar.querySelectorAll('[data-l]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(on)start()}});
new MutationObserver(refresh).observe(img,{attributes:true,attributeFilter:['src']});
new MutationObserver(()=>{if(lb.hidden)stop();else refresh()}).observe(lb,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('lbtitle',refresh);
document.addEventListener('lbcmp',e=>{if(on&&mode==='cmp'&&pr){const s=msrc(),o=pr.a===s?pr.b:pr.a;if(e.detail!==o)stop()}});
addEventListener('resize',()=>{if(on&&step>=0){const L=NAR();if(L)place(L.steps[step])}});

applyUI();
/* pinch / drag / wheel / double-tap zoom on every image; swipe left/right for the next image when not zoomed */
const P=new Map();let d0=0,z0=1,last=null,tap=0,sw0=null;
img.addEventListener('pointerdown',e=>{manual();P.set(e.pointerId,[e.clientX,e.clientY]);sw0=P.size===1&&z===1?[e.clientX,e.clientY,Date.now()]:null;
  if(P.size===2){const[a,b]=[...P.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);z0=z}last=[e.clientX,e.clientY];
  if(z>1||P.size>1){try{img.setPointerCapture(e.pointerId)}catch(_){}}
  const n=Date.now();if(P.size===1&&n-tap<300){z=z>1?1:2.5;clamp();sw0=null}tap=n});
img.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,[e.clientX,e.clientY]);
  if(P.size===2){sw0=null;const[a,b]=[...P.values()];z=z0*Math.hypot(a[0]-b[0],a[1]-b[1])/(d0||1);clamp()}
  else if(z>1&&last){tx+=e.clientX-last[0];ty+=e.clientY-last[1];last=[e.clientX,e.clientY];clamp()}});
const up=e=>{if(sw0&&e.type==='pointerup'&&P.size===1&&z===1){const dx=e.clientX-sw0[0],dy=e.clientY-sw0[1];
    if(Math.abs(dx)>50&&Math.abs(dx)>1.6*Math.abs(dy)&&Date.now()-sw0[2]<700&&LBV()&&LBV().canGo()){LBV().go(dx<0?1:-1)}}
  P.delete(e.pointerId);last=null;if(!P.size)sw0=null};
img.addEventListener('pointerup',up);img.addEventListener('pointercancel',up);
img.addEventListener('dragstart',e=>e.preventDefault());
img.addEventListener('wheel',e=>{e.preventDefault();manual();z*=e.deltaY<0?1.15:1/1.15;clamp()},{passive:false});
addEventListener('keydown',e=>{if(lb.hidden||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName||''))return;
  if(e.key==='+'||e.key==='='){manual();z*=1.5;clamp()}else if(e.key==='-'){manual();z/=1.5;clamp()}else if(e.key==='0'){manual();resetZoom()}});
})();
