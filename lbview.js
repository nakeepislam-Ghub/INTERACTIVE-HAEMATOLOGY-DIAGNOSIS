/* Image page layout: title bar, image panes (main + compare at the same size), narration bar, compare picker, details, My images.
   Restructures the shared lightbox #lb without touching its call sites. Exposes window.LBV for explain.js (comparison narration). */
(function(){
const lb=document.getElementById('lb'),img=document.getElementById('lbImg'),cap=document.getElementById('lbCap'),xBtn=document.getElementById('lbX');if(!lb||!img)return;
const fig=img.closest('figure');fig.classList.add('lbfig');
/* zone 0: title bar (image name in its own colour, Arabic name, Dr Abeer's slide label, close button) */
const head=document.createElement('header');head.className='lbhead';head.innerHTML='<div class="lbt"></div>';
if(xBtn)head.appendChild(xBtn);fig.prepend(head);const ttl=head.querySelector('.lbt');
/* zone 1: image panes */
const panes=document.createElement('div');panes.className='lbpanes';img.before(panes);
const stage=document.createElement('div');stage.className='lbstage lbbox';panes.appendChild(stage);stage.appendChild(img);
const pl=document.createElement('div');pl.className='lbpl lbpl-a';pl.hidden=true;stage.appendChild(pl);
const fs=document.createElement('button');fs.type='button';fs.className='lbfs';fs.setAttribute('aria-label','Full screen image');fs.textContent='⤢';stage.appendChild(fs);
fs.onclick=()=>{const on=!stage.classList.contains('full');stage.classList.toggle('full',on);document.documentElement.classList.toggle('lbfull',on);fs.textContent=on?'✕':'⤢';fs.setAttribute('aria-label',on?'Exit full screen':'Full screen image');dockCtl(on);window.dispatchEvent(new Event('resize'))};
/* full screen keeps the narration controls: they move into a strip beside the picture (bottom, or right on a phone
   held sideways) and the picture shrinks by the strip's size, so nothing is ever on top of it */
const dock=document.createElement('div');dock.className='lbdock';dock.hidden=true;fig.appendChild(dock);
let moved=[];
const row=document.createElement('div');row.className='lbrow';dock.appendChild(row);
const side=matchMedia('(orientation:landscape) and (max-height:500px)');
function fit(){if(dock.hidden)return;const s=side.matches;stage.style.setProperty('--fsr',s?dock.offsetWidth+'px':'0px');stage.style.setProperty('--fsb',s?'0px':dock.offsetHeight+'px');window.dispatchEvent(new Event('resize'))}
function dockCtl(on){
  if(on){const put=(q,to)=>{const el=fig.querySelector(q);if(!el)return null;const m=document.createComment('ex');el.before(m);to.appendChild(el);return[el,m]};
    /* one row for previous/next, zoom and exit, then the narration bar and its text */
    moved=[put('.lbnav',row),put('.exzc',row),put('.lbfs',row),put('.exbar',dock),put('.exsay:not(.exsay-on)',dock)].filter(Boolean);dock.hidden=false;fit()}
  else{moved.forEach(([el,m])=>m.replaceWith(el));moved=[];dock.hidden=true;stage.style.removeProperty('--fsr');stage.style.removeProperty('--fsb')}}
new ResizeObserver(fit).observe(dock);
addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('full')){e.stopPropagation();fs.click()}},true);
const xv=document.createElement('div');xv.className='lbxv lbbox';xv.hidden=true;xv.innerHTML='<img alt=""><div class="lbpl lbpl-b"></div><button type="button" class="lbxx" aria-label="Close comparison">✕</button>';panes.appendChild(xv);
const xi=xv.querySelector('img'),xl=xv.querySelector('.lbpl-b');
/* zone 3: compare picker */
const xc=document.createElement('div');xc.className='lbxc';
xc.innerHTML='<div class="lbxh"><b>Compare side by side</b><span class="lbxn"></span></div><div class="lbsug" role="group" aria-label="Look-alikes"></div><div class="lbxr"><label>Any image <select aria-label="Second image"><option value="">— choose —</option></select></label><button type="button" class="btn lbsw" hidden>⇄ Swap</button></div>';
fig.append(xc);
const sel=xc.querySelector('select'),sw=xc.querySelector('.lbsw'),sug=xc.querySelector('.lbsug'),xn=xc.querySelector('.lbxn');
let ATL=null,CMP=null,src0='',built=false;
const nm=s=>{const a=ATL&&ATL.find(x=>x.src===s);return a?a.name:''};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
fetch('atlas.json').then(r=>r.json()).then(d=>{ATL=d.filter(a=>a&&a.src&&a.name);build();sugDraw()}).catch(()=>{});
fetch('cmp.json').then(r=>r.json()).then(d=>{CMP=d;sugDraw()}).catch(()=>{});
/* narrated look-alike pairs touching an image, both directions */
function pairsOf(s){if(!CMP||!s)return[];return CMP.pairs.filter(p=>p.a===s||p.b===s).map(p=>({p,other:p.a===s?p.b:p.a}))}
function sugList(s){const out=[],seen=new Set([s]);pairsOf(s).forEach(({other})=>{if(!seen.has(other)){seen.add(other);out.push([other,1])}});
  const a=ATL&&ATL.find(x=>x.src===s);if(a&&a.dx)ATL.forEach(x=>{if(x.dx===a.dx&&!seen.has(x.src)&&x.type===a.type){seen.add(x.src);out.push([x.src,0])}});return out.slice(0,8)}
