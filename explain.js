/* Narrated image explanations: a moving pointer + highlight frame and spoken commentary (English / Egyptian Arabic). Data: explain.json (image src -> steps + audio). */
(function(){
const lb=document.getElementById('lb'),img=document.getElementById('lbImg');if(!lb||!img)return;
const fig=img.closest('figure');const stage=img.parentElement.classList.contains('lbstage')?img.parentElement:fig;stage.style.position='relative';
let DATA=null,cur=null,lang=localStorage.getItem('exlang')||'en',au=null,step=-1,on=false;
const STY=['frame','laser','arrow','spot'],STN={frame:'Frame',laser:'Laser dot',arrow:'Arrow',spot:'Spotlight'},SUB=['under','on','off'],SBN={under:'Subtitles: below',on:'Subtitles: on image',off:'Subtitles: off'};
let sty=localStorage.getItem('exsty')||'frame',sub=localStorage.getItem('exsub')||'under',z=1,tx=0,ty=0;
if(!STY.includes(sty))sty='frame';if(!SUB.includes(sub))sub='under';
fetch('explain.json').then(r=>r.json()).then(d=>{DATA=d;refresh()}).catch(()=>{});
const bar=document.createElement('div');bar.className='exbar';bar.hidden=true;
bar.innerHTML='<button type="button" class="btn exgo">▶ Explain</button><span class="exl" role="group" aria-label="Narration language"><button type="button" data-l="en">English</button><button type="button" data-l="ar" lang="ar">عربي</button></span><button type="button" class="exo exsty" aria-label="Pointer style"></button><button type="button" class="exo exsub" aria-label="Subtitles"></button><span class="exz" role="group" aria-label="Zoom"><button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Reset zoom">⟲</button><button type="button" data-z="1" aria-label="Zoom in">+</button></span>';
const say=document.createElement('div');say.className='exsay';say.hidden=true;say.setAttribute('aria-live','polite');
stage.after(bar);bar.after(say);
const ptr=document.createElement('div');ptr.className='exptr';ptr.hidden=true;
ptr.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="5" cy="5" r="11" fill="rgba(255,40,40,.35)"/><path d="M5 5 L18 32 L24 23 L33 21 Z" fill="rgba(255,255,255,.85)" stroke="#111" stroke-width="3" stroke-linejoin="round"/><circle cx="5" cy="5" r="2.6" fill="#ff3030"/></svg>';
const frm=document.createElement('div');frm.className='exfrm';frm.hidden=true;
const ovs=document.createElement('div');ovs.className='exsay exsay-on';ovs.hidden=true;ovs.setAttribute('aria-hidden','true');
stage.append(frm,ptr,ovs);
function applyUI(){fig.dataset.exsty=sty;bar.querySelector('.exsty').textContent='Pointer: '+STN[sty];bar.querySelector('.exsub').textContent=SBN[sub];if(on&&step>=0)show(step)}
function clamp(){z=Math.min(5,Math.max(1,z));const mx=(z-1)*img.offsetWidth/2,my=(z-1)*img.offsetHeight/2;tx=Math.min(mx,Math.max(-mx,tx));ty=Math.min(my,Math.max(-my,ty));if(z===1){tx=0;ty=0}
  img.style.transformOrigin='50% 50%';img.style.transform=z===1?'':'translate('+tx+'px,'+ty+'px) scale('+z+')';stage.classList.toggle('exzoomed',z>1);if(on&&step>=0&&cur)place(cur[lang].steps[step])}
function resetZoom(){z=1;tx=0;ty=0;clamp()}
const key=()=>{const s=img.getAttribute('src')||'';return s.replace(/^\.\//,'').split('?')[0]};
function refresh(){stop();resetZoom();stage.classList.toggle('exok',!!(DATA&&DATA[key()]));cur=DATA&&DATA[key()]||null;bar.hidden=!cur;
  if(cur&&!cur[lang])lang=cur.en?'en':'ar';
  bar.querySelectorAll('[data-l]').forEach(b=>{b.hidden=!(cur&&cur[b.dataset.l]);b.setAttribute('aria-pressed',b.dataset.l===lang)})}
function place(s){if(s.x==null){ptr.hidden=true;frm.hidden=true;return}const w=img.offsetWidth,h=img.offsetHeight,l=img.offsetLeft,t=img.offsetTop,cx=l+w/2,cy=t+h/2;
  const X=v=>cx+(l+v*w-cx)*z+tx,Y=v=>cy+(t+v*h-cy)*z+ty;
  ptr.hidden=sty==='spot';ptr.style.left=X(s.x)+'px';ptr.style.top=Y(s.y)+'px';
  if(s.box&&sty!=='arrow'&&sty!=='laser'||s.box&&sty==='laser'){frm.hidden=false;const[bx,by,bw,bh]=s.box;frm.style.left=X(bx-bw/2)+'px';frm.style.top=Y(by-bh/2)+'px';frm.style.width=bw*w*z+'px';frm.style.height=bh*h*z+'px'}else frm.hidden=true}
function show(i){const L=cur[lang];step=i;const s=L.steps[i];const d=lang==='ar'?'rtl':'ltr';say.textContent=s.say;say.dir=d;ovs.textContent=s.say;ovs.dir=d;say.hidden=sub!=='under';ovs.hidden=sub!=='on';if(sub==='on'){ovs.style.left=img.offsetLeft+8+'px';ovs.style.right='auto';ovs.style.width=img.offsetWidth-16+'px';ovs.style.top=Math.max(0,img.offsetTop+img.offsetHeight-ovs.offsetHeight-8)+'px'}place(s)}
function tick(){if(!au)return;const L=cur[lang].steps;let i=0;for(let k=0;k<L.length;k++)if(au.currentTime>=L[k].t)i=k;if(i!==step)show(i)}
function start(){if(!cur)return;stop();on=true;au=new Audio(cur[lang].audio);au.ontimeupdate=tick;au.onended=()=>finish();au.onerror=()=>{say.hidden=false;say.dir='ltr';say.textContent='Audio not available offline yet.'};
  bar.querySelector('.exgo').textContent='■ Stop';show(0);au.play().catch(()=>{})}
function finish(){on=false;bar.querySelector('.exgo').textContent='▶ Explain';ptr.hidden=true;frm.hidden=true;ovs.hidden=true;step=-1;au=null}
function stop(){if(au){au.pause();au=null}on=false;step=-1;ptr.hidden=true;frm.hidden=true;say.hidden=true;ovs.hidden=true;const g=bar.querySelector('.exgo');if(g)g.textContent='▶ Explain'}
bar.addEventListener('click',e=>{const zb=e.target.closest('[data-z]');if(zb){const d=+zb.dataset.z;if(!d)resetZoom();else{z*=d>0?1.5:1/1.5;clamp()}return}
  if(e.target.closest('.exsty')){sty=STY[(STY.indexOf(sty)+1)%STY.length];localStorage.setItem('exsty',sty);applyUI();return}
  if(e.target.closest('.exsub')){sub=SUB[(SUB.indexOf(sub)+1)%SUB.length];localStorage.setItem('exsub',sub);applyUI();return}
  const g=e.target.closest('.exgo');if(g){on?stop():start();return}
  const b=e.target.closest('[data-l]');if(b){lang=b.dataset.l;localStorage.setItem('exlang',lang);bar.querySelectorAll('[data-l]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(on)start()}});
new MutationObserver(refresh).observe(img,{attributes:true,attributeFilter:['src']});
new MutationObserver(()=>{if(lb.hidden)stop();else refresh()}).observe(lb,{attributes:true,attributeFilter:['hidden']});
addEventListener('resize',()=>{if(on&&step>=0)place(cur[lang].steps[step])});

applyUI();
/* pinch / drag / wheel / double-tap zoom on the image (only for images that have an explanation) */
const P=new Map();let d0=0,z0=1,last=null,tap=0;
img.addEventListener('pointerdown',e=>{if(!stage.classList.contains('exok'))return;P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[a,b]=[...P.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);z0=z}last=[e.clientX,e.clientY];
  if(z>1||P.size>1){try{img.setPointerCapture(e.pointerId)}catch(_){}}
  const n=Date.now();if(P.size===1&&n-tap<300){z=z>1?1:2.5;clamp()}tap=n});
img.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,[e.clientX,e.clientY]);
  if(P.size===2){const[a,b]=[...P.values()];z=z0*Math.hypot(a[0]-b[0],a[1]-b[1])/(d0||1);clamp()}
  else if(z>1&&last){tx+=e.clientX-last[0];ty+=e.clientY-last[1];last=[e.clientX,e.clientY];clamp()}});
const up=e=>{P.delete(e.pointerId);last=null};img.addEventListener('pointerup',up);img.addEventListener('pointercancel',up);
img.addEventListener('wheel',e=>{if(!stage.classList.contains('exok'))return;e.preventDefault();z*=e.deltaY<0?1.15:1/1.15;clamp()},{passive:false});
})();
