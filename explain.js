/* Narrated image explanations: a moving pointer + highlight frame and spoken commentary (English / Egyptian Arabic). Data: explain.json (image src -> steps + audio). */
(function(){
const lb=document.getElementById('lb'),img=document.getElementById('lbImg');if(!lb||!img)return;
const fig=img.closest('figure');fig.style.position='relative';
let DATA=null,cur=null,lang=localStorage.getItem('exlang')||'en',au=null,step=-1,on=false;
fetch('explain.json').then(r=>r.json()).then(d=>{DATA=d;refresh()}).catch(()=>{});
const bar=document.createElement('div');bar.className='exbar';bar.hidden=true;
bar.innerHTML='<button type="button" class="btn exgo">▶ Explain</button><span class="exl" role="group" aria-label="Narration language"><button type="button" data-l="en">English</button><button type="button" data-l="ar" lang="ar">عربي</button></span>';
const say=document.createElement('div');say.className='exsay';say.hidden=true;say.setAttribute('aria-live','polite');
img.after(bar);bar.after(say);
const ptr=document.createElement('div');ptr.className='exptr';ptr.hidden=true;
ptr.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="5" cy="5" r="11" fill="rgba(255,40,40,.35)"/><path d="M5 5 L18 32 L24 23 L33 21 Z" fill="rgba(255,255,255,.85)" stroke="#111" stroke-width="3" stroke-linejoin="round"/><circle cx="5" cy="5" r="2.6" fill="#ff3030"/></svg>';
const frm=document.createElement('div');frm.className='exfrm';frm.hidden=true;
fig.append(frm,ptr);
const key=()=>{const s=img.getAttribute('src')||'';return s.replace(/^\.\//,'').split('?')[0]};
function refresh(){stop();cur=DATA&&DATA[key()]||null;bar.hidden=!cur;
  if(cur&&!cur[lang])lang=cur.en?'en':'ar';
  bar.querySelectorAll('[data-l]').forEach(b=>{b.hidden=!(cur&&cur[b.dataset.l]);b.setAttribute('aria-pressed',b.dataset.l===lang)})}
function place(s){if(s.x==null){ptr.hidden=true;frm.hidden=true;return}const w=img.offsetWidth,h=img.offsetHeight,l=img.offsetLeft,t=img.offsetTop;
  ptr.hidden=false;ptr.style.left=(l+s.x*w)+'px';ptr.style.top=(t+s.y*h)+'px';
  if(s.box){frm.hidden=false;const[bx,by,bw,bh]=s.box;frm.style.left=(l+(bx-bw/2)*w)+'px';frm.style.top=(t+(by-bh/2)*h)+'px';frm.style.width=bw*w+'px';frm.style.height=bh*h+'px'}else frm.hidden=true}
function show(i){const L=cur[lang];step=i;const s=L.steps[i];say.hidden=false;say.textContent=s.say;say.dir=lang==='ar'?'rtl':'ltr';place(s)}
function tick(){if(!au)return;const L=cur[lang].steps;let i=0;for(let k=0;k<L.length;k++)if(au.currentTime>=L[k].t)i=k;if(i!==step)show(i)}
function start(){if(!cur)return;stop();on=true;au=new Audio(cur[lang].audio);au.ontimeupdate=tick;au.onended=()=>finish();au.onerror=()=>{say.hidden=false;say.textContent='Audio not available offline yet.'};
  bar.querySelector('.exgo').textContent='■ Stop';show(0);au.play().catch(()=>{})}
function finish(){on=false;bar.querySelector('.exgo').textContent='▶ Explain';ptr.hidden=true;frm.hidden=true;step=-1;au=null}
function stop(){if(au){au.pause();au=null}on=false;step=-1;ptr.hidden=true;frm.hidden=true;say.hidden=true;const g=bar.querySelector('.exgo');if(g)g.textContent='▶ Explain'}
bar.addEventListener('click',e=>{const g=e.target.closest('.exgo');if(g){on?stop():start();return}
  const b=e.target.closest('[data-l]');if(b){lang=b.dataset.l;localStorage.setItem('exlang',lang);bar.querySelectorAll('[data-l]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(on)start()}});
new MutationObserver(refresh).observe(img,{attributes:true,attributeFilter:['src']});
new MutationObserver(()=>{if(lb.hidden)stop();else refresh()}).observe(lb,{attributes:true,attributeFilter:['hidden']});
addEventListener('resize',()=>{if(on&&step>=0)place(cur[lang].steps[step])});
})();