function sugDraw(){const L=sugList(src0);sug.hidden=!L.length;xn.textContent=L.length?'Look-alikes for this image (🔊 = narrated comparison)':'Pick any image to compare';
  sug.innerHTML=L.map(([s,n])=>`<button type="button" class="chip lbchip" data-s="${esc(s)}" aria-pressed="${xi.getAttribute('src')===s&&!xv.hidden}">${n?'🔊 ':''}${esc(nm(s)||s)}</button>`).join('')}
sug.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b)setCmp(b.dataset.s)});
function build(){const own=[...fig.querySelectorAll('.mi-list img,.mi-pub img')].map((im,i)=>[im.currentSrc||im.src,'My image '+(i+1)]);
  const keep=sel.value;sel.length=1;
  if(own.length){const g=document.createElement('optgroup');g.label='My images (this item)';own.forEach(o=>g.append(new Option(o[1],o[0])));sel.append(g)}
  if(ATL){const g=document.createElement('optgroup');g.label='Atlas images';ATL.forEach(a=>g.append(new Option(a.name,a.src)));sel.append(g)}
  sel.value=[...sel.options].some(o=>o.value===keep)?keep:''}
sel.addEventListener('focus',build);sel.addEventListener('mousedown',build);
sel.addEventListener('change',()=>setCmp(sel.value));
function setCmp(v){if(!v){clearCmp();return}
  xi.src=v;const o=[...sel.options].find(x=>x.value===v);xi.alt=xl.textContent=nm(v)||(o?o.textContent:'Second image');
  xv.hidden=false;sw.hidden=false;fig.classList.add('cmp');pl.hidden=false;sel.value=[...sel.options].some(x=>x.value===v)?v:'';sugDraw();
  xv.scrollIntoView({block:'nearest',behavior:'smooth'});window.dispatchEvent(new Event('resize'));document.dispatchEvent(new CustomEvent('lbcmp',{detail:v}))}
function clearCmp(){xv.hidden=true;sw.hidden=true;fig.classList.remove('cmp','swap');pl.hidden=true;sel.value='';xi.removeAttribute('src');sugDraw();window.dispatchEvent(new Event('resize'));document.dispatchEvent(new CustomEvent('lbcmp',{detail:''}))}
xv.querySelector('.lbxx').onclick=clearCmp;
sw.onclick=()=>{fig.classList.toggle('swap');window.dispatchEvent(new Event('resize'))};
/* title: taken from the caption's title span (atlas) so every opener works unchanged */
function title(){const t=cap.querySelector('.lbcap-t');fig.classList.toggle('hashead',!!t);
  if(t){ttl.innerHTML=t.innerHTML;const s=t.dataset.src||'';if(s!==src0){src0=s;clearCmp()}pl.textContent=nm(src0)||ttl.querySelector('b')?.textContent||''}
  else{ttl.innerHTML='';src0='';clearCmp()}sugDraw();document.dispatchEvent(new Event('lbtitle'))}
new MutationObserver(title).observe(cap,{childList:true});
new MutationObserver(()=>{if(lb.hidden){clearCmp();if(stage.classList.contains('full'))fs.click()}else lb.scrollTop=0}).observe(lb,{attributes:true,attributeFilter:['hidden']});
if(window.ResizeObserver){new ResizeObserver(()=>window.dispatchEvent(new Event('resize'))).observe(stage)}
/* Prev / Next through the images of the page that opened the viewer (ported from the Marrow Course viewer).
   It clicks the neighbouring thumbnail, so every opener (Atlas, diagnosis grid, gallery, chapter figures) keeps its own logic. */
let trig=null;
const KIND=[['button[data-fig]',el=>el.closest('.dx-figs')],['button[data-src]',el=>el.closest('#view')],['button[data-i]',el=>el.parentElement],['.lec figure img',el=>el.closest('#view')]];
document.addEventListener('click',e=>{if(e.target.closest('#lb'))return;for(const[q,root]of KIND){const t=e.target.closest(q);if(t){trig={q,root:root(t)||document,el:t,t:Date.now()};break}}},true);
const sibs=()=>trig&&trig.root?[...trig.root.querySelectorAll(trig.q)].filter(x=>x.getClientRects().length&&!x.closest('#lb')):[];
const nv=document.createElement('div');nv.className='lbnav';nv.innerHTML='<button type="button" class="lbnv lbprev" data-d="-1" aria-label="Previous image">‹</button><button type="button" class="lbnv lbnext" data-d="1" aria-label="Next image">›</button>';stage.appendChild(nv);
const pos=document.createElement('span');pos.className='lbpos';head.insertBefore(pos,xBtn||null);
function navDraw(){const L=sibs(),i=trig?L.indexOf(trig.el):-1,ok=L.length>1&&i>=0;nv.hidden=!ok;pos.hidden=!ok;if(ok)pos.textContent=(i+1)+' / '+L.length}
function go(d){const L=sibs(),i=trig?L.indexOf(trig.el):-1;if(L.length<2||i<0)return;const t=L[(i+d+L.length)%L.length];trig.el=t;t.click();navDraw();if(!lb.hidden)xBtn&&document.activeElement===document.body&&xBtn.focus()}
nv.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(b)go(+b.dataset.d)});
addEventListener('keydown',e=>{if(lb.hidden||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|SELECT|TEXTAREA)$/.test((e.target.tagName||'')))return;
  if(e.key==='ArrowRight'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}});
new MutationObserver(()=>{if(!lb.hidden){if(trig&&Date.now()-trig.t>1500)trig=null;navDraw()}}).observe(lb,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(navDraw).observe(img,{attributes:true,attributeFilter:['src']});
window.LBV={stage,xv,xi,setCmp,clearCmp,pairsOf,src:()=>src0,name:nm,go,canGo:()=>!nv.hidden};
})();

/* Atlas: "Search & filters" button, shown once the filter bar has scrolled out of view */
(function(){
const b=document.createElement('button');b.type='button';b.className='at-back';b.hidden=true;b.textContent='\u2315 Search & filters';document.body.appendChild(b);
const panel=()=>document.querySelector('.at-panel');
const sync=()=>{const p=panel();b.hidden=!(p&&p.offsetParent&&p.getBoundingClientRect().bottom<80)};
b.onclick=()=>{const p=panel();if(p)p.scrollIntoView({behavior:'smooth',block:'start'})};
addEventListener('scroll',sync,{passive:true});addEventListener('resize',sync);addEventListener('hashchange',()=>setTimeout(sync,300));
})();
