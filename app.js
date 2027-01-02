(function(){
'use strict';
const $=s=>document.querySelector(s);
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- display: palette, light/dark, text size ---------- */
const DE=document.documentElement;
if(!DE.dataset.palette)DE.dataset.palette=store.get('palette')||'giemsa';
{const th=store.get('theme');if(th&&th!=='auto')DE.dataset.theme=th}
function dispSync(){const pal=DE.dataset.palette,mode=DE.dataset.theme||'auto',sz=DE.style.fontSize||'';
  document.querySelectorAll('#disp [data-pal]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pal===pal));
  document.querySelectorAll('#disp [data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  document.querySelectorAll('#disp [data-size]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.size===sz));
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=getComputedStyle(DE).getPropertyValue('--bar1').trim()||'#8f0e31'}
$('#disp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pal){DE.dataset.palette=b.dataset.pal;store.set('palette',b.dataset.pal)}
  else if(b.dataset.mode){if(b.dataset.mode==='auto')delete DE.dataset.theme;else DE.dataset.theme=b.dataset.mode;store.set('theme',b.dataset.mode)}
  else if(b.dataset.size!==undefined){DE.style.fontSize=b.dataset.size;store.set('tsize',b.dataset.size)}
  dispSync()});

/* ---------- popovers ---------- */
const POPS={otp:'#otpBtn',disp:'#themeBtn'};
function popShow(id,on){const p=$('#'+id),b=$(POPS[id]);if(on===undefined)on=p.hidden;
  Object.keys(POPS).forEach(k=>{if(k!==id){$('#'+k).hidden=true;$(POPS[k]).setAttribute('aria-expanded','false')}});
  p.hidden=!on;b.setAttribute('aria-expanded',on);if(on){if(id==='disp')dispSync();if(id==='otp')otpMark();const f=p.querySelector('a.cur,button,a');if(f&&matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true})}}
$('#themeBtn').onclick=e=>{e.stopPropagation();popShow('disp')};
$('#otpBtn').onclick=e=>{e.stopPropagation();popShow('otp')};
document.addEventListener('click',e=>{if(!e.target.closest('.pop'))Object.keys(POPS).forEach(k=>{if(!$('#'+k).hidden)popShow(k,false)})});
document.addEventListener('keydown',e=>{if(e.key==='Escape')Object.keys(POPS).forEach(k=>{if(!$('#'+k).hidden){popShow(k,false);$(POPS[k]).focus()}})});

/* ---------- online status ---------- */
function net(){const on=navigator.onLine;const el=$('#net');el.textContent=on?'Online':'Offline: videos unavailable';el.classList.toggle('off',!on)}
addEventListener('online',net);addEventListener('offline',net);net();

/* ---------- contents ---------- */
const PARTS=[
 ['Foundations · Normal blood and marrow (supplementary)',['Haematopoiesis','Erythropoiesis and red cell physiology','Granulocytes: neutrophils, eosinophils, basophils','Monocytes, macrophages and lymphocytes','Megakaryocytes and platelets','Bone marrow structure and examination','Reference values and physiological variation'],{start:44,pre:'F'}],
 ['Part 1 · Red cell disorders',['Introduction to anaemia','Iron and haem disorders','Disorders of DNA synthesis','Haemolytic anaemia: introduction','Haemoglobin disorders','Red cell membrane disorders','Red cell enzyme disorders','Acquired haemolytic anaemias','Anaemia of chronic disorders']],
 ['Part 2 · Spleen and marrow failure',['The spleen and hypersplenism','Pancytopenia and bone marrow failure']],
 ['Part 4 · Myeloid neoplasms',['Clonal haematopoiesis','Myeloproliferative neoplasms','Mastocytosis','Myelodysplastic neoplasms','MDS/MPN overlap','Acute myeloid leukaemia','Mixed-lineage acute leukaemias','Secondary myeloid neoplasms']],
 ['Part 5 · Lymphoid neoplasms',['B-lymphoblastic leukaemia','CLL and splenic lymphomas','Indolent B-cell lymphomas','Aggressive B-cell and Hodgkin lymphoma','Plasma cell neoplasms','T- and NK-cell neoplasms']],
 ['Part 6 · Flow cytometry',['Principles and gating','Immunophenotyping of leukaemias']],
 ['Part 7 · Haemostasis and thrombosis',['Physiology of haemostasis','Laboratory evaluation of haemostasis','Platelet disorders','Coagulation factor disorders','Von Willebrand disease','Thrombophilia','Drugs affecting haemostasis']],
 ['Part 8 · White cell and histiocytic disorders',['Neutrophil, basophil and monocyte disorders','Eosinophil disorders','Lymphocyte disorders, infectious mononucleosis and ALPS','HLH and histiocytic and dendritic cell neoplasms','Lysosomal storage diseases']],
 ['Part 9 · Laboratory haematology',['The automated blood count','Diagnosis of haemoglobinopathies','Red cell investigations','Investigating haematological malignancies']]
];
const HONP='Part 3 · WHO classification explained',HONT='WHO classification explained (5th ed. 2022)',HONI=PARTS.findIndex(x=>/Myeloid neoplasms/.test(x[0])),HONI_FIRST=()=>BOOK[HONI].items[0].n;
const READY=window.BOOK_READY||[];
const TITLES={},LABEL={},ORDER=[];
const BOOK=(()=>{let n=0;return PARTS.map(([p,chs,o])=>({p,items:chs.map((c,i)=>{const k=o?o.start+i:++n;TITLES[k]=c;LABEL[k]=o?o.pre+(i+1):String(k);if(READY.includes(k))ORDER.push(k);return {n:k,c}})}))})();
const adj=(n,d)=>{const i=ORDER.indexOf(n);return i<0?null:ORDER[i+d]||null};
let CUR=null;
const NVI={coaglab:'<path d="M12 3c3.5 4.5 6 7.6 6 11a6 6 0 01-12 0c0-3.4 2.5-6.5 6-11z"/><path d="M9 14.5l2 2 4-4"/>',hblab:'<path d="M4 6h16v12H4z"/><path d="M7 9v6M11 11v4M15 8v7"/><path d="M4 18l4-5 3 2 4-6 5 4"/>',dx:'<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h8M8 12h5M8 16h3"/><circle cx="16.5" cy="15.5" r="2.2"/>',documentary:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>',home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',book:'<path d="M5 4h13v16H6.5A1.5 1.5 0 015 18.5z"/><path d="M5 18.5A1.5 1.5 0 016.5 17H18"/>',atlas:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',practice:'<path d="M8.5 12l2.5 2.5 5-5"/><rect x="3.5" y="3.5" width="17" height="17" rx="3"/>',exam:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',anim:'<path d="M8 5.5v13l11-6.5z"/>',videos:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/>',install:'<path d="M12 4v10M7.5 10l4.5 4.5 4.5-4.5M5 19h14"/>',credits:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>'};
NVI.who='<path d="M4 6h16M4 12h9M4 18h6"/><circle cx="17.5" cy="16" r="3.5"/><path d="M17.5 14.5v1.6l1 .8"/>';NVI.progress='<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>';NVI.feedback='<path d="M4 5h16v11H9l-5 4z"/>';NVI.search='<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>';
NVI.practical='<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/><path d="M7.5 15h9"/><circle cx="10.5" cy="17.5" r=".9"/><circle cx="13.8" cy="16.3" r=".7"/>';NVI.flowedu='<path d="M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/><path d="M8.5 3h7M7.5 15h9"/>';NVI.start='<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>';
const nvi=k=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NVI[k]}</svg>`;
const NAVP={atlas:['Haematology atlas','#atlas'],dx:['Integrated diagnosis','#diagnosis'],practice:['Practice','#practice'],anim:['Animations','#animations'],videos:['Videos','#videos'],documentary:['Documentary','#documentary'],practical:['Practical · Virtual Haematology Lab','#practical'],hblab:['Virtual Hb lab','#hb-lab'],coaglab:['Virtual haemostasis lab','#coag-lab'],haemlab:['Virtual haemolysis lab','#haemolysis-lab'],book:['Original notes','#book'],exam:['Mock exam','#exam'],progress:['My progress','#progress'],feedback:['Feedback','#feedback'],search:['Search','#search'],credits:['Credits and sources','#credits'],who:['WHO classification explained','#who-classification']};
function lastPos(){try{const o=JSON.parse(lsGet('lastpos','null'));return o&&o.h&&o.t?o:null}catch(e){return null}}
function crumbs(list){const old=view.querySelector('.crumbs');if(old)old.remove();if(!list||!list.length)return;
  view.insertAdjacentHTML('afterbegin',`<nav class="crumbs col" aria-label="You are here"><ol>${list.map(([t,h],k)=>`<li>${h&&k<list.length-1?`<a href="${h}">${esc(t)}</a>`:`<span aria-current="page">${esc(t)}</span>`}</li>`).join('')}</ol></nav>`)}
function partOf(n){return BOOK.findIndex(b=>b.items.some(x=>x.n===n))}
function buildToc(cur){const isCh=typeof cur==='number'&&cur>0;
  if(isCh)lsSet('lastpos',JSON.stringify({h:'#ch'+cur,t:`${LABEL[cur]} · ${TITLES[cur]}`}));
  const lp=lastPos(),lpN=lp&&/^#ch(\d+)$/.exec(lp.h),openP=isCh?partOf(cur):lpN?partOf(+lpN[1]):-1;
  const LABS=['practical','marrowcards','hblab','coaglab','haemlab','countlab','flowedu'],isK=k=>cur===k||(k==='practical'&&LABS.includes(cur));
  const nv=(k,h,t)=>`<a class="nv${isK(k)?' cur':''}" href="${h}"${cur===k?' aria-current="page"':''}>${nvi(typeof k==='string'?k:'home')}<span>${t}</span></a>`;
  let html='<div class="nv-main">'+nv(0,'#home','Cover and contents')+nv('start','#start','Start here')+nv('documentary','#documentary','Documentary')+nv('book','#book','Original book')+nv('atlas','#atlas','Atlas')+nv('dx','#diagnosis','Integrated diagnosis')+nv('practical','#practical','Virtual Haematology Lab')+nv('practice','#practice','Practice')+nv('exam','#exam','Mock exam')+nv('progress','#progress','My progress')+'</div>';
  if(lp&&!(isCh&&lp.h==='#ch'+cur))html+=`<a class="nv-last" href="${lp.h}"><small>Continue where you stopped</small><span>${esc(lp.t)}</span></a>`;
  html+='<div class="nv-h"><span>Chapters</span><span class="toc-all"><button class="lnk" data-tall="open">Open all</button> · <button class="lnk" data-tall="close">Close all</button></span></div>';
  BOOK.forEach(({p,items:its},pi)=>{if(pi===HONI)html+=`<details class="tpart${cur==='who'?' has-cur':''}"${cur==='who'?' open':''}><summary><span>${HONP}</span></summary><ol><li><a class="live${cur==='who'?' cur':''}" href="#who-classification"><span class="n">W</span>${HONT}</a></li></ol></details>`;const chs=its;let items='',ready=0,has=false;
    its.forEach(({n,c})=>{if(READY.includes(n))ready++;if(n===cur)has=true;
      items+= READY.includes(n)?`<li><a class="live${n===cur?' cur':''}" href="#ch${n}" title="${esc(LABEL[n]+' · '+c)}"${n===cur?' aria-current="page"':''}><span class="n">${LABEL[n]}</span>${c}${PG.done()[n]?'<i class="pg-tick" title="Completed">✓</i>':''}</a></li>`:`<li><span><span class="n">${LABEL[n]}</span>${c}<span class="soon">soon</span></span></li>`});
    html+=`<details class="tpart${has?' has-cur':''}"${pi===openP?' open':''}><summary><span>${p}</span><span class="tp-c" title="${ready} of ${chs.length} chapters ready">${ready}/${chs.length}</span></summary><ol>${items}</ol></details>`});
  const mo=['who','videos','install','credits','feedback'].includes(cur);
  html+=`<details class="tpart nv-more"${mo?' open':''}><summary><span>More</span></summary><div class="nv-main">${nv('who','#who-classification','WHO classification')+nv('videos','#videos','Videos index')+nv('install','#install','Install the app')+nv('credits','#credits','Credits and sources')+nv('feedback','#feedback','Send feedback')}</div></details>`;
  $('#tocList').innerHTML=html;
  const q=$('#tocQ');if(q&&q.value)gsearch(q.value);
  const tab=cur===0?'home':isCh?'ch':cur==='exam'?'practice':LABS.includes(cur)?'practical':cur;
  document.querySelectorAll('#tabs [data-tab],#subbar [data-tab]').forEach(b=>b.classList.toggle('cur',b.dataset.tab===tab));
  if(isCh){const pi=partOf(cur);crumbs([['Contents','#home'],[BOOK[pi].p,'#part-'+pi],[`${LABEL[cur]} · ${TITLES[cur]}`]])}
  else if(NAVP[cur])crumbs([['Contents','#home'],[NAVP[cur][0]]]);
  const cu=$('#tocList .tpart[open] a.cur');if(cu&&cu.scrollIntoView)try{cu.scrollIntoView({block:'nearest'})}catch(e){}
  navState(isCh?cur:null)}
/* ---------- search across the whole book ---------- */
let SX=null,SXP=null,SXQ='';
function sxLoad(){if(SXP)return SXP;SXP=(async()=>{const X=[];
  await Promise.all(ORDER.map(async n=>{try{const r=await fetch(`chapters/ch${n}.html`);if(!r.ok)return;const d=new DOMParser().parseFromString(await r.text(),'text/html');
    d.querySelectorAll('.lec > section').forEach((s,i)=>{const h=s.querySelector(':scope > h2');if(!h)return;const raw=s.textContent.replace(/\s+/g,' ');
      X.push({g:'sec',o:ORDER.indexOf(n)*100+i,t:h.textContent.trim().replace(/^([F\d]+\.\d+)(?=\S)/,'$1 '),sub:`${LABEL[n]} · ${TITLES[n]}`,h:`#ch${n}/sec-${i+1}`,raw,x:raw.toLowerCase()})})}catch(e){}}));
  {const raw='WHO Classification of Haematolymphoid Tumours 5th edition 2022 International Consensus Classification ICC 2022 myeloid lymphoid histiocytic dendritic neoplasms';X.push({g:'sec',o:ORDER.indexOf(HONI_FIRST())*100-1,t:HONT,sub:HONP,h:'#who-classification',raw,x:raw.toLowerCase()})}
  X.sort((a,b)=>a.o-b.o);
  await Promise.all(Object.keys(BOOKS).map(async slug=>{try{if(!BKC[slug]){const r=await fetch(`book/${slug}.json`);if(!r.ok)return;BKC[slug]=await r.json()}
    BKC[slug].sections.forEach((x,k)=>{const raw=x.html.replace(/<span class="bk-pg".*?<\/span>/g,' ').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ');
      X.push({g:'book',t:x.t,sub:`${BOOKS[slug].t} · original p. ${x.p}`,h:`#book/${slug}/${k}`,raw,x:raw.toLowerCase()})})}catch(e){}}));
  try{if(!VIDS){const r=await fetch('videos.json');if(r.ok)VIDS=await r.json()}
    (VIDS||[]).forEach(c=>c.items.forEach(v=>X.push({g:'vid',t:v.t,sub:`${LABEL[c.c]} · ${TITLES[c.c]}`,h:`#ch${c.c}/vid-${v.k}`})))}catch(e){}
  try{if(!PRACT){const r=await fetch('practice.json');if(r.ok)PRACT=await r.json()}
    (PRACT||[]).forEach((d,di)=>{(d.facts||[]).forEach(f=>X.push({g:'prac',t:f[0],sub:`Flashcard · ${d.title}`,h:`#practice/${di}/flash`,raw:f[1]||'',x:(f[1]||'').toLowerCase()}));
      (d.quiz||[]).forEach(q=>{const raw=(q.o||[]).join(' · ');X.push({g:'prac',t:q.q,sub:`Question · ${d.title}`,h:`#practice/${di}/quiz`,raw,x:raw.toLowerCase()})});
      (d.cases||[]).forEach((c,ci)=>X.push({g:'prac',t:c.title,sub:`Case · ${d.title}`,h:`#practice/${di}/cases/${ci}`,raw:c.tag||'',x:(c.tag||'').toLowerCase()}))})}catch(e){}
  try{const D=await dxLoad();X.push({g:'atlas',t:'CBC first: guess the diagnosis',sub:'Integrated diagnosis · interactive',h:'#cbc-quiz',raw:'See the blood count first, guess, then reveal the film, marrow and tests.',x:'cbc first guess the diagnosis blood count quiz case interactive'});D.items.forEach(d=>X.push({g:'atlas',t:'Integrated diagnosis: '+d.name,sub:d.g,h:'#diagnosis/'+d.id,raw:d.sum,x:(d.name+' '+d.sum+' '+d.pb.join(' ')+' '+d.fpos.join(' ')+' '+d.gen.join(' ')).toLowerCase()}))}catch(e){}
  try{const r=await fetch('atlas.json');if(r.ok)(await r.json()).forEach(a=>{const c=(a.chs||[])[0];if(c)X.push({g:'atlas',t:a.name,sub:`${a.sys||'Atlas'} · chapter ${LABEL[c]}`,h:`#ch${c}`,raw:a.cap||'',x:(a.cap||'').toLowerCase()})})}catch(e){}
  SX=X;return X})();return SXP}
function gsearch(v,pg){v=v.trim().toLowerCase();SXQ=v;const H=pg?$('#pgHits'):$('#tocHits'),L=pg?{}:$('#tocList'),K=pg?4:1;
  if(!H)return;
  if(v.length<2){H.hidden=true;L.hidden=false;if(pg)H.innerHTML='';return}
  L.hidden=true;H.hidden=false;
  const mk=(t)=>{const i=t.toLowerCase().indexOf(v);return i<0?esc(t):esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+v.length))+'</mark>'+esc(t.slice(i+v.length))};
  const row=(h,t,sub,sn)=>`<li><a href="${h}"><b>${mk(t)}</b>${sub?`<small>${esc(sub)}</small>`:''}${sn?`<span class="sx-sn">${sn}</span>`:''}</a></li>`;
  const grp=(name,rows,more)=>rows.length?`<div class="sx-g"><h4>${name}${more>0?` <small>+${more} more</small>`:''}</h4><ol>${rows.join('')}</ol></div>`:'';
  let out='';const ch=ORDER.filter(n=>(LABEL[n]+' '+TITLES[n]).toLowerCase().includes(v));
  out+=grp('Chapters',ch.slice(0,8*K).map(n=>row('#ch'+n,`${LABEL[n]} · ${TITLES[n]}`,BOOK[partOf(n)].p)),ch.length-8*K);
  if(!SX){H.innerHTML=out+'<p class="note sx-load">Searching inside the chapters, the original book, videos and atlas…</p>';sxLoad().then(()=>{if(SXQ===v)gsearch(v,pg)});return}
  const take=(g,name,max)=>{const a=[],b=[];for(const e of SX){if(e.g!==g)continue;if(e.t.toLowerCase().includes(v))a.push(e);else if(e.x&&e.x.includes(v))b.push(e)}
    const all=a.concat(b);return grp(name,all.slice(0,max*K).map(e=>{let sn='';if(e.x&&!e.t.toLowerCase().includes(v)){const i=e.x.indexOf(v);sn='…'+esc(e.raw.slice(Math.max(0,i-36),i))+'<mark>'+esc(e.raw.slice(i,i+v.length))+'</mark>'+esc(e.raw.slice(i+v.length,i+v.length+50))+'…'}return row(e.h,e.t,e.sub,sn)}),all.length-max*K)};
  out+=take('sec','Sections in the chapters',8)+take('book','Original book',6)+take('vid','Videos',5)+take('atlas','Atlas images',5)+take('prac','Practice cards, questions and cases',6);
  H.innerHTML=out||'<p class="note">Nothing found. Try a shorter word.</p>'}
/* ---------- second bar (desktop) ---------- */
function setHdr(){const b=document.querySelector('.bar'),sb=$('#subbar');if(!b)return;const bh=b.getBoundingClientRect().height,sv=sb&&getComputedStyle(sb).display!=='none'?sb.getBoundingClientRect().height:0;
  const r=document.documentElement.style;r.setProperty('--barh',bh+'px');r.setProperty('--hdr',(bh+sv)+'px');const bb=document.querySelector('.bk-bar');if(bb)bb.style.top=(bh+sv-1)+'px'}
addEventListener('resize',setHdr);addEventListener('load',setHdr);setHdr();setTimeout(setHdr,400);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(setHdr);
function chPanelOpen(on){const P=$('#chPanel'),B=$('#subCh');if(on&&!P.dataset.built){P.innerHTML=`<div class="chp-grid">${BOOK.map(({p,items:its},pi)=>(pi===HONI?`<section><h3>${HONP}</h3><ol><li><a href="#who-classification"${CUR==='who'?' aria-current="page"':''}><span class="n">W</span>${HONT}</a></li></ol></section>`:'')+`<section><h3>${p}</h3><ol>${its.map(({n,c})=>READY.includes(n)?`<li><a href="#ch${n}"${n===CUR?' aria-current="page"':''}><span class="n">${LABEL[n]}</span>${c}</a></li>`:`<li class="off"><span class="n">${LABEL[n]}</span>${c}</li>`).join('')}</ol></section>`).join('')}</div>`;P.dataset.built=1}
  P.hidden=!on;B.setAttribute('aria-expanded',String(on));B.classList.toggle('on',on);if(on){P.style.top=(document.querySelector('#subbar').getBoundingClientRect().bottom)+'px';P.querySelectorAll('a[aria-current]').forEach(a=>a.removeAttribute('aria-current'));const c=P.querySelector(`a[href="#ch${CUR}"]`);if(c)c.setAttribute('aria-current','page')}}
$('#subCh').onclick=e=>{e.stopPropagation();chPanelOpen($('#chPanel').hidden)};
$('#subSearch').onclick=()=>{chPanelOpen(false);const q=$('#tocQ');q.focus();q.select();try{q.scrollIntoView({block:'nearest'})}catch(e){}};
document.addEventListener('click',e=>{const P=$('#chPanel');if(P.hidden)return;if(e.target.closest('#chPanel a')||!e.target.closest('#chPanel,#subCh'))chPanelOpen(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#chPanel').hidden){chPanelOpen(false);$('#subCh').focus()}});
function tocFilter(v){v=v.trim().toLowerCase();let any=false;
  document.querySelectorAll('#tocList .tpart').forEach(d=>{let m=0;
    d.querySelectorAll('li').forEach(li=>{const ok=!v||li.textContent.toLowerCase().includes(v)||d.querySelector('summary').textContent.toLowerCase().includes(v);li.hidden=!ok;if(ok)m++});
    d.hidden=!m;if(v&&m)d.open=true;if(m)any=true});
  $('#tocList .nomatch').hidden=any}
$('#tocQ').addEventListener('input',e=>gsearch(e.target.value));$('#tocQ').addEventListener('focus',()=>{sxLoad()},{once:true});$('#tocHits').addEventListener('click',e=>{if(e.target.closest('a')){$('#tocQ').value='';gsearch('')}});
$('#tocList').addEventListener('click',e=>{const b=e.target.closest('[data-tall]');if(b)document.querySelectorAll('#tocList .tpart:not(.nv-more)').forEach(d=>d.open=b.dataset.tall==='open')});

/* ---------- page navigation: prev/next, on this page, progress ---------- */
function navState(n){CUR=n;document.body.classList.toggle('in-ch',!!n);const pv=n?adj(n,-1):null,nx=n?adj(n,1):null;
  const P=$('#prevBtn'),N=$('#nextBtn');
  P.hidden=N.hidden=$('#otpBtn').hidden=!n;P.disabled=!pv;N.disabled=!nx;
  P.title=pv?`Previous: ${LABEL[pv]}. ${TITLES[pv]} (←)`:'';N.title=nx?`Next: ${LABEL[nx]}. ${TITLES[nx]} (→)`:'';
  P.onclick=()=>{if(pv)location.hash='#ch'+pv};N.onclick=()=>{if(nx)location.hash='#ch'+nx};
  $('#crumb').textContent=n?`${LABEL[n]} · ${TITLES[n]}`:'';
  if(!n)$('#otp').hidden=true;onScroll()}
$('#topBtn').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
let OTP=[];
function onScroll(){const h=document.documentElement.scrollHeight-innerHeight;$('#progBar').style.width=(h>0?Math.min(100,scrollY/h*100):0)+'%'}
function otpMark(){let cur=null;for(const o of OTP){const el=document.getElementById(o);if(el&&el.getBoundingClientRect().top<innerHeight*.35)cur=o}
  document.querySelectorAll('#otpList a').forEach(a=>a.classList.toggle('cur',a.dataset.id===cur))}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
function reveal(el){if(!el)return;stShow(el);const s=el.closest('.fold.shut,.panel.shut');if(s)setFold(s,true);if(el.classList&&(el.classList.contains('shut')))setFold(el,true)}
function setFold(s,open){s.classList.toggle('shut',!open);const b=s.querySelector(':scope > h2 .sec-tg, :scope > .pn-tg');if(b){b.setAttribute('aria-expanded',open);if(b.classList.contains('pn-tg'))b.setAttribute('aria-label',(open?'Hide ':'Show ')+(s.querySelector('h2')||{}).textContent)}onScroll()}
function foldAll(open){view.querySelectorAll('.lec > .fold').forEach(s=>setFold(s,open));store.set('secmode',open?'open':'closed')}
function enhanceChapter(){
  const secs=[...view.querySelectorAll('.lec > section')];const mode=store.get('secmode')||'first';
  secs.forEach((s,i)=>{const h=s.querySelector(':scope > h2');if(!h)return;if(!s.id)s.id='sec-'+(i+1);
    const body=document.createElement('div');body.className='sec-body';body.id=s.id+'-body';
    while(h.nextSibling)body.appendChild(h.nextSibling);
    const sub=[...body.querySelectorAll('h3')].map(x=>x.textContent.trim()).slice(0,4);
    const peek=document.createElement('p');peek.className='sec-peek';
    const nt=body.querySelectorAll('.tbl').length,nf=body.querySelectorAll('figure').length,nv=body.querySelectorAll('.video').length;
    peek.textContent=[sub.length?sub.join(' · '):'',[nt&&`${nt} table${nt>1?'s':''}`,nf&&`${nf} figure${nf>1?'s':''}`,nv&&'video'].filter(Boolean).join(', ')].filter(Boolean).join('  —  ')||'Tap to open';
    s.appendChild(peek);s.appendChild(body);
    const b=document.createElement('button');b.type='button';b.className='sec-tg';b.setAttribute('aria-controls',body.id);
    b.innerHTML=h.innerHTML+'<span class="chev" aria-hidden="true"></span>';h.innerHTML='';h.appendChild(b);
    s.classList.add('fold');setFold(s,mode==='open'||(mode==='first'&&i===0));
    b.onclick=()=>setFold(s,s.classList.contains('shut'))});
  const lec=view.querySelector('.lec');
  if(lec&&secs.length>1){const t=document.createElement('div');t.className='lec-tools';
    t.innerHTML=`<span class="eyebrow">Lecture · ${secs.length} sections</span><span><button type="button" class="btn sm" data-all="open">Expand all</button><button type="button" class="btn sm" data-all="close">Collapse all</button></span>`;lec.prepend(t)}
  view.querySelectorAll('section.panel').forEach(p=>{const hd=p.querySelector(':scope > header');if(!hd)return;
    const body=document.createElement('div');body.className='pn-body';while(hd.nextSibling)body.appendChild(hd.nextSibling);p.appendChild(body);
    const b=document.createElement('button');b.type='button';b.className='pn-tg';p.insertBefore(b,hd.nextSibling);b.onclick=()=>setFold(p,p.classList.contains('shut'));setFold(p,true)});
  // on this page
  OTP=[];let h='';const L=secs.filter(s=>s.classList.contains('fold'));
  if(L.length){h+='<li class="og">Lecture</li>';L.forEach(s=>{OTP.push(s.id);const sn=s.querySelector('.sn');const tx=[...s.querySelector('.sec-tg').childNodes].filter(x=>!(x.classList&&(x.classList.contains('sn')||x.classList.contains('chev')))).map(x=>x.textContent).join('').trim();
    h+=`<li><a href="#${s.id}" data-id="${s.id}"><span class="n">${sn?sn.textContent:''}</span>${esc(tx)}</a></li>`})}
  const PN=[...view.querySelectorAll('section.panel[id]')];
  if(PN.length){h+='<li class="og">Interactive and practice</li>';PN.forEach(p=>{OTP.push(p.id);const e=p.querySelector('header .eyebrow'),t2=p.querySelector('header h2');
    h+=`<li><a href="#${p.id}" data-id="${p.id}"><span class="n">${e?'•':''}</span>${esc(t2?t2.textContent:p.id)}</a></li>`})}
  $('#otpList').innerHTML=h;
  if(lec&&typeof CUR==='number'&&!WIDE_OFF.includes(CUR))wideLec(lec,secs.filter(s=>s.classList.contains('fold')))}
/* wide-screen chapter layout (pilot): section index on the left, figures/videos in the right margin, tables wider.
   CSS only switches it on for wide screens (styles.css .lec.wl); phones keep one column. */
const WIDE_OFF=[];// chapters to keep in the single-column layout
function wideLec(lec,secs){if(!secs.length)return;lec.classList.add('wl');
  const nm=s=>[...s.querySelector('.sec-tg').childNodes].filter(x=>!(x.classList&&(x.classList.contains('sn')||x.classList.contains('chev')))).map(x=>x.textContent).join('').trim();
  const terms=s=>{const seen=new Set(),out=[];s.querySelectorAll('.sec-body b').forEach((b,i)=>{if(b.closest('table,figure,.video'))return;const t=b.textContent.trim().replace(/[:.,;]+$/,'');const k=t.toLowerCase();if(t.length<2||t.length>38||seen.has(k)||/^(it|they|this|these|that|the|a|an)\b/i.test(t))return;seen.add(k);if(!b.id)b.id=s.id+'-k'+i;out.push([b.id,t])});return out.slice(0,10)};
  const jump=[...view.querySelectorAll('.chead .jump a')].filter(a=>a.getAttribute('href')!=='#lecture');
  const nav=document.createElement('nav');nav.className='lec-idx';nav.setAttribute('aria-label','Sections of this chapter');
  nav.innerHTML=`<div class="li-h">In this chapter</div><ol>${secs.map(s=>{const sn=s.querySelector('.sn'),k=terms(s);
    return `<li data-id="${s.id}"><a href="#${s.id}" data-go="${s.id}"><span class="n">${sn?sn.textContent:''}</span><span>${esc(nm(s))}</span></a>${k.length?`<div class="li-k" aria-label="Key terms">${k.map(([id,t])=>`<a href="#${id}" data-go="${id}">${esc(t)}</a>`).join('')}</div>`:''}</li>`}).join('')}</ol>`+
    (jump.length?`<div class="li-h">Practise</div><div class="li-j">${jump.map(a=>`<a href="${a.getAttribute('href')}">${esc(a.textContent)}</a>`).join('')}</div>`:'');
  lec.prepend(nav);nav.style.gridRow=`1 / span ${lec.children.length}`;
  // wide screens: each section's figures and videos sit together in a side rail beside its text; restored in place on narrow screens
  const rails=secs.map(s=>{const b=s.querySelector('.sec-body'),m=[...b.querySelectorAll(':scope > figure, :scope > .video')];if(!m.length)return null;
    s.classList.add('has-rail');const r=document.createElement('div');r.className='sec-rail';return {b,r,m:m.map(el=>({el,ph:document.createComment('rail')}))}}).filter(Boolean);
  const mq=matchMedia('(min-width:1300px)');const place=()=>{if(!lec.isConnected){mq.removeEventListener('change',place);return}
    rails.forEach(({b,r,m})=>{if(mq.matches){m.forEach(({el,ph})=>{if(el.parentNode!==r){el.before(ph);r.appendChild(el)}});if(!r.isConnected)b.prepend(r)}
      else{m.forEach(({el,ph})=>{if(ph.parentNode){ph.replaceWith(el)}});r.remove()}})};
  mq.addEventListener('change',place);place();
  nav.addEventListener('click',e=>{const a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();const el=document.getElementById(a.dataset.go);if(!el)return;reveal(el);
    el.scrollIntoView({behavior:'smooth',block:el.tagName==='SECTION'?'start':'center'});if(el.tagName==='B'){el.classList.remove('li-flash');void el.offsetWidth;el.classList.add('li-flash')}});
  let raf=0;const spy=()=>{raf=0;if(!nav.isConnected){removeEventListener('scroll',on);return}let cur=secs[0].id;for(const s of secs)if(s.getBoundingClientRect().top<innerHeight*.4)cur=s.id;
    nav.querySelectorAll('li[data-id]').forEach(li=>li.classList.toggle('cur',li.dataset.id===cur))};
  const on=()=>{if(!raf)raf=requestAnimationFrame(spy)};addEventListener('scroll',on,{passive:true});spy()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-all]');if(!b)return;foldAll(b.dataset.all==='open')});
$('#otpList').addEventListener('click',e=>{if(e.target.closest('a'))popShow('otp',false)});
document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;const tg=e.target;if(tg.closest&&tg.closest('input,select,textarea,[contenteditable],.lb'))return;
  if(!$('#lb').hidden)return;
  if(e.key==='ArrowLeft'&&CUR&&!$('#prevBtn').disabled){$('#prevBtn').click()}
  else if(e.key==='ArrowRight'&&CUR&&!$('#nextBtn').disabled){$('#nextBtn').click()}
  else if(e.key==='/'&&innerWidth>900){e.preventDefault();$('#tocQ').focus()}});
const toc=$('#toc');
const tocOpen=(on,focus)=>{toc.classList.toggle('open',on);$('#menuBtn').setAttribute('aria-expanded',String(on));$('#tabCh').classList.toggle('on',on);if(!on)$('#tabSearch').classList.remove('on');if(on&&focus)setTimeout(()=>$('#tocQ').focus(),220)};
$('#menuBtn').onclick=()=>tocOpen(true,innerWidth<=900);$('#tabCh').onclick=()=>tocOpen(!toc.classList.contains('open'));$('#tabSearch').onclick=()=>{tocOpen(true,true);$('#tabCh').classList.remove('on');$('#tabSearch').classList.add('on')};$('#tabs').addEventListener('click',e=>{if(e.target.closest('a'))tocOpen(false)});addEventListener('keydown',e=>{if(e.key==='Escape'&&toc.classList.contains('open'))tocOpen(false)});
$('#tocClose').onclick=()=>tocOpen(false);
toc.addEventListener('click',e=>{if(e.target.closest('a'))tocOpen(false)});

/* ---------- router ---------- */
const view=$('#view');
const HI={marrow:'<path d="M7 4a2.5 2.5 0 00-2 4l3 3v2l-3 3a2.5 2.5 0 102 4 2.5 2.5 0 004-2l3-3h2l3 3a2.5 2.5 0 102-4"/><circle cx="12" cy="12" r="1.6"/>',dna:'<path d="M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/><path d="M8.5 6.5h7M8.5 17.5h7M10 12h4"/>',lab:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/><path d="M7.5 15h9"/><circle cx="10.5" cy="17.5" r=".9"/><circle cx="13.8" cy="16.3" r=".7"/>',clot:'<path d="M12 3c3.5 4.5 6 7.6 6 11a6 6 0 01-12 0c0-3.4 2.5-6.5 6-11z"/><path d="M9 14.5l2 2 4-4"/>',book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>',notes:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',video:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',cube:'<path d="M12 2.8 20 7v10l-8 4.2L4 17V7z"/><path d="M4 7l8 4.2L20 7M12 11.2v10"/>',film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',who:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',atlas:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',dx:'<path d="M3 12h4l2-6 4 12 2-6h6"/>',cbc:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/><path d="M7.5 14h9"/>',hb:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h3M13 11h3M8 15h8"/>',flow:'<path d="M3 20V4M3 20h18"/><circle cx="8" cy="14" r="1.4"/><circle cx="11" cy="9" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="18" cy="6" r="1.4"/>',cards:'<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 6V4h14v14h-2"/>',exam:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',prog:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',start:'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',play:'<path d="m8 5 11 7-11 7z"/>',down:'<path d="M12 4v12M6 10l6 6 6-6M5 20h14"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'};
const hIco=(k,s=22)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HI[k]}</svg>`;
const hTile=([h,ic,t,d,nw,tone])=>`<a class="hm-tile t-${tone||'haem'}" href="${h}"><span class="hm-ic">${hIco(ic)}</span><span class="hm-tx"><b>${t}${nw?'<i class="hm-new">New</i>':''}</b><span>${d}</span></span><span class="hm-go" aria-hidden="true">›</span></a>`;
/* one-minute video on Home: same two cuts and same saved language choice as the opening intro */
function homeVideoLang(){
  const fig=document.querySelector('.hm-promo');if(!fig)return;
  const v=fig.querySelector('video'),bs=[...fig.querySelectorAll('[data-vlang]')];
  const set=l=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vlang===l)));
    const src='media/promo-'+l+'.mp4';if(v.getAttribute('src')===src)return false;v.pause();v.src=src;return true};
  let lang='en';try{lang=localStorage.getItem('introLang3')==='ar'?'ar':'en'}catch(e){}
  set(lang);
  bs.forEach(b=>b.onclick=()=>{const l=b.dataset.vlang,started=v.currentTime>0||!v.paused;try{localStorage.setItem('introLang3',l)}catch(e){}
    if(set(l)&&started){const p=v.play();if(p&&p.catch)p.catch(()=>{})}});
}
function home(){
  let parts='',pn=0;
  BOOK.forEach(({p,items:its},pi)=>{if(pi===HONI)parts+=`<section class="hpart hm-part" id="part-hon"><header><span class="hm-pn">P3</span><h3>${HONP.replace(/^Part 3 · /,'')}</h3><small>1 page</small></header><ol><li><a href="#who-classification"><span class="n">W</span>${HONT}</a></li></ol></section>`;
    const items=its.map(({n,c})=>READY.includes(n)?`<li><a href="#ch${n}"><span class="n">${LABEL[n]}</span>${c}</a></li>`:`<li class="off"><span class="n">${LABEL[n]}</span>${c}</li>`).join('');
    const m=/^(Foundations|Part \d+)\s*·\s*(.*)$/.exec(p),badge=m?(m[1]==='Foundations'?'F':'P'+m[1].split(' ')[1]):'·',ttl=m?m[2]:p;
    parts+=`<section class="hpart hm-part" id="part-${BOOK.findIndex(b=>b.p===p)}"><header><span class="hm-pn">${badge}</span><h3>${ttl}</h3><small>${its.length} chapter${its.length===1?'':'s'}</small></header><ol>${items}</ol></section>`});
  const lp=lastPos();
  const G=[
   ['Learn','Read, watch and listen',[
    ['#documentary','film','Documentary','Four narrated films: the journey of a blood cell, 120 days in the life of a red cell, sickle cell disease step by step (Egyptian Arabic), and iron absorption and hepcidin (English or Arabic).',1,'plasma'],
    ['#chapters','book','Chapters',`${READY.length} interactive chapters in 10 parts, with diagrams, galleries and quizzes.`,0,'haem'],
    ['#book','notes',"Original notes","Ass. Prof. Abeer Mohammed's six books in a clean reader.",0,'stain'],
    ['#videos','video','Lecture videos',"Ass. Prof. Abeer Mohammed's lectures and playlists, by chapter.",0,'haem'],
    ['#animations','cube','Animations','18 3D scenes and 42 animated diagrams.',0,'stain'],
    ['#who-classification','who','WHO classification','The 5th edition (2022) explained, before the myeloid and lymphoid parts.',0,'intr']]],
   ['See and diagnose','Images, cases and virtual labs',[
    ['#atlas','atlas','Haematology atlas','Every blood film, marrow and lab image, narrated, with an Identify quiz.',0,'haem'],
    ['#practical','lab','Virtual Haematology Lab','Every practical lab in one place: CBC first, integrated diagnosis, bone marrow examination, flow cytometry (FlowEdu and the Virtual cytometer), cytogenetics and molecular genetics, the Hb lab, the haemolysis lab and the haemostasis lab.',1,'ok']]],
   ['Practise and track','Test yourself and follow your progress',[
    ['#practice','cards','Practice','176 revision cards, 76 questions, 19 stepwise cases and algorithms.',0,'haem'],
    ['#exam','exam','Mock exam','Random timed exams from 479 questions, scored by part.',0,'stain'],
    ['#start','start','Start here','A two-minute tour and study tracks for every level.',0,'plasma'],
    ['#progress','prog','My progress',PG.line(),0,'ok']]]];
  view.innerHTML=`<div class="hm wide">
   <section class="hm-hero">
    <div class="hm-hero-tx">
     <div class="eyebrow">Interactive · free · works offline</div>
     <h1>Haematology <span>Diagnosis</span></h1>
     <div class="hm-by"><div><b>Ass. Prof. Abeer Mohammed, MD PhD</b><small>Assistant Professor of Clinical Pathology, Faculty of Medicine for Girls, Al-Azhar University</small></div><div><b>Ass. Prof. Islam Fathy Elnakeeb</b><small>Assistant Professor of Clinical Pathology, Faculty of Medicine, Aswan University</small></div></div>
     <p class="lede">For medical students, haematology residents, and Master's and MD candidates: Ass. Prof. Abeer Mohammed's lecture notes rebuilt with her videos, 3D animations, clickable diagrams, blood film galleries, calculators, cases and quizzes.</p>
     <p class="ded">Offered free by the authors for public benefit.</p>
     <div class="hm-acts">${lp?`<a class="btn primary" href="${lp.h}">${hIco('play',16)} Continue: ${esc(lp.t)}</a>`:''}<a class="btn${lp?'':' primary'}" href="#start">${hIco('start',16)} Start here</a><a class="btn" href="#chapters">${hIco('book',16)} Contents</a><a class="btn inst-go" href="#install">${hIco('down',16)} Install app · تثبيت</a></div>
    </div>
    <figure class="promo hm-promo"><div class="vloc"><video controls preload="none" playsinline poster="media/promo.jpg" src="media/promo-en.mp4">Your browser does not play this video.</video></div><div class="hm-vlang" role="group" aria-label="Video voice language / لغة صوت الفيديو"><button type="button" data-vlang="en" aria-pressed="true">English</button><button type="button" data-vlang="ar" aria-pressed="false" lang="ar">عربي</button></div><figcaption class="note">One-minute introduction · <span dir="rtl" lang="ar">فيديو تعريفي في دقيقة</span></figcaption></figure>
   </section>
   <div class="hm-stats"><div><b>${READY.length}</b><span>chapters</span></div><div><b id="hmAt">248</b><span>atlas images</span></div><div><b>60</b><span>3D scenes and animations</span></div><div><b>479</b><span>exam questions</span></div><div><b>16</b><span>virtual lab cases</span></div></div>
   <div class="hm-track">${startCta()}</div>
   ${G.map(([t,s,L])=>`<section class="hm-grp"><div class="hm-gh"><h2>${t}</h2><span>${s}</span></div><div class="hm-grid">${L.map(hTile).join('')}</div></section>`).join('')}
   <section class="hm-grp" id="chapters"><div class="hm-gh"><h2>Contents</h2><span>All parts and chapters</span></div><div class="hparts hm-parts">${parts}</div></section>
   <p class="hm-foot"><a href="#credits">Credits and sources</a><a href="#feedback">Send feedback</a><a href="#search">Search the book</a></p>
  </div>`;
  if(ATLAS)$('#hmAt').textContent=ATLAS.length;
  homeVideoLang();
  view.querySelectorAll('a[href="#chapters"]').forEach(a=>a.onclick=e=>{e.preventDefault();$('#chapters').scrollIntoView({behavior:'smooth'})});
  document.title="Interactive Haematology Diagnosis";buildToc(0);scrollTo(0,0)}

let INST=null;
/* ---------- Install the app (#install): one button where the browser allows it, short steps everywhere else ---------- */
const APK='download/interactive-haematology.apk';
const inApp=()=>!!window.HaemApp||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(inApp())document.documentElement.classList.add('is-app');
function deviceKind(){const u=navigator.userAgent;if(/iPad|iPhone|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1))return'ios';if(/Android/.test(u))return'android';if(/Windows/.test(u))return'windows';if(/Macintosh/.test(u))return'mac';return''}
function installPage(){
  const me=deviceKind();
  const now=INST?`<button class="btn primary" data-inst>${hIco('down',16)} Install now · ثبّت الآن</button>`:'';
  const C=[
   ['windows','Windows',`<ol><li>Open this book in <b>Microsoft Edge</b> or <b>Google Chrome</b>.</li><li>Press <b>Install now</b> here, or the install icon at the right end of the address bar.</li><li>It appears in the Start menu with its own icon.</li></ol>`,'افتح الكتاب في Edge أو Chrome، ثم اضغط «ثبّت الآن» أو أيقونة التثبيت في شريط العنوان.',now],
   ['mac','Mac',`<ol><li><b>Chrome or Edge:</b> press <b>Install now</b> here, or the install icon in the address bar.</li><li><b>Safari</b> (macOS Sonoma or later): menu <b>File</b>, then <b>Add to Dock</b>.</li></ol>`,'في Safari: من قائمة File اختر Add to Dock. في Chrome اضغط أيقونة التثبيت.',now],
   ['android','Android phone or tablet',`<p><a class="btn" href="${APK}" download>${hIco('down',16)} Download APK · تنزيل</a></p><ol><li>Open the downloaded file.</li><li>If Android asks, allow your browser to <b>install unknown apps</b>, then press <b>Install</b>.</li><li>Open it once while online and wait a few minutes, so it can save the book for offline use.</li></ol><p class="note">Without the APK: in Chrome press the menu ⋮, then <b>Install app</b> or <b>Add to Home screen</b>. The APK cannot print.</p>`,'نزّل الملف وافتحه، واسمح بالتثبيت من هذا المصدر. افتحه أول مرة وأنت متصل بالإنترنت.',now],
   ['ios','iPhone and iPad',`<ol><li>Open this book in <b>Safari</b>.</li><li>Press the <b>Share</b> button (a square with an arrow pointing up).</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol><p class="note">APK files do not work on iPhone or iPad.</p>`,'في Safari اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية». ملف APK لا يعمل على الآيفون.','']];
  C.sort((a,b)=>(b[0]===me)-(a[0]===me));
  view.innerHTML=`<div class="wide inst-page"><header class="inst-h"><img src="img/icon-192.png" alt="" width="72" height="72"><div><h1>Install the app</h1><p lang="ar" dir="rtl">ثبّت البرنامج على جهازك</p></div></header>
   ${inApp()?'<p class="inst-ok">✓ You are using the installed app. · أنت تستخدم التطبيق المثبّت.</p>':''}
   <p>Free, with its own icon, and it works without internet after the book has been saved. Videos from YouTube always need internet.</p>
   <div class="inst-grid">${C.map(([k,t,h,ar,btn])=>`<section class="inst-card${k===me?' me':''}"><h2>${t}${k===me?' <span>your device</span>':''}</h2>${k===me&&btn?`<p>${btn}</p>`:''}${h}<p class="inst-ar" lang="ar" dir="rtl">${ar}</p></section>`).join('')}</div></div>`+footer();
  view.querySelectorAll('[data-inst]').forEach(b=>b.onclick=async()=>{if(!INST)return;INST.prompt();try{await INST.userChoice}catch(e){}INST=null;instSync()});
  document.title='Install the app · Interactive Haematology Diagnosis';buildToc('install');scrollTo(0,0)}
function instSync(){if(location.hash==='#install')installPage()}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();INST=e;instSync()});
addEventListener('appinstalled',()=>{INST=null;instSync()});
const PRE={1:[45,50],2:[45],3:[45],4:[45],5:[45],6:[45],7:[45],11:[44,49],12:[44],13:[44,49],15:[49],17:[44,46],20:[47],21:[47],24:[47],28:[48],30:[48],35:[46],36:[46],37:[47],40:[50],43:[49]};
/* Study tabs (pilot): split a chapter page into Read / See / Practise / Revise / Whole page.
   Only reorganises what is already on the page: no new scientific text. Revise is built from the
   chapter's own section titles, sub-headings, bold terms and table captions. Tab choice is kept on the device. */
const STUDY_CH=[5,17,28];
const ST_TABS=[['read','Read','The lecture, section by section'],['see','See','3D models, interactive diagrams, figures, videos and the gallery'],['practise','Practise','Calculators, Yes/No charts, the case and the quiz'],['revise','Revise','Section headings, key terms and tables of this chapter on one page'],['all','Whole page','Everything on one long page, as before']];
const ST_PRACT=['case','quiz','warfarin','flow','amlresp'];
function stSet(t,scroll){const v=view;if(!v.classList.contains('st-on'))return;v.dataset.tab=t;store.set('stab',t);
  v.querySelectorAll('.st-bar button[data-t]').forEach(b=>{const on=b.dataset.t===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  if(scroll){const bar=v.querySelector('.st-bar');if(bar&&bar.getBoundingClientRect().top<0)bar.scrollIntoView({block:'start'})}onScroll()}
function stShow(el){if(!view.classList.contains('st-on')||!el||!el.closest)return;const k=el.closest('#view > [data-st]');if(k&&view.dataset.tab!=='all'&&k.dataset.st!==view.dataset.tab)stSet(k.dataset.st)}
function studyTabs(n){const v=view;if(!STUDY_CH.includes(n))return;const lec=v.querySelector('.lec'),hd=v.querySelector('.chead');if(!lec||!hd)return;
  const kids=[...v.children];let ns=0,np=0;
  kids.forEach(c=>{if(c===lec){c.dataset.st='read';return}
    if(c.matches('section.panel')){const ws=[...c.querySelectorAll('[data-widget]')].map(w=>w.dataset.widget);
      const pr=ws.some(w=>ST_PRACT.includes(w))||/^(case|quiz|calc)$/.test(c.id);c.dataset.st=pr?'practise':'see';pr?np++:ns++;return}
    if(c.matches('div.col')&&c.compareDocumentPosition(lec)&Node.DOCUMENT_POSITION_FOLLOWING&&c!==hd){c.dataset.st='practise';np++}});
  const secs=[...lec.querySelectorAll(':scope > section.fold')];
  const nm=s=>[...s.querySelector('.sec-tg').childNodes].filter(x=>!(x.classList&&(x.classList.contains('sn')||x.classList.contains('chev')))).map(x=>x.textContent).join('').trim();
  /* See: index of the lecture's own figures and videos */
  const figs=[...lec.querySelectorAll('figure')].filter(f=>f.querySelector('img'));const vids=[...lec.querySelectorAll('.video')];
  const secOf=el=>{const s=el.closest('section.fold');return s?((s.querySelector('.sn')||{}).textContent||'')+' '+nm(s):''};
  let fi='';figs.forEach((f,i)=>{if(!f.id)f.id='st-fig-'+(i+1);const im=f.querySelector('img'),cap=f.querySelector('figcaption');
    fi+=`<a class="st-fig" href="#${f.id}" data-go="${f.id}"><span class="st-th"><img src="${esc(im.getAttribute('src'))}" alt="" loading="lazy"></span><span class="st-ft"><b>${esc((cap?cap.textContent:im.alt||'Figure').trim().slice(0,140))}</b><small>${esc(secOf(f))}</small></span></a>`});
  vids.forEach((x,i)=>{if(!x.id)x.id='st-vid-'+(i+1);const t=x.dataset.title||x.getAttribute('aria-label')||(x.querySelector('.vt,.cap,b')||{}).textContent||'Video lecture';
    fi+=`<a class="st-fig vid" href="#${x.id}" data-go="${x.id}"><span class="st-th">▶</span><span class="st-ft"><b>${esc(String(t).trim().slice(0,120))}</b><small>${esc(secOf(x))}</small></span></a>`});
  /* Revise: built only from the chapter's own headings, bold terms and table captions */
  let rv='';secs.forEach(s=>{const sub=[...s.querySelectorAll('.sec-body h3')].map(h=>h.textContent.trim());const seen=new Set(),terms=[];
    s.querySelectorAll('.sec-body b').forEach((b,i)=>{if(b.closest('table,figure,.video,.st-skip'))return;const t=b.textContent.trim().replace(/[:.,;]+$/,'');const k=t.toLowerCase();
      if(t.length<2||t.length>40||seen.has(k)||/^(it|they|this|these|that|the|a|an|note|tip)\b/i.test(t)||/^[a-z]{1,6}$/.test(t)||/^[A-Z][a-z]+ly$/.test(t))return;seen.add(k);if(!b.id)b.id=s.id+'-st'+i;terms.push([b.id,t])});
    const tbls=[...s.querySelectorAll('.sec-body .tbl, .sec-body table')].filter(t=>!t.closest('.tbl')||t.classList.contains('tbl')).map((t,i)=>{if(!t.id)t.id=s.id+'-tb'+i;const c=t.querySelector('caption');const th=[...t.querySelectorAll('tr:first-child th, thead th')].slice(0,3).map(x=>x.textContent.trim()).filter(Boolean);const tx=c?c.textContent.trim():th.length?'Table: '+th.join(' / '):'';return [t.id,(tx||'Table '+(i+1)).slice(0,90)]});
    rv+=`<div class="st-rs"><h3><a href="#${s.id}" data-go="${s.id}"><span class="sn">${esc((s.querySelector('.sn')||{}).textContent||'')}</span>${esc(nm(s))}</a></h3>`+
      (sub.length?`<p class="st-sub">${sub.map(esc).join(' · ')}</p>`:'')+
      (terms.length?`<p class="st-terms">${terms.slice(0,14).map(([id,t])=>`<a href="#${id}" data-go="${id}">${esc(t)}</a>`).join('')}</p>`:'')+
      (tbls.length?`<p class="st-tbls">${tbls.map(([id,t])=>`<a href="#${id}" data-go="${id}">▦ ${esc(t)}</a>`).join('')}</p>`:'')+`</div>`});
  const cnt={read:secs.length+' sections',see:(ns+figs.length+vids.length)+' items',practise:np+' items',revise:'key terms',all:''};
  const bar=document.createElement('div');bar.className='col st-bar';bar.setAttribute('role','tablist');bar.setAttribute('aria-label','Study tabs');
  bar.innerHTML=ST_TABS.map(([k,l,d])=>`<button type="button" role="tab" data-t="${k}" title="${esc(d)}"><b>${l}</b>${cnt[k]?`<small>${cnt[k]}</small>`:''}</button>`).join('');
  hd.after(bar);
  const see=document.createElement('section');see.className='wide st-pane';see.dataset.st='see';
  see.innerHTML=`<header><div class="eyebrow">See · from the lecture</div><h2>Figures and videos in this chapter</h2><p>Tap one to open it in its place in the lecture.</p></header>${fi?`<div class="st-figs">${fi}</div>`:'<p class="note">This chapter has no figures in the lecture; the 3D models and gallery are below.</p>'}`;
  const firstSee=v.querySelector('#view > [data-st="see"]');if(firstSee)firstSee.before(see);else lec.after(see);
  const rev=document.createElement('section');rev.className='col st-pane st-rev';rev.dataset.st='revise';
  rev.innerHTML=`<header><div class="eyebrow">Revise · ${secs.length} sections</div><h2>Chapter at a glance</h2><p class="note">Built automatically from this chapter's own section titles, sub-headings, bold terms and tables; nothing here is new text. Tap any item to read it in the lecture. When you are ready, test yourself in <a href="#" data-tab="practise">Practise</a>.</p></header>${rv}`;
  lec.after(rev);
  v.classList.add('st-on');
  bar.onclick=e=>{const b=e.target.closest('button[data-t]');if(b)stSet(b.dataset.t,true)};
  [see,rev].forEach(p=>p.addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(t){e.preventDefault();stSet(t.dataset.tab,true);return}
    const a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();const el=document.getElementById(a.dataset.go);if(!el)return;stSet('read');reveal(el);
    setTimeout(()=>{el.scrollIntoView({behavior:'smooth',block:el.tagName==='SECTION'?'start':'center'});if(el.tagName==='B'){el.classList.remove('li-flash');void el.offsetWidth;el.classList.add('li-flash')}},40)}));
  const t0=store.get('stab');stSet(ST_TABS.some(x=>x[0]===t0)?t0:'read')}
/* A short film inside a chapter, in two languages. Shares the language choice with the Documentary page (docLang). */
function chFilm(box){
  const src={en:box.dataset.en,ar:box.dataset.ar};let k='en';try{if(localStorage.getItem('docLang')==='ar')k='ar'}catch(_){}
  box.insertAdjacentHTML('beforeend',`<div class="dc-lang" role="group" aria-label="Video language · لغة الفيديو"><span aria-hidden="true">Language · اللغة</span><button type="button" data-k="en">English</button><button type="button" data-k="ar" lang="ar">عربي</button></div><video controls playsinline preload="none" poster="${box.dataset.poster}" src="${src[k]}"></video>`);
  const v=box.querySelector('video'),B=[...box.querySelectorAll('button[data-k]')];let sv=null;
  const mark=()=>B.forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));mark();
  const narr=on=>{const n=window.__narr;if(!n)return;if(on){if(sv===null){sv=n.on;n.on=false;n.stop()}}else if(sv!==null){n.on=sv;sv=null}};
  v.addEventListener('play',()=>narr(true));v.addEventListener('pause',()=>narr(false));
  B.forEach(b=>b.onclick=()=>{if(b.dataset.k===k)return;k=b.dataset.k;try{localStorage.setItem('docLang',k)}catch(_){}mark();
    const t=v.currentTime||0,go=!v.paused&&!v.ended;v.src=src[k];v.preload='metadata';
    if(t)v.addEventListener('loadedmetadata',()=>{v.currentTime=Math.min(t,v.duration-.1);if(go)v.play().catch(()=>{})},{once:true});v.load()});
  const at=location.hash.split('/')[0];
  addEventListener('hashchange',function h(){if(box.isConnected&&location.hash.split('/')[0]===at)return;v.pause();narr(false);removeEventListener('hashchange',h)});
}
async function chapter(n){
  view.classList.remove('st-on');delete view.dataset.tab;
  view.innerHTML='<p class="col note" style="padding-top:2rem">Loading chapter…</p>';
  try{const r=await fetch(`chapters/ch${n}.html`);if(!r.ok)throw 0;view.innerHTML=await r.text()+footer()}
  catch(e){view.innerHTML=`<div class="col"><h1>Chapter not available</h1><p>This chapter could not be loaded. If you are offline, open it once while online so it is saved for offline reading.</p><p><a href="#home">Back to contents</a></p></div>`;return}
  document.title=`${TITLES[n]||'Chapter '+n} · Interactive Haematology Diagnosis`;buildToc(n);
  view.querySelectorAll('[data-widget]').forEach(w=>{const f=W[w.dataset.widget];if(f)try{f(w)}catch(err){console.error(err)}});
  const pre=PRE[n],hd=view.querySelector('.chead .jump');
  if(pre&&hd)hd.insertAdjacentHTML('beforebegin',`<p class="pre-link"><b>Foundations first:</b> ${pre.filter(k=>READY.includes(k)).map(k=>`<a href="#ch${k}">${LABEL[k]} · ${TITLES[k]}</a>`).join('')}</p>`);
  if(BKREF[n]&&hd)hd.insertAdjacentHTML('beforebegin',`<p class="pre-link bk-ref"><b>Original notes:</b> <a href="#book/${BKREF[n][0]}/pg${BKREF[n][1]}">📖 Read this chapter in Ass. Prof. Abeer's original book</a>${BKREF2[n]?` <a href="#book/${BKREF2[n][0]}/pg${BKREF2[n][1]}">📖 Concise version</a>`:''}</p>`);
  view.querySelectorAll('.video').forEach(video);view.querySelectorAll('.ch-film').forEach(chFilm);animFigures(view);enhanceChapter();studyTabs(n);
  if(hd)dxLoad().then(D=>{const L=D.items.filter(x=>x.chs.includes(n));if(L.length&&CUR===n&&!view.querySelector('.dx-ref'))hd.insertAdjacentHTML('beforebegin',`<p class="pre-link dx-ref"><b>Integrated diagnosis:</b> ${L.map(x=>`<a href="#diagnosis/${x.id}">${x.name}</a>`).join('')}</p>`)}).catch(()=>{});
  const nx=adj(n,1),pv=adj(n,-1);
  const nav=document.createElement('nav');nav.className='wide chnav';
  nav.innerHTML=(pv?`<a href="#ch${pv}">← ${LABEL[pv]}. ${TITLES[pv]}</a>`:'<span></span>')+(nx?`<a href="#ch${nx}">${LABEL[nx]}. ${TITLES[nx]} →</a>`:'');
  view.querySelector('footer').before(nav);
  PG.seen(n);const dn=document.createElement('div');dn.className='wide pg-done';view.querySelector('footer').before(dn);
  const dr=()=>{const d=!!PG.done()[n];dn.innerHTML=`<button class="btn${d?'':' primary'}" aria-pressed="${d}">${d?'✓ Completed. Tap to undo':'Mark this chapter as completed'}</button><a href="#progress">My progress</a>${trkBack(n)}<a href="#feedback/${n}">Report an error or give an opinion on this chapter</a>`;dn.querySelector('button').onclick=()=>{PG.toggle(n);dr();buildToc(n)}};dr();
  scrollTo(0,0)}
function footer(){return `<footer class="wide"><b>Interactive Haematology Diagnosis</b>, a free teaching book for public benefit. Lecture content by Ass. Prof. Abeer Mohammed, MD PhD (Al-Azhar University), from her notes on the Egyptian Clinical Pathology Atlas (ecpatlas.com). Concept, design and interactive edition by Ass. Prof. Islam Fathy Elnakeeb (Aswan University). For education only, not a substitute for clinical judgement. Videos stream from YouTube and need an internet connection; everything else works offline once the book is installed.</footer>`}
function goSpot(a){let t=null;const f=/^fig-(\d+)$/.exec(a),vd=/^vid-(\d+)$/.exec(a);if(f)t=view.querySelectorAll('figure.redraw')[+f[1]];else if(vd)t=view.querySelectorAll('.video')[+vd[1]];else t=document.getElementById(a);if(!t)return;reveal(t);setTimeout(()=>t.scrollIntoView({block:f||vd?'center':'start'}),60)}
function route(){const h=location.hash.slice(1);
  document.body.dataset.pg=/^ch\d/.test(h)?'ch':/^part-/.test(h)||!h?'home':h.split('/')[0];$('#lb').hidden=true;
  document.body.classList.toggle('fe-full',/^flowedu(\/|$)/.test(h));const bk=/^book(?:\/(\w+)(?:\/([\w-]+))?(?:\/([\w-]+))?)?$/.exec(h);if(bk){book(bk[1],bk[2],bk[3]);return}const fe=/^flowedu(?:\/(\w+(?:\/\w+)?))?$/.exec(h);if(fe){flowedu(fe[1]);return}const m=/^ch(\d+)(?:\/([\w-]+))?$/.exec(h);
  if(m&&READY.includes(+m[1])){const p=chapter(+m[1]);if(m[2])p.then(()=>goSpot(m[2]))}
  else if(h==='animations')animations();
  else if(h==='videos')videos();
  else if(/^documentary(\/ep\d+)?$/.test(h))documentary(h.split('/')[1]);
  else if(/^hb-lab(\/[\w-]+)?$/.test(h))hbLab(h.split('/')[1]);
  else if(/^coag-lab(\/[\w-]+)?$/.test(h))coagLab(h.split('/')[1]);
  else if(/^haemolysis-lab(\/[\w-]+)?$/.test(h))haemLab(h.split('/')[1]);
  else if(/^count-lab(\/\d+)?$/.test(h))countLab(h.split('/')[1]);
  else if(/^marrow-cards(\/\d+)?$/.test(h))marrowCards(h.split('/')[1]);
  else if(h==='practical'||h==='virtual-lab')practicalPage();
  else if(h==='atlas')atlas();
  else if(/^diagnosis(\/[\w-]+)?$/.test(h))dxPage(h.split('/')[1]);
  else if(/^cbc-quiz(\/\d+)?$/.test(h))cbcQuiz(+h.split('/')[1]||0);
  else if(h==='credits')credits();
  else if(h==='install')installPage();
  else if(h==='who-classification'||h==='haematoncology')whoPage();
  else if(h==='progress')progressPage();
  else if(h==='start')startPage();
  else if(/^track\/\w+$/.test(h))trackPage(h.slice(6));
  else if(/^feedback(\/\d+)?$/.test(h))feedbackPage(+h.split('/')[1]||0);
  else if(/^search(\/|$)/.test(h))searchPage(decodeURIComponent(h.slice(7)));
  else if(/^practice(\/|$)/.test(h))practice();
  else if(h==='exam')exam();
  else if(/^part-\d+$/.test(h)){home();const t=document.getElementById(h);if(t)t.scrollIntoView()}
  else if(!h||h==='home'||m)home();
  else{const t=document.getElementById(h);if(t){reveal(t);t.scrollIntoView()}}}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);
  if(id==='home'||id==='atlas'||/^diagnosis(\/[\w-]+)?$/.test(id)||/^cbc-quiz(\/\d+)?$/.test(id)||id==='credits'||id==='install'||id==='who-classification'||id==='haematoncology'||id==='progress'||id==='start'||/^track\/\w+$/.test(id)||/^feedback(\/\d+)?$/.test(id)||/^search(\/|$)/.test(id)||/^practice(\/|$)/.test(id)||id==='exam'||id==='animations'||id==='videos'||/^documentary(\/ep\d+)?$/.test(id)||/^count-lab(\/\d+)?$/.test(id)||/^hb-lab(\/[\w-]+)?$/.test(id)||/^coag-lab(\/[\w-]+)?$/.test(id)||/^haemolysis-lab(\/[\w-]+)?$/.test(id)||id==='practical'||id==='virtual-lab'||/^book(\/|$)/.test(id)||/^flowedu(\/|$)/.test(id)||/^ch\d+(\/[\w-]+)?$/.test(id))return;const t=document.getElementById(id);if(t){e.preventDefault();reveal(t);t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}});
addEventListener('hashchange',()=>{tocOpen(false);chPanelOpen(false);route()});

/* ---------- Credits ---------- */
const CC_PHOTOS=[["Myeloblast (AML patient, blood film; maturation graphic)", "El*Falaf", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Myeloblast.jpg"],["Basophilic normoblast", "Bobjgalindo", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Prorubricyte.jpg"], ["Polychromatic normoblast", "El*Falaf", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hem1PolychromaticErythroblast.jpg"], ["Orthochromatic normoblast", "Bobjgalindo", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Metarubricyte.jpg"], ["Reticulocytes (supravital stain)", "Ed Uthman, MD, pathologist, Houston, Texas, USA", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:Reticulocytes_Human_Blood_Supravital_Stain.jpg"], ["Normal red cells", "Keith Chambers", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Normal_Adult_Blood_Smear.JPG"], ["Promyelocyte", "isis325", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Ww325_promyelocyte.jpg"], ["Myelocyte", "El*Falaf", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hem1Myelocyte.jpg"], ["Metamyelocyte", "El*Falaf", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hem1Metamyelocyte.jpg"], ["Band neutrophil", "Ajay Kumar Chaurasiya", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Band_form_neutrophil_in_Wright_stained_PBS_microscopy.jpg"], ["Segmented neutrophil", "El*Falaf", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hem1SegmNeutrophile.jpg"], ["Eosinophil", "El*Falaf", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hem1Eosinophile.jpg"], ["Basophil", "El*Falaf", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hem1Basophile.jpg"], ["Monocyte", "El*Falaf", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hem1Monocyte.jpg"], ["Small lymphocyte", "El*Falaf", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hem1Lymphocyte.jpg"], ["Normal megakaryocyte", "Simon Caulton", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Megakaryocyte.jpg"], ["Platelet clumps", "Tommaso Leonardi (Tleonardi)", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:Platelets.jpg"], ["Mast cell", "Ed Uthman", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Mast_Cell,_Bone_Marrow_Aspirate,_Wright_Stain_(5916735712).jpg"], ["Spherocytes (hereditary spherocytosis)", "Joan-Lluis Vives-Corrons et al.", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Peripheral_blood_smear_stained_with_MGG_from_a_patient_with_hereditary_spherocytosis.png"], ["Target cells", "Ed Uthman", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Target_Cells,_Peripheral_Blood_Smear_(39144139915).jpg"], ["Schistocytes", "Mikael Häggström", "CC0", "https://commons.wikimedia.org/wiki/File:Micrograph_of_schistocytes.jpg"], ["Sickle cells", "Ed Uthman", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Sickle_Cell_Anemia_(5610746554).jpg"], ["Acanthocytes", "S Bhimji", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Human_blood_film_with_acanthocytes_01.jpg"], ["Howell–Jolly bodies", "El*Falaf", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Howell-Jolly_body_in_erythrocyte_(bottom_left).jpg"], ["Pappenheimer bodies", "Paulo Henrique Orlandi Mourão", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Pappenheimer_bodies_smear_2015-08-31.jpg"], ["Megaloblastic marrow", "Makysm", "CC0", "https://commons.wikimedia.org/wiki/File:Megaloblasts.jpg"], ["Ring sideroblasts (Perls)", "Paulo Henrique Orlandi Mourão", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Ring_Sideroblast_smear_2010-01-13.JPG"], ["Hypersegmented neutrophil", "Ed Uthman", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Hypersegmented_neutrophil.jpg"], ["Polychromatic red cell", "Mikael Häggström", "CC0", "https://commons.wikimedia.org/wiki/File:Peripheral_blood_smear_with_polychromasia.jpg"], ["Teardrop cell", "Mikael Häggström", "CC0", "https://commons.wikimedia.org/wiki/File:Micrograph_of_a_tear_drop_cell_(dacrocyte).jpg"], ["Basophilic stippling", "Mikael Häggström", "CC0", "https://commons.wikimedia.org/wiki/File:Micrograph_of_a_red_blood_cell_with_basophilic_stippling.jpg"], ["Elliptocyte", "Mikael Häggström", "CC0", "https://commons.wikimedia.org/wiki/File:Micrograph_of_an_elliptocyte_on_a_peripheral_blood_smear_02.jpg"], ["Myeloblast with Auer rod", "Armed Forces Institute of Pathology (US)", "Public domain", "https://commons.wikimedia.org/wiki/File:Two_myeloblasts_with_Auer_rods.jpg"], ["Iron deficiency anaemia", "Ed Uthman", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Iron-deficiency_Anemia,_Peripheral_Blood_Smear_(4422704616).jpg"], ["Hypergranular APL (M3)", "Armed Forces Institute of Pathology (US)", "Public domain", "https://commons.wikimedia.org/wiki/File:AML-M3.jpg"], ["Lymphoblasts (ALL)", "VashiDonsk (English Wikipedia)", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Acute_leukemia-ALL.jpg"], ["Myeloma plasma cells", "Dr Roshan Nasimudeen", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Multiple_myeloma.jpg"], ["Sézary cell", "El*Falaf", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hem1SezaryCell.jpg"], ["Toxic granulation", "DaFerRod", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Cayado_con_granulaci%C3%B3n_t%C3%B3xica.jpg"], ["Iron deficiency anaemia", "Roberto J. Galindo", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:AnemiaFrote.jpg"], ["Ring sideroblasts", "Paulo Henrique Orlandi Mourao", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Ring_Sideroblast_smear_2010-01-13.JPG"], ["Cabot ring", "Dr. Roshan Nasimudeen", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Cabot_ring_and_basophilic_stippling.jpg"], ["Sickle cells", "Ed Uthman from Houston, TX, USA", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Sickle_Cell_Anemia_(5610746554).jpg"], ["Hereditary spherocytosis", "Paulo Henrique Orlandi Mourao", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hereditary_Spherocytosis_smear_2010-03-17.JPG"], ["Stomatocytes", "Jarkeld", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Stomatocyten1x63.jpg"], ["Acanthocytes", "Ed Uthman from Houston, TX, USA", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Acanthocytes,_Peripheral_Blood_(3884092551).jpg"], ["Schistocytes", "Paulo Henrique Orlandi Mourao", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Schizocyte_smear_2009-12-22.JPG"], ["Teardrop cells (myelofibrosis)", "Paulo Henrique Orlandi Mourao", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Teardrop_Cells_smear_2009-09-22.JPG"], ["Reticulin fibrosis", "Ed Uthman from Houston, TX, USA", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Myelofibrosis,_Reticulin_Stain_(6032644716).jpg"], ["Myeloblasts with Auer rods", "Paulo Henrique Orlandi Mourao", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Myeloblast_with_Auer_rod_smear_2010-01-27.JPG"], ["Hairy cells in blood", "Paulo Henrique Orlandi Mourao", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hairy_cell_leukemia_smear_2009-08-20.JPG"], ["HCL trephine", "Nephron", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hairy_cell_leukemia_-_high_mag.jpg"], ["Rouleaux in myeloma", "Gabriel Caponetti", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Rouleaux.jpg"], ["Marrow iron (Perls)", "Dr Gordon D. McLaren, CDC Public Health Image Library", "Public domain", "https://commons.wikimedia.org/wiki/File:Section_of_bone_marrow_tissue_(Prussian_blue_stain).jpg"], ["Monoblast", "Osman M, Akkus Z, Jevremovic D et al. (2021)", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Monoblast,_promonocyte_and_monocyte.jpg"], ["AML with maturation (M2)", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:AML-M2_associated_with_a_t(8;21)_chromosome_abnormality.jpg"], ["Howell–Jolly bodies", "Gusloureiro", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Howell-Jolly-Arrows.jpg"], ["Hypergranular APL (M3)", "Mikael Häggström, M.D.", "CC0", "https://commons.wikimedia.org/wiki/File:Cytology_of_acute_promyelocytic_leukemia,_annotated.png"], ["Microgranular APL (M3v)", "Makysm", "CC0", "https://commons.wikimedia.org/wiki/File:Acute_promyelocytic_leukemia,_hypogranular_variant_(M3v).jpg"], ["Mott cell", "Prof. Osaro Erhabor", "CC0", "https://commons.wikimedia.org/wiki/File:Mott_Cell.jpg"], ["Spherocytes (warm AIHA)", "Spicy", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Warm_autoimmune_hemolytic_anemia_blood_smear.jpg"], ["Pseudo-Pelger–Huët neutrophils", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:Hypogranular_neutrophil_with_a_pseudo-Pelger-Huet_nucleus_in_MDS.jpg"], ["AML with minimal differentiation (M0)", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:AML-M0.jpg"], ["AML without maturation (M1)", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:AML-M1.jpg"], ["Acute myelomonocytic leukaemia (M4)", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:AML-M4.jpg"], ["M4Eo: abnormal eosinophils", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:AML-M4EO.jpg"], ["Acute monoblastic leukaemia (M5a)", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:AML-M5A.jpg"], ["Acute monocytic leukaemia (M5b)", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:AML-M5B.jpg"], ["Acute monocytic leukaemia: promonocytes", "Tam IS et al., Hematol Rep 2024", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11203109/"], ["Acute megakaryoblastic leukaemia (M7)", "Calvo C et al., Cancers 2021", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Bone_marrow_smears_of_acute_megakaryoblastic_leukemia.png"], ["AML trephine (M7)", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:AML-M7%2C_bone_marrow_section.jpg"], ["APL faggot cell", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:Faggot_cell_in_AML-M3.jpg"], ["B lymphoblasts", "James Grellier - derivative of original work by VashiDonsk at en.wikipedia", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Acute_lymphoblastic_leukaemia_smear.jpg"], ["CML, chronic phase", "Paulo Henrique Orlandi Mourao", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Chronic_Myeloid_Leukemia_smear_2009-04-09.JPG"], ["CMML blood film", "Dr Erhabor Osaro", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Chronic_Myelomonocytic_Leukaemia_%28CMML%29.jpg"], ["Dysplastic megakaryocytes", "Ed Uthman from Houston, TX, USA", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Dysplastic_megakaryocyte_in_marrow_of_patient_with_myelodysplastic_disorder_%284130648491%29.jpg"], ["Small hypolobated megakaryocytes", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:Megakaryocytes_in_MDS_%28RAEB_and_5q-chromosome_abnormality%29.jpg"], ["Mast cell in marrow aspirate", "Ed Uthman from Houston, TX, USA", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Mast_Cell%2C_Bone_Marrow_Aspirate%2C_Wright_Stain_%285916735712%29.jpg"], ["Increased platelets", "SpicyMilkBoy", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Thrombocytosis_blood_smear.jpg"], ["Large platelets (anisocytosis)", "Ed Uthman from Houston, TX, USA", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Giant_Platelet%2C_Peripheral_Blood_Smear_%286032662354%29.jpg"], ["Haemoglobin electrophoresis (alkaline)", "Spicy", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Schematic_of_alkaline_hemoglobin_electrophoresis.png"], ["Essential thrombocythaemia", "Ed Uthman", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Essential_Thrombocythemia%2C_Peripheral_Blood_%2810189570483%29.jpg"], ["MDS blood film", "Zudnugrunedus", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Myelodysplasia.jpg"], ["CMML: abnormal monocytes", "Prof. Erhabor Osaro", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Chronic_Myelomonocytic_Leukaemia_%28CMML%29_2.jpg"], ["HCL trephine: fried-egg cells", "Mark Ong", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Bone_marrow_infiltration_by_hairy_cell_leukaemia.jpg"], ["megakaryocyte", "Animalculist", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Megakaryocyte_in_bone_marrow.jpg"], ["Megakaryocytes on trephine", "Wbensmith (derivative work)", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:WVSOM_Megakaryocytes_arrows.jpg"], ["Megakaryoblasts with blebs", "Calvo C et al., Cancers 2021", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Bone_marrow_smears_of_acute_megakaryoblastic_leukemia.png"], ["Pyruvate kinase deficiency (echinocytes)", "Mikael Häggström, M.D.", "CC0", "https://commons.wikimedia.org/wiki/File:Micrograph_of_an_echinocyte_on_a_peripheral_blood_smear.jpg"], ["Hypersegmented neutrophils", "Ed Uthman", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Hypersegmented_Neutrophils_%2836831145373%29.jpg"], ["Mast cell leukaemia (blood)", "Ayman Qasrawi", "Public domain", "https://commons.wikimedia.org/wiki/File:Mast_cell_leukemia.jpg"], ["Chronic eosinophilic leukaemia", "Ed Uthman", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Eosinophils_in_Peripheral_Blood_Smear_%284746281402%29.jpg"], ["Myeloblasts in MDS", "Armed Forces Institute of Pathology (AFIP)", "Public domain", "https://commons.wikimedia.org/wiki/File:Two_myeloblasts_with_Auer_rods.jpg"], ["CMML trephine, high power", "Menter T, Tzankov A", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12534240/"], ["Monocytic immunostain in CMML", "Menter T, Tzankov A", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12534240/"], ["CD123+ plasmacytoid dendritic cell nodule", "Menter T, Tzankov A", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12534240/"], ["Mast cell leukaemia trephine", "Zhang L et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13388055/"], ["Promastocyte", "Zhang L et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13388055/"], ["MDS trephine", "Menter T, Tzankov A", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12534240/"], ["CD34+ blast cluster (ALIP)", "Menter T, Tzankov A", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12534240/"], ["Atypical megakaryocyte clusters (PMF)", "Menter T, Tzankov A", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12534240/"], ["Pseudo-Gaucher cell", "Kaur G et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10917702/"], ["Tryptase-positive mast cell aggregate", "Do HH et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13500190/"], ["Atypical spindle mast cell", "Catana AC et al., Diagnostics 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13762434/"], ["Ring sideroblasts in MDS/MPN-SF3B1-T", "Fang Z et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13657541/"], ["CMML marrow aspirate", "Sweileh MW et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13263167/"], ["Juvenile myelomonocytic leukaemia", "VatanParast Y", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13448016/"], ["Hairy cell, electron micrograph", "Iwashige A et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6208684/"], ["Crystalline rods in plasma cells", "Chiriac R et al., EJHaem 2024", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11474305/"], ["AML marrow aspirate", "González Quiroz V et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13524208/"], ["Large megakaryocyte with staghorn nucleus", "Błocka-Gumowska M et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12027952/"], ["Megakaryocyte with platelets", "Błocka-Gumowska M et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12027952/"], ["AML with CBFB::MYH11", "Papadakis S et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10856720/"], ["Myeloma plasma cells", "Rodríguez Garcés KN et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13268865/"], ["Multinucleated plasma cell", "Nephron", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Multinucleated_plasma_cell_--_extremely_high_mag.jpg"], ["CML marrow", "J3D3", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:LMC4.jpg"], ["Cup-like blasts in NPM1-mutated AML", "Yao Q et al.", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12834770/"], ["Cold agglutinin disease: red cell agglutination", "Spicy", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Red_blood_cell_agglutination_due_to_cold_agglutinin.jpg"], ["Cold agglutinin disease: two films compared", "Spicy", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Cold_agglutinin_disease_-_macroscopic_agglutination_on_blood_smear.jpg"], ["β thalassaemia: blood film", "Dr Graham Beards", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:B-Thal.jpg"], ["HbH disease: blood film", "SpicyMilkBoy", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Hemoglobin_H_disease.jpg"], ["Hereditary elliptocytosis: blood film", "Gabriel Caponetti", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Hereditary_elliptocytosis.jpg"], ["Oxidative haemolysis: bite and blister cells", "Shean RC, Agarwal A, Rets AV. Int J Lab Hematol 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12956498/"], ["Heinz bodies (supravital stain)", "Bouazizi S, Cerino M, Lim S, et al. Br J Haematol 2025", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12512076/"], ["Malaria: P. falciparum ring forms", "Jenkayaks", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:P._falciparum_thin_smear_with_ring_forms.jpg"], ["Malaria: P. falciparum gametocyte", "Jenkayaks", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:P._falciparum_thin_smear_ring_forms_and_gametocyte.jpg"], ["Platelet satellitism (EDTA artefact)", "Paulo Henrique Orlandi Mourão", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Platelet_Satellitism_smear_2009-09-11.JPG"], ["Mantle cell lymphoma: cell in blood", "SpicyMilkBoy", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Flower_cell_in_mantle_cell_lymphoma.jpg"], ["Burkitt leukaemia: bone marrow", "Animalculist", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Burkitt_leukemia.jpg"], ["Burkitt leukaemia: cytochemistry", "Animalculist", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Burkitt_leukemia_with_cytochemical_profile.jpg"], ["Acute monocytic leukaemia: cytochemistry", "Animalculist", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Acute_monocytic_leukemia.jpg"], ["Acute lymphoblastic leukaemia: PAS stain", "Animalculist", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:ALL_PAS_stain.jpg"], ["Neuroblastoma cells in the bone marrow", "Animalculist", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Neuroblastoma_metastasis.jpg"], ["Leishmaniasis: bone marrow aspirate", "Paulo Henrique Orlandi Mourão", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Leishmania_2009-04-14_smear.JPG"], ["Eosinophils in the bone marrow", "Animalculist", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Eosinophils_in_bone_marrow.jpg"], ["Plasmablast (plasmablastic myeloma)", "Mikael Häggström, M.D.", "CC0", "https://commons.wikimedia.org/wiki/File:Plasmablast,_Wright_stain,_original.jpg"], ["Normal trilineage haematopoiesis (labelled)", "Mikael Häggström, M.D.", "CC0", "https://commons.wikimedia.org/wiki/File:Trilineage_hematopoiesis,_annotated.jpg"], ["Normal vs megaloblastic marrow", "Yadav MK, Manoli NM, Madhunapantula SV. PLoS One 2016", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Distribution_of_control_non-megaloblastic_anemia_participants_%26_Analysis_of_bone_marrow_collected_from_non-megaloblastic_anemia_controls_and_megaloblastic_anemia_cases_using_Leishman%E2%80%99s_staining.png"], ["Trephine biopsy core: whole-section overview", "Gabriel C. Caponetti, MD", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:Bone_marrow_core_biopsy_microscopy_(trephine)_H%26E_panorama_by_gabriel_caponetti.jpg"], ["Aplastic anaemia: trephine biopsy", "Alghamdi RA, Alshankiti HA, Al-Marzouki AF, Daous YM. Reports (MDPI) 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13611468/"], ["CML trephine with reticulin grade MF-0", "Ghosh K, Shome DK, Kulkarni B, Ghosh MK, Ghosh K. J Transl Med 2023", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10561412/"], ["CML chronic phase: trephine biopsy", "Derqaoui S, Aaboudech T, Mesmoudi S, et al. Sage Open Pathology 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13878127/"], ["Polycythaemia vera: trephine biopsy", "Derqaoui S, Aaboudech T, Mesmoudi S, et al. Sage Open Pathology 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13878127/"], ["CD117 and CD34 immunostains on a trephine", "van Marle AC, Bowen E. J Hematopathol 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13661702/"], ["B-lymphoblastic leukaemia: trephine IHC", "Fan X, Gupta A, Dabrowski D, Rusella M, Zhai QJ, Wei EX. Case Rep Hematol 2025", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12668854/"], ["CLL/SLL in a trephine biopsy", "Hane BC, Hoffmann M, Zhang D, Chopra S, Bennett J. Cureus 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13040612/"], ["Mantle cell lymphoma in the marrow: cyclin D1", "Shah R, Liu JZ. Cureus 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13840346/"], ["Myeloma trephine: CD138 and light chains", "Rajasekharan G, Balakrishnan S, Rajeev R. Cureus 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13277484/"], ["Myeloma: Russell bodies, Dutcher bodies, crystals", "Fend F, Dogan A, Cook JR. Virchows Arch 2023", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9852202/"], ["Metastatic carcinoma in the marrow: cytokeratin", "Ghosh K, Shome DK, Kulkarni B, Ghosh MK, Ghosh K. J Transl Med 2023", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10561412/"], ["Haemophagocytosis in a trephine biopsy", "Chauhan A, Sharma K, Valsan A, Gowda P, Sharma S. Cureus 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13453146/"], ["Haemophagocytosis in a marrow aspirate", "Karrati S, Bendriouich A, Rouhi S, Quiddi W, Sayagh S. Cureus 2026", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13556281/"], ["Agglutination", "Spicy", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Red_blood_cell_agglutination_due_to_cold_agglutinin.jpg"], ["Pure erythroid leukaemia (M6b)", "Chen JC et al., Clin Case Rep 2020", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC7669395/"], ["Elliptocytes", "Emily Patonay", "CC BY-SA 4.0 (resized; arrows added)", "https://commons.wikimedia.org/wiki/File:Hereditary_Elliptocytosis_in_a_70-year-old_man.tif"], ["Flame cell", "Vladareanu AM et al., J Med Life 2008", "CC BY 2.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3018960/"], ["Giant metamyelocytes", "Manuel K et al., Iran J Med Sci 2013", "CC BY 3.0 (cropped to remove the border)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3771225/"], ["Hbh inclusions", "Gibbons R, Orphanet J Rare Dis 2006", "CC BY 2.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC1464382/"], ["Heinz bodies", "Rizzuto V et al., Front Physiol 2021", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC7893112/"], ["Trephine with megakaryocytes", "Mohammed SK et al., Cureus 2024", "CC BY 4.0", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11608085/"], ["Mdsmpn n film", "Wang JS et al., Case Rep Hematol 2022", "CC BY 4.0 (panel A cropped)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9095402/"], ["Mdsmpn n trephine", "Wang JS et al., Case Rep Hematol 2022", "CC BY 4.0 (panel B cropped)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9095402/"], ["Megaloblasts", "Makysm", "CC0 (cropped)", "https://commons.wikimedia.org/wiki/File:Megaloblasts_in_bone_marrow.jpg"], ["Plasmablast", "Mikael Häggström, M.D.", "CC0 (resized; colour and contrast adjusted)", "https://commons.wikimedia.org/wiki/File:Plasmablast,_Wright_stain,_original.jpg"], ["Pseudogaucher pc", "Saroha V et al., Cases J 2009", "CC BY 2.0 (panel A cropped)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2803944/"], ["Polycythaemia vera", "Parthasarathy V, Case Rep Hematol 2012", "CC BY 4.0 (panel A cropped)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3512223/"], ["Sm trephine", "Blanco K et al., EJHaem 2020", "CC BY 4.0 (panel D cropped and enlarged; arrows added)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9175705/"], ["Collagen fibrosis (trichrome)", "Mahgoub EK et al., Diagn Pathol 2025", "CC BY 4.0 (panel A cropped and enlarged)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12619198/"], ["Lymphoplasmacytoid myeloma cells", "Chen ZW et al., Case Rep Hematol 2013", "CC BY (figure 2a cropped and enlarged)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3855939/"], ["MDS/MPN-SF3B1-T trephine", "Fontana D et al., Cancers 2023", "CC BY 4.0 (figure 3B cropped and enlarged)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10296742/"], ["β thalassaemia blood film", "Kim N et al., Diagnostics 2023", "CC BY 4.0 (figure 2c cropped and enlarged)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9954878/"], ["Simulated images: HbC crystals, basophils with blasts, post-splenectomy thalassaemia", "Cells: Acevedo A et al., Data in Brief 2020", "CC BY 4.0 (cut out, colour-matched, rearranged, edited)", "https://data.mendeley.com/datasets/snkd93bnjr/1"]];
const CC_LIC={"CC0": "https://creativecommons.org/publicdomain/zero/1.0/", "Public domain": "https://commons.wikimedia.org/wiki/Commons:Licensing#Material_in_the_public_domain", "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/", "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/", "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/", "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/", "CC BY-SA 2.5": "https://creativecommons.org/licenses/by-sa/2.5/", "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/", "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/"};
function flowedu(tab){
  view.innerHTML=`<iframe class="fe-frame" id="feFrame" title="FlowEdu flow cytometry simulator" src="flowedu.html${tab?'#'+tab:''}"></iframe>`;
  document.title="FlowEdu simulator · Interactive Haematology Diagnosis";buildToc('flowedu');scrollTo(0,0);
  if(!tab&&window.FlowSplash){var fs=null;try{fs=sessionStorage.getItem('fe-splash')}catch(e){}if(!fs){try{sessionStorage.setItem('fe-splash','1')}catch(e){}FlowSplash.show()}}}
/* Part 3 · WHO classification explained: one introductory page placed before the myeloid and lymphoid parts (was the Haematoncology page; #haematoncology still opens it) */
function whoPage(){
  const L=(c,s,t)=>`<a href="#ch${c}${s?'/'+s:''}">${t}</a>`,P=i=>`<a href="#part-${i}">${BOOK[i].p.split(' · ')[0]}</a>`;
  const R=[
   ['Khoury JD et al. The 5th edition of the WHO Classification of Haematolymphoid Tumours: Myeloid and Histiocytic/Dendritic Neoplasms. Leukemia 2022;36:1703-1719.','https://pubmed.ncbi.nlm.nih.gov/35732831/'],
   ['Alaggio R et al. The 5th edition of the WHO Classification of Haematolymphoid Tumours: Lymphoid Neoplasms. Leukemia 2022;36:1720-1748.','https://pmc.ncbi.nlm.nih.gov/articles/PMC9214472'],
   ['Arber DA et al. International Consensus Classification of Myeloid Neoplasms and Acute Leukemias. Blood 2022;140:1200-1228.','https://pmc.ncbi.nlm.nih.gov/articles/PMC9479031'],
   ['Campo E et al. The International Consensus Classification of Mature Lymphoid Neoplasms. Blood 2022;140:1229-1253.','https://profiles.wustl.edu/en/publications/the-international-consensus-classification-of-mature-lymphoid-neo/'],
   ['Döhner H et al. Diagnosis and management of AML in adults: 2022 recommendations from an international expert panel on behalf of the ELN. Blood 2022;140:1345-1377.','https://pubmed.ncbi.nlm.nih.gov/35797463/'],
   ['Rajkumar SV et al. International Myeloma Working Group updated criteria for the diagnosis of multiple myeloma. Lancet Oncol 2014;15:e538-e548.','https://pubmed.ncbi.nlm.nih.gov/25439696/'],
   ['Palumbo A et al. Revised International Staging System for Multiple Myeloma. J Clin Oncol 2015;33:2863-2869.','https://pubmed.ncbi.nlm.nih.gov/26240224/'],
   ['Bernard E et al. Molecular International Prognostic Scoring System for Myelodysplastic Syndromes. NEJM Evidence 2022;1(7).','https://www.pubmed.gov/38319256/'],
   ['Hallek M et al. iwCLL guidelines for diagnosis, indications for treatment, response assessment, and supportive management of CLL. Blood 2018;131:2745-2760.','https://kups.ub.uni-koeln.de/18269'],
   ['Cheson BD et al. Recommendations for initial evaluation, staging, and response assessment of Hodgkin and non-Hodgkin lymphoma: the Lugano classification. J Clin Oncol 2014;32:3059-3068.','https://pmc.ncbi.nlm.nih.gov/articles/PMC4979083'],
   ['Passamonti F et al. A dynamic prognostic model to predict survival in primary myelofibrosis (DIPSS). Blood 2010;115:1703-1708.','https://flore.unifi.it/handle/2158/370783'],
   ['Pfirrmann M et al. Prognosis of long-term survival considering disease-specific death in patients with chronic myeloid leukemia (ELTS score). Leukemia 2016;30:48-56.','https://heibib.ub.uni-heidelberg.de/search/Record/1586311786'],
   ['Matutes E et al. The immunological profile of B-cell disorders and proposal of a scoring system for the diagnosis of CLL. Leukemia 1994;8:1640-1645.','https://pubmed.ncbi.nlm.nih.gov/7523797/'],
   ['Kalina T et al. EuroFlow standardization of flow cytometer instrument settings and immunophenotyping protocols. Leukemia 2012;26:1986-2010.','https://pubmed.ncbi.nlm.nih.gov/22948490/'],
   ['Lee SH et al. ICSH guidelines for the standardization of bone marrow specimens and reports. Int J Lab Hematol 2008;30:349-364.','https://pubmed.ncbi.nlm.nih.gov/18822060/']];
  const T=['Kaushansky K et al (eds). Williams Hematology, 10th ed. McGraw-Hill; 2021.','Greer JP et al (eds). Wintrobe\'s Clinical Hematology, 14th ed. Wolters Kluwer; 2018.','Kumar V, Abbas AK, Aster JC. Robbins and Cotran Pathologic Basis of Disease, 10th ed. Elsevier; 2021 (haematopoietic and lymphoid system).','Hoffbrand AV, Higgs DR, Keeling DM, Mehta AB. Postgraduate Haematology, 7th ed. Wiley-Blackwell; 2016.','Bain BJ, Bates I, Laffan MA. Dacie and Lewis Practical Haematology, 12th ed. Elsevier; 2017.'];
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Part 3 · Introduction to the neoplasm parts</div><h1>WHO classification explained (5th ed. 2022)</h1><p>Read this before ${P(HONI)} (myeloid neoplasms) and ${P(HONI+1)} (lymphoid neoplasms). It says which classification the book follows and where each classification table sits. Nothing is moved or copied, and the chapter order is unchanged.</p></article>
  <div class="col lec">
  <section><h2>The classifications used in this book</h2><p>The book follows the <b>WHO Classification of Haematolymphoid Tumours, 5th edition (2022)</b>, which has two parts: myeloid and histiocytic/dendritic neoplasms, and lymphoid neoplasms. Where the <b>International Consensus Classification (ICC 2022)</b> differs, the chapter says so. Those notes are here:</p><ul><li>${L(12,'sec-2','12.2')}: CCUS and the ICC view of VEXAS, aplastic anaemia with somatic mutations and PNH</li><li>${L(13,'sec-2','13.2')}: CML phases, WHO 2022 and ICC 2022 / ELN</li><li>${L(17,'sec-7','17.7')}: AML at 10% blasts and the MDS/AML category in the ICC</li><li>${L(21,'sec-5','21.5')}: B-prolymphocytic leukaemia, deleted in WHO 2022</li></ul></section>
  <section><h2>Where the WHO 2022 tables are</h2><ul><li><b>Myeloid neoplasms</b>, ${P(HONI)}: ${L(14,'sec-2','14.2')} · ${L(15,'sec-5','15.5')} · ${L(16,'sec-1','16.1')} · ${L(17,'sec-7','17.7')} · ${L(18,'sec-3','18.3')}</li><li><b>Lymphoid neoplasms</b>, ${P(HONI+1)}: ${L(20,'sec-1','20.1')} · ${L(23,'sec-3','23.3')} · ${L(25,'sec-1','25.1')}</li><li><b>Histiocytic and dendritic cell neoplasms</b>, with the white cell disorders in ${P(HONI+4)}: ${L(38,'sec-3','38.3')}</li><li><b>Laboratory diagnosis</b>: flow cytometry in ${P(HONI+2)} (${L(26,'sec-6','26.6')} · ${L(27,'','Ch 27')}) and investigation of malignancy in ${P(HONI+5)} (${L(43,'','Ch 43')})</li></ul></section>
  <section><h2>References</h2><p class="small">Classifications, guidelines and scores cited across the neoplasm chapters. Each chapter also lists its own references.</p><ol>${R.map(r=>`<li>${r[0]} <a href="${r[1]}" target="_blank" rel="noopener">Link</a></li>`).join('')}</ol><h3>Textbooks</h3><ul>${T.map(t=>`<li>${t}</li>`).join('')}</ul></section>
  </div>`;
  document.title="WHO classification explained · Interactive Haematology Diagnosis";buildToc('who');scrollTo(0,0)}
function credits(){
  const src=[['Part 1 · Red cell disorders','Red Cells Disorders notes','Chapters 1–9'],['Part 2 · Spleen and marrow failure','Spleen, Pancytopenia and Bone Marrow Failure notes','Chapters 10–11'],['Part 4 · Myeloid neoplasms','Myeloid Proliferations and Neoplasms notes','Chapters 12–19'],['Part 5 · Lymphoid neoplasms','Lymphoid Neoplasms notes','Chapters 20–25'],['Part 6 · Flow cytometry','Flow cytometry notes','Chapters 26–27'],['Part 7 · Haemostasis and thrombosis','Hemostasis notes','Chapters 28–34'],['Part 8 · White cell and histiocytic disorders','Leukocyte Disorders, Histiocytic/Dendritic Cell Disorders, Lysosomal Storage Diseases and Autoimmune Lymphoproliferative Disorders notes','Chapters 35–39'],['Part 9 · Laboratory haematology','Haematological Investigations and Haematological and Lymphoid Neoplasms: Introduction notes','Chapters 40–43']];
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">About this book</div><h1>Credits and sources</h1><p>Who wrote what, where every image comes from, and the tools that make the book work offline.</p></article>
  <div class="col lec">
  <section><h2>Authors</h2><p class="small">The two authors share equal standing and are shown side by side.</p><div class="cr-by"><div><b>Ass. Prof. Abeer Mohammed, MD PhD</b><small>Assistant Professor of Clinical Pathology, Faculty of Medicine for Girls, Al-Azhar University</small><span>Scientific content</span></div><div><b>Ass. Prof. Islam Fathy Elnakeeb</b><small>Assistant Professor of Clinical Pathology, Faculty of Medicine, Aswan University</small><span>Concept, design, editing and the interactive edition, built with AI assistance (Claude)</span></div></div><p>The authors offer this book free for public benefit.</p><p>All lecture content, criteria, algorithms, micrographs and laboratory images in Parts 1, 2 and 4 to 9 come from her lecture notes and her teaching on the <a href="https://www.ecpatlas.com/hematology-atlas/hema-lectures" target="_blank" rel="noopener">Egyptian Clinical Pathology Atlas</a>. Lecture content © Ass. Prof. Abeer Mohammed. The Foundations part and the Practice page are supplementary and are described below.</p></section>
  <section><h2>Source notes</h2><div class="tbl"><table><thead><tr><th>Part</th><th>Dr Abeer's notes</th><th>Chapters</th></tr></thead><tbody>${src.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div><p class="note">Each chapter names the exact pages it draws on under its title.</p></section>
  <section><h2>Permission and licence</h2><p><b>© 2026 Ass. Prof. Islam Fathy Elnakeeb &amp; Ass. Prof. Abeer Mohammed.</b><br>For non-commercial educational use, with credit to the source.<br><span lang="ar" dir="rtl">للاستخدام التعليمي غير التجاري مع ذكر المصدر</span></p><p>The two authors hold the copyright equally. Third-party images and data are not claimed by the authors: they keep their own credit and licence, listed on this page.</p><p>The six original books by Ass. Prof. Abeer Mohammed in the <a href="#book">Original books</a> reader (flow cytometry, myeloid neoplasms, lymphoid neoplasms, haemostasis, and the full and concise red cell notes), and the lecture content drawn from them, are used with her written permission.</p><p>The text, redrawn diagrams and software of this edition are shared under the <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">Creative Commons Attribution-NonCommercial-ShareAlike 4.0</a> licence. This licence does not cover third-party figures and photographs, which keep their own rights; an audit of image sources is in progress.</p><p>Openly licensed photographs (CC0, public domain, CC BY, CC BY-SA) are credited on this page and in their captions. Photographs under CC BY-SA, and our cropped or resized copies of them, stay under CC BY-SA: anyone may reuse them on those terms, including commercially, and the NonCommercial condition of this book does not apply to them. Photographs under CC BY need only the credit shown. No image with a NonCommercial (NC) or NoDerivatives (ND) licence is added to the open atlas.</p><p class="note">Trial content pending Ass. Prof. Abeer's review: the Egyptian Arabic voice in the FlowEdu simulator and the newer FlowEdu guided lessons.</p></section>
  <section><h2>Supplementary material</h2><p><b>The Foundations part, normal blood and marrow (chapters F1–F7)</b>, the introductory <a href="#who-classification">Part 3, WHO classification explained</a>, and the <a href="#practice">Practice</a> page (flashcards, questions, cases, algorithms and checklists) were not taken from Dr Abeer's notes. They were written by Ass. Prof. Islam Fathy Elnakeeb, with AI assistance, from standard references, and are labelled as supplementary wherever they appear:</p><ul><li>Dacie and Lewis Practical Haematology, 11th ed.</li><li>Bain, Blood Cells: A Practical Guide, 5th ed.; Bain et al., Bone Marrow Pathology, 4th ed.</li><li>Hoffbrand et al., Postgraduate Haematology, 7th ed.</li><li>Jaffe et al., Hematopathology, 2nd ed.</li><li>WHO Classification of Haematolymphoid Tumours, 5th ed. (2022) and the International Consensus Classification (2022); ELN 2022 AML recommendations; IMWG myeloma criteria</li><li>ISTH guidance and the ASH/ISTH/NHF/WFH 2021 von Willebrand disease guidelines</li></ul><p class="note">Each supplementary chapter lists its own references at the end.</p></section>
  <section><h2>Videos</h2><p>All videos are Dr Abeer's own lectures on her YouTube channel, <a href="https://www.youtube.com/@abeermohammed135" target="_blank" rel="noopener">@abeermohammed135</a>. They stream from YouTube and need an internet connection.</p></section>
  <section><h2>Images</h2><ul>
    <li><b>Replaced images.</b> Many blood films, marrow, flow cytometry plots and laboratory images in the galleries originally came from Dr Abeer's lecture notes and their original sources were not known. Of those 149 copied images, 124 have now been replaced (78 openly licensed photographs, one image having two photographs, and 47 redrawn figures: 32 flow cytometry plots, 7 laboratory test diagrams and 8 original schematic drawings). Replacement photographs come from Wikimedia Commons or from open-access journal articles published under CC BY 4.0; each caption names the author and source. Schematic drawings are labelled "Redrawn (schematic)" and are illustrations, not photographs.</li>
    <li><b>Simulated images.</b> Three images are simulations and not patient films: Basophils in AML with t(6;9); HbC crystals; Thalassaemia after splenectomy. They are composed from openly licensed real cells (Acevedo A et al., Data in Brief 2020, CC BY 4.0; blasts from the Armed Forces Institute of Pathology, public domain), with some features drawn or edited.</li>
    <li><b>Redrawn diagrams</b> (captions start "Redrawn") were drawn new for this edition from her notes, to replace textbook or internet figures and to make small text readable on phones. Their source files are kept with the book. The flow cytometry plots marked "Redrawn (simulated data)" were drawn new from computer-generated example data that reproduce the pattern described in the caption; they are not patient results.</li>
    <li>Figures carrying a publisher's copyright mark or a textbook figure caption were left out of the chapters, and their content was redrawn or turned into tables. The figures of the Original notes reader are not published in this public edition.</li>
    <li><b>Ass. Prof. Abeer Mohammed's teaching slides</b>: 23 blood and bone marrow film photographs from her teaching collection, with diagnoses, findings and teaching notes reviewed and confirmed by her. Photographed through the microscope and cleaned (eyepiece ring removed, colour gently balanced, no other change) by Ass. Prof. Islam Fathy Elnakeeb. They are marked "Slide by Ass. Prof. Abeer Mohammed" in the atlas and in the <a href="#diagnosis">Integrated diagnosis</a> pages, and carry no patient details. © Ass. Prof. Abeer Mohammed.</li>
    <li><b>Openly licensed photographs</b> from Wikimedia Commons are used in the Foundations part, the chapter galleries and the atlas. Each one carries a "Photo:" credit in its caption and is listed below with its author, licence and source; the full record (title, licence link and changes made) is in <a href="image-credits.json" target="_blank" rel="noopener">image-credits.json</a>. All were resized and some were cropped. Public-domain images include works of US government agencies (CDC, Armed Forces Institute of Pathology).</li>
    <li>No micrograph was generated by AI. Images marked Simulated, and the cell counting lab fields, are composites of real cells (some with drawn or edited features) and are not patient films.</li>
  </ul></section>
  <section><h2>Openly licensed photographs</h2><div class="tbl"><table><thead><tr><th>Image</th><th>Author</th><th>Licence</th><th>Source</th></tr></thead><tbody>${CC_PHOTOS.map(p=>`<tr><td>${p[0]}</td><td>${esc(p[1])}</td><td>${CC_LIC[p[2]]?`<a href="${CC_LIC[p[2]]}" target="_blank" rel="noopener">${p[2]}</a>`:p[2]}</td><td><a href="${p[3]}" target="_blank" rel="noopener">${p[3].includes('ncbi.nlm.nih.gov')?'PubMed Central':'Wikimedia Commons'}</a></td></tr>`).join('')}</tbody></table></div><p class="note">Each photograph keeps its own licence, not the licence of this book. Photographs under a ShareAlike licence remain under that licence; the cropped versions used here may be reused on the same terms.</p></section>
  <section><h2>Rights and removal requests</h2><p>This is a free educational edition. If you are the author or rights holder of any image or text here and want it credited or removed, write to <a href="mailto:nakeepislam@gmail.com">nakeepislam@gmail.com</a> with the chapter and image; it will be corrected or removed promptly.</p></section>
  <section><h2>Virtual haemoglobin lab</h2><p>The <a href="#hb-lab">virtual electrophoresis and HPLC lab</a> uses numbers and facts only from: <b>Dacie and Lewis Practical Haematology</b>, 12th edition (Bain, Bates, Laffan, eds., Elsevier 2017), chapter 14 (main source); <b>Variant Haemoglobins: A Guide to Identification</b> (Bain, Wild, Stephens, Wiley-Blackwell 2010); and <b>Williams Hematology: The Red Cell and Its Diseases</b> (McGraw Hill 2022). Each value carries its book and page on screen. HPLC retention windows are those published for one instrument (Bio-Rad Variant II) and are approximate. All strips, gels and chromatograms are drawn by the app from these numbers; no figure, gel photograph or chromatogram from any book is reproduced, and all text is written for this edition. Values that the books do not give are marked as illustrative and await review by Ass. Prof. Abeer Mohammed.</p></section>
  <section><h2>Cell counting lab</h2><p>The fields in the <a href="#count-lab">cell counting lab</a> are composite simulations. The cells are real photographs from: Acevedo A, Merino A, Alférez S, Molina Á, Boldú L, Rodellar J. <a href="https://data.mendeley.com/datasets/snkd93bnjr/1" target="_blank" rel="noopener">A dataset for microscopic peripheral blood cell images for development of automatic recognition systems</a>, Mendeley Data V1 (2020), doi:10.17632/snkd93bnjr.1; data article in Data in Brief, doi:10.1016/j.dib.2020.105474. Licence <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Changes: cells cut out, colour-matched, resized and rearranged into simulated fields. The authors do not endorse this use. These images keep their own licence, not the licence of this book. Counting method and reference ranges: Dacie and Lewis Practical Haematology, 12th edition, pages 11, 15, 26, 27 and 85 to 87.</p></section>
  <section><h2>Virtual haemostasis lab</h2><p>The <a href="#coag-lab">virtual haemostasis lab</a> takes its reference ranges, test patterns and rules from <b>Dacie and Lewis Practical Haematology</b>, 12th edition (Bain, Bates, Laffan, eds., Elsevier 2017), chapters 2, 18, 19 and 20 (main source), and <b>Laboratory Hematology Practice</b> (Kottke-Marchant and Davis, eds., Wiley-Blackwell 2012), chapters 32 to 41. Each value carries its book and page on screen. Every patient value is an illustrative teaching value chosen to fit the book pattern, not a real result. Tubes, clot curves, mixing bars, multimer lanes and aggregation traces are drawn by the app; no figure or table from any book is reproduced. The case values await review by Ass. Prof. Abeer Mohammed.</p></section>
  <section><h2>Virtual haemolysis lab</h2><p>The <a href="#haemolysis-lab">virtual haemolysis lab</a> takes its reference ranges, test patterns and rules from <b>Dacie and Lewis Practical Haematology</b>, 12th edition (Bain, Bates, Laffan, eds., Elsevier 2017), chapters 2 and 11 to 14. Each value carries its page on screen. Every patient value is an illustrative teaching value, not a real result. Blood films, tubes and plots are drawn by the app; no figure or table from any book is reproduced. The case values await review by Ass. Prof. Abeer Mohammed.</p></section>
  <section><h2>Interactive tools</h2><p>Calculators, flowcharts, matchers and quizzes were built from the criteria and algorithms in Dr Abeer's notes, with current WHO 5th edition and ICC 2022 terms where her notes use them. They are teaching aids: always integrate the clinical picture, morphology, immunophenotype and genetics, and check local protocols before treatment decisions.</p></section>
  <section><h2>Typefaces and software</h2><ul>
    <li><b>Young Serif</b> (Bastien Sozeau), <b>Source Sans 3</b> (Adobe) and <b>IBM Plex Mono</b> (IBM): SIL Open Font License, via Google Fonts.</li>
    <li>Plain HTML, CSS and JavaScript with no external libraries; a service worker keeps chapters available offline after the first visit.</li>
  </ul></section>
  <section><h2>Edition</h2><p>Interactive Haematology Diagnosis, by <b>Ass. Prof. Abeer Mohammed</b> and <b>Ass. Prof. Islam Fathy Elnakeeb</b>. Offered free by the authors for public benefit.</p><p><a href="#home">Back to contents</a></p></section>
  </div>`+footer();
  document.title="Credits · Interactive Haematology Diagnosis";buildToc('credits');scrollTo(0,0)}

/* ---------- Atlas ---------- */
const AT={sys:'all',type:'all',src:'all',q:'',mode:'browse',quiz:null,score:[0,0]};
const AT_SYS=[['all','All systems'],['Normal blood and marrow','Normal cells'],['Red cells','Red cells'],['White cells','White cells'],['Bone marrow','Bone marrow'],['Platelets and haemostasis','Platelets and haemostasis']];
const AT_TYPE=[['all','All'],['film','Blood film'],['marrow','Bone marrow'],['lab','Lab test']];
const AT_SRC=[['all','All sources'],['abeer',"Ass. Prof. Abeer's slides"]];
const AB_TAG={ref:['Reference slide','شريحة مرجعية'],teach:['Teaching slide','شريحة تعليمية'],note:['Teaching note: best viewed with the text','ملاحظة تعليمية: تُقرأ مع الشرح']};
const abTag=a=>a.by==='abeer'&&AB_TAG[a.tag]?`<span class="ab-tag ab-${a.tag}" title="${AB_TAG[a.tag][1]}">${AB_TAG[a.tag][0]}</span>`:'';
const atQL=a=>a.by==='abeer'?a.name.split(':')[0]:a.name;
const atTxt=a=>(a.name+' '+a.cap+' '+(a.ar||'')+(a.more?' '+Object.values(a.more).join(' '):'')).toLowerCase();
function atLbCap(a){const m=a.more;return `<span class="lbcap-t" data-src="${a.src}">${abTag(a)}<b>${a.name}</b>${a.ar?` <span dir="rtl" lang="ar" class="ab-ar">${a.ar}</span>`:''}</span> ${a.cap}`+
  (m?`<dl class="ab-more"><dt>Findings</dt><dd>${m.f}</dd><dt>Differential diagnosis</dt><dd>${m.d}</dd><dt>Next tests</dt><dd>${m.t}</dd><dt>Teaching note</dt><dd>${m.n}</dd></dl>`:'')+
  ` <span class="note">${a.dx?`<a href="#diagnosis/${a.dx}">Integrated diagnosis</a> · `:''}${atChs(a)}</span>`}
function atOpen(src){const a=ATLAS.find(x=>x.src===src);if(!a)return;$('#lbImg').src=a.src;$('#lbImg').alt=a.name;$('#lbCap').innerHTML=atLbCap(a);$('#lb').hidden=false;$('#lbX').focus()}
let ATLAS=null;
async function atlas(){
  view.innerHTML='<p class="col note" style="padding-top:2rem">Loading atlas…</p>';
  try{if(!ATLAS){const r=await fetch('atlas.json');if(!r.ok)throw 0;ATLAS=await r.json()}}
  catch(e){view.innerHTML=`<div class="col"><h1>Atlas not available</h1><p>Open the atlas once while online so it is saved for offline use.</p><p><a href="#home">Back to contents</a></p></div>`;return}
  const cnt=(f)=>ATLAS.filter(f).length;
  view.innerHTML=`<div class="wide pg-hero at-hero"><div class="pg-hero-tx"><div class="eyebrow">Atlas</div><h1>Haematology atlas</h1>
    <p>Every blood film, marrow and laboratory image in the book in one place. Search or filter, tap an image to enlarge it, or test yourself with Identify.</p></div>
    <div class="pg-stats"><div><b>${ATLAS.length}</b><span>images</span></div><div><b>${cnt(a=>a.type==='film')}</b><span>blood film</span></div><div><b>${cnt(a=>a.type==='marrow')}</b><span>bone marrow</span></div><div><b>${cnt(a=>a.type==='lab')}</b><span>lab tests</span></div><div><b>${cnt(a=>a.by==='abeer')}</b><span>Ass. Prof. Abeer's slides</span></div></div>
    <div class="at-mode seg" role="tablist"><button role="tab" class="btn" data-m="browse">${hIco('atlas',18)} Browse</button><button role="tab" class="btn" data-m="quiz">${hIco('exam',18)} Identify quiz</button><a class="btn" href="#cbc-quiz">${hIco('cbc',18)} CBC first</a><a class="btn" href="#diagnosis">${hIco('dx',18)} Integrated diagnosis</a></div></div>
    <section class="wide at"><div class="at-f at-panel">
      <div class="at-search">${hIco('search',18)}<input type="search" id="atQ" placeholder="Search, e.g. spherocytes, marrow, CML" aria-label="Search the atlas"><button class="btn" data-c="reset" type="button">Reset</button></div>
      <div class="at-row"><span class="at-lbl">System</span><div class="at-chips" data-g="sys">${AT_SYS.map(([k,l])=>`<button class="chip" data-v="${k}">${l}<i>${k==='all'?ATLAS.length:cnt(a=>a.sys===k)}</i></button>`).join('')}</div></div>
      <div class="at-row"><span class="at-lbl">Specimen</span><div class="at-chips" data-g="type">${AT_TYPE.map(([k,l])=>`<button class="chip" data-v="${k}">${l}<i>${k==='all'?ATLAS.length:cnt(a=>a.type===k)}</i></button>`).join('')}</div></div>
      <div class="at-row"><span class="at-lbl">Source</span><div class="at-chips" data-g="src">${AT_SRC.map(([k,l])=>`<button class="chip" data-v="${k}">${l}<i>${k==='all'?ATLAS.length:cnt(a=>a.by===k)}</i></button>`).join('')}</div></div>
    </div><div id="atBody" aria-live="polite"></div></section>`+footer();
  const q=$('#atQ');q.value=AT.q;q.oninput=()=>{AT.q=q.value;AT.quiz=null;atDraw()};
  view.querySelector('.at').addEventListener('click',atClick);
  view.querySelector('.at-mode').onclick=e=>{const b=e.target.closest('button');if(b){AT.mode=b.dataset.m;AT.quiz=null;atDraw()}};
  document.title="Atlas · Interactive Haematology Diagnosis";buildToc('atlas');atDraw();scrollTo(0,0)}
function atList(){const t=AT.q.trim().toLowerCase();
  return ATLAS.filter(a=>(AT.sys==='all'||a.sys===AT.sys)&&(AT.type==='all'||a.type===AT.type)&&(AT.src==='all'||a.by===AT.src)&&(!t||atTxt(a).includes(t)))}
const atChs=a=>a.chs.map(c=>`<a href="#ch${c}">Chapter ${LABEL[c]||c}</a>`).join(' · ');
function atDraw(){
  view.querySelectorAll('.at-chips button').forEach(b=>b.setAttribute('aria-pressed',AT[b.parentNode.dataset.g]===b.dataset.v));
  view.querySelectorAll('.at-mode button').forEach(b=>b.setAttribute('aria-selected',AT.mode===b.dataset.m));
  const L=atList(),body=$('#atBody');
  if(AT.mode==='browse'){
    const TYL={film:'Blood film',marrow:'Bone marrow',lab:'Lab test'};
    const fig=a=>`<figure><button data-src="${a.src}"><img src="${a.src}" alt="${esc(a.name)}" loading="lazy" width="400" height="300"><em class="at-ty ty-${a.type}">${TYL[a.type]||''}</em></button><figcaption>${abTag(a)}<b>${a.name}</b>${a.ar?`<span dir="rtl" lang="ar" class="ab-ar">${a.ar}</span>`:''}<span>${a.cap}</span><small>${a.dx?`<a href="#diagnosis/${a.dx}">Integrated diagnosis</a> · `:''}${atChs(a)}</small></figcaption></figure>`;
    const grp=AT.sys==='all'&&!AT.q.trim();
    let out='';
    if(!L.length)out='<p class="at-none">No images match. Try another word or press Reset.</p>';
    else if(grp){const ord=AT_SYS.slice(1).map(x=>x[0]);L.map(a=>a.sys).forEach(k=>{if(!ord.includes(k))ord.push(k)});
      out=ord.map(k=>{const G=L.filter(a=>a.sys===k);if(!G.length)return'';const lb=(AT_SYS.find(x=>x[0]===k)||[k,k])[1];return `<section class="at-sec"><h2><span>${lb}</span><small>${G.length} image${G.length===1?'':'s'}</small><button class="btn" data-sys="${k}" type="button">Show only these</button></h2><div class="gal at-grid">${G.map(fig).join('')}</div></section>`}).join('')}
    else out=`<div class="gal at-grid">${L.map(fig).join('')}</div>`;
    body.innerHTML=`<p class="at-count"><b>${L.length}</b> image${L.length===1?'':'s'}${AT.sys!=='all'||AT.type!=='all'||AT.src!=='all'||AT.q.trim()?' match your filters':''}</p>`+out;
    return}
  if(L.length<2){body.innerHTML='<p>Choose a wider filter: Identify needs at least two images.</p>';return}
  if(!AT.quiz){const a=L[Math.floor(Math.random()*L.length)];
    const pool=ATLAS.filter(x=>x!==a&&atQL(x)!==atQL(a));const same=pool.filter(x=>x.type===a.type).sort(()=>Math.random()-.5);
    const opts=[a,...same.slice(0,3)];for(const x of pool.sort(()=>Math.random()-.5)){if(opts.length>=4)break;if(!opts.includes(x))opts.push(x)}
    AT.quiz={a,opts:opts.sort(()=>Math.random()-.5),pick:null}}
  const Z=AT.quiz,done=Z.pick!==null;
  body.innerHTML=`<div class="at-quiz"><div class="at-img"><img src="${Z.a.src}" alt="Image to identify"></div><div>
    <div class="eyebrow">What does this image show?</div>
    <div class="at-opts">${Z.opts.map((o,i)=>`<button class="btn${done?(o===Z.a?' ok':i===Z.pick?' bad':''):''}" data-o="${i}"${done?' disabled':''}>${atQL(o)}</button>`).join('')}</div>
    ${done?`<div class="verdict"><b>${Z.opts[Z.pick]===Z.a?'Correct.':'Not quite: it is '+atQL(Z.a)+'.'}</b><div class="note"><b>${Z.a.name}</b> ${Z.a.cap}</div><div class="note">${Z.a.dx?`<a href="#diagnosis/${Z.a.dx}">Integrated diagnosis</a> · `:''}${atChs(Z.a)}</div></div><button class="btn primary" data-c="next">Next image</button>`:''}
    <p class="note">Score ${AT.score[0]} of ${AT.score[1]}</p></div></div>`}
function atClick(e){const b=e.target.closest('button');if(!b)return;
  const g=b.parentNode.dataset&&b.parentNode.dataset.g;
  if(g){AT[g]=b.dataset.v;AT.quiz=null;atDraw()}
  else if(b.dataset.src)atOpen(b.dataset.src);
  else if(b.dataset.o!==undefined&&AT.quiz.pick===null){AT.quiz.pick=+b.dataset.o;AT.score[1]++;if(AT.quiz.opts[AT.quiz.pick]===AT.quiz.a)AT.score[0]++;atDraw()}
  else if(b.dataset.c==='next'){AT.quiz=null;atDraw()}
  else if(b.dataset.c==='reset'){Object.assign(AT,{sys:'all',type:'all',src:'all',q:'',quiz:null});$('#atQ').value='';atDraw()}
  else if(b.dataset.sys){AT.sys=b.dataset.sys;AT.quiz=null;atDraw();view.querySelector('.at-panel').scrollIntoView({behavior:'smooth',block:'start'})}}
$('#lbCap').addEventListener('click',e=>{if(e.target.closest('a'))$('#lb').hidden=true});

/* Focus mode: hides the side columns (desktop and tablets). Remembered on the device. */
function setFocus(on){document.body.classList.toggle('focus',on);$('#focusBtn').setAttribute('aria-pressed',on)}
$('#focusBtn').onclick=()=>{const on=!document.body.classList.contains('focus');setFocus(on);try{localStorage.setItem('focus',on?'1':'')}catch(e){}dispatchEvent(new Event('resize'))};
try{setFocus(localStorage.getItem('focus')==='1')}catch(e){}

/* Wide-screen Atlas: the open image docks beside the grid. Keep the tapped thumbnail where the eye is and mark it. */
function atMark(){const open=!$('#lb').hidden,src=$('#lbImg').getAttribute('src');view.querySelectorAll('.at-grid figure').forEach(f=>f.classList.toggle('on',open&&f.querySelector('button').dataset.src===src))}
view.addEventListener('click',e=>{const b=e.target.closest('.at-grid button[data-src]');if(!b)return;const y=b.getBoundingClientRect().top;
  setTimeout(()=>{atMark();scrollBy(0,b.getBoundingClientRect().top-y)})},true);
new MutationObserver(atMark).observe($('#lb'),{attributes:true,attributeFilter:['hidden']});
new MutationObserver(atMark).observe($('#lbImg'),{attributes:true,attributeFilter:['src']});

/* ---------- Integrated diagnosis ---------- */
let DXD=null;
async function dxLoad(){if(!DXD){const r=await fetch('dx.json');if(!r.ok)throw 0;DXD=await r.json()}if(!ATLAS){const r=await fetch('atlas.json');if(r.ok)ATLAS=await r.json()}return DXD}
const DXF={H:['▲','High'],L:['▼','Low']};
function dxLab(rows,head){return `<table class="dx-lab"><thead><tr><th>${head}</th><th>Result</th><th>Unit</th><th>Reference</th></tr></thead><tbody>${rows.map(([t,v,u,r,f])=>`<tr class="${f?'fl-'+f:''}"><td>${t}</td><td><b>${v}</b>${f?` <span class="fl" title="${DXF[f][1]}">${DXF[f][0]} ${f}</span>`:''}</td><td>${u}</td><td>${r}</td></tr>`).join('')}</tbody></table>`}
function dxThumbs(list){if(!ATLAS)return '';return `<div class="dx-th">${list.map(src=>{const a=ATLAS.find(x=>x.src===src);if(!a)return '';const ab=a.by==='abeer';
  return `<button data-src="${a.src}" class="${ab?'is-ab':''}"><img src="${a.src}" alt="${esc(a.name)}" loading="lazy" width="200" height="150"><span>${ab?`<b>Slide ${a.slide}</b> · Ass. Prof. Abeer`:esc(a.name)}</span></button>`}).join('')}</div>`}
/* Integrated diagnosis <-> FlowEdu virtual cytometer: disease id -> cytometer case(s) [case id, label] */
const DXCY={'aml-m2':[['aml','AML case']],apl:[['apl','APL case']],all:[['ball','B-ALL case'],['tall','T-ALL case']],cll:[['cll','CLL case']],hcl:[['hcl','Hairy cell leukaemia case']],plasma:[['pcm','Plasma cell myeloma case']]};
const dxCy=id=>DXCY[id]?`<div class="dx-cy"><p><b>Try it yourself.</b> Run a matching patient sample in the virtual flow cytometer: prepare the tube, gate the cells and make the diagnosis from the markers.</p>${DXCY[id].map(([c,t])=>`<a class="btn primary" href="#flowedu/cytometer/${c}">🧪 Try the case in the cytometer${DXCY[id].length>1?` · ${t}`:''}</a>`).join('')}</div>`:'';
/* Integrated diagnosis <-> virtual haemolysis lab: disease id -> lab case (same patient and blood count) */
const DXHL={hs:'hs',pkd:'pkd',g6pd:'g6pd',aiha:'waiha',cad:'cad',pnh:'pnh',ttp:'ttp'};
const dxHl=id=>DXHL[id]?`<div class="dx-cy"><p><b>Work it up yourself.</b> The same patient in the virtual haemolysis lab: film, haemolysis screen and the tests you choose.</p><a class="btn primary" href="#haemolysis-lab/${DXHL[id]}">Open this case in the haemolysis lab</a></div>`:'';
const dxUl=l=>l&&l.length?`<ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`:'';
/* A real published patient (dx.json "case"). Values and images are the article's; the wording is ours. */
const dxSrc=c=>`<a href="${c.src.url}" target="_blank" rel="noopener">${c.src.cite}</a>, <a href="${c.src.lurl}" target="_blank" rel="noopener">${c.src.lic}</a>`;
const dxCase=c=>`<div class="dx-box dx-wide dx-case" id="dx-case"><h2>Real published case</h2><p class="dx-ill dx-real">A real patient from a published report · separate from the virtual blood count above</p>
  <h3>${c.title}</h3><p><b>${c.who}.</b> ${c.story}</p>
  <table class="dx-lab"><thead><tr><th>Reported finding</th><th>Value</th></tr></thead><tbody>${c.cbc.map(([t,v])=>`<tr><td>${t}</td><td><b>${v}</b></td></tr>`).join('')}</tbody></table>
  <div class="dx-figs">${c.img.map(([s,l,t],i)=>`<figure><button type="button" data-fig="${i}" aria-label="Enlarge: ${esc(l)}"><img src="${s}" alt="${esc(l+': '+t)}" loading="lazy"></button><figcaption><b>${l}.</b> ${t}</figcaption></figure>`).join('')}</div>
  <details><summary>Show the reported diagnosis and teaching points</summary><p>${c.dx}</p><h3>What to learn</h3>${dxUl(c.learn)}<h3>Read with care</h3>${dxUl(c.care)}</details>
  <p class="note">Images: ${dxSrc(c)}; some are cropped into separate panels. Summary written for this app.</p></div>`;
function dxFig(c,i){const [s,l,t]=c.img[i];$('#lbImg').src=s;$('#lbImg').alt=l;$('#lbCap').innerHTML=`<span class="lbcap-t" data-src="${s}"><b>${l} · published case</b></span> ${t} <small class="cc">${c.src.cite}, ${c.src.lic}.</small>`;$('#lb').hidden=false;$('#lbX').focus()}
async function dxPage(id){
  view.innerHTML='<p class="col note" style="padding-top:2rem">Loading…</p>';
  try{await dxLoad()}catch(e){view.innerHTML=`<div class="col"><h1>Not available offline yet</h1><p>Open this page once while online so it is saved for offline use.</p><p><a href="#home">Back to contents</a></p></div>`;return}
  const I=DXD.items,d=id&&I.find(x=>x.id===id);
  if(!d){const gs=[...new Set(I.map(x=>x.g))];
    view.innerHTML=`<article class="col chead"><div class="eyebrow">Integrated diagnosis</div><h1>From the blood count to the diagnosis</h1>
      <p>Each disease brought together in one place: a virtual blood count, the peripheral blood film, the bone marrow and the other investigations (cytochemistry, flow cytometry, cytogenetics and molecular tests), with teaching slides, atlas images and links to the chapters and animations.</p>
      <p class="note">${I.length} diseases. Those with teaching slides are built from Ass. Prof. Abeer's slide table; the others give their textbook sources under the blood count. Virtual blood count values are hypothetical, for teaching only, not real patient data. ${I.filter(x=>x.case).length} diseases also carry a real published case with its images.</p><a class="at-cta cq-cta" href="#cbc-quiz"><span class="eyebrow">New · Interactive</span><b>CBC first: guess the diagnosis</b><span>See the blood count with the blood film, make your guess, then open the marrow and the tests if you need them.</span></a></article>
      <section class="wide dx-idx">${gs.map(g=>`<h2>${g}</h2><div class="dx-cards">${I.filter(x=>x.g===g).map(x=>`<a class="dx-card" href="#diagnosis/${x.id}"><img src="${x.slides[0]?`img/ab-s${x.slides[0]}.jpg`:x.atlas[0]}" alt="" loading="lazy" width="120" height="120"><div><b>${x.name}</b><span dir="rtl" lang="ar">${x.ar}</span><small>${x.sum}</small></div></a>`).join('')}</div>`).join('')}</section>`+footer();
    document.title='Integrated diagnosis · Interactive Haematology Diagnosis';buildToc('dx');scrollTo(0,0);return}
  const k=I.indexOf(d),pv=I[k-1],nx=I[k+1];
  const flow=(d.fpos.length||d.fneg.length)?`<div class="dx-mk">${d.fpos.map(m=>`<span class="mk pos">${m} <b>+</b></span>`).join('')}${d.fneg.map(m=>`<span class="mk neg">${m} <b>−</b></span>`).join('')}</div>`:'';
  const bm=dxThumbs(d.slides.map(n=>'img/ab-s'+n+'.jpg').concat(d.atlas).filter(s=>{const a=ATLAS&&ATLAS.find(x=>x.src===s);return a&&a.type==='marrow'})),hasBm=d.bm.length||bm.includes('<button');
  view.innerHTML=`<article class="col chead"><div class="eyebrow">Integrated diagnosis · ${d.g}</div><h1>${d.name}</h1><p class="dx-ar" dir="rtl" lang="ar">${d.ar}</p><p class="lede">${d.sum}</p>
    <nav class="dx-jump" aria-label="On this page"><a href="#dx-cbc">1 Blood count</a><a href="#dx-pb">2 Blood film</a>${hasBm?'<a href="#dx-bm">3 Bone marrow</a>':''}<a href="#dx-tests">${hasBm?4:3} Other tests</a><a href="#dx-pit">Look-alikes</a>${d.case?'<a href="#dx-case">Real case</a>':''}<a href="#dx-more">Learn more</a></nav></article>
    <section class="wide dx-grid">
    <div class="dx-box" id="dx-cbc"><h2><span class="dx-n">1</span>Virtual blood count</h2><p class="dx-ill">Hypothetical values for teaching · not real patient data</p>${dxLab(d.cbc,'Test')}${d.diff.length?dxLab(d.diff.map(([t,v,f])=>[t,v,'','',f]),'Differential and film count').replace(/<th>Unit<\/th><th>Reference<\/th>/,'<th></th><th></th>'):''}${d.coag?`<h3>Coagulation screen (urgent)</h3>`+dxLab(d.coag,'Test'):''}<p class="note">${d.cbcn}</p></div>
    <div class="dx-box" id="dx-pb"><h2><span class="dx-n">2</span>Peripheral blood film</h2>${dxUl(d.pb)}${dxThumbs(d.slides.map(n=>'img/ab-s'+n+'.jpg').concat(d.atlas).filter(s=>{const a=ATLAS&&ATLAS.find(x=>x.src===s);return a&&a.type!=='marrow'&&a.type!=='lab'}))}</div>
    ${hasBm?`<div class="dx-box" id="dx-bm"><h2><span class="dx-n">3</span>Bone marrow</h2>${dxUl(d.bm)}${bm}</div>`:''}
    <div class="dx-box" id="dx-tests"><h2><span class="dx-n">${hasBm?4:3}</span>Other investigations</h2>
      ${d.cyto.length?`<h3>Cytochemistry</h3>${dxUl(d.cyto)}`:''}
      ${flow||d.fnote?`<h3>Flow cytometry (CD markers)</h3>${flow}${d.fnote?`<p class="note">${d.fnote}</p>`:''}`:''}${dxCy(d.id)}${dxHl(d.id)}
      ${d.gen.length?`<h3>Cytogenetics and molecular</h3>${dxUl(d.gen)}`:''}
      ${d.oth.length?`<h3>Other tests</h3>${dxUl(d.oth)}`:''}
      ${dxThumbs(d.atlas.filter(s=>{const a=ATLAS&&ATLAS.find(x=>x.src===s);return a&&a.type==='lab'}))}</div>
    <div class="dx-box dx-wide" id="dx-pit"><h2>Look-alikes and teaching points</h2>${dxUl(d.pit)}</div>
    ${d.case?dxCase(d.case):''}
    <div class="dx-box dx-wide" id="dx-more"><h2>Learn more in the book</h2><ul class="dx-links">${d.chs.filter(c=>READY.includes(c)).map(c=>`<li><a href="#ch${c}">Chapter ${LABEL[c]} · ${TITLES[c]}</a></li>`).join('')}${d.more.map(([t,h])=>`<li><a href="${h}">${t}</a></li>`).join('')}${(DXCY[d.id]||[]).map(([c,t])=>`<li><a href="#flowedu/cytometer/${c}">Virtual cytometer · ${t}</a></li>`).join('')}<li><a href="#cbc-quiz">Test yourself: CBC first, guess the diagnosis</a></li><li><a href="#atlas">All atlas images</a> · <a href="#animations">All animations</a></li></ul></div>
    </section>
    <nav class="wide chnav">${pv?`<a href="#diagnosis/${pv.id}">← ${pv.name}</a>`:'<a href="#diagnosis">← All diseases</a>'}${nx?`<a href="#diagnosis/${nx.id}">${nx.name} →</a>`:'<a href="#diagnosis">All diseases →</a>'}</nav>`+footer();
  view.querySelector('.dx-grid').addEventListener('click',e=>{const b=e.target.closest('button[data-src]');if(b)atOpen(b.dataset.src);const f=e.target.closest('button[data-fig]');if(f)dxFig(d.case,+f.dataset.fig)});
  view.querySelector('.dx-jump').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();const t=document.getElementById(a.getAttribute('href').slice(1));if(t)t.scrollIntoView({behavior:'smooth'})});
  document.title=`${d.name} · Integrated diagnosis`;buildToc('dx');crumbs([['Contents','#home'],['Integrated diagnosis','#diagnosis'],[d.name]]);scrollTo(0,0)}
/* ---------- CBC first: guess the diagnosis (built only from dx.json; no new clinical content) ----------
   Options: the right disease + look-alikes. Look-alike names below are taken word for word from each disease's
   own "Look-alikes and teaching points" list (dx.json pit) or are other diseases of the same pilot. */
const CQORD=['cml','sickle','aml-m2','cll','thal','apl','hcl','he','all','aml-m5','plasma','aml-m6','aml-m7','hs','megaloblastic','pnh','ida','ttp','aiha','pkd','cad','g6pd','pv','burkitt','aplastic','et','mds','mcl','cmml','pmf'];
const CQLA={'aml-m2':['MDS','AML M4'],apl:['all','aml-m5'],'aml-m5':['Burkitt leukaemia'],'aml-m6':['Severe megaloblastic anaemia','aml-m7'],'aml-m7':['aml-m5','apl'],
  all:['cll'],cll:['all','Leukaemic mantle cell lymphoma'],plasma:['Reactive plasmacytosis'],hcl:['Splenic marginal zone lymphoma'],
  cml:['Leukaemoid reaction','Atypical CML and CNL'],sickle:['thal','he'],thal:['Iron deficiency','sickle'],he:['Iron deficiency','Megaloblastic anaemia'],
  ida:['thal','Anaemia of chronic disease'],megaloblastic:['Myelodysplastic syndrome','aiha'],hs:['aiha','he'],g6pd:['Unstable haemoglobin','Oxidant drug haemolysis'],pkd:['hs','g6pd'],
  aiha:['hs','cad'],cad:['aiha','Paroxysmal cold haemoglobinuria'],pnh:['Paroxysmal cold haemoglobinuria','Mechanical (prosthetic valve) haemolysis'],ttp:['Mechanical (prosthetic valve) haemolysis','aiha'],
  pv:['et','pmf'],et:['Reactive thrombocytosis','pmf'],pmf:['cml','et'],mds:['megaloblastic','aplastic'],cmml:['cml','aml-m5'],aplastic:['mds','megaloblastic'],
  burkitt:['all','High-grade B-cell lymphoma'],mcl:['cll','hcl']};
/* left out of the opening film: labelled drawing, supravital preparations, and near-identical second copies */
const CQNOPIC=/sim-thal-splenectomy|hbh-inclusions|heinz-bodies|cc-pseudo-pelger|cc-m2-sickle/;
const CQK='quiz-cbcfirst';
const cqRd=()=>{try{return JSON.parse(lsGet(CQK,'{}'))||{}}catch(e){return {}}};
function cqOpts(d,I){const pool=[...(CQLA[d.id]||[])];I.filter(x=>x.g===d.g&&x.id!==d.id).sort(()=>Math.random()-.5).forEach(x=>pool.push(x.id));I.filter(x=>x.g!==d.g&&x.id!==d.id).forEach(x=>pool.push(x.id));
  const o=[d.id];pool.forEach(p=>{if(o.length<4&&!o.includes(p))o.push(p)});
  for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]]}return o}
async function cbcQuiz(n){
  view.innerHTML='<p class="col note" style="padding-top:2rem">Loading…</p>';
  try{await dxLoad()}catch(e){view.innerHTML=`<div class="col"><h1>Not available offline yet</h1><p>Open this page once while online so it is saved for offline use.</p><p><a href="#home">Back to contents</a></p></div>`;return}
  const I=DXD.items,ids=CQORD.filter(x=>I.some(d=>d.id===x)).concat(I.map(d=>d.id).filter(x=>!CQORD.includes(x)));
  const R=cqRd(),done=ids.filter(x=>R[x]&&R[x].b),pts=done.reduce((a,x)=>a+R[x].b,0);
  if(!n||!ids[n-1]){
    view.innerHTML=`<article class="col chead"><div class="eyebrow">Integrated diagnosis · Interactive</div><h1>CBC first: guess the diagnosis</h1>
      <p>Each case starts with the blood count and the blood film together. Make your guess. A wrong guess opens the next clue: the bone marrow and the other tests.</p>
      <p class="note">Score per case: <b>3</b> from the blood count and film, <b>1</b> after the marrow and tests.All values are hypothetical, for teaching only, not real patient data (the same teaching patterns as the <a href="#diagnosis">Integrated diagnosis</a> pages). Scores stay on this device.</p></article>
      <section class="wide cq-idx"><div class="pg-tiles"><div><b>${done.length}<small>/${ids.length}</small></b><span>cases solved</span></div><div><b>${pts}<small>/${ids.length*3}</small></b><span>best points</span></div></div>
      <div class="cq-cards">${ids.map((x,k)=>{const r=R[x];return `<a class="cq-card${r&&r.b?' on':''}" href="#cbc-quiz/${k+1}"><b>Case ${k+1}</b><span>${r?'★'.repeat(r.b)+'☆'.repeat(3-r.b)+` · ${esc(I.find(d=>d.id===x).name)}`:'Not tried yet'}</span></a>`}).join('')}</div>
      <p><a class="btn primary" href="#cbc-quiz/${(ids.findIndex(x=>!(R[x]&&R[x].b))+1)||1}">${done.length<ids.length?'Start the next unsolved case':'Play again from case 1'}</a></p></section>`+footer();
    document.title='CBC first · Interactive Haematology Diagnosis';buildToc('dx');crumbs([['Contents','#home'],['Integrated diagnosis','#diagnosis'],['CBC first']]);scrollTo(0,0);return}
  const d=I.find(x=>x.id===ids[n-1]),opts=cqOpts(d,I),S={st:1,wrong:[],end:false,win:0};
  const lbl=o=>{const x=I.find(y=>y.id===o);return x?x.name:o};
  const atl=f=>d.slides.map(s=>'img/ab-s'+s+'.jpg').concat(d.atlas).filter(s=>{const a=ATLAS&&ATLAS.find(x=>x.src===s);return a&&f(a)});
  const pics=list=>list.length?`<div class="cq-pics">${list.map(s=>`<img src="${s}" alt="Film image for this case" loading="lazy" width="200" height="150">`).join('')}</div>`:'';
  const stage1=`<div class="dx-box" id="cq1"><h2><span class="dx-n">1</span>Blood count</h2><p class="dx-ill">Hypothetical values for teaching · not real patient data</p>${dxLab(d.cbc,'Test')}${d.coag?`<h3>Coagulation screen</h3>`+dxLab(d.coag,'Test'):''}</div>`;
  /* qpb/qdiff: same film findings as pb/diff with disease names taken out, for the quiz only */
  const diff=d.qdiff||d.diff;
  const stage2=()=>`<div class="dx-box" id="cq2"><h2><span class="dx-n">2</span>Differential count and blood film</h2>${diff.length?dxLab(diff.map(([t,v,f])=>[t,v,'','',f]),'Differential and film count').replace(/<th>Unit<\/th><th>Reference<\/th>/,'<th></th><th></th>'):''}${dxUl(d.qpb||d.pb)}${S.end?'':pics(atl(a=>a.type!=='marrow'&&a.type!=='lab'&&!CQNOPIC.test(a.src)))}</div>`;
  const flow=()=>(d.fpos.length||d.fneg.length)?`<div class="dx-mk">${d.fpos.map(m=>`<span class="mk pos">${m} <b>+</b></span>`).join('')}${d.fneg.map(m=>`<span class="mk neg">${m} <b>−</b></span>`).join('')}</div>`:'';
  const stage3=()=>`<div class="dx-box" id="cq3"><h2><span class="dx-n">3</span>Bone marrow and other tests</h2>${dxUl(d.bm)}${S.end?'':pics(atl(a=>a.type==='marrow'))}
    ${d.cyto.length?`<h3>Cytochemistry</h3>${dxUl(d.cyto)}`:''}${flow()?`<h3>Flow cytometry</h3>${flow()}`:''}${d.gen.length?`<h3>Cytogenetics and molecular</h3>${dxUl(d.gen)}`:''}${d.oth.length?`<h3>Other tests</h3>${dxUl(d.oth)}`:''}</div>`;
  const draw=()=>{const ask=S.end?'':`<div class="dx-box dx-wide cq-ask" id="cqAsk"><h2>${S.st===1?'Your diagnosis from the blood count and film?':'Last chance: your diagnosis?'}</h2>
      ${S.wrong.length?`<p class="note">Not ${S.wrong.map(w=>'<b>'+esc(lbl(w))+'</b>').join(', ')}. Here are the marrow and the other tests.</p>`:''}
      <div class="opts">${opts.map(o=>`<button class="opt${S.wrong.includes(o)?' wrong':''}" data-o="${esc(o)}"${S.wrong.includes(o)?' disabled':''}>${esc(lbl(o))}</button>`).join('')}</div></div>`;
    const res=S.end?`<div class="dx-box dx-wide cq-res" id="cqRes"><div class="verdict"><b>${S.win?`${'★'.repeat(S.win)}${'☆'.repeat(3-S.win)} Correct${S.win===3?' from the blood count and film':' after the marrow and tests'}.`:'Not this time.'}</b> The diagnosis is <b>${d.name}</b>.<div class="note">${d.sum}</div></div>
      <h3>About this blood count</h3><p class="note">${d.cbcn}</p>
      <h3>Look-alikes and teaching points</h3>${dxUl(d.pit)}
      <h3>Images of this disease</h3>${dxThumbs(d.slides.map(s=>'img/ab-s'+s+'.jpg').concat(d.atlas))}
      <div class="fc-nav" style="justify-content:flex-start"><a class="btn primary" href="#cbc-quiz/${n<ids.length?n+1:1}">Next case →</a><a class="btn" href="#diagnosis/${d.id}">Open the full ${esc(d.name)} page</a><a class="btn" href="#cbc-quiz">All cases</a></div></div>`:'';
    view.innerHTML=`<article class="col chead"><div class="eyebrow">CBC first · Case ${n} of ${ids.length}</div><h1>${S.end?esc(d.name):'Guess the diagnosis'}</h1>${S.end?'':'<p class="lede">Read the blood count with the blood film. A wrong guess opens the marrow and the other tests.</p>'}</article>
      <section class="wide dx-grid cq"><div class="cq-ev">${stage1}${stage2()}${S.st>=2||S.end?stage3():''}</div><div class="cq-side">${ask}${res}</div></section>
      <nav class="wide chnav">${n>1?`<a href="#cbc-quiz/${n-1}">← Case ${n-1}</a>`:'<a href="#cbc-quiz">← All cases</a>'}${n<ids.length?`<a href="#cbc-quiz/${n+1}">Case ${n+1} →</a>`:'<a href="#cbc-quiz">All cases →</a>'}</nav>`+footer();
    crumbs([['Contents','#home'],['Integrated diagnosis','#diagnosis'],['CBC first','#cbc-quiz'],['Case '+n]]);view.querySelector('.cq').addEventListener('click',clk)};
  const finish=w=>{S.end=true;S.win=w;const R=cqRd(),o=R[d.id]||{b:0,t:0};o.t++;o.b=Math.max(o.b,w);R[d.id]=o;lsSet(CQK,JSON.stringify(R));draw();const t=$('#cqRes');if(t)t.scrollIntoView({behavior:'smooth',block:'start'})};
  function clk(e){
    const b=e.target.closest('button.opt[data-o]');if(b){const o=b.dataset.o;if(o===d.id){finish(S.st===1?3:1);return}
      S.wrong.push(o);if(S.st>=2){finish(0);return}S.st++;draw();const t=$('#cq3');if(t)t.scrollIntoView({behavior:'smooth',block:'start'});return}
    /* film pictures enlarge in place: the atlas viewer would show the caption, which names the disease */
    const im=e.target.closest('.cq-pics img');if(im){im.classList.toggle('big');return}
    const t=e.target.closest('button[data-src]');if(t)atOpen(t.dataset.src)}
  draw();document.title=`CBC first · Case ${n}`;buildToc('dx');scrollTo(0,0)}

/* ---------- videos ---------- */
/* YouTube player UI + preferred caption language follow the viewer's browser language (en fallback).
   Captions are NOT forced on (no cc_load_policy); audio track is chosen by the viewer in the gear. */
function ytLang(){const l=((navigator.languages&&navigator.languages[0])||navigator.language||'en').toLowerCase().split('-')[0];return /^[a-z]{2,3}$/.test(l)?l:'en'}
function video(v){
  const id=v.dataset.video, t=v.dataset.title, list=v.dataset.list, sub=v.dataset.sub||'';
  if(!id&&list){v.dataset.pl='1'}
  if(!id&&!list){v.classList.add('pending');v.innerHTML=`<div class="frame"><div>Video slot: <b>${t}</b><br>Dr Abeer's lecture video will play here.</div></div>`;return}
  const PLO=!id;const q=list?`&list=${list}`:'';const wurl=PLO?`https://www.youtube.com/playlist?list=${list}`:`https://www.youtube.com/watch?v=${id}${q}`;
  v.innerHTML=`<div class="frame">${PLO?'':`<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.35" onerror="this.remove()">`}<button class="play" style="position:relative" aria-label="Play ${t}"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="31" fill="rgba(0,0,0,.35)" stroke="#fff" stroke-width="2"/><path d="M26 20 L46 32 L26 44z" fill="#fff"/></svg><span>Play here</span></button></div>
  <div class="cap"><div><b>${t}</b>${sub?`<br><span>${sub}</span>`:''}</div><a href="${wurl}" target="_blank" rel="noopener">Open on YouTube</a></div>
  <p class="yt-tip"><span>English audio and subtitles: tap the ⚙ settings gear in the player &gt; Audio track / Subtitles.</span> <span dir="rtl" lang="ar">للصوت والترجمة بالإنجليزي: اضغط ترس الإعدادات ⚙ في الفيديو ثم Audio track / Subtitles.</span></p>`;
  const blocked=/claude|anthropic/.test(location.hostname)||[...(location.ancestorOrigins||[])].some(o=>/claude\.ai/.test(o))||location.protocol==='file:';
  if(blocked){const b=v.querySelector('.play');const a=document.createElement('a');a.className='play';a.style.position='relative';a.style.textDecoration='none';a.href=wurl;a.target='_blank';a.rel='noopener';a.innerHTML=b.innerHTML;a.querySelector('span').textContent=location.protocol==='file:'?'Watch on YouTube (in-page playback works once the book is online)':'Watch on YouTube (this preview cannot play videos inside the page)';b.replaceWith(a);return}
  v.querySelector('.play').onclick=()=>{
    if(!navigator.onLine){v.querySelector('.play span').textContent='You are offline. Connect to watch.';return}
    const lg=ytLang(),P=`autoplay=1&rel=0&playsinline=1&controls=1&fs=1&hl=${lg}&cc_lang_pref=${lg}`;
    v.querySelector('.frame').innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${PLO?'videoseries?list='+list+'&'+P:id+'?'+P+q}" title="${t}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; accelerometer; gyroscope; clipboard-write; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`};
}

/* ---------- widgets ---------- */
const W={};
const data=w=>w._data||JSON.parse(document.getElementById(w.dataset.src).textContent);

W.cascade=function(){
  const N={
   XII:{x:90,y:70,c:'intr',name:'Factor XII',alt:'Hageman factor',d:{Gene:'Chromosome 5 (long arm)',Activation:'Contact with negatively charged / rough surfaces; cleaved into a 52 kDa surface-binding and a 28 kDa active fragment',Action:'Converts prekallikrein to kallikrein; with XI forms the contact activation product; enhances V and VIII activation with traces of thrombin; activates fibrinolysis','Clinical note':'Deficiency prolongs APTT but does not cause bleeding'}},
   XI:{x:170,y:150,c:'intr',name:'Factor XI',alt:'Plasma thromboplastin antecedent',d:{Gene:'Chromosome 4',Synthesis:'Liver',Activation:'Thrombin, XIIa and XIa itself','Half-life':'52 hours',Action:'Activates factor IX',Inactivation:'Protein Z dependent inhibitor'}},
   IX:{x:250,y:230,c:'intr',name:'Factor IX',alt:'Christmas factor (vitamin K dependent)',d:{Gene:'X chromosome',Activation:'TF–VIIa complex or XIa','Half-life':'1 day',Action:'With VIIIa, phospholipid and Ca²⁺ forms the intrinsic tenase, which activates X',Inhibition:'Antithrombin','Clinical note':'Deficiency = haemophilia B'}},
   VIII:{x:130,y:300,c:'cof',name:'Factor VIII',alt:'Antihaemophilic factor',d:{Gene:'X chromosome',Synthesis:'Liver and endothelial cells',Carrier:'Circulates bound to VWF','Half-life':'12 hours',Activation:'Thrombin releases it from VWF and cleaves it',Action:'Cofactor in the intrinsic tenase',Inactivation:'Activated protein C at Arg336 and Arg562','Clinical note':'Deficiency = haemophilia A'}},
   VII:{x:540,y:150,c:'extr',name:'Factor VII',alt:'Proconvertin, stable factor (vitamin K dependent)',d:{Gene:'Chromosome 13',Activation:'Tissue factor','Half-life':'5 hours (shortest of the vitamin K factors)','TF–VIIa actions':'Activates X, IX, XI and more VII',Inhibition:'TFPI','Clinical note':'First factor to fall on warfarin, so the PT/INR rises early'}},
   TF:{x:540,y:240,c:'cof',name:'Tissue factor',alt:'Formerly factor III, thromboplastin (CD142)',d:{Sites:'Adventitial cells, skin, organ surfaces, smooth muscle; on endothelium and monocytes only when stimulated by cytokines',Structure:'Glycoprotein with phospholipid; cell-surface and soluble forms',Action:'Binds and activates VII to form the TF–VIIa complex that starts coagulation in vivo'}},
   X:{x:330,y:400,c:'comm',name:'Factor X',alt:'Stuart–Prower factor (vitamin K dependent)',d:{Gene:'Chromosome 13 (long arm)',Synthesis:'Liver',Activation:'Extrinsic tenase (TF–VIIa) or intrinsic tenase (IXa–VIIIa)','Half-life':'2 days',Action:'With Va, phospholipid and Ca²⁺ forms prothrombinase; can activate V',Inactivation:'Protein Z dependent inhibitor (needs protein Z)'}},
   V:{x:510,y:470,c:'cof',name:'Factor V',alt:'Proaccelerin, labile factor',d:{Gene:'Chromosome 1',Synthesis:'Liver','Half-life':'12–36 hours',Activation:'Thrombin or Xa; can act unactivated at the very start',Action:'Cofactor in prothrombinase',Inactivation:'Activated protein C at Arg306, Arg506, Arg679','Clinical note':'Factor V Leiden (Arg506Gln) resists APC → thrombophilia'}},
   II:{x:330,y:470,c:'comm',name:'Factor II',alt:'Prothrombin → thrombin',d:{Gene:'Chromosome 11',Synthesis:'Liver','Half-life':'3 days',Activation:'Prothrombinase (Xa, Va, phospholipid, Ca²⁺) releasing fragment 1.2',Procoagulant:'Activates fibrinogen, V, VIII, XI, XIII and platelets (PAR, GPIb, GPV)',Anticoagulant:'With thrombomodulin activates protein C; activates TAFI'}},
   I:{x:330,y:540,c:'comm',name:'Factor I',alt:'Fibrinogen → fibrin',d:{Gene:'Chromosome 4','Normal range':'200–400 mg/dL','Half-life':'4 days',Structure:'340 kDa dimer of Aα, Bβ and γ chains; central E and outer D domains',Activation:'Thrombin releases fibrinopeptides A and B → fibrin monomers polymerise',Other:'Acute phase protein; plasma viscosity'}},
   XIII:{x:510,y:540,c:'cof',name:'Factor XIII',alt:'Fibrin stabilising factor',d:{Sites:'Plasma (α2β2 tetramer), platelets and monocytes (α2)',Activation:'Thrombin with Ca²⁺','Half-life':'5–9 days',Action:'Cross-links fibrin by lysine–glutamine bonds; links fibrin to fibronectin','Clinical note':'Deficiency gives delayed bleeding with normal PT and APTT'}},
   CLOT:{x:330,y:610,c:'comm',name:'Stable fibrin clot',alt:'Cross-linked fibrin',d:{Result:'Cross-linked fibrin anchored to platelet GPIIb/IIIa, then retracted',Removal:'Plasmin digests it to D-dimers'}},
  };
  const LBL={CLOT:'Clot',TF:'TF'};
  const E=[['XII','XI'],['XI','IX'],['IX','X'],['VIII','X',1],['VII','X'],['TF','VII',1],['VII','IX',0,'cb'],['X','II'],['V','II',1],['II','I'],['I','CLOT'],['XIII','CLOT'],['II','V',0,'fb'],['II','VIII',0,'fb'],['II','XI',0,'fb'],['II','XIII',0,'fb']];
  const W=74,H=34;
  const svgNS='http://www.w3.org/2000/svg';
  function el(t,a){const e=document.createElementNS(svgNS,t);for(const k in a)e.setAttribute(k,a[k]);return e}
  function edgePath(a,b){const A=N[a],B=N[b];let x1=A.x,y1=A.y,x2=B.x,y2=B.y;
    const dx=x2-x1,dy=y2-y1;const s=Math.min(Math.abs((W/2+4)/(dx||1e-6)),Math.abs((H/2+4)/(dy||1e-6)));
    const sx=x1+dx*s,sy=y1+dy*s,ex=x2-dx*s,ey=y2-dy*s;return `M${sx},${sy} L${ex},${ey}`}
  const eg=$('#edges'),ng=$('#nodes');
  E.forEach(([a,b,cof,kind])=>{
    let d=edgePath(a,b);
    if(kind==='fb'){const A=N[a],B=N[b];const mx=(A.x+B.x)/2+(B.x>A.x?40:-60),my=(A.y+B.y)/2;
      const p=edgePath(a,b).split(/[ML, ]+/).filter(Boolean).map(Number);d=`M${p[0]},${p[1]} Q${mx},${my} ${p[2]},${p[3]}`}
    const pth=el('path',{d,class:'edge'+(kind==='fb'?' fb':''),'marker-end':kind==='fb'?'url(#arr)':'url(#ar)'});
    if(cof)pth.setAttribute('stroke-dasharray','2 4');
    if(kind==='cb')pth.setAttribute('stroke-dasharray','6 4');
    pth.dataset.a=a;pth.dataset.b=b;pth.dataset.kind=kind||'';eg.appendChild(pth)});
  Object.entries(N).forEach(([k,v])=>{
    const g=el('g',{class:'node '+v.c,tabindex:0,role:'button','aria-label':v.name});g.dataset.k=k;
    g.appendChild(el('rect',{x:v.x-W/2,y:v.y-H/2,width:W,height:H,rx:8}));
    const t=el('text',{x:v.x,y:v.y});t.textContent=LBL[k]||k;g.appendChild(t);
    g.onclick=()=>select(k);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(k)}};ng.appendChild(g)});
  /* contact labels */
  const ct=el('text',{x:24,y:112,class:'zone'});ct.textContent='PK · HMWK';ng.appendChild(ct);
  /* inhibitors */
  const INH={VII:'TFPI',X:'AT · TFPI',IX:'AT',II:'AT',V:'APC + S',VIII:'APC + S'};
  Object.entries(INH).forEach(([k,lab])=>{const v=N[k];const t=el('text',{x:v.x+W/2+6,y:v.y-6});t.textContent='⊣ '+lab;$('#inh').appendChild(t)});
  const TEST={XII:'APTT',XI:'APTT',IX:'APTT',VIII:'APTT',VII:'PT',TF:'PT',X:'PT + APTT',V:'PT + APTT',II:'PT + APTT',I:'PT + APTT',XIII:'neither'};
  Object.entries(TEST).forEach(([k,lab])=>{const v=N[k];const t=el('text',{x:v.x+W/2+6,y:v.y+12});t.textContent=lab;
    t.style.fill=lab==='APTT'?'var(--intr)':lab==='PT'?'var(--extr)':lab==='neither'?'var(--ink-2)':'var(--comm)';$('#tests').appendChild(t)});
  const STAGES={
   classic:{t:'Classical model',d:'The in-vitro view behind the PT and APTT. Intrinsic (XII → XI → IX + VIII) and extrinsic (TF–VII) pathways meet at factor X, then the common pathway (X + V → thrombin → fibrin → XIII) builds the clot.',on:null},
   init:{t:'1 · Initiation',d:'On tissue-factor-bearing cells. TF–VIIa activates X and IX. The little Xa made is quickly blocked by TFPI and antithrombin, so only a trace of thrombin forms: not enough to clot fibrinogen.',on:['TF','VII','X','IX','II'],edges:['TF>VII','VII>X','VII>IX','X>II']},
   amp:{t:'2 · Amplification',d:'The trace of thrombin activates platelets and factors V, XI and XIII, and frees VIII from VWF. The platelet surface is now primed.',on:['II','V','VIII','XI','XIII'],edges:['II>V','II>VIII','II>XI','II>XIII']},
   prop:{t:'3 · Propagation',d:'On activated platelets: IXa + VIIIa (tenase) make large amounts of Xa; Xa + Va (prothrombinase) produce the thrombin burst. Fibrin forms and XIIIa cross-links it.',on:['IX','VIII','X','V','II','I','XIII','CLOT','XI'],edges:['XI>IX','IX>X','VIII>X','X>II','V>II','II>I','I>CLOT','XIII>CLOT']}
  };
  let mode='classic';
  function setMode(m){mode=m;
    [['mClassic','classic'],['mInit','init'],['mAmp','amp'],['mProp','prop']].forEach(([id,k])=>$('#'+id).setAttribute('aria-pressed',k===m));
    const s=STAGES[m];
    document.querySelectorAll('.node').forEach(g=>{const k=g.dataset.k;g.classList.toggle('dim',!!s.on&&!s.on.includes(k));g.classList.toggle('hot',!!s.on&&s.on.includes(k))});
    document.querySelectorAll('.edge').forEach(p=>{const key=p.dataset.a+'>'+p.dataset.b;
      if(!s.on){p.classList.toggle('dim',p.dataset.kind==='cb'||p.dataset.kind==='fb');}
      else p.classList.toggle('dim',!s.edges.includes(key))});
    $('#stage').innerHTML=`<b>${s.t}</b><br>${s.d}`}
  $('#mClassic').onclick=()=>setMode('classic');$('#mInit').onclick=()=>setMode('init');$('#mAmp').onclick=()=>setMode('amp');$('#mProp').onclick=()=>setMode('prop');
  $('#tTest').onchange=e=>$('#cSvg').classList.toggle('show-test',e.target.checked);
  $('#tInh').onchange=e=>$('#cSvg').classList.toggle('show-inh',e.target.checked);
  function select(k){const v=N[k];
    document.querySelectorAll('.node').forEach(g=>g.classList.toggle('sel',g.dataset.k===k));
    $('#info').innerHTML=`<div class="eyebrow">${{intr:'Intrinsic pathway',extr:'Extrinsic pathway',comm:'Common pathway',cof:'Cofactor'}[v.c]}</div><h3>${v.name}</h3><div class="note">${v.alt}</div><dl>${Object.entries(v.d).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`}
  setMode('classic');select('X');
};

/* gallery + lightbox */
W.gallery=function(w){const G=data(w);
  w.innerHTML=G.map((g,i)=>`<button data-i="${i}"><img src="${g.src}" alt="${esc(g.cap.replace(/<[^>]+>/g,''))}" loading="lazy" width="400" height="300"><span>${g.cap}</span></button>`).join('');
  w.onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=G[b.dataset.i];$('#lbImg').src=g.src;$('#lbImg').alt=g.cap.replace(/<[^>]+>/g,'');$('#lbCap').innerHTML=g.cap;$('#lb').hidden=false;$('#lbX').focus()}};
document.addEventListener('click',e=>{const im=e.target.closest('.lec figure img');if(!im)return;$('#lbImg').src=im.getAttribute('src');$('#lbImg').alt=im.alt;const c=im.closest('figure').querySelector('figcaption');$('#lbCap').innerHTML=c?c.innerHTML:'';$('#lb').hidden=false;$('#lbX').focus()});
$('#lbX').onclick=()=>$('#lb').hidden=true;$('#lb').onclick=e=>{if(e.target.id==='lb')$('#lb').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape')$('#lb').hidden=true});

/* warfarin */
W.warfarin=function(w){
  const HL=[['Factor VII',5],['Protein C',6,'pc'],['Factor IX',24],['Factor X',48],['Prothrombin (II)',72]];
  const hrs=w.querySelector('#hrs');
  function calc(){const h=+hrs.value;w.querySelector('#hrsOut').textContent=h<48?h+' h':h+' h ('+(h/24).toFixed(1)+' days)';
    const vals=HL.map(([n,t,c])=>[n,100*Math.pow(.5,h/t),c]);
    w.querySelector('#bars').innerHTML=vals.map(([n,v,c])=>`<div class="brow ${c||''}"><span>${n}</span><div class="t"><div class="f" style="width:${v.toFixed(1)}%"></div></div><span class="v">${v<1?'<1':v.toFixed(0)}%</span></div>`).join('');
    const II=vals[4][1],VII=vals[0][1],PC=vals[1][1];let msg;
    if(h===0)msg='Start of treatment: all factors at their baseline.';
    else if(II>50)msg=`<b>Not yet protected.</b> Factor VII (${VII.toFixed(0)}%) has fallen, so the INR is already rising, but prothrombin is still ${II.toFixed(0)}%. Protein C (${PC.toFixed(0)}%) has fallen too, which can briefly make the patient <b>more</b> prone to clotting. This is why heparin is overlapped.`;
    else if(II>25)msg=`<b>Partly anticoagulated.</b> Prothrombin is ${II.toFixed(0)}%. Keep the heparin overlap going until the INR has been in range for at least 24 hours.`;
    else msg=`<b>Full warfarin effect.</b> Prothrombin is down to ${II.toFixed(0)}%, so all four vitamin K dependent factors are low. Heparin can usually stop once the INR is in range for 24 hours.`;
    w.querySelector('#verdict').innerHTML=msg}
  hrs.oninput=calc;calc()};

/* MCQ engine */
function mcq(box,items,onAnswer,saved){
  box.innerHTML='';items.forEach((q,i)=>{
    const d=document.createElement('div');d.className='step';
    d.innerHTML=`${q.stage?`<div class="eyebrow">${q.stage}</div>`:`<div class="qn">Question ${i+1} of ${items.length}</div>`}${q.scene?`<p>${q.scene}</p>`:''}<p><b>${q.q}</b></p><div class="opts">${q.o.map((o,j)=>`<button class="opt" data-j="${j}">${o}</button>`).join('')}</div><div class="expl" hidden></div>`;
    const answer=(j)=>{d.querySelectorAll('.opt').forEach((b,k)=>{b.disabled=true;if(k===q.a)b.classList.add('right');else if(k===j)b.classList.add('wrong')});
      const ex=d.querySelector('.expl');ex.innerHTML=(j===q.a?'<b>Correct.</b> ':'<b>Not quite.</b> ')+q.e;ex.hidden=false;onAnswer&&onAnswer(i,j)};
    d.querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.j));
    if(saved&&saved[i]!=null)answer(saved[i]);
    box.appendChild(d)})}
W.case=function(w){const CASE=data(w);const ans=[];
  function render(upTo){mcq(w,CASE.slice(0,upTo),(i,j)=>{ans[i]=j;if(i===upTo-1&&upTo<CASE.length)setTimeout(()=>render(upTo+1),300)},ans.slice())}
  render(1)};
W.quiz=function(w){const Q=data(w),key=w.dataset.key;let qs=[];try{qs=JSON.parse(store.get(key)||'[]')}catch(e){qs=[]}
  const bar=document.createElement('div');bar.className='score';bar.innerHTML='<span class="qn"></span><button class="btn">Start again</button>';w.before(bar);
  const sc=()=>{const done=qs.filter(x=>x!=null).length,right=qs.filter((x,i)=>x===Q[i].a).length;store.set('qres-'+key,JSON.stringify({r:right,d:done,t:Q.length,ts:Date.now()}));bar.firstChild.textContent=done?`Score ${right} / ${done} answered (of ${Q.length})`:`${Q.length} questions`};
  const render=()=>{mcq(w,Q,(i,j)=>{qs[i]=j;store.set(key,JSON.stringify(qs));sc()},qs.slice());sc()};
  bar.lastChild.onclick=()=>{qs=[];store.set(key,'[]');render()};render()};

/* ---------- Chapter 29: first-line screen interpreter ---------- */
W.screen=function(w){
  const T=[ // PT, APTT, TT, Fib, Plt  (N, H=prolonged/high, L=low, '*'=either)
   {p:['N','N','N','N','N'],c:['Normal haemostasis','Platelet dysfunction','Vascular causes','Factor XIII deficiency','Mild factor deficiency','Mild von Willebrand disease','Disorders of fibrinolysis'],n:'First-line tests do not detect platelet function, vessel, FXIII or fibrinolytic defects. If the bleeding history is convincing, go to second-line tests.'},
   {p:['H','N','N','N','N'],c:['Factor VII deficiency','Early oral anticoagulant therapy','Lupus anticoagulant (some reagents)','Mild deficiency of II, V or X'],n:'Isolated PT prolongation points to factor VII, the factor with the shortest half-life.'},
   {p:['N','H','N','N','N'],c:['Deficiency of VIII, IX, XI, XII, prekallikrein or HMWK','Von Willebrand disease (low VIII)','Lupus anticoagulant','Mild deficiency of II, V or X'],n:'Do a mixing study next. XII, prekallikrein and HMWK deficiency prolong the APTT without bleeding.'},
   {p:['H','H','N','N','N'],c:['Vitamin K deficiency or malabsorption','Oral anticoagulant therapy','Deficiency of V, X or II','Multiple factor deficiency (liver disease)','Combined V + VIII deficiency'],n:'Both pathways meet at the common pathway, or several factors are low.'},
   {p:['*','H','H','N','N'],c:['Heparin (large dose)'],n:'TT is very sensitive to heparin. Confirm with a reptilase time (normal with heparin) or protamine correction.'},
   {p:['H','H','H','L','N'],c:['Liver disease','Fibrinogen deficiency or dysfibrinogenaemia','Hyperfibrinolysis'],n:'Low or abnormal fibrinogen prolongs every clotting-based test.'},
   {p:['H','H','H','L','L'],c:['Disseminated intravascular coagulation','Massive transfusion','Acute liver disease'],n:'Consumption of factors and platelets. Check D-dimer and the blood film for schistocytes.'},
   {p:['N','N','N','N','L'],c:['Thrombocytopenia'],n:'Check the film first to exclude pseudothrombocytopenia (EDTA clumping).'}
  ];
  const F=[['PT','H'],['APTT','H'],['TT','H'],['Fibrinogen','L'],['Platelets','L']];
  const st=['N','N','N','N','N'];
  w.innerHTML=`<div class="scr-in">${F.map(([n,ab],i)=>`<div class="scr-f"><span>${n}</span><div class="seg" role="group" aria-label="${n}"><button data-i="${i}" data-v="N" aria-pressed="true">Normal</button><button data-i="${i}" data-v="${ab}" aria-pressed="false">${ab==='H'?(i<3?'Prolonged':'High'):'Low'}</button></div></div>`).join('')}</div><div class="scr-out" aria-live="polite"></div>`;
  function out(){const hits=T.filter(r=>r.p.every((v,i)=>v==='*'||v===st[i]));
    w.querySelector('.scr-out').innerHTML=hits.length?hits.map(h=>`<div class="verdict"><b>Consider:</b><ul>${h.c.map(x=>`<li>${x}</li>`).join('')}</ul><div class="note">${h.n}</div></div>`).join(''):
      `<div class="verdict"><b>This pattern is not in the first-line table.</b><div class="note">Think of combined disorders (for example DIC on heparin) and move to second-line tests: mixing studies, factor assays, D-dimer.</div></div>`}
  w.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(!b)return;st[+b.dataset.i]=b.dataset.v;
    b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));out()});
  out()};

/* ---------- Chapter 29: mixing study (APTT algorithm from her notes) ---------- */
W.mixing=function(w){
  const ADS=['XII','XI','VIII','V','I'];           // Al(OH)3-adsorbed plasma contains
  const AGED=['VII','XII','XI','IX','X','II','I'];  // aged plasma contains
  const PTF=['VII','X','V','II','I'];               // PT-sensitive
  const OPTS=['VIII','IX','XI','XII','X','V','II','I','inhibitor','tdi'];
  const LBL={inhibitor:'Immediate inhibitor (e.g. lupus anticoagulant)',tdi:'Time-dependent inhibitor (e.g. acquired anti-VIII)'};
  let hidden=null,mode='explore';
  w.innerHTML=`<div class="wtools"><div class="seg" role="group" aria-label="Mode"><button data-m="explore" aria-pressed="true">Explore</button><button data-m="mystery" aria-pressed="false">Mystery patient</button></div>
   <label class="chk mx-pick">Patient has <select id="mxSel">${OPTS.map(o=>`<option value="${o}">${LBL[o]||'Factor '+o+' deficiency'}</option>`).join('')}</select></label>
   <button class="btn mx-new" hidden>New mystery patient</button></div>
   <ol class="mx-steps"></ol><div class="mx-guess" hidden></div>`;
  const sel=w.querySelector('#mxSel');
  function steps(d){const s=[];const isF=!LBL[d];
    s.push(['APTT','Prolonged']);
    if(d==='inhibitor'){s.push(['Mix 1:1 with normal plasma','<b>Not corrected</b>']);s.push(['Conclusion','An inhibitor is present. Confirm lupus anticoagulant with phospholipid-dependent tests.']);return s}
    s.push(['Mix 1:1 with normal plasma','<b>Corrected</b>']);
    if(d==='tdi'){s.push(['Repeat after 2 hours at 37 °C','<b>Not corrected</b>']);s.push(['Conclusion','Time-dependent inhibitor, typically an acquired factor VIII antibody. Measure it in Bethesda units.']);return s}
    s.push(['Repeat after 2 hours at 37 °C','<b>Still corrected</b>: a factor deficiency']);
    const a=ADS.includes(d);s.push(['Mix with Al(OH)₃-adsorbed plasma (has XII, XI, VIII, V, I)',a?'<b>Corrected</b>':'<b>Not corrected</b>: the missing factor is IX, X or II']);
    if(!a){const pt=PTF.includes(d);s.push(['Prothrombin time',pt?'<b>Prolonged</b>':'<b>Normal</b>']);s.push(['Conclusion',pt?`Deficiency of factor X or II (here factor ${d}). Confirm with a specific factor assay.`:'Deficiency of factor IX (haemophilia B).']);return s}
    const g=AGED.includes(d);s.push(['Mix with aged plasma (has VII, XII, XI, IX, X, II, I)',g?'<b>Corrected</b>: the missing factor is XII, XI or I':'<b>Not corrected</b>: the missing factor is VIII or V']);
    const pt=PTF.includes(d);s.push(['Prothrombin time',pt?'<b>Prolonged</b>':'<b>Normal</b>']);
    s.push(['Conclusion',g?(pt?'Deficiency of fibrinogen (factor I).':`Deficiency of factor ${d==='XII'?'XII':'XI'} (XII or XI; a specific assay separates them). XII deficiency does not bleed; XI deficiency does.`):(pt?'Deficiency of factor V.':'Deficiency of factor VIII (haemophilia A, or check VWD).')]);
    return s}
  function render(){const d=mode==='explore'?sel.value:hidden;const s=steps(d);
    const show=mode==='explore'?s:s.filter(x=>x[0]!=='Conclusion');
    w.querySelector('.mx-steps').innerHTML=show.map(([a,b])=>`<li><span>${a}</span><span>${b}</span></li>`).join('');
    const g=w.querySelector('.mx-guess');g.hidden=mode!=='mystery';
    if(mode==='mystery')g.innerHTML=`<p><b>Your diagnosis?</b></p><div class="opts">${OPTS.map(o=>`<button class="opt" data-g="${o}">${LBL[o]||'Factor '+o+' deficiency'}</button>`).join('')}</div><div class="expl" hidden></div>`}
  w.addEventListener('click',e=>{const m=e.target.closest('[data-m]');if(m){mode=m.dataset.m;w.querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x===m));
      w.querySelector('.mx-pick').hidden=mode!=='explore';w.querySelector('.mx-new').hidden=mode==='explore';if(mode==='mystery')hidden=OPTS[Math.floor(Math.random()*OPTS.length)];render();return}
    if(e.target.closest('.mx-new')){hidden=OPTS[Math.floor(Math.random()*OPTS.length)];render();return}
    const gb=e.target.closest('[data-g]');if(gb){const ok=gb.dataset.g===hidden||(['X','II'].includes(hidden)&&['X','II'].includes(gb.dataset.g)&&false);
      w.querySelectorAll('[data-g]').forEach(b=>{b.disabled=true;if(b.dataset.g===hidden)b.classList.add('right');else if(b===gb)b.classList.add('wrong')});
      const ex=w.querySelector('.mx-guess .expl');ex.hidden=false;ex.innerHTML=(gb.dataset.g===hidden?'<b>Correct.</b> ':'<b>Not quite.</b> ')+steps(hidden).pop()[1]+(['X','II','XI','XII'].includes(hidden)?' (The mixing steps alone cannot separate this pair; the specific factor assay does.)':'')}});
  sel.onchange=render;render()};

/* ---------- Chapter 29: INR calculator ---------- */
W.inr=function(w){
  const f=w.querySelectorAll('input');
  function calc(){const pt=+w.querySelector('#iPt').value,mn=+w.querySelector('#iMn').value,isi=+w.querySelector('#iIsi').value;
    if(!(pt>0&&mn>0&&isi>0)){w.querySelector('#iOut').textContent='–';return}
    const r=pt/mn,inr=Math.pow(r,isi);
    w.querySelector('#iRatio').textContent=r.toFixed(2);w.querySelector('#iOut').textContent=inr.toFixed(1);
    let m;if(inr<1.3)m='Within the usual non-anticoagulated range.';else if(inr<2)m='Mildly raised: early warfarin, vitamin K deficiency, liver disease, or factor VII deficiency.';
    else if(inr<=3)m='Target range for most warfarin indications (2.0–3.0).';else if(inr<=3.5)m='Upper target for mechanical mitral valves (2.5–3.5).';else m='Above target ranges: bleeding risk rises steeply. Review the dose and the bleeding.';
    w.querySelector('#iMsg').textContent=m}
  f.forEach(i=>i.oninput=calc);calc()};

/* ---------- Chapter 29: platelet aggregation patterns ---------- */
W.aggregation=function(w){
  const AG=['ADP (low dose)','Arachidonic acid','Collagen','Ristocetin'];
  const D={
   'Normal':['Biphasic, normal','Normal','Normal','Normal'],
   'Glanzmann thrombasthenia (GPIIb/IIIa defect)':['Absent','Absent','Absent','Normal'],
   'Bernard–Soulier syndrome (GPIb defect)':['Normal','Normal','Normal','Absent'],
   'Von Willebrand disease':['Normal','Normal','Normal','Reduced or absent'],
   'Pseudo-VWD (platelet-type, ↑ GPIb affinity)':['Normal','Normal','Normal','Increased at low dose'],
   'Storage pool disease (dense granules)':['Primary wave only','Normal or reduced','Reduced','Normal'],
   'Cyclo-oxygenase defect or aspirin':['Primary wave only','Absent','Reduced','Normal'],
   'Thromboxane synthase defect':['Primary wave only','Absent','Reduced','Normal'],
   'Thromboxane A₂ receptor defect':['Primary wave only','Absent','Reduced','Normal'],
   'ADP (P2Y12) receptor defect or clopidogrel':['Reduced or absent','Reduced','Reduced','Normal']
  };
  const cls=v=>/Absent/.test(v)?'ab':/Reduced|Primary/.test(v)?'rd':/Increased/.test(v)?'up':'ok';
  w.innerHTML=`<label class="chk">Disorder <select>${Object.keys(D).map(k=>`<option>${k}</option>`).join('')}</select></label><div class="agg"></div>`;
  const s=w.querySelector('select');
  function r(){const v=D[s.value];w.querySelector('.agg').innerHTML=AG.map((a,i)=>`<div class="agc ${cls(v[i])}"><span class="eyebrow">${a}</span><b>${v[i]}</b><svg viewBox="0 0 120 50" aria-hidden="true"><path d="${curve(v[i])}" /></svg></div>`).join('')}
  function curve(v){if(/Absent/.test(v))return 'M0,8 L120,9';if(/Primary/.test(v))return 'M0,8 C20,8 25,22 40,24 C55,26 70,16 120,12';
    if(/Reduced/.test(v))return 'M0,8 L15,8 C35,10 50,24 120,26';if(/Increased/.test(v))return 'M0,8 L8,8 C18,30 30,44 120,46';
    if(/Biphasic/.test(v))return 'M0,8 L12,8 C22,20 28,22 36,22 C46,22 52,40 120,44';return 'M0,8 L15,8 C30,30 45,42 120,44'}
  s.onchange=r;r()};

/* ---------- Chapter 30: 4Ts score for HIT ---------- */
W.hit4t=function(w){
  const Q=[
   ['Thrombocytopenia',['Fall &lt;30%, or nadir &lt;10 × 10⁹/L','Fall 30–50%, or nadir 10–19','Fall &gt;50% and nadir ≥20']],
   ['Timing of the fall',['Fall ≤4 days with no recent heparin','Probably day 5–10 but unclear, after day 10, or ≤1 day with heparin 30–100 days ago','Clear onset day 5–10, or ≤1 day with heparin in the past 30 days']],
   ['Thrombosis or other sequelae',['None','Progressive or recurrent thrombosis, red skin lesions, suspected thrombosis','New confirmed thrombosis, skin necrosis, or acute systemic reaction to a heparin bolus']],
   ['Other cause for thrombocytopenia',['Definite other cause','Possible other cause','None apparent']]];
  const v=[0,0,0,0];
  w.innerHTML=Q.map(([t,o],i)=>`<fieldset class="t4"><legend>${t}</legend>${o.map((x,j)=>`<label><input type="radio" name="t4-${i}" value="${j}"${j===0?' checked':''}> <span class="pt">${j}</span> ${x}</label>`).join('')}</fieldset>`).join('')+`<div class="t4-res"><div><div class="eyebrow">4Ts score</div><div class="big" id="t4s">0</div></div><p class="verdict" id="t4m"></p></div>`;
  function out(){const s=v.reduce((a,b)=>a+b,0);w.querySelector('#t4s').textContent=s;
    w.querySelector('#t4m').innerHTML=s<=3?'<b>Low probability (0–3).</b> HIT is unlikely; testing is usually not needed.':s<=5?'<b>Intermediate probability (4–5).</b> Stop heparin, start a non-heparin anticoagulant and test for anti-PF4/heparin antibodies.':'<b>High probability (6–8).</b> Stop all heparin now, start a non-heparin anticoagulant and confirm with antibody and functional tests.'}
  w.addEventListener('change',e=>{const m=/t4-(\d)/.exec(e.target.name);if(m){v[+m[1]]=+e.target.value;out()}});out()};

/* ---------- Chapter 30: ITP response ---------- */
W.itpresp=function(w){
  function out(){const b=+w.querySelector('#irB').value,c=+w.querySelector('#irC').value,bl=w.querySelector('#irBl').checked;let r;
    if(!(b>0&&c>=0)){r='Enter both counts.'}
    else if(c>100&&!bl)r='<b>Complete response (CR):</b> count above 100 × 10⁹/L with no bleeding.';
    else if(c>=30&&c>=2*b&&!bl)r='<b>Response (R):</b> count at least 30 × 10⁹/L and at least double the baseline, with no bleeding.';
    else r='<b>No response (NR):</b> count below 30 × 10⁹/L, less than double the baseline, or bleeding.';
    w.querySelector('#irOut').innerHTML=r+' <span class="note">Confirm on two counts at least 7 days apart.</span>'}
  w.querySelectorAll('input').forEach(i=>i.oninput=out);w.querySelector('#irBl').onchange=out;out()};

/* ---------- Chapter 31: ISTH overt DIC score ---------- */
W.dic=function(w){
  const Q=[['Platelet count',[['> 100 × 10⁹/L',0],['50–100 × 10⁹/L',1],['< 50 × 10⁹/L',2]]],
   ['Fibrin markers (D-dimer, FDPs)',[['No increase',0],['Moderate increase',2],['Strong increase',3]]],
   ['PT prolongation over control',[['< 3 s',0],['3–6 s',1],['> 6 s',2]]],
   ['Fibrinogen',[['> 1 g/L',0],['< 1 g/L',1]]]];
  const v=[0,0,0,0];
  w.innerHTML=`<label class="chk dic-q"><input type="checkbox" id="dicCause" checked> The patient has an underlying disorder known to cause DIC</label>`+
   Q.map(([t,o],i)=>`<fieldset class="t4"><legend>${t}</legend>${o.map(([x,s],j)=>`<label><input type="radio" name="dic-${i}" value="${s}"${j===0?' checked':''}> <span class="pt">${s}</span> ${x}</label>`).join('')}</fieldset>`).join('')+
   `<div class="t4-res"><div><div class="eyebrow">Score</div><div class="big" id="dicS">0</div></div><p class="verdict" id="dicM"></p></div>`;
  function out(){const s=v.reduce((a,b)=>a+b,0);w.querySelector('#dicS').textContent=s;
    w.querySelector('#dicM').innerHTML=!w.querySelector('#dicCause').checked?'<b>Do not use the score.</b> It only applies when there is an underlying cause of DIC.':s>=5?'<b>Compatible with overt DIC (≥5).</b> Treat the cause; support with FFP, cryoprecipitate and platelets only for bleeding. Repeat daily.':'<b>Suggestive of non-overt DIC (&lt;5).</b> Repeat the score every 1–2 days.'}
  w.addEventListener('change',e=>{const m=/dic-(\d)/.exec(e.target.name);if(m)v[+m[1]]=+e.target.value;out()});out()};

/* ---------- Chapter 31: haemophilia severity + Bethesda ---------- */
W.haemo=function(w){
  const r=w.querySelector('#hfLvl');
  function out(){const x=+r.value;w.querySelector('#hfOut').textContent=x+'%';let s;
    if(x<2)s='<b>Severe (&lt;2%)</b>: spontaneous haemarthroses, joint deformity; muscle bleeds; risk of intracranial haemorrhage.';
    else if(x<10)s='<b>Moderate (2–10%)</b>: bleeding after trauma and occasional spontaneous bleeds.';
    else if(x<=20)s='<b>Mild (10–20%)</b>: minor bleeding after trauma or surgery.';
    else s='<b>Over 20%</b>: usually no symptoms. Carriers often fall in this range.';
    w.querySelector('#hfMsg').innerHTML=s}
  r.oninput=out;out()};
W.bethesda=function(w){
  function out(){const R=+w.querySelector('#bR').value,d=+w.querySelector('#bD').value;let m;
    if(!(R>0&&d>0)){w.querySelector('#bOut').textContent='–';return}
    const bu=d*Math.log(100/R)/Math.log(2);w.querySelector('#bOut').textContent=R>=100?'0':bu.toFixed(1);
    if(R>=80)m='Residual activity 80–100%: no inhibitor.';else if(R>=60)m='Residual activity 60–80%: borderline.';else m='Inhibitor present.';
    if(R<25||R>75)m+=' For an accurate titre, test another dilution so the residual activity falls between 25% and 75%.';
    if(R<80)m+=bu<5?' Low titre (&lt;5 BU): higher doses of factor VIII may overcome it.':' High titre (&gt;5 BU): use bypassing agents (rFVIIa, aPCC) or porcine FVIII, plus immunosuppression.';
    w.querySelector('#bMsg').innerHTML=m}
  w.querySelectorAll('input').forEach(i=>i.oninput=out);out()};

/* ---------- Chapter 32: VWD type explorer ---------- */
W.vwd=function(w){
  const P=['VWF:Ag','VWF activity','Activity : Ag ratio','FVIII:C','RIPA (low-dose ristocetin)','Multimers','Platelets'];
  const T={
   'Type 1 (partial quantitative, ~75%)':['Low','Low','≥ 0.7','Normal or low','Normal or reduced','All present, reduced','Normal','Autosomal dominant. Usually mild mucocutaneous bleeding. Responds to desmopressin.'],
   'Type 2A (loss of large multimers)':['Low or normal','Very low','< 0.7','Normal or low','Reduced','Loss of high and intermediate','Normal','Increased ADAMTS13 cleavage or defective assembly.'],
   'Type 2B (gain of function to GPIb)':['Low or normal','Low','< 0.7','Normal or low','<b>Increased</b>','Loss of high','<b>Low</b>','Large multimers bind platelets spontaneously and are cleared. Desmopressin can worsen thrombocytopenia.'],
   'Type 2M (defective GPIb binding)':['Low or normal','Low','< 0.7','Normal or low','Reduced','Normal','Normal','Multimers look normal; the A1 domain does not bind GPIb.'],
   'Type 2N (defective FVIII binding)':['Normal','Normal','≥ 0.7','<b>Low</b>','Normal','Normal','Normal','Looks like mild haemophilia A but autosomal (recessive). Confirm with a VWF:FVIII binding assay.'],
   'Type 3 (virtually absent)':['<b>Absent</b>','<b>Absent</b>','–','<b>Very low (1–10%)</b>','Absent','Absent','Normal','Autosomal recessive. Severe bleeding including haemarthroses. Needs VWF-containing concentrate.'],
   'Platelet-type (pseudo) VWD':['Low or normal','Low','< 0.7','Normal or low','<b>Increased</b>','Loss of high','<b>Low</b>','GPIb gain-of-function on the platelet. Patient platelets + cryoprecipitate aggregate; treat with platelets.']
  };
  w.innerHTML=`<label class="chk">Type <select>${Object.keys(T).map(k=>`<option>${k}</option>`).join('')}</select></label><div class="agg vwdg"></div><p class="verdict vwdn"></p>`;
  const s=w.querySelector('select');
  function r(){const v=T[s.value];w.querySelector('.vwdg').innerHTML=P.map((p,i)=>{const t=v[i];const c=/Absent|Very low|Increased|<b>Low/.test(t)?'ab':/Low|Reduced|Loss|< 0.7/.test(t)?'rd':'ok';return `<div class="agc ${c}"><span class="eyebrow">${p}</span><b>${t}</b></div>`}).join('');w.querySelector('.vwdn').innerHTML=v[7]}
  s.onchange=r;r()};

/* ---------- Chapter 33: lupus anticoagulant ---------- */
W.la=function(w){
  function out(){const sp=+w.querySelector('#laSP').value,sn=+w.querySelector('#laSN').value,cp=+w.querySelector('#laCP').value,cn=+w.querySelector('#laCN').value;
    if(!(sp>0&&sn>0&&cp>0&&cn>0)){w.querySelector('#laOut').innerHTML='Enter all four times.';return}
    const S=sp/sn,C=cp/cn,ratio=S/C,corr=(S-C)/S*100;
    w.querySelector('#laS').textContent=S.toFixed(2);w.querySelector('#laC').textContent=C.toFixed(2);w.querySelector('#laR').textContent=ratio.toFixed(2);w.querySelector('#laP').textContent=corr.toFixed(0)+'%';
    const pos=ratio>1.2||corr>10;
    w.querySelector('#laOut').innerHTML=S<=1.2?'<b>Screen not prolonged.</b> Lupus anticoagulant not detected by this test. Use a second test based on a different principle (DRVVT and a sensitive APTT).':
      pos?'<b>Lupus anticoagulant detected.</b> Screen prolonged and corrected by excess phospholipid. Repeat after 12 weeks to show persistence.':'<b>Screen prolonged but not phospholipid-dependent.</b> Consider factor deficiency or a specific inhibitor; check the mixing study.'}
  w.querySelectorAll('input').forEach(i=>i.oninput=out);out()};

/* ---------- Chapter 34: warfarin overdose ---------- */
W.vka=function(w){
  function out(){const inr=+w.querySelector('#vI').value,bl=w.querySelector('#vB').value;let m;
    if(!(inr>0)){m='Enter the INR.'}
    else if(bl==='major')m='<b>Serious bleeding:</b> stop warfarin; give <b>intravenous vitamin K 5–10 mg</b> and <b>prothrombin complex concentrate</b> (or FFP if PCC is not available). Recheck soon after.';
    else if(inr<2)m='<b>Below the usual target (2–3).</b> Check adherence, diet and interacting drugs; adjust the dose.';
    else if(inr<=3.5)m='<b>In or near the target range.</b> Continue the current dose.';
    else if(inr<6)m='<b>INR below 6, no serious bleeding:</b> reduce the dose or omit one or more doses; recheck in 3–7 days.';
    else if(inr<=10)m='<b>INR 6–10:</b> omit one to three doses, reduce the dose, give <b>oral vitamin K 1–2 mg</b>; recheck in 24–48 hours. <i>Source: Dr Abeer\'s table. ACCP 2012 suggests no routine vitamin K for INR 4.5–10 without bleeding; BSH suggests oral vitamin K 1–5 mg for INR above 8.</i>';
    else m='<b>INR above 10:</b> withhold warfarin until the INR is back in range; <b>oral vitamin K 1–2 mg</b> (some guidelines use more); recheck in 24 hours.';
    if(bl==='minor'&&inr>3.5)m+=' With minor bleeding, lean towards giving vitamin K.';
    w.querySelector('#vOut').innerHTML=m}
  w.querySelectorAll('input,select').forEach(i=>i.oninput=i.onchange=out);out()};

/* ---------- Chapter 1: indices and classification ---------- */
W.rbcidx=function(w){const g=id=>+w.querySelector('#'+id).value,set=(id,t)=>w.querySelector('#'+id).textContent=t;
  function out(){const hb=g('rHb'),hct=g('rHct'),rbc=g('rRbc'),ret=g('rRet');
    if(!(hb>0&&hct>0&&rbc>0)){w.querySelector('#rOut').innerHTML='Enter Hb, PCV and RBC count.';return}
    const mcv=hct*10/rbc,mch=hb*10/rbc,mchc=hb/hct*100,men=mcv/rbc;
    set('rMcv',mcv.toFixed(0));set('rMch',mch.toFixed(1));set('rMchc',mchc.toFixed(1));set('rMen',men.toFixed(1));
    const m=[];
    m.push(mcv<78?'<b>Microcytic</b>':mcv>96?'<b>Macrocytic</b>':'<b>Normocytic</b>');
    m[0]+=mch<27?' and hypochromic.':' with normal haemoglobin content.';
    if(mcv<78)m.push(men<13?'Mentzer index below 13 favours <b>thalassaemia trait</b>.':'Mentzer index above 13 favours <b>iron deficiency</b>.');
    if(ret>=0&&w.querySelector('#rRet').value!==''){const cr=ret*hct/45,mf=hct>=40?1:hct>=30?1.5:hct>=20?2:2.5,rpi=cr/mf;set('rRpi',rpi.toFixed(1));
      m.push(`Corrected reticulocytes ${cr.toFixed(2)}% (maturation factor ${mf}). `+(hct>=40?'No anaemia by haematocrit.':rpi>=2?'RPI ≥ 2: <b>adequate marrow response</b>, think blood loss or haemolysis.':'RPI below 2: <b>hypoproliferative</b>, the marrow is not keeping up.'))}
    else set('rRpi','–');
    w.querySelector('#rOut').innerHTML=m.join(' ')}
  w.querySelectorAll('input').forEach(i=>i.oninput=out);out()};
W.anflow=function(w){
  const R={
   'low|any':['Microcytic hypochromic',['Iron deficiency','Thalassaemia','Anaemia of chronic disorders','Sideroblastic anaemia','HbC, HbE and some unstable haemoglobins','Congenital atransferrinaemia','PNH (iron loss in urine)'],'Ferritin and iron studies first; Mentzer index; Hb electrophoresis or HPLC if iron is normal; Perls stain of marrow for ring sideroblasts.'],
   'normal|high':['Normocytic with a good response',['Acute blood loss','Haemolysis or haemolytic crisis','Hypersplenism'],'Look for bleeding; haemolysis screen: bilirubin, LDH, haptoglobin, film, DAT.'],
   'normal|low':['Normocytic, hypoproliferative',['Anaemia of chronic disorders','Chronic renal failure and endocrine disease','Aplastic anaemia','Marrow infiltration','Myelodysplasia','Congenital dyserythropoietic anaemia','Early iron deficiency'],'Renal and liver function, ferritin and CRP, film for leucoerythroblastic change; marrow if other lines are affected.'],
   'high|high':['Macrocytic with reticulocytosis',['Haemolysis (reticulocytes are large)','Recovery from bleeding or on haematinics'],'Haemolysis screen; the MCV falls as the reticulocytes settle.'],
   'high|low':['Macrocytic, low reticulocytes',['Vitamin B12 or folate deficiency (often pancytopenia)','Alcohol and liver disease','Hypothyroidism','Myelodysplasia, aplastic anaemia, myeloma','Pregnancy, chronic respiratory failure, after splenectomy'],'Film for oval macrocytes and hypersegmented neutrophils; B12 and folate; TSH and liver tests; marrow if cytopenias are unexplained.']};
  const st={mcv:'low',ret:'low'};
  w.innerHTML=`<div class="chips" role="group" aria-label="MCV"><span class="eyebrow" style="align-self:center">MCV</span>${[['low','Low (<78 fL)'],['normal','Normal'],['high','High (>96 fL)']].map(([k,l])=>`<button class="chip" data-g="mcv" data-k="${k}">${l}</button>`).join('')}</div>
   <div class="chips anret" role="group" aria-label="Reticulocytes"><span class="eyebrow" style="align-self:center">Reticulocyte response</span>${[['high','Raised (RPI ≥ 2)'],['low','Low or normal']].map(([k,l])=>`<button class="chip" data-g="ret" data-k="${k}">${l}</button>`).join('')}</div>
   <div class="scr-out anout" aria-live="polite"></div>`;
  function r(){w.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',st[b.dataset.g]===b.dataset.k));
    w.querySelector('.anret').hidden=st.mcv==='low';
    const v=R[st.mcv==='low'?'low|any':st.mcv+'|'+st.ret];
    w.querySelector('.anout').innerHTML=`<h3>${v[0]}</h3><ul>${v[1].map(x=>`<li>${x}</li>`).join('')}</ul><p><b>Next tests:</b> ${v[2]}</p>`}
  w.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;st[b.dataset.g]=b.dataset.k;r()});r()};

/* ---------- Chapter 2: iron studies ---------- */
W.ironstudies=function(w){const q=id=>w.querySelector('#'+id);
  function out(){const fe=+q('fFe').value,tibc=+q('fTibc').value,fer=+q('fFer').value,inf=q('fInf').checked,m=q('fSex').value==='m';
    if(!(fe>0&&tibc>0&&fer>=0)||q('fFer').value===''){q('fOut').innerHTML='Enter serum iron, TIBC and ferritin.';return}
    const sat=fe/tibc*100;q('fSat').textContent=sat.toFixed(0)+'%';
    const hi=m?55:50;let p,t;
    if(sat>hi&&fer>(m?300:200)){p='Iron overload';t=`Saturation above ${hi}% with a high ferritin. Think of <b>hereditary haemochromatosis</b> (HFE genotyping), ineffective erythropoiesis or transfusion. Look for organ damage.`}
    else if(sat>hi){p='High saturation';t=`Saturation above ${hi}% is the earliest sign of overload, even before ferritin rises. Repeat fasting and consider HFE genotyping.`}
    else if(fer<15){p='Iron deficiency';t='Ferritin below 15 µg/L means stores are empty. '+(tibc>400?'The high TIBC fits. ':'')+'Find the cause (blood loss first) and treat with iron.'}
    else if(sat<15&&inf&&fer<100){p='Possible mixed';t='Low saturation with inflammation and a ferritin under 100 µg/L: iron deficiency may be hidden by the acute phase. A soluble transferrin receptor (or sTfR ÷ log ferritin) helps.'}
    else if(sat<15&&(inf||tibc<250)){p='Chronic disorders';t='Low iron and saturation with '+(tibc<250?'a low TIBC':'inflammation')+' and normal or high ferritin: <b>anaemia of chronic disorders</b>. Iron is trapped in macrophages by hepcidin.'}
    else if(sat<15){p='Low supply';t='Low saturation with ferritin '+fer+' µg/L. Iron supply to the marrow is short; check CRP and the soluble transferrin receptor to separate early iron deficiency from chronic disorders.'}
    else {p='Normal iron';t='The iron profile is normal. If the red cells are microcytic, check the Mentzer index and Hb electrophoresis or HPLC for thalassaemia trait.'}
    q('fPat').textContent=p;q('fOut').innerHTML=t}
  w.querySelectorAll('input,select').forEach(i=>i.oninput=i.onchange=out);out()};

/* ---------- Chapter 3: Schilling test ---------- */
W.schilling=function(w){
  const D={'Normal absorption':[1],'Dietary deficiency (vegan)':[1],'Pernicious anaemia':[0,1],'Blind loop syndrome':[0,0,1],'Ileal disease or resection':[0,0,0]};
  const ST=['Stage 1: radioactive B12 alone','Stage 2: with oral intrinsic factor','Stage 3: after a week of oral antibiotics'];
  const END={'Normal absorption':'Absorption is normal. A low B12 with normal absorption points to <b>poor intake</b>.','Dietary deficiency (vegan)':'Absorption is normal. A low B12 with normal absorption points to <b>poor intake</b>.','Pernicious anaemia':'Corrected by intrinsic factor: <b>pernicious anaemia</b> or another cause of IF lack (gastrectomy, congenital).','Blind loop syndrome':'Corrected only after antibiotics: bacteria were taking the B12, as in <b>blind loop syndrome</b> and other intestinal colonisation.','Ileal disease or resection':'Never corrected: <b>ileal disease</b> (Crohn disease, resection, sprue, Imerslund–Gräsbeck).'};
  const keys=Object.keys(D);let mode='learn',cur=keys[2],guess=null;
  w.innerHTML=`<div class="seg" role="group" aria-label="Mode"><button data-m="learn">Pick a diagnosis</button><button data-m="mystery">Mystery patient</button></div>
   <div class="chips sch-pick" style="margin-top:var(--s4)"></div><ol class="mx-steps sch-steps"></ol><div class="sch-end" style="margin-top:var(--s4)"></div>`;
  function steps(d){const r=D[d];const out=[];for(let i=0;i<r.length||i<1;i++){out.push([ST[i],r[i]?'≥ 10% in urine: absorbed':'< 10% in urine: not absorbed']);if(r[i])break}return out}
  function r(){w.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode));
    const pick=w.querySelector('.sch-pick'),end=w.querySelector('.sch-end');
    w.querySelector('.sch-steps').innerHTML=steps(cur).map(([a,b])=>`<li><span>${a}</span><b>${b}</b></li>`).join('');
    if(mode==='learn'){pick.innerHTML=keys.map(k=>`<button class="chip" data-d="${k}" aria-pressed="${k===cur}">${k}</button>`).join('');end.innerHTML=`<p class="verdict">${END[cur]}</p>`}
    else{pick.innerHTML='<span class="eyebrow" style="align-self:center">Your diagnosis</span>'+keys.slice(1).map(k=>`<button class="chip" data-g="${k}" aria-pressed="${guess===k}">${k}</button>`).join('')+'<button class="chip" data-new="1">New patient</button>';
      const ok=guess&&(guess===cur||(END[guess]===END[cur]));end.innerHTML=guess?`<p class="verdict"><b>${ok?'Correct.':'Not quite.'}</b> ${END[cur]}</p>`:'<p class="note">Read the stages, then choose.</p>'}}
  w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.m){mode=b.dataset.m;guess=null;if(mode==='mystery')cur=keys[1+Math.floor(Math.random()*4)]}
    else if(b.dataset.d)cur=b.dataset.d;else if(b.dataset.g)guess=b.dataset.g;else if(b.dataset.new){let n;do{n=keys[1+Math.floor(Math.random()*4)]}while(n===cur);cur=n;guess=null}
    r()});r()};

/* ---------- Chapter 4: site of haemolysis ---------- */
W.haemsite=function(w){
  const F=[['hburia','Red or dark urine with haemoglobinuria',3,0,'Haemoglobinuria: free Hb exceeded haptoglobin'],['hsid','Haemosiderin in urine',2,0,'Haemosiderinuria: recent or chronic intravascular loss'],['hapt','Haptoglobin absent',1,0,''],['ldh','LDH very high',1,0,''],
   ['acute','Sudden onset with fever, rigors or back pain',2,0,'Acute onset suggests transfusion reaction, G6PD crisis or infection'],['schisto','Schistocytes on the film',2,0,'Fragments point to MAHA, DIC or a mechanical valve'],['bite','Bite cells or Heinz bodies',1,0,'Bite cells and Heinz bodies: oxidant damage (G6PD) or unstable Hb'],
   ['sphero','Spherocytes on the film',0,2,'Spherocytes: hereditary spherocytosis or warm autoimmune haemolysis'],['spleen','Splenomegaly',0,2,'Splenomegaly: chronic extravascular destruction'],['bili','High indirect bilirubin, normal-coloured urine',0,1,''],['stones','Pigment gallstones',0,1,'Gallstones: long-standing haemolysis'],['target','Target or sickle cells',0,1,'Target or sickle cells: haemoglobin disorder; do HPLC'],['dat','DAT positive',0,0,'DAT positive: immune haemolysis (warm IgG is mostly extravascular; complement-fixing antibodies can lyse in the vessels)']];
  w.innerHTML=`<div class="chips">${F.map(([k,l])=>`<label class="chk"><input type="checkbox" data-k="${k}"> ${l}</label>`).join('')}</div>
   <div class="rng" style="margin:var(--s4) 0"><div class="eyebrow">Leaning</div><div class="hs-bar" style="position:relative;height:12px;border-radius:6px;background:linear-gradient(90deg,var(--haem),var(--rule) 50%,var(--stain))"><span class="hs-dot" style="position:absolute;top:-4px;width:20px;height:20px;border-radius:50%;background:var(--ink);border:3px solid var(--paper);transform:translateX(-50%);left:50%;transition:left .25s"></span></div>
   <div style="display:flex;justify-content:space-between;font-size:.85rem;margin-top:.3rem"><span>Intravascular</span><span>Extravascular</span></div></div>
   <div class="verdict hs-out" aria-live="polite"></div>`;
  function r(){let iv=0,ev=0;const notes=[];w.querySelectorAll('input:checked').forEach(c=>{const f=F.find(x=>x[0]===c.dataset.k);iv+=f[2];ev+=f[3];if(f[4])notes.push(f[4])});
    const t=iv+ev,pos=t?50+50*(ev-iv)/t:50;w.querySelector('.hs-dot').style.left=pos+'%';
    let head=!t?'Tick findings to begin.':iv>ev?'<b>Mainly intravascular.</b> Think of mismatched transfusion, acute G6PD haemolysis, fragmentation, malaria or clostridia, PNH, or complement-mediated immune haemolysis.':ev>iv?'<b>Mainly extravascular.</b> Think of membrane, enzyme and haemoglobin disorders, hypersplenism and warm autoimmune haemolysis.':'<b>Mixed picture.</b> Both mechanisms may be working; many disorders have some of each.';
    w.querySelector('.hs-out').innerHTML=head+(notes.length?'<ul>'+notes.map(n=>`<li>${n}</li>`).join('')+'</ul>':'')}
  w.addEventListener('change',r);r()};

/* ---------- Chapter 5: Hb pattern viewer ---------- */
W.hbviewer=function(w){
  const RT={H:.25,Bart:.45,F:1.1,A:2.5,A2:3.6,E:3.6,Lepore:3.45,Portland:3.0,D:4.1,G:4.15,S:4.6,CS:4.95,O:5.12,C:5.1};
  const EP={CS:.55,C:1,A2:1,E:1,O:1,S:2,D:2,G:2,Lepore:2,F:3,Portland:2.6,A:4,Bart:4.5,H:5};
  const AC={F:1,Bart:1,Portland:1.4,A:2.2,A2:2.2,D:2.2,E:2.2,G:2.2,Lepore:2.2,H:2.2,CS:2.2,O:2.85,S:3.4,C:4.4};
  const P={
   'Normal adult':[{A:96.5,A2:2.5,F:1},'HbA with HbA₂ 2–3.5% and HbF under 1%.'],
   'β thalassaemia trait':[{A:92,A2:5.5,F:2.5},'<b>HbA₂ 3.6–7%</b> with a little extra HbF. Exclude iron deficiency, which lowers HbA₂.'],
   'β⁰ thalassaemia major':[{F:95,A2:5},'No HbA at all; HbF is almost everything.'],
   'β⁺ thalassaemia major':[{F:60,A:35,A2:5},'HbF high and heterogeneous, HbA reduced.'],
   'α thalassaemia trait':[{A:97.5,A2:2,F:.5},'A normal pattern: α trait needs DNA analysis (or α/β synthesis ratio).'],
   'HbH disease':[{A:82,H:15,Bart:2,A2:1},'A fast HbH peak (5–40%), sometimes a little Hb Bart\'s; HbA₂ normal or low.'],
   'Hb Bart\'s hydrops':[{Bart:80,Portland:20},'Hb Bart\'s about 80%, Hb Portland 20%; no HbA, HbA₂ or HbF.'],
   'Sickle cell trait (AS)':[{A:58,S:37,A2:3.5,F:1.5},'HbA more than HbS (HbS about 35–40%).'],
   'Sickle cell anaemia (SS)':[{S:88,F:8.5,A2:3.5},'HbS with no HbA; HbF often raised.'],
   'HbS/β⁰ thalassaemia':[{S:83,F:12,A2:5},'Like SS but microcytic, with a high HbA₂ and persistent splenomegaly.'],
   'HbSC disease':[{S:48,C:48,F:2,A2:2},'HbS and HbC in about equal amounts. On alkaline electrophoresis HbC runs with HbA₂.'],
   'HbC trait':[{A:58,C:38,A2:3,F:1},'HbC under 50%, HbA over 50%.'],
   'HbE trait':[{A:69,E:30,F:1},'HbE about 30% in the HbA₂ window (it co-elutes with A₂). Confirm by acid agarose or IEF.'],
   'δβ thalassaemia trait':[{A:85,F:13,A2:2},'HbF 5–15% (heterocellular) with a normal HbA₂ and microcytosis.'],
   'Hb Lepore trait':[{A:82,Lepore:10,F:5.5,A2:2.5},'Hb Lepore 5–15% near the A₂ window, HbF raised, HbA₂ normal.'],
   'HPFH (heterozygous)':[{A:72,F:26,A2:2},'HbF 10–35%, pancellular, with normal indices and HbA₂.'],
   'HbE homozygous (EE)':[{E:92,F:8},'HbE plus HbA₂ about 90%, no HbA; marked microcytosis with many target cells but little anaemia.'],
   'HbE/β⁰ thalassaemia':[{E:55,F:42,A2:3},'HbE with a high HbF and no HbA: a thalassaemia intermedia or major picture.'],
   'HbD-Punjab trait':[{A:57,D:39,A2:2.5,F:1.5},'HbD-Punjab elutes in the D window on HPLC. On alkaline electrophoresis it runs with HbS but on acid agar with HbA, and the solubility test is negative.'],
   'HbS/D-Punjab':[{S:47,D:45,F:5,A2:3},'Two peaks in the D and S windows with no HbA: a sickling disorder as severe as SS. Both bands sit together in the S position on alkaline electrophoresis.'],
   'HbO-Arab trait':[{A:60,O:35,A2:3,F:2},'HbO-Arab elutes in the C window on HPLC and runs with HbC and HbA₂ on alkaline electrophoresis; on acid agar it sits near HbS, closer to the origin.'],
   'HbS/O-Arab':[{S:50,O:43,F:4,A2:3},'HbS with HbO-Arab and no HbA: a severe sickling disorder.'],
   'HbG-Philadelphia trait':[{A:70,G:27,A2:2,F:1},'An α-chain variant of about 25% (less with α thalassaemia) in the D window, with a small hybrid HbA₂ (α₂ᴳδ₂) peak. It runs with HbS on alkaline electrophoresis. Harmless.'],
   'Hb Constant Spring trait':[{A:95,CS:2.4,A2:2.6},'A cluster of small peaks (1–3%) just before the C window, easily missed; on alkaline electrophoresis a faint band behind HbA₂. Combined with α⁰ trait it gives HbH–Constant Spring disease.'],
   'Newborn, normal':[{F:78,A:20,A2:.4,Bart:.3},'HbF dominates and HbA is about 20%; acetylated HbF with the injection artefact gives the typical triple peak at the start.'],
   'Newborn with α thalassaemia trait':[{F:76,A:20,Bart:4},'Hb Bart\'s (γ₄) of 1–10% at birth suggests α thalassaemia; it disappears by 6 months, so diagnose it at birth.']};
  const keys=Object.keys(P);let cur=keys[1];
  w.innerHTML=`<label class="chk">Condition <select>${keys.map(k=>`<option>${k}</option>`).join('')}</select></label>
   <figure class="hb-fig" style="margin:var(--s4) 0"><div class="eyebrow">HPLC (schematic)</div><svg class="hb-hplc" viewBox="0 0 600 230" role="img" style="width:100%;height:auto;display:block"></svg></figure>
   <figure class="hb-fig" style="margin:0 0 var(--s4)"><div class="eyebrow">Alkaline electrophoresis, pH 8.4 (schematic)</div><svg class="hb-ep" viewBox="0 0 600 70" role="img" style="width:100%;height:auto;display:block"></svg></figure>
   <figure class="hb-fig" style="margin:0 0 var(--s4)"><div class="eyebrow">Acid (citrate agar) electrophoresis, pH 6.0–6.2 (schematic)</div><svg class="hb-ac" viewBox="0 0 600 70" role="img" style="width:100%;height:auto;display:block"></svg></figure>
   <div class="hb-tab" style="display:flex;flex-wrap:wrap;gap:var(--s4)"></div><p class="verdict hb-note"></p>`;
  const sel=w.querySelector('select');sel.value=cur;
  const lab=k=>({A2:'A₂',Bart:"Bart's",H:'H',Portland:'Portland',CS:'CS',O:'O-Arab',D:'D-Punjab',G:'G-Phila'}[k]||k);
  function r(){cur=sel.value;const [pk,note]=P[cur];
    const X=t=>40+t/5.6*545,Y0=200;let path='';const pts=[];
    for(let i=0;i<=560;i++){const t=i/100;let y=0;for(const k in pk){const sd=k==='A'?.14:.07;y+=Math.sqrt(pk[k])*Math.exp(-((t-RT[k])**2)/(2*sd*sd))}pts.push(`${X(t).toFixed(1)},${(Y0-y*17.5).toFixed(1)}`)}
    path='M'+pts.join(' L');
    let svg=`<line x1="40" y1="${Y0}" x2="585" y2="${Y0}" stroke="currentColor" opacity=".4"/>`;
    for(let t=0;t<=5;t++)svg+=`<text x="${X(t)}" y="${Y0+18}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".7">${t}</text>`;
    svg+=`<text x="585" y="${Y0+18}" font-size="11" text-anchor="end" fill="currentColor" opacity=".7">min</text>`;
    svg+=`<path d="${path}" fill="none" stroke="var(--haem)" stroke-width="2"/>`;
    for(const k in pk){const h=Math.sqrt(pk[k])*17.5;svg+=`<text x="${X(RT[k])}" y="${Math.max(14,Y0-h-6)}" font-size="12" font-weight="600" text-anchor="middle" fill="currentColor">${lab(k)==='E'?'A₂/E':lab(k)}</text>`}
    w.querySelector('.hb-hplc').innerHTML=svg;
    let ep=`<rect x="10" y="12" width="580" height="40" rx="4" fill="none" stroke="currentColor" opacity=".35"/><text x="14" y="66" font-size="11" fill="currentColor" opacity=".7">Origin (−)</text><text x="586" y="66" font-size="11" text-anchor="end" fill="currentColor" opacity=".7">Anode (+)</text>`;
    const ex=v=>40+v*100;const done={};
    for(const k in pk){const x=ex(EP[k]);const op=Math.min(1,.25+Math.sqrt(pk[k])/8);ep+=`<rect x="${x-14}" y="18" width="28" height="28" rx="3" fill="var(--stain)" opacity="${op.toFixed(2)}"/>`;
      const key=EP[k];done[key]=(done[key]?done[key]+'/':'')+lab(k)}
    for(const v in done)ep+=`<text x="${ex(+v)}" y="10" font-size="10" text-anchor="middle" fill="currentColor">${done[v]}</text>`;
    w.querySelector('.hb-ep').innerHTML=ep;
    let ac=`<rect x="10" y="12" width="580" height="40" rx="4" fill="none" stroke="currentColor" opacity=".35"/><text x="14" y="66" font-size="11" fill="currentColor" opacity=".7">Band order F · A · S · C</text>`;const dn={};
    for(const k in pk){const x=40+AC[k]*115;const op=Math.min(1,.25+Math.sqrt(pk[k])/8);ac+=`<rect x="${x-14}" y="18" width="28" height="28" rx="3" fill="var(--stain)" opacity="${op.toFixed(2)}"/>`;dn[AC[k]]=(dn[AC[k]]?dn[AC[k]]+'/':'')+lab(k)}
    for(const v in dn)ac+=`<text x="${40+v*115}" y="10" font-size="10" text-anchor="middle" fill="currentColor">${dn[v]}</text>`;
    w.querySelector('.hb-ac').innerHTML=ac;
    w.querySelector('.hb-tab').innerHTML=Object.entries(pk).map(([k,v])=>`<div><div class="eyebrow">Hb ${lab(k)}</div><div class="big" style="font-size:1.5rem">${v}%</div></div>`).join('');
    w.querySelector('.hb-note').innerHTML=note+' <span class="note">Peak heights use a square-root scale so small peaks stay visible.</span>'}
  sel.onchange=r;r()};

/* ---------- Chapter 6: osmotic fragility ---------- */
W.ofcurve=function(w){
  const C={'Hereditary spherocytosis':[[.9,.52,.66],[.1,.38,.42],'Curve shifted right: spherocytes burst in nearly normal saline. Incubation exaggerates it. The small tail on the left is young reticulocytes.'],
   'Thalassaemia or iron deficiency (target cells)':[[1,.33,.37]],'Sickle cell disease':[[1,.36,.40]],'Pyruvate kinase deficiency':[[1,.40,.55]]};
  C['Thalassaemia or iron deficiency (target cells)'][1]=null;C['Thalassaemia or iron deficiency (target cells)'][2]='Curve shifted left: flat target cells have extra surface area and resist lysis (decreased fragility).';
  C['Sickle cell disease'][1]=null;C['Sickle cell disease'][2]='Decreased fragility, as Dr Abeer notes.';
  C['Pyruvate kinase deficiency'][1]=null;C['Pyruvate kinase deficiency'][2]='Fresh blood is normal or less fragile (many reticulocytes); after incubation fragility rises because the cells run out of ATP.';
  const keys=Object.keys(C);let cur=keys[0],inc=false;
  w.innerHTML=`<div class="tcp-top"><label class="chk">Condition <select>${keys.map(k=>`<option>${k}</option>`).join('')}</select></label><label class="chk"><input type="checkbox" class="ofinc"> Incubated 24 h at 37 °C</label></div>
   <svg viewBox="0 0 600 300" role="img" aria-label="Osmotic fragility curve" style="width:100%;height:auto;display:block"></svg>
   <div style="display:flex;gap:var(--s4);flex-wrap:wrap;font-size:.9rem;margin:.4rem 0"><span><span style="display:inline-block;width:22px;border-top:2px dashed currentColor;vertical-align:middle;opacity:.6"></span> Normal</span><span><span style="display:inline-block;width:22px;border-top:3px solid var(--haem);vertical-align:middle"></span> Patient</span><span class="ofmcf"></span></div>
   <p class="verdict ofout"></p>`;
  const sel=w.querySelector('select');
  const lys=(x,pops,incb)=>pops.reduce((a,[f,m,mi])=>{const c=incb?mi:m;return a+f*100/(1+Math.exp((x-c)/.025))},0);
  const X=x=>50+(x-.1)/.8*530,Y=y=>260-y*2.3;
  function line(pops,incb){let d='';for(let i=0;i<=160;i++){const x=.1+i*.005;d+=(i?'L':'M')+X(x).toFixed(1)+','+Y(lys(x,pops,incb)).toFixed(1)}return d}
  function mcf(pops,incb){let lo=.1,hi=.9;for(let k=0;k<40;k++){const m=(lo+hi)/2;if(lys(m,pops,incb)>50)lo=m;else hi=m}return (lo+hi)/2}
  function r(){cur=sel.value;inc=w.querySelector('.ofinc').checked;const c=C[cur];const pops=c[1]?[c[0],c[1]]:[c[0]];const norm=[[1,.43,.47]];
    let g='';for(let v=0;v<=100;v+=25)g+=`<line x1="50" x2="580" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".12"/><text x="44" y="${Y(v)+4}" font-size="11" text-anchor="end" fill="currentColor" opacity=".7">${v}%</text>`;
    for(let x=.1;x<=.91;x+=.1)g+=`<text x="${X(x)}" y="280" font-size="11" text-anchor="middle" fill="currentColor" opacity=".7">${x.toFixed(1)}</text>`;
    g+=`<text x="315" y="298" font-size="11" text-anchor="middle" fill="currentColor" opacity=".8">NaCl concentration (g/dL)</text><text x="12" y="140" font-size="11" fill="currentColor" opacity=".8" transform="rotate(-90 12 140)" text-anchor="middle">Lysis</text>`;
    g+=`<path d="${line(norm,inc)}" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5" opacity=".6"/><path d="${line(pops,inc)}" fill="none" stroke="var(--haem)" stroke-width="3"/>`;
    w.querySelector('svg').innerHTML=g;
    w.querySelector('.ofmcf').innerHTML=`MCF (50% lysis): patient <b>${mcf(pops,inc).toFixed(2)}</b>, normal ${mcf(norm,inc).toFixed(2)} g/dL`;
    w.querySelector('.ofout').innerHTML=c[2]}
  sel.onchange=r;w.querySelector('.ofinc').onchange=r;r()};

/* ---------- Chapter 7: autohaemolysis ---------- */
W.autohaem=function(w){
  const D={'Normal':[1.2,.5,.6,'Little lysis, kept low by glucose.'],'Hereditary spherocytosis':[10,2,4,'Increased lysis, <b>corrected by glucose</b> (the cells can make their own ATP if fed).'],'Pyruvate kinase deficiency':[9,8.5,2,'Increased lysis, <b>corrected by ATP but not glucose</b>: the block is at the ATP-producing step.'],'Unstable haemoglobin':[6,5.5,5.5,'Increased lysis <b>not corrected</b> by either: the problem is the haemoglobin, not energy.']};
  const keys=Object.keys(D);let cur=keys[1];
  w.innerHTML=`<div class="chips">${keys.map(k=>`<button class="chip" data-k="${k}">${k}</button>`).join('')}</div><svg viewBox="0 0 600 240" role="img" aria-label="Autohaemolysis bars" style="width:100%;max-width:640px;height:auto;display:block"></svg><p class="verdict ahout"></p>`;
  function r(){w.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===cur));const v=D[cur],L=['No additive','+ Glucose','+ ATP'];
    let g=`<line x1="60" x2="580" y1="200" y2="200" stroke="currentColor" opacity=".4"/>`;
    for(let t=0;t<=12;t+=4)g+=`<text x="52" y="${200-t*14+4}" font-size="11" text-anchor="end" fill="currentColor" opacity=".7">${t}%</text><line x1="60" x2="580" y1="${200-t*14}" y2="${200-t*14}" stroke="currentColor" opacity=".1"/>`;
    g+=`<rect x="60" y="${200-2*14}" width="520" height="${2*14}" fill="var(--plasma)" opacity=".18"/><text x="576" y="${200-2*14+12}" font-size="10" text-anchor="end" fill="currentColor" opacity=".7">normal range</text>`;
    v.slice(0,3).forEach((x,i)=>{const bx=110+i*160,h=x*14;g+=`<rect x="${bx}" y="${200-h}" width="80" height="${h}" rx="4" fill="${i?'var(--stain)':'var(--haem)'}"/><text x="${bx+40}" y="${195-h}" font-size="13" font-weight="600" text-anchor="middle" fill="currentColor">${x}%</text><text x="${bx+40}" y="220" font-size="12" text-anchor="middle" fill="currentColor">${L[i]}</text>`});
    w.querySelector('svg').innerHTML=g;w.querySelector('.ahout').innerHTML=v[3]}
  w.addEventListener('click',e=>{const b=e.target.closest('.chip');if(b){cur=b.dataset.k;r()}});r()};

/* ---------- Chapter 8: DAT ---------- */
W.datint=function(w){const q=id=>w.querySelector('#'+id);
  function out(){const g=q('dG').value==='1',c=q('dC').value==='1',x=q('dX').value;let m;
    if(x==='nohaem'&&(g||c))m='<b>Positive DAT without haemolysis.</b> Seen in myeloma, SLE and other autoimmune disease, and with methyldopa or cephalosporins. Check for haemolysis markers before calling it AIHA.';
    else if(!g&&!c)m='<b>DAT negative.</b> Immune haemolysis is unlikely (rarely low-affinity or very few IgG molecules need special methods). Think of HS, enzyme defects, MAHA or PNH.';
    else if(x==='dl')m='<b>Paroxysmal cold haemoglobinuria.</b> The biphasic IgG anti-P binds in the cold and fixes complement, so the DAT usually shows <b>C3 only</b>. Keep the patient warm.';
    else if(x==='cold')m=c&&!g?'<b>Cold agglutinin disease.</b> IgM binds in the cold and falls off, leaving <b>C3d only</b>. Anti-I or anti-i; look for Mycoplasma, EBV or a B-cell lymphoproliferative disorder.':'Cold agglutinins usually leave <b>C3d only</b>. IgG positivity with cold agglutinins suggests <b>mixed warm and cold AIHA</b> (SLE, lymphoma).';
    else if(x==='drug')m=g&&!c?'<b>Drug-induced, hapten or autoantibody type</b> (penicillin, cephalosporins; methyldopa, mefenamic acid). The hapten type is positive only with the drug; the autoantibody type stays positive without it.':!g&&c?'<b>Drug-induced, immune-complex (ternary complex) type</b> (quinidine, sulphonamides, chloramphenicol): C3 only, often acute intravascular haemolysis.':'<b>Drug-induced, autoantibody type</b> (rare with IgG plus complement), or warm AIHA in a patient on drugs.';
    else m=g&&c?'<b>Warm AIHA</b> with IgG and complement: expect spherocytes and mixed spleen and liver destruction.':g?'<b>Warm AIHA</b> (IgG alone): extravascular, mainly in the spleen. Look for lymphoma, CLL, SLE or drugs.':'<b>C3 only:</b> cold agglutinin disease, PCH, the immune-complex drug type, or warm AIHA with IgG below the detection limit. Add a cold agglutinin titre and Donath–Landsteiner test.';
    q('dOut').innerHTML=m}
  w.querySelectorAll('select').forEach(s=>s.onchange=out);out()};

/* ---------- Chapter 9: systemic disease ---------- */
W.sysanaemia=function(w){
  const D={'Chronic kidney disease':[['Low erythropoietin','Anaemia of chronic disorders','Uraemic marrow suppression','Short red cell life (chloramine)','Aluminium toxicity','Marrow fibrosis from hyperparathyroidism'],['Iron deficiency (diet, malabsorption, dialysis losses)'],[],['MAHA with dialysis, HUS or TTP']],
   'Malignancy':[['Anaemia of chronic disorders','Marrow infiltration'],['GI blood loss (colon, stomach)','Poor intake'],['Folate deficiency from high turnover'],['Autoimmune haemolysis','MAHA with mucin-secreting tumours']],
   'Collagen disease':[['Anaemia of chronic disorders','Aplasia from cytotoxic drugs','Renal failure','Hypersplenism (Felty syndrome)'],['GI bleeding from aspirin, NSAIDs, steroids'],['Folate deficiency from drugs'],['Secondary autoimmune haemolysis']],
   'Liver disease':[['Anaemia of chronic disorders','Dilution from portal hypertension','Hypersplenism','Marrow depression from hepatitis or alcohol'],['Variceal and portal hypertensive bleeding'],['Folate deficiency','Abnormal membrane lipids (round macrocytes)'],['Acanthocytes (spur cell anaemia)','Zieve syndrome','Wilson disease','Autoimmune hepatitis with AIHA']],
   'Pregnancy':[['Dilution (Hb ≤ 11 g/dL from week 8)','Protein deficiency','Aplasia from viruses or drugs','Puerperal blood loss'],['Iron deficiency'],['Folate (and B12) deficiency'],['MAHA, HELLP, AIHA']],
   'Thyroid and endocrine':[['Low metabolism lowers EPO (hypothyroidism, hypopituitarism, Addison disease, androgen deficiency)','Dilution','Antithyroid drug aplasia','Marrow sclerosis in hyperparathyroidism'],['Menorrhagia','Less iron absorption without thyroxine'],['Non-megaloblastic macrocytosis','Pernicious anaemia with autoimmune thyroiditis'],[]],
   'Alcohol':[['Anaemia of chronic disorders','Toxic marrow suppression','Hypersplenism'],['Iron deficiency (intake, absorption, bleeding)','Ring sideroblasts'],['Folate and B12 deficiency','Direct macrocytosis'],['Lipid abnormalities, hypophosphataemia, Zieve syndrome']]};
  const H=['Normocytic or hypoproliferative','Microcytic','Macrocytic','Haemolytic'];
  const keys=Object.keys(D);let cur=keys[0];
  w.innerHTML=`<div class="chips">${keys.map(k=>`<button class="chip" data-k="${k}">${k}</button>`).join('')}</div><div class="agg sysg"></div>`;
  function r(){w.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===cur));
    w.querySelector('.sysg').innerHTML=D[cur].map((l,i)=>`<div class="agc ${l.length?'ok':''}" style="${l.length?'':'opacity:.5'}"><span class="eyebrow">${H[i]}</span>${l.length?'<ul style="margin:.3rem 0 0;padding-left:1.1rem">'+l.map(x=>`<li>${x}</li>`).join('')+'</ul>':'<b>Not typical</b>'}</div>`).join('')}
  w.addEventListener('click',e=>{const b=e.target.closest('.chip');if(b){cur=b.dataset.k;r()}});r()};

/* ---------- Chapter 12: CHIP / CCUS ---------- */
W.chip=function(w){const q=id=>w.querySelector('#'+id).value==='1';
  function out(){const m=q('cMut'),c=q('cCyt'),n=q('cNeo');let t;
    if(n)t='<b>Defined myeloid neoplasm.</b> Classify it by the marrow and genetics (MDS, MPN, MDS/MPN or AML).';
    else if(m&&c)t='<b>CCUS</b>: a clone with persistent unexplained cytopenia but no neoplasm. Follow up; risk depends on clone size, number of mutations and the genes involved.';
    else if(m)t='<b>CHIP</b>: a clone without unexplained cytopenia. Risk of progression is about 0.5–1% a year; cardiovascular risk is increased.';
    else if(c)t='<b>ICUS</b>: unexplained persistent cytopenia without a detectable clone. Repeat studies over time.';
    else t='No clonal haematopoiesis and no cytopenia: <b>normal</b>, as far as these tests show.';
    w.querySelector('#cOut').innerHTML=t}
  w.querySelectorAll('select').forEach(s=>s.onchange=out);out()};

/* ---------- Chapter 13: MPN classifier ---------- */
W.mpncls=function(w){const q=id=>w.querySelector('#'+id);
  function out(){const m=q('mSex').value==='m',hb=+q('mHb').value,plt=+q('mPlt').value,wbc=+q('mWbc').value,g=q('mGen').value,bm=q('mBm').value,epo=q('mEpo').value==='low',minor=q('mMin').checked;
    let dx,t;const drv=['jak2','ex12','calr','mpl'].includes(g),clone=drv||g==='other';
    const hbHi=hb>(m?16.5:16),hbVery=hb>(m?18.5:16.5);
    if(g==='bcr'){dx='CML';t='BCR::ABL1 defines <b>chronic myeloid leukaemia</b>, whatever the counts. Check the marrow for phase and blasts.'}
    else if(hbHi&&(g==='jak2'||g==='ex12')&&(bm==='pan'||(bm==='na'&&hbVery&&epo))){dx='PV';t='Raised Hb, JAK2 mutation and '+(bm==='pan'?'panmyelosis':'a very high Hb with low EPO (marrow optional)')+': <b>polycythaemia vera</b>.'+(epo?'':' EPO is not low, but the three major criteria are met.')}
    else if(hbHi&&(g==='jak2'||g==='ex12')){dx='Probable PV';t='Raised Hb with a JAK2 mutation. Complete the criteria: marrow biopsy, or a very high Hb with low EPO.'}
    else if(hbHi&&!clone){dx='Secondary?';t='Erythrocytosis without a clonal marker: look for hypoxia, smoking, renal or hepatic tumours, and check EPO (high in secondary causes).'}
    else if(bm==='fib'&&clone){dx=minor?'Overt PMF':'Overt PMF?';t='Atypical megakaryocytes with grade 2–3 fibrosis and a clonal marker: <b>overt primary myelofibrosis</b>'+(minor?'.':' if at least one minor criterion is present (tick the box when it is).')}
    else if(bm==='pre'&&clone){dx=minor?'Pre-fibrotic PMF':'Pre-PMF?';t='Atypical clustered megakaryocytes without significant fibrosis: <b>pre-fibrotic myelofibrosis</b>'+(minor?'. It can mimic ET in the blood.':', but at least one minor criterion is needed.')}
    else if(plt>=450&&bm==='et'&&clone){dx='ET';t='Platelets ≥ 450 × 10⁹/L, large mature hyperlobulated megakaryocytes and a '+(drv?'driver mutation':'clonal marker')+': <b>essential thrombocythaemia</b>.'}
    else if(plt>=450&&!clone){dx='Reactive?';t='Thrombocytosis without a clonal marker: exclude iron deficiency, bleeding, infection, inflammation and malignancy first. ET remains possible if no reactive cause is found (triple-negative).'}
    else if(plt>=450&&bm==='na'){dx='Needs marrow';t='Thrombocytosis with a clonal marker: a marrow biopsy is needed to separate ET from pre-fibrotic PMF and PV.'}
    else if(wbc>=25&&!clone){dx='Check CNL / reactive';t='Neutrophilia ≥ 25 × 10⁹/L: test CSF3R and exclude reactive causes for chronic neutrophilic leukaemia.'}
    else if(clone){dx='MPN-NOS?';t='A clonal driver with features that do not fit a single entity. Consider MPN-NOS, or reassess when the picture evolves.'}
    else {dx='No MPN';t='No clonal marker and no criteria met.'}
    q('mDx').textContent=dx;q('mOut').innerHTML=t}
  w.querySelectorAll('input,select').forEach(i=>i.oninput=i.onchange=out);out()};

/* ---------- Yes/No work-up flowchart (generic) ---------- */
W.flow=function(w){
  const T=JSON.parse(document.getElementById(w.dataset.src).textContent);
  let path=[],full=false;
  const at=p=>[...p].reduce((n,a)=>n[a],T);
  function tree(n,p){
    const on=path.join('').startsWith(p),cur=path.join('')===p;
    const lab=n.dx?`<b>${n.dx}</b>`:n.q;
    let h=`<button class="fl-t${n.dx?' lf':''}${on?' on':''}${cur?' cur':''}" data-p="${p}">${lab}</button>`;
    if(!n.dx)h+=`<ul>${['y','n'].map(a=>`<li><span class="fl-tag ${a}">${a==='y'?'Yes':'No'}</span>${tree(n[a],p+a)}</li>`).join('')}</ul>`;
    return h}
  function render(){
    let n=T,h='<ol class="fl-path">';
    path.forEach((a,i)=>{h+=`<li><button class="fl-node done" data-p="${path.slice(0,i).join('')}" title="Change this answer">${n.q}</button><div class="fl-arrow ${a}"><span>${a==='y'?'Yes':'No'}</span></div></li>`;n=n[a]});
    if(n.dx)h+=`<li><div class="fl-node leaf" tabindex="-1"><div class="eyebrow">Most likely</div><b>${n.dx}</b>${n.d?`<p>${n.d}</p>`:''}${n.next?`<p class="fl-next"><b>Next step:</b> ${n.next}</p>`:''}</div></li>`;
    else h+=`<li><div class="fl-node cur"><div class="eyebrow">Step ${path.length+1}</div><span class="fl-q">${n.q}</span>${n.hint?`<p class="note">${n.hint}</p>`:''}<div class="fl-btns"><button class="btn fl-a y" data-a="y">Yes</button><button class="btn fl-a n" data-a="n">No</button></div></div></li>`;
    h+='</ol>';
    h+=`<div class="fl-ctl"><button class="btn" data-c="back"${path.length?'':' disabled'}>Back one step</button><button class="btn" data-c="reset"${path.length?'':' disabled'}>Start again</button><button class="btn" data-c="full" aria-expanded="${full}">${full?'Hide':'Show'} the whole chart</button></div>`;
    if(full)h+=`<div class="fl-tree"><p class="note">Tap any box to jump to it.</p>${tree(T,'')}</div>`;
    w.innerHTML=h}
  w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.a){path.push(b.dataset.a);render();const f=w.querySelector('.fl-node.leaf,.fl-node.cur');if(f&&f.getBoundingClientRect().bottom>innerHeight)f.scrollIntoView({block:'nearest',behavior:'smooth'})}
    else if(b.dataset.p!==undefined){path=[...b.dataset.p];render()}
    else if(b.dataset.c==='back'){path.pop();render()}
    else if(b.dataset.c==='reset'){path=[];render()}
    else if(b.dataset.c==='full'){full=!full;render()}});
  render()};

/* ---------- Chapter 14: SM criteria checker ---------- */
W.smcrit=function(w){
  const C=[['maj','Major: dense aggregates of ≥15 mast cells in marrow or another extracutaneous organ'],
   ['m1','Minor: >25% of mast cells atypical (type I or II) or spindle-shaped'],
   ['m2','Minor: activating KIT mutation (codon 816 or other critical region)'],
   ['m3','Minor: mast cells express CD2, CD25 or CD30'],
   ['m4','Minor: baseline tryptase >20 ng/mL (no associated myeloid neoplasm)']];
  w.innerHTML=`<div class="chips">${C.map(([k,l])=>`<label class="chk"><input type="checkbox" data-k="${k}"> ${l}</label>`).join('')}</div><p class="verdict" id="smOut" aria-live="polite"></p>`;
  function out(){const v=k=>w.querySelector(`[data-k="${k}"]`).checked;const minors=['m1','m2','m3','m4'].filter(v).length;const maj=v('maj');
    const ok=(maj&&minors>=1)||minors>=3;
    w.querySelector('#smOut').innerHTML=ok?`<b>Criteria met for systemic mastocytosis</b> (${maj?'major + '+minors+' minor':minors+' minor'}). Now look for B and C findings and an associated neoplasm to name the subtype; the work-up chart below does this step by step.`
      :`<b>Criteria not met</b> (${maj?'major only':'major absent'}, ${minors} minor). ${maj?'One more minor criterion is needed.':'Need the major plus one minor, or three minor criteria.'} Clonal markers without the criteria suggest monoclonal mast cell activation syndrome.`}
  w.addEventListener('change',out);out()};

/* ---------- Chapter 15: dysplasia and blast counter ---------- */
W.mdscount=function(w){
  const F=[['eD','Dysplastic erythroblasts',14],['eT','Erythroblasts counted',100],['gD','Dysplastic granulocytes',6],['gT','Granulocytes counted',100],['mD','Dysplastic megakaryocytes',9],['mT','Megakaryocytes counted',30],['bm','Marrow blasts (of 500 cells)',35],['pb','Blood blasts (of 200 leucocytes)',4]];
  w.innerHTML=`<div class="ir">${F.map(([id,l,v])=>`<label for="mc_${id}">${l}<input id="mc_${id}" type="number" inputmode="numeric" min="0" value="${v}"></label>`).join('')}<label class="chk" style="font-weight:400"><input id="mc_auer" type="checkbox"> Auer rods seen</label></div><div class="scr-out" id="mcOut" aria-live="polite"></div>`;
  const g=id=>+w.querySelector('#mc_'+id).value||0;
  function out(){
    const L=[['Erythroid','eD','eT'],['Granulocytic','gD','gT'],['Megakaryocytic','mD','mT']].map(([n,d,t])=>{const p=g(t)?100*g(d)/g(t):0;return [n,p,g(t)]});
    const sig=L.filter(x=>x[1]>=10);const bm=100*g('bm')/500,pb=100*g('pb')/200,auer=w.querySelector('#mc_auer').checked;
    let band;if(bm>=20||pb>=20)band='<b>≥20% blasts: AML range</b> (Chapter 17).';
    else if(bm>=10||pb>=5||auer)band='<b>MDS with increased blasts-2 range</b> (10–19% marrow, 5–19% blood, or Auer rods).';
    else if(bm>=5||pb>=2)band='<b>MDS with increased blasts-1 range</b> (5–9% marrow or 2–4% blood).';
    else band='<b>Low blasts</b> (&lt;5% marrow and &lt;2% blood): MDS-LB, MDS-5q, MDS-SF3B1 or MDS-h depending on genetics and cellularity.';
    const mWarn=g('mT')<30?'<div class="note">Fewer than 30 megakaryocytes counted: megakaryocytic dysplasia cannot be judged reliably.</div>':'';
    w.querySelector('#mcOut').innerHTML=`<div class="verdict"><b>Dysplasia:</b> ${L.map(([n,p])=>`${n} ${p.toFixed(0)}%${p>=10?' ✔':''}`).join(' · ')}<div class="note">${sig.length?`Significant (≥10%) in ${sig.length} lineage${sig.length>1?'s':''}: ${sig.map(x=>x[0].toLowerCase()).join(', ')}.`:'No lineage reaches 10%: dysplasia is not significant.'}</div>${mWarn}</div>
      <div class="verdict"><b>Blasts:</b> marrow ${bm.toFixed(1)}%, blood ${pb.toFixed(1)}%. ${band}</div>`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

W.cmml=function(w){
  const F=[['wbc','WBC (× 10⁹/L)',16.4],['mono','Monocytes (% of WBC)',22],['pb','Blood blasts + promonocytes (%)',2],['bm','Marrow blasts + promonocytes (%)',7]];
  const C=[['ex','Not CML/MPN; no PDGFRA, PDGFRB, FGFR1 or JAK2 rearrangement',1],['s1','Supporting 1: dysplasia in ≥1 myeloid lineage',1],['s2','Supporting 2: acquired clonal cytogenetic or molecular abnormality',0],['s3','Supporting 3: abnormal monocyte partitioning (classical CD14+CD16− >94%)',1],['au','Auer rods seen',0]];
  w.innerHTML=`<div class="ir">${F.map(([id,l,v])=>`<label for="cm_${id}">${l}<input id="cm_${id}" type="number" inputmode="decimal" min="0" step="0.1" value="${v}"></label>`).join('')}</div><div class="ir">${C.map(([id,l,v])=>`<label class="chk" style="font-weight:400"><input id="cm_${id}" type="checkbox"${v?' checked':''}> ${l}</label>`).join('')}</div><div class="scr-out" id="cmOut" aria-live="polite"></div>`;
  const g=id=>+w.querySelector('#cm_'+id).value||0,c=id=>w.querySelector('#cm_'+id).checked;
  function out(){
    const wbc=g('wbc'),mp=g('mono'),am=wbc*mp/100,pb=g('pb'),bm=g('bm');
    const pre1=am>=0.5&&mp>=10,pre2=pb<20&&bm<20,pre=pre1&&pre2&&c('ex');
    const ns=['s1','s2','s3'].filter(c).length;
    const sup=am>=1?ns>=1:(c('s1')&&c('s2'));
    let v,sub='';
    if(!pre2)v='<b>Blasts + promonocytes ≥20%: acute leukaemia range</b> (Chapter 17), not CMML.';
    else if(!pre1)v=`<b>Prerequisite not met:</b> monocytosis needs ≥0.5 × 10⁹/L <i>and</i> ≥10%. ${mp<10&&wbc>=13?'With neutrophilia and left shift, think of MDS/MPN with neutrophilia.':''}`;
    else if(!c('ex'))v='<b>Exclusions not confirmed:</b> rule out CML (BCR::ABL1), other MPNs and myeloid/lymphoid neoplasms with eosinophilia and TK rearrangement first.';
    else if(!sup)v=am>=1?'<b>No supporting criterion:</b> with monocytes ≥1 × 10⁹/L at least one is needed. Consider reactive monocytosis.':'<b>Supporting criteria not met:</b> with monocytes &lt;1 × 10⁹/L both dysplasia (1) and a clonal abnormality (2) are required.';
    else{const two=pb>=5||bm>=10||c('au');v=`<b>Meets WHO 2022 criteria for CMML: ${two?'CMML-2':'CMML-1'}, ${wbc>=13?'myeloproliferative':'myelodysplastic'} type.</b>`;
      sub=`<div class="note">${two?'CMML-2: 5–19% blood or 10–19% marrow blasts + promonocytes, or Auer rods.':'CMML-1: &lt;5% blood and &lt;10% marrow blasts + promonocytes, no Auer rods.'} ${wbc>=13?'WBC ≥13: expect splenomegaly and constitutional symptoms.':'WBC &lt;13: cytopenias and marrow failure symptoms dominate.'}</div>`}
    w.querySelector('#cmOut').innerHTML=`<div class="verdict"><b>Absolute monocytes:</b> ${am.toFixed(2)} × 10⁹/L (${mp}%). ${pre1?'✔ ≥0.5 and ≥10%':'✘ below threshold'}<div class="note">${am>=1?'Monocytes ≥1 × 10⁹/L: one supporting criterion is enough.':'Monocytes &lt;1 × 10⁹/L: supporting criteria 1 and 2 are both needed.'} Supporting criteria ticked: ${ns} of 3.</div></div><div class="verdict">${v}${sub}</div>`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

W.amlresp=function(w){
  const F=[['bm','Marrow blasts (%)',3],['anc','Neutrophils (× 10⁹/L)',1.4],['plt','Platelets (× 10⁹/L)',85],['pre','Marrow blasts before treatment (%)',62],['cyc','Intensive induction courses given',1]];
  const C=[['pb','Blasts in the blood',0],['auer','Blasts with Auer rods',0],['emd','Extramedullary disease',0],['mrd','MRD negative (PCR or flow)',0],['prior','Patient was previously in remission',0]];
  w.innerHTML=`<div class="ir">${F.map(([id,l,v])=>`<label for="ar_${id}">${l}<input id="ar_${id}" type="number" inputmode="decimal" min="0" step="0.1" value="${v}"></label>`).join('')}</div><div class="ir">${C.map(([id,l,v])=>`<label class="chk" style="font-weight:400"><input id="ar_${id}" type="checkbox"${v?' checked':''}> ${l}</label>`).join('')}</div><div class="scr-out" id="arOut" aria-live="polite"></div>`;
  const g=id=>+w.querySelector('#ar_'+id).value||0,c=id=>w.querySelector('#ar_'+id).checked;
  function out(){
    const bm=g('bm'),anc=g('anc'),plt=g('plt'),pre=g('pre'),cyc=g('cyc');
    const clear=bm<5&&!c('pb')&&!c('auer')&&!c('emd');
    const rec=anc>1&&plt>100;
    let v,n;
    if(c('prior')&&(bm>=5||c('pb')||c('emd'))){v='Haematological relapse';n='Marrow blasts ≥5%, blasts back in the blood, or new extramedullary disease after remission.'}
    else if(clear&&rec){v=c('mrd')?'Complete remission without MRD (CR MRD−)':'Complete remission (CR)';n=c('mrd')?'CR plus a negative genetic marker by PCR or flow cytometry: the best response.':'Marrow blasts &lt;5%, no circulating blasts or Auer rods, no extramedullary disease, ANC &gt;1.0 and platelets &gt;100. Check MRD next.'}
    else if(clear){v='CR with incomplete haematological recovery (CRi)';n=`All the marrow and blood-blast criteria of CR, but ${anc<=1?'neutrophils ≤1.0':''}${anc<=1&&plt<=100?' and ':''}${plt<=100?'platelets ≤100':''} × 10⁹/L.`}
    else if(bm<5&&!c('auer')&&!c('emd')){v='Morphologic leukaemia-free state (MLFS)';n='Marrow blasts &lt;5% without Auer rods or extramedullary disease; no blood recovery is required. Recheck the blood blasts.'}
    else if(bm>=5&&bm<=25&&pre&&bm<=pre/2&&rec&&!c('pb')){v='Partial remission (PR)';n=`Blood criteria of CR met; marrow blasts 5–25% and down by at least 50% (from ${pre}% to ${bm}%).`}
    else if(cyc>=2){v='Primary refractory disease';n='No CR or CRi after 2 courses of intensive induction (excluding death in aplasia).'}
    else {v='No response yet';n='Criteria for CR, CRi, MLFS or PR are not met. Reassess after the next course; refractory if still not in CR or CRi after 2 courses.'}
    const why=[bm<5?'✔ marrow blasts &lt;5%':'✘ marrow blasts ≥5%',!c('pb')?'✔ no blood blasts':'✘ blood blasts',!c('auer')?'✔ no Auer rods':'✘ Auer rods',!c('emd')?'✔ no extramedullary disease':'✘ extramedullary disease',anc>1?'✔ ANC &gt;1.0':'✘ ANC ≤1.0',plt>100?'✔ platelets &gt;100':'✘ platelets ≤100'];
    w.querySelector('#arOut').innerHTML=`<div class="verdict"><b>${v}</b><div class="note">${n}</div></div><div class="verdict"><div class="note">${why.join(' · ')}</div></div>`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

W.mpal=function(w){
  const G=[['B lineage',[['b19s','CD19 strong (>50% of normal B progenitor)',1],['b19w','CD19 weak',0],['b10','CD10 strong',1],['b22','CD22 strong',0],['b79','CD79a strong',1]]],
    ['T lineage',[['t3','Cytoplasmic or surface CD3 bright (>50% of mature T cells), or IHC with non-zeta antibody',0]]],
    ['Myeloid lineage',[['m1','MPO in part >50% of mature neutrophil level',1],['nse','Non-specific esterase (diffuse)',0],['c11','CD11c',0],['c14','CD14',0],['c64','CD64',0],['lys','Lysozyme',0]]],
    ['Other',[['stem','Stem cell markers only (CD34, HLA-DR, CD38) with no lineage marker',0],['twopop','Two separate blast populations seen on flow',0]]]];
  w.innerHTML=G.map(([h,L])=>`<h3 style="margin:.6em 0 .2em">${h}</h3><div class="ir">${L.map(([id,l,v])=>`<label class="chk" style="font-weight:400"><input id="mp_${id}" type="checkbox"${v?' checked':''}> ${l}</label>`).join('')}</div>`).join('')+`<div class="scr-out" id="mpOut" aria-live="polite"></div>`;
  const c=id=>w.querySelector('#mp_'+id).checked;
  function out(){
    const t=c('t3');const bOthers=['b10','b22','b79'].filter(x=>!(x==='b79'&&t)).filter(c).length;
    const B=(c('b19s')&&bOthers>=1)||(c('b19w')&&bOthers>=2);
    const mono=['nse','c11','c14','c64','lys'].filter(c).length>=2;const M=c('m1')||mono;
    const L=[B&&'B',t&&'T',M&&'myeloid'].filter(Boolean);
    let v,n='';
    if(!L.length){v=c('stem')?'Acute undifferentiated leukaemia (AUL)':'Acute leukaemia of ambiguous lineage, NOS';n=c('stem')?'No lineage can be assigned; blasts carry stem cell markers only. Exclude AML with minimal differentiation and non-haemopoietic tumours.':'Markers present do not allow a lineage to be assigned.'}
    else if(L.length===1){v=`Single lineage: ${L[0]==='myeloid'?'AML':L[0]+'-ALL'}`;n='Only one lineage meets the criteria. Aberrant markers of another lineage (for example CD13 or CD33 on ALL, CD7 or CD19 on AML) are common and do not make MPAL.'}
    else{v=`Mixed-phenotype acute leukaemia, ${L.join('/')}`;n=`${c('twopop')?'Bilineal: two populations, each of one lineage.':'Biphenotypic: one population expressing both lineages.'} Next, look for BCR::ABL1, KMT2A, ZNF384 or BCL11B, which define genetic types.`}
    const why=[`B: ${B?'✔':'✘'}${c('b19s')||c('b19w')?` (CD19 ${c('b19s')?'strong':'weak'} + ${bOthers} of CD10/CD22/CD79a${t?' — CD79a not counted when T is present':''})`:' (no CD19)'}`,`T: ${t?'✔':'✘'}`,`Myeloid: ${M?'✔':'✘'}${c('m1')?' (MPO)':mono?' (≥2 monocytic markers)':''}`];
    w.querySelector('#mpOut').innerHTML=`<div class="verdict"><b>${v}</b><div class="note">${n}</div></div><div class="verdict"><div class="note">${why.join(' · ')}</div></div>`}
  w.addEventListener('change',out);out()};

W.germ=function(w){
  const D=JSON.parse(document.getElementById(w.dataset.src).textContent);
  const G=['All',...new Set(D.map(x=>x.g))];let cur='All',q='';
  w.innerHTML=`<label for="gmQ" style="display:block;font-weight:600;margin-bottom:.3em">Search a gene, syndrome or feature</label><input id="gmQ" type="search" placeholder="e.g. RUNX1, platelets, monosomy 7" style="width:100%;max-width:420px;padding:.5em .7em;font:inherit;border:1px solid var(--rule);border-radius:8px;background:var(--card);color:var(--ink)"><div class="chips" style="margin:.7em 0">${G.map(g=>`<button class="chip" data-g="${g}" aria-pressed="${g==='All'}">${g}</button>`).join('')}</div><div id="gmB" class="gm-grid"></div><p class="note" id="gmN"></p>`;
  function draw(){const r=D.filter(x=>(cur==='All'||x.g===cur)&&(!q||JSON.stringify(x).toLowerCase().includes(q)));
    w.querySelector('#gmB').innerHTML=r.map(x=>`<div class="gm-card"><div class="gm-h"><b>${x.n}</b><span>${x.g}</span></div><div class="gm-m"><span>Inheritance: ${x.i}</span><span>Age: ${x.a}</span></div><p><b>Mechanism:</b> ${x.m}</p><p><b>Features:</b> ${x.f}</p></div>`).join('')||'<p>No match.</p>';
    w.querySelector('#gmN').textContent=`${r.length} of ${D.length} shown.`}
  w.querySelector('#gmQ').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();draw()});
  w.querySelectorAll('[data-g]').forEach(b=>b.addEventListener('click',()=>{cur=b.dataset.g;w.querySelectorAll('[data-g]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()}));
  draw()};

W.ballrisk=function(w){
  const GEN=[['none','Not yet known',''],['hyper','High hyperdiploidy (51–65)','fav'],['etv','ETV6::RUNX1','fav'],['dux','DUX4 rearranged','fav'],['tcf','TCF3::PBX1','int'],['bcr','BCR::ABL1','adv*'],['like','BCR::ABL1-like','adv'],['kmt','KMT2A rearranged','adv'],['hypo','High hypodiploidy (≤43)','adv'],['iamp','iAMP21','adv*'],['hlf','TCF3::HLF','adv'],['il3','IGH::IL3','int'],['nos','B-ALL, NOS','int']];
  const lab={fav:'favourable',int:'intermediate',adv:'adverse','adv*':'adverse, but improved by targeted or intensified therapy'};
  w.innerHTML=`<div class="ir"><label for="br_age">Age (years)<input id="br_age" type="number" inputmode="decimal" min="0" step="0.1" value="4"></label><label for="br_wbc">WBC (× 10⁹/L)<input id="br_wbc" type="number" inputmode="decimal" min="0" step="0.1" value="12"></label><label for="br_chr">Modal chromosome number<input id="br_chr" type="number" inputmode="numeric" min="20" max="90" value="46"></label><label for="br_mrd">End-of-induction MRD (%)<input id="br_mrd" type="number" inputmode="decimal" min="0" step="0.001" value="0.005"></label></div>
  <div class="ir"><label for="br_gen">Genetic subtype<select id="br_gen">${GEN.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label><label for="br_cns">CNS status<select id="br_cns"><option value="1">CNS1: no blasts in CSF</option><option value="2">CNS2: blasts, &lt;5 WBC/µL</option><option value="3">CNS3: ≥5 WBC/µL with blasts, or palsy/mass</option></select></label></div><div class="scr-out" id="brOut" aria-live="polite"></div>`;
  const v=id=>w.querySelector('#br_'+id).value,n=id=>+v(id)||0;
  function out(){
    const age=n('age'),wbc=n('wbc'),ch=n('chr'),mrd=n('mrd'),g=GEN.find(x=>x[0]===v('gen'));
    let pl;if(!ch)pl='—';else if(ch<=31)pl='near-haploid (24–31): high hypodiploid group, poor';else if(ch<=39)pl='low-hypodiploid (32–39): poor; test germline TP53 (Li–Fraumeni)';else if(ch<=43)pl='high-hypodiploid (40–43): poor';else if(ch<=45)pl='near-diploid (44–45): not in the hypodiploid group';else if(ch<=50)pl='diploid or low hyperdiploid (46–50)';else if(ch<=65)pl='high hyperdiploid (51–65): very favourable';else pl='near-triploid or above: beware masked hypodiploidy (doubled clone); check SNP array and DNA index';
    const nci=age>=1&&age<10&&wbc<50;const flags=[];
    if(age<1)flags.push('infant (think KMT2A)');if(age>=10)flags.push('age ≥10');if(wbc>=50)flags.push('WBC ≥50');if(v('cns')==='3')flags.push('CNS3 disease');else if(v('cns')==='2')flags.push('CNS2');if(mrd>=0.01)flags.push(`MRD ${mrd}% (≥0.01%)`);if(g[2].startsWith('adv'))flags.push(g[1]);
    w.querySelector('#brOut').innerHTML=`<div class="verdict"><b>NCI group: ${age<1?'infant protocol':nci?'standard risk':'high risk'}</b><div class="note">Standard risk needs age 1–9.99 years and WBC &lt;50 × 10⁹/L.</div></div>
    <div class="verdict"><b>Ploidy:</b> ${pl}</div>
    <div class="verdict"><b>Genetics:</b> ${g[2]?g[1]+' — '+lab[g[2]]:'complete karyotype, FISH and molecular tests; without them call it B-ALL, not further classified.'}</div>
    <div class="verdict"><b>Adverse features:</b> ${flags.length?flags.join(', '):'none entered'}.<div class="note">Children do better than adults. Early MRD response is the strongest single predictor.</div></div>`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

W.cllscore=function(w){
  const M=[['sig','Surface Ig','Weak','Strong'],['cd5','CD5','Positive','Negative'],['cd23','CD23','Positive','Negative'],['fmc7','FMC7','Negative','Positive'],['cd22','CD22 or CD79b','Weak','Strong']];
  const ck=(id,l,v)=>`<label class="chk" style="font-weight:400"><input id="cs_${id}" type="checkbox"${v?' checked':''}> ${l}</label>`;
  w.innerHTML=`<h3 style="margin-top:0">1. Matutes score</h3><div class="ir">${M.map(([id,l,a,b])=>`<label for="cs_${id}">${l}<select id="cs_${id}"><option value="1">${a} (1 point)</option><option value="0">${b} (0)</option></select></label>`).join('')}</div><div class="scr-out" id="csM" aria-live="polite"></div>
  <h3>2. Rai and Binet stage</h3><div class="ir"><label for="cs_lym">Lymphocytes (× 10⁹/L)<input id="cs_lym" type="number" inputmode="decimal" min="0" step="0.1" value="24"></label><label for="cs_hb">Haemoglobin (g/dL)<input id="cs_hb" type="number" inputmode="decimal" min="0" step="0.1" value="12.8"></label><label for="cs_plt">Platelets (× 10⁹/L)<input id="cs_plt" type="number" inputmode="numeric" min="0" value="182"></label></div>
  <div class="ir">${ck('cer','Cervical nodes',1)}${ck('axi','Axillary nodes',1)}${ck('ing','Inguinal nodes',0)}${ck('spl','Spleen palpable',0)}${ck('liv','Liver palpable',0)}</div><div class="scr-out" id="csS" aria-live="polite"></div>`;
  const q=id=>w.querySelector('#cs_'+id),n=id=>+q(id).value||0,c=id=>q(id).checked;
  function out(){
    const sc=M.reduce((a,[id])=>a+ +q(id).value,0);
    const mv=sc>=4?['Typical CLL','Score 4–5. Confirm CD200 bright and cyclin D1 negative.']:sc===3?['Atypical CLL','Score 3. Exclude mantle cell lymphoma with cyclin D1 or SOX11 and FISH for t(11;14).']:['Not CLL: another B-cell lymphoma in leukaemic phase','Score 0–2. Think mantle cell, marginal zone, follicular, hairy cell or lymphoplasmacytic lymphoma.'];
    w.querySelector('#csM').innerHTML=`<div class="verdict"><b>Score ${sc}/5: ${mv[0]}</b><div class="note">${mv[1]}</div></div>`;
    const lym=n('lym'),hb=n('hb'),plt=n('plt'),nodes=c('cer')||c('axi')||c('ing'),org=c('spl')||c('liv');
    const areas=['cer','axi','ing','spl','liv'].filter(c).length;
    let rai,rr;
    if(lym<=5){rai=null}
    else if(plt&&plt<100){rai='IV'}else if(hb&&hb<11){rai='III'}else if(org){rai='II'}else if(nodes){rai='I'}else rai='0';
    rr=rai==='0'?'low risk':rai==='I'||rai==='II'?'intermediate risk':'high risk';
    let bin,br;if((hb&&hb<10)||(plt&&plt<100)){bin='C';br='high risk'}else if(areas>=3){bin='B';br='intermediate risk'}else{bin='A';br='low risk'}
    w.querySelector('#csS').innerHTML=lym<=5?`<div class="verdict"><b>Lymphocytes ≤5 × 10⁹/L</b><div class="note">CLL needs a clonal B-cell count ≥5 × 10⁹/L. Below that, think MBL, or SLL if nodes are enlarged.</div></div>`:
    `<div class="verdict"><b>Rai stage ${rai}: ${rr}</b><div class="note">0 lymphocytosis only; I nodes; II spleen or liver; III Hb &lt;11 g/dL; IV platelets &lt;100 × 10⁹/L.</div></div><div class="verdict"><b>Binet stage ${bin}: ${br}</b> (${areas} of 5 lymphoid areas)<div class="note">A: fewer than 3 areas; B: 3 or more; C: Hb &lt;10 g/dL or platelets &lt;100 × 10⁹/L, whatever the areas. Check that anaemia or thrombocytopenia is not autoimmune before upstaging.</div></div>`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

W.blpd=function(w){
  const D=JSON.parse(document.getElementById(w.dataset.src).textContent),K=D.markers;
  w.innerHTML=`<p class="note" style="margin-top:0">Set each marker you know. Leave the rest as "not done".</p><div class="ir bl-grid">${K.map((m,i)=>`<label for="bl_${i}">${m}<select id="bl_${i}"><option value="">not done</option><option value="+">positive</option><option value="-">negative</option></select></label>`).join('')}</div><div class="scr-out" id="blOut" aria-live="polite"></div>`;
  const val=(u,t)=>{t=t.replace(/−/g,'-');if(t==='n/a')return null;const pos={'+':2,'+/-':1,'-/+':-1,'-':-2}[t];if(pos===undefined)return null;return u==='+'?pos:-pos};
  function out(){
    const sel=K.map((_,i)=>w.querySelector('#bl_'+i).value);const used=sel.filter(Boolean).length;
    if(!used){w.querySelector('#blOut').innerHTML='<div class="verdict"><b>Choose at least one marker.</b><div class="note">CD5 and CD10 are the best place to start.</div></div>';return}
    const r=D.rows.map(([name,vals,tip])=>{let s=0,mx=0,mis=[];vals.forEach((t,i)=>{if(!sel[i])return;const v=val(sel[i],t);if(v===null)return;s+=v;mx+=2;if(v<0)mis.push(K[i])});return{name,tip,p:mx?Math.round(50+50*s/mx):0,mis}}).sort((a,b)=>b.p-a.p);
    w.querySelector('#blOut').innerHTML=r.slice(0,4).map((x,i)=>`<div class="verdict"${i?' style="opacity:.85"':''}><b>${x.name}: ${x.p}% match</b><div class="note">${x.tip}${x.mis.length?' Against it: '+x.mis.join(', ')+'.':''}</div></div>`).join('')+'<p class="note">A teaching aid, not a diagnosis: always integrate morphology, histology and genetics.</p>'}
  w.addEventListener('change',out);out()};

W.score=function(w){
  const L=JSON.parse(document.getElementById(w.dataset.src).textContent);let k=0;
  w.innerHTML=(L.length>1?`<div class="ir" role="group" aria-label="Choose a score">${L.map((s,i)=>`<button type="button" class="chip" data-i="${i}" aria-pressed="${i===0}">${s.name}</button>`).join('')}</div>`:'')+'<div class="sc-body"></div>';
  const body=w.querySelector('.sc-body');
  function draw(){const s=L[k];
    body.innerHTML=`<p class="note" style="margin-top:.2rem">${s.intro||''}</p><div class="ir">${s.items.map((it,i)=>`<label class="chk" style="font-weight:400"><input type="${it.g?'radio':'checkbox'}"${it.g?` name="sg${k}-${it.g}"`:''}${it.def?' checked':''} data-j="${i}"> ${it.l}${it.g?` (${it.pts||0})`:(it.pts||1)!==1?` (${it.pts} points)`:''}</label>`).join('')}</div><div class="scr-out" aria-live="polite"></div>`;out()}
  function out(){const s=L[k];const on=[...body.querySelectorAll('input:checked')].map(x=>s.items[+x.dataset.j]);
    const sc=on.reduce((a,it)=>a+(it.g?(it.pts||0):(it.pts||1)),0),ids=on.map(it=>it.id).sort().join(',');
    const b=s.bands.find(b=>b.only!==undefined?b.only.slice().sort().join(',')===ids:sc>=b.min&&sc<=b.max)||{t:'—',d:''};
    body.querySelector('.scr-out').innerHTML=`<div class="verdict"><b>${s.name}: ${sc} point${sc===1?'':'s'}, ${b.t}</b><div class="note">${b.d}</div></div>${s.note?`<p class="note">${s.note}</p>`:''}`}
  w.addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;k=+c.dataset.i;w.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===c));draw()});
  w.addEventListener('change',out);draw()};

W.pcd=function(w){
  const F=[['sm','Serum M protein (g/dL)',3.4],['um','Urine M protein (mg/24 h)',0],['bm','Clonal marrow plasma cells (%)',18],['flc','Involved/uninvolved FLC ratio',12],['pb','Blood plasma cells (% of WBC)',0]];
  const C=[['c','Hypercalcaemia (Ca >2.75 mmol/L or >0.25 above normal)',0],['r','Renal insufficiency (creatinine >177 µmol/L or CrCl <40) from light chains',0],['a','Anaemia (Hb <10 g/dL or >2 below normal)',0],['b','Lytic bone lesion(s) on CT/PET-CT or X-ray',0],['mri','More than 1 focal lesion (≥5 mm) on MRI',0],['sol','A single biopsy-proven plasmacytoma',0],['igm','The M protein is IgM',0],['am','Amyloid on tissue biopsy',0]];
  w.innerHTML=`<div class="ir">${F.map(([id,l,v])=>`<label for="pc_${id}">${l}<input id="pc_${id}" type="number" inputmode="decimal" min="0" step="0.1" value="${v}"></label>`).join('')}</div><div class="ir">${C.map(([id,l,v])=>`<label class="chk" style="font-weight:400"><input id="pc_${id}" type="checkbox"${v?' checked':''}> ${l}</label>`).join('')}</div><div class="scr-out" id="pcOut" aria-live="polite"></div>`;
  const g=id=>+w.querySelector('#pc_'+id).value||0,c=id=>w.querySelector('#pc_'+id).checked;
  function out(){
    const sm=g('sm'),um=g('um'),bm=g('bm'),flc=g('flc'),pb=g('pb');
    const crab=['c','r','a','b'].filter(c),slim=[];if(bm>=60)slim.push('marrow plasma cells ≥60%');if(flc>=100)slim.push('FLC ratio ≥100');if(c('mri'))slim.push('>1 MRI focal lesion');
    const mde=crab.length||slim.length;const names={c:'C',r:'R',a:'A',b:'B'};
    let dx,d;
    if(c('igm')&&!mde){dx=bm>=10?'IgM: think Waldenström macroglobulinaemia':'IgM MGUS';d=bm>=10?'IgM with ≥10% lymphoplasmacytic infiltrate: see Chapter 22 (MYD88 L265P).':'IgM <3 g/dL, <10% clonal infiltrate, no symptoms. Risk of WM and AL amyloidosis.'}
    else if(pb>=5){dx='Plasma cell leukaemia';d='WHO 5th edition threshold ≥5% circulating plasma cells (older definition >20% or >2 × 10⁹/L). Aggressive; often light chain, IgD or IgE.'}
    else if(mde&&(bm>=10||c('sol'))){dx='Plasma cell myeloma';d='Clonal plasma cells plus a myeloma-defining event: '+[...crab.map(x=>names[x]),...slim].join(', ')+'.'}
    else if(c('sol')&&bm<10&&!mde){dx=bm>0?'Solitary plasmacytoma with minimal marrow involvement':'Solitary plasmacytoma';d=bm>0?'Clonal marrow plasma cells 1–9%: higher risk of progression to myeloma.':'One lesion, no CRAB, no clonal marrow cells. Treated with radiotherapy.'}
    else if(!mde&&(bm>=10||sm>=3||um>=500)){dx='Smouldering myeloma';d='Marrow 10–59% and/or serum M ≥3 g/dL or urine ≥500 mg/24 h, with no myeloma-defining event. Monitor closely; high-risk cases may be treated.'}
    else if(mde&&bm<10){dx='Myeloma-defining event without ≥10% clonal plasma cells';d='Look for a plasmacytoma (biopsy a lesion), repeat a targeted marrow, or find another cause for the CRAB feature.'}
    else if(sm>0||um>0||flc>1.65||flc<0.26&&flc>0){dx=sm>0?'Non-IgM MGUS':'Light-chain MGUS';d='M protein <3 g/dL, marrow <10%, no CRAB. Progression about 1% a year.'}
    else{dx='No plasma cell neoplasm shown';d='Enter the paraprotein and marrow results.'}
    let extra='';
    if(c('am'))extra=`<div class="verdict"><b>AL amyloidosis</b><div class="note">Amyloid with a monoclonal protein: type the fibril (mass spectrometry), stage with NT-proBNP, troponin and FLC. Can coexist with any of the above.</div></div>`;
    if(/MGUS/.test(dx)&&!c('igm')){const rf=[sm>=1.5,flc>1.65||(flc<0.26&&flc>0)].filter(Boolean).length;extra+=`<div class="note">Mayo MGUS risk factors present (non-IgG type also counts; not entered here): ${rf} of M ≥1.5 g/dL and abnormal FLC ratio.</div>`}
    w.querySelector('#pcOut').innerHTML=`<div class="verdict"><b>${dx}</b><div class="note">${d}</div></div>${extra}`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

W.riss=function(w){
  w.innerHTML=`<div class="ir"><label for="rs_b2">β2-microglobulin (mg/L)<input id="rs_b2" type="number" inputmode="decimal" min="0" step="0.1" value="4.2"></label><label for="rs_alb">Albumin (g/dL)<input id="rs_alb" type="number" inputmode="decimal" min="0" step="0.1" value="3.2"></label><label for="rs_age">Age<input id="rs_age" type="number" inputmode="numeric" min="0" value="64"></label></div>
  <div class="ir">${[['ldh','LDH above normal'],['p17','del(17p)'],['t414','t(4;14)'],['t1416','t(14;16)'],['q1','1q gain/amplification']].map(([id,l])=>`<label class="chk" style="font-weight:400"><input id="rs_${id}" type="checkbox"> ${l}</label>`).join('')}</div><div class="scr-out" id="rsOut" aria-live="polite"></div>`;
  const g=id=>+w.querySelector('#rs_'+id).value||0,c=id=>w.querySelector('#rs_'+id).checked;
  function out(){const b2=g('b2'),al=g('alb'),age=g('age');
    const iss=b2&&b2<3.5&&al>=3.5?1:b2>=5.5?3:2;const hr=c('p17')||c('t414')||c('t1416');
    const riss=iss===1&&!hr&&!c('ldh')?1:iss===3&&(hr||c('ldh'))?3:2;
    const imwg=(iss<=2&&age<55&&!c('t414')&&!c('p17')&&!c('q1'))?'low':(iss>=2&&(c('t414')||c('p17')))?'high':'standard';
    const R=['','I','II','III'];
    w.querySelector('#rsOut').innerHTML=`<div class="verdict"><b>ISS stage ${R[iss]}</b><div class="note">I: β2M &lt;3.5 mg/L and albumin ≥3.5 g/dL; III: β2M ≥5.5 mg/L; II: neither.</div></div><div class="verdict"><b>R-ISS stage ${R[riss]}</b><div class="note">I: ISS I, normal LDH, no del(17p), t(4;14) or t(14;16). III: ISS III with high LDH or one of those lesions. II: all others.</div></div><div class="verdict"><b>IMWG risk: ${imwg}</b><div class="note">Low: ISS I/II, age &lt;55, no t(4;14), del(17p) or 1q gain. High: ISS II/III with t(4;14) or del(17p).</div></div>`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

W.etp=function(w){
  const F=[['cd1a','CD1a (% of blasts)',2],['cd8','CD8 (% of blasts)',1],['cd5','CD5 (% of blasts)',40],['mye','Highest myeloid or stem marker: CD34, CD117, HLA-DR, CD13, CD33, CD11b, CD65 (% of blasts)',60],['mpo','MPO by flow (% of blasts)',0]];
  w.innerHTML=`<label class="chk" style="font-weight:400"><input id="et_c3" type="checkbox" checked> Cytoplasmic CD3 positive</label><div class="ir">${F.map(([id,l,v])=>`<label for="et_${id}">${l}<input id="et_${id}" type="number" inputmode="decimal" min="0" max="100" value="${v}"></label>`).join('')}</div><div class="scr-out" id="etOut" aria-live="polite"></div>`;
  const g=id=>+w.querySelector('#et_'+id).value||0;
  function out(){let dx,d;const c3=w.querySelector('#et_c3').checked,ok1=g('cd1a')<5&&g('cd8')<5,my=g('mye')>=25;
    if(!c3){dx='Not T lineage';d='Without cytoplasmic CD3 think AML, B-ALL, NK-lineage leukaemia or acute undifferentiated leukaemia.'}
    else if(g('mpo')>=10){dx='Consider mixed-phenotype acute leukaemia, T/myeloid';d='MPO in ≥10% of blasts by flow (or ≥3% by cytochemistry) excludes ETP-ALL (Chapter 18).'}
    else if(ok1&&my&&g('cd5')<75){dx='Early T-precursor ALL (ETP-ALL)';d='CD1a and CD8 under 5%, CD5 under 75% (or dim), and ≥25% of blasts carry a myeloid or stem marker. FLT3, NRAS, JAK3, RUNX1, EZH2 mutations; NOTCH1 uncommon.'}
    else if(ok1&&my){dx='Near-ETP ALL';d='ETP pattern but CD5 on 75% or more of blasts.'}
    else{dx='T-ALL, NOS (non-ETP)';d=g('cd1a')>=5?'CD1a expression points to the cortical (T-III) stage, which carries the best outlook.':'Classify by stage with CD1a, CD4/CD8 and surface CD3.'}
    w.querySelector('#etOut').innerHTML=`<div class="verdict"><b>${dx}</b><div class="note">${d}</div></div>`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

W.atll=function(w){
  const F=[['ly','Lymphocytes (× 10⁹/L)',5.6],['ab','Abnormal T cells in blood (%)',12],['ldh','LDH (× upper limit of normal)',1.2],['ca','Corrected calcium (mmol/L)',2.4]];
  const C=[['hiv','Anti-HTLV-1 antibody positive',1],['ln','Histology-proven lymphadenopathy',0],['sk','Skin or lung tumour lesions',0],['lv','Liver or spleen involvement',0],['ext','CNS, bone, ascites, pleural effusion or gut involvement',0],['fc','Flower cells present',0],['unf','BUN above normal or albumin below normal',0]];
  w.innerHTML=`<div class="ir">${F.map(([id,l,v])=>`<label for="at_${id}">${l}<input id="at_${id}" type="number" inputmode="decimal" min="0" step="0.1" value="${v}"></label>`).join('')}</div><div class="ir">${C.map(([id,l,v])=>`<label class="chk" style="font-weight:400"><input id="at_${id}" type="checkbox"${v?' checked':''}> ${l}</label>`).join('')}</div><div class="scr-out" id="atOut" aria-live="polite"></div>`;
  const g=id=>+w.querySelector('#at_'+id).value||0,c=id=>w.querySelector('#at_'+id).checked;
  function out(){let dx,d;const ly=g('ly'),ab=g('ab'),ldh=g('ldh'),ca=g('ca');
    if(!c('hiv')){dx='Not ATLL';d='ATLL needs HTLV-1 infection (antibody, or clonal proviral integration). Consider Sézary syndrome, T-PLL or PTCL.'}
    else if(ly<4&&ldh<=1.5&&ca<2.74&&!c('ln')&&!c('lv')&&!c('ext')&&(ab>=5||c('sk'))){dx='Smouldering ATLL (indolent)';d='Lymphocytes <4 × 10⁹/L, ≥5% abnormal T cells (or a biopsy-proven skin/lung lesion if <5%), LDH ≤1.5× normal, no hypercalcaemia, nodes or organ disease beyond skin and lung.'}
    else if(ly>=4&&ab>0&&ldh<=2&&ca<2.74&&!c('ext')){const unf=ldh>1||c('unf');dx=`Chronic ATLL, ${unf?'unfavourable (aggressive)':'favourable (indolent)'}`;d='Lymphocytes ≥4 × 10⁹/L, LDH ≤2× normal, calcium <2.74, no CNS, bone, effusion or gut disease. Unfavourable if LDH or BUN is high or albumin low.'}
    else if(ly<4&&ab<=1&&c('ln')){dx='Lymphoma-type ATLL (aggressive)';d='Biopsy-proven lymphadenopathy with ≤1% abnormal T cells in blood.'}
    else{dx='Acute ATLL (aggressive)';d='Diagnosed by exclusion of the other three types: usually flower cells, high LDH, hypercalcaemia and organ involvement.'}
    w.querySelector('#atOut').innerHTML=`<div class="verdict"><b>${dx}</b><div class="note">${d}</div></div><p class="note">Shimoyama classification, as tabulated in Dr Abeer's notes (p 210). Aggressive types (acute, lymphoma, unfavourable chronic) share a poor prognosis.</p>`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

/* ---------- Chapters 26–27: CD45/SSC gate explorer ---------- */
W.gate=function(w){
  const D=JSON.parse(document.getElementById(w.dataset.src).textContent),S=D.scenarios;
  const C={haem:'#b4304a',blue:'#4467b0',purple:'#7650a8',green:'#2f8a57',grey:'#7d7682',amber:'#b98316',orange:'#c26128',teal:'#1f8a8a'};
  let k=0,mode='explore',sel=-1,target=-1,score=[0,0],answered=false;
  w.innerHTML=`<div class="chips" role="group" aria-label="Choose a sample">${S.map((s,i)=>`<button type="button" class="chip" data-s="${i}" aria-pressed="${i===0}">${s.name}</button>`).join('')}</div>
  <div class="gt-wrap"><div class="gt-plot"></div><div class="gt-side"><div class="ir" role="group" aria-label="Mode"><button type="button" class="chip" data-m="explore" aria-pressed="true">Explore</button><button type="button" class="chip" data-m="quiz" aria-pressed="false">Test yourself</button></div><div class="gt-info scr-out" aria-live="polite"></div></div></div>`;
  const plot=w.querySelector('.gt-plot'),info=w.querySelector('.gt-info');
  function rnd(seed){return()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646}}
  function draw(){
    const s=S[k],r=rnd(11+k*97),P=300,X=v=>30+v*P,Y=v=>10+(1-v)*P;
    let dots='',hits='',labs='';
    s.pops.forEach((p,i)=>{const col=C[p.c]||p.c;
      for(let j=0;j<(p.k||120);j++){const a=r()*6.283,q=Math.sqrt(r());dots+=`<circle cx="${X(p.x+p.rx*q*Math.cos(a)).toFixed(1)}" cy="${Y(p.y+p.ry*q*Math.sin(a)).toFixed(1)}" r="1.8" fill="${col}" opacity=".75"/>`}
      const on=i===sel;
      hits+=`<ellipse class="gt-hit" data-i="${i}" tabindex="0" role="button" aria-label="${mode==='quiz'?'Population '+(i+1):p.n}" cx="${X(p.x)}" cy="${Y(p.y)}" rx="${p.rx*P+10}" ry="${p.ry*P+10}" fill="transparent" stroke="${on?col:'transparent'}" stroke-width="2.5" stroke-dasharray="${on?'6 4':'0'}"/>`;
      if(mode==='explore'){const an=p.x<.25?'start':p.x>.78?'end':'middle',lx=an==='start'?Math.max(p.x-p.rx,.01):an==='end'?Math.min(p.x+p.rx,.99):p.x;labs+=`<text x="${X(lx)}" y="${Y(p.y+p.ry)-8}" text-anchor="${an}" font-size="12.5" font-weight="700" fill="${col}" pointer-events="none">${p.n}</text>`}});
    plot.innerHTML=`<svg viewBox="0 0 340 350" role="img" aria-label="CD45 versus side scatter dot plot: ${s.name}"><rect x="30" y="10" width="300" height="300" fill="var(--card)" stroke="var(--rule)"/>${[1,2,3].map(t=>`<line x1="${30+t*75}" y1="10" x2="${30+t*75}" y2="310" stroke="var(--rule)" stroke-dasharray="2 4"/>`).join('')}${dots}${hits}${labs}<text x="180" y="334" text-anchor="middle" font-size="12" fill="var(--ink-2)">CD45 (log) →</text><text x="14" y="160" text-anchor="middle" font-size="12" fill="var(--ink-2)" transform="rotate(-90 14 160)">Side scatter →</text></svg>`;
    w.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===k));
    w.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode))}
  function say(){const s=S[k];
    if(mode==='explore'){const p=s.pops[sel];info.innerHTML=p?`<div class="verdict"><b>${p.n}</b><div class="note">${p.d}</div></div>`:`<div class="verdict"><b>${s.name}</b><div class="note">${s.note} Tap a cluster to learn what it is.</div></div>`}
    else{const p=s.pops[target];info.innerHTML=`<div class="verdict"><b>Tap the ${p.n.toLowerCase()}</b><div class="note">Score ${score[0]} of ${score[1]}.</div></div><div class="gt-fb"></div>`}}
  function newQ(){const n=S[k].pops.length;let t;do t=Math.floor(Math.random()*n);while(n>1&&t===target);target=t;sel=-1;answered=false;draw();say()}
  function pick(i){if(mode==='explore'){sel=i;draw();say();return}
    if(answered)return;answered=true;score[1]++;const s=S[k],ok=i===target;if(ok)score[0]++;sel=target;draw();say();
    info.querySelector('.gt-fb').outerHTML=`<div class="verdict" style="border-left:4px solid ${ok?'var(--ok)':'var(--haem)'}"><b>${ok?'Correct.':'Not quite: you tapped the '+s.pops[i].n.toLowerCase()+'.'}</b><div class="note">${s.pops[target].d}</div><p style="margin:.5rem 0 0"><button type="button" class="btn" data-next="1">Next question</button></p></div>`}
  w.addEventListener('click',e=>{const h=e.target.closest('.gt-hit');if(h){pick(+h.dataset.i);return}
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.s!==undefined){k=+b.dataset.s;sel=-1;if(mode==='quiz')newQ();else{draw();say()}}
    else if(b.dataset.m){mode=b.dataset.m;sel=-1;score=[0,0];if(mode==='quiz')newQ();else{draw();say()}}
    else if(b.dataset.next)newQ()});
  w.addEventListener('keydown',e=>{const h=e.target.closest('.gt-hit');if(h&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick(+h.dataset.i)}});
  draw();say()};

/* ---------- Chapter 27: light-chain and CD4/CD8 ratio ---------- */
W.kl=function(w){
  w.innerHTML=`<div class="ir"><label for="kl_m">Population<select id="kl_m"><option value="b">Gated B cells: surface κ and λ</option><option value="p">Gated plasma cells: cytoplasmic κ and λ</option><option value="t">Gated T cells: CD4 and CD8</option></select></label><label for="kl_a"><span id="kl_la">κ positive (% of gated cells)</span><input id="kl_a" type="number" min="0" max="100" step="0.1" value="60"></label><label for="kl_b"><span id="kl_lb">λ positive (% of gated cells)</span><input id="kl_b" type="number" min="0" max="100" step="0.1" value="35"></label></div><div class="scr-out" id="klOut" aria-live="polite"></div>`;
  const q=id=>w.querySelector('#'+id),f=x=>x>=10?x.toFixed(0):x.toFixed(1);
  let last='b';
  function out(){const m=q('kl_m').value;
    if(m!==last){last=m;const t=m==='t';q('kl_la').textContent=t?'CD4 positive (% of T cells)':'κ positive (% of gated cells)';q('kl_lb').textContent=t?'CD8 positive (% of T cells)':'λ positive (% of gated cells)';q('kl_a').value=t?62:m==='p'?55:60;q('kl_b').value=t?30:m==='p'?45:35}
    const a=+q('kl_a').value,b=+q('kl_b').value;let v,n,extra='';
    if(!(a>=0&&b>=0)||a+b===0){q('klOut').innerHTML='<div class="verdict"><b>Enter both percentages.</b></div>';return}
    const r=b?a/b:Infinity,rs=b?f(r):'∞';
    if(m==='b'){const neg=100-a-b;
      if(r>3){v=`κ:λ ${rs}:1, kappa restricted`;n='A ratio above about 3:1 suggests a monoclonal κ B-cell population. Check that the restricted cells share one phenotype (CD5, CD10, CD20 intensity, size).'}
      else if(r<0.3){v=`κ:λ ${rs}:1 (λ:κ ${a?f(b/a):'∞'}:1), lambda restricted`;n='A ratio below about 0.3:1 suggests a monoclonal λ B-cell population.'}
      else{v=`κ:λ ${rs}:1, polyclonal pattern`;n='Within the usual range (roughly 0.5 to 3). A small clone can hide among normal B cells, so gate on the abnormal population (for example CD5+ or CD10+ B cells) and look again.'}
      if(neg>=25)extra=`<div class="verdict"><b>${f(neg)}% of B cells lack surface light chain</b><div class="note">sIg-negative B cells: consider CLL (very dim sIg), follicular lymphoma, DLBCL, PMBL, plasma cells, or B lymphoblasts and haematogones (CD10+, CD34/TdT+).</div></div>`}
    else if(m==='p'){
      if(r>4){v=`κ:λ ${rs}:1, monoclonal κ plasma cells`;n='A κ:λ ratio above 4:1 suggests a monoclonal κ population (cut-offs differ between laboratories).'}
      else if(r<0.5){v=`λ:κ ${f(b/a)}:1, monoclonal λ plasma cells`;n='A κ:λ ratio below 1:2 suggests a monoclonal λ population (cut-offs differ between laboratories).'}
      else{v=`κ:λ ${rs}:1, not clearly clonal`;n='Look for an aberrant phenotype instead: CD45−, CD19−, CD56+, CD38 bright with CD20−. Neoplastic plasma cells may be few in a mixed sample.'}}
    else{
      if(r>10){v=`CD4:CD8 ${rs}:1, marked CD4 excess`;n='A ratio above 10 with an expanded CD4 population is one of the Sézary syndrome blood criteria, especially with loss of CD7 or CD26. The ratio alone does not prove clonality: confirm with TCR studies.'}
      else if(r<1){v=`CD4:CD8 ${rs}:1, inverted`;n='Seen in viral infection (EBV, CMV, HIV), after transplant, and in CD8+ neoplasms such as T-LGL leukaemia. Look for loss of CD5 or CD7 and NK markers (CD57, CD16).'}
      else if(r>4){v=`CD4:CD8 ${rs}:1, raised`;n='Mildly raised. Normal blood is about 2:1. Check for an expanded CD4 population with abnormal pan-T markers (CD7 or CD26 loss, dim CD3).'}
      else{v=`CD4:CD8 ${rs}:1, normal range`;n='Normal blood is about 2:1. A normal ratio does not exclude a T-cell neoplasm: residual benign T cells can mask a small clone.'}
      if(a+b>110)extra='<div class="verdict"><b>CD4 and CD8 add up to more than 100%</b><div class="note">Suggests CD4+CD8+ double-positive cells: think T-ALL (cortical), some T-PLL.</div></div>';
      else if(a+b<70)extra='<div class="verdict"><b>Many T cells lack both CD4 and CD8</b><div class="note">Double-negative T cells: γδ T cells, hepatosplenic T-cell lymphoma, T-PLL, ALPS (αβ double-negative), or NK cells if CD3 is absent.</div></div>'}
    q('klOut').innerHTML=`<div class="verdict"><b>${v}</b><div class="note">${n}</div></div>${extra}<p class="note">Thresholds differ between laboratories. Always read the ratio together with the phenotype of the cells.</p>`}
  w.addEventListener('input',out);w.addEventListener('change',out);out()};

/* ---------- Chapter 27: EGIL score ---------- */
W.egil=function(w){
  const L=[['B','B lymphoid',[['CD79a',2],['Cytoplasmic IgM',2],['Cytoplasmic CD22',2],['CD19',1],['CD10',1],['CD20',1],['TdT',.5],['CD24',.5]]],
    ['T','T lymphoid',[['CD3 (membrane or cytoplasmic)',2],['Anti-TCR α/β',2],['Anti-TCR γ/δ',2],['CD2',1],['CD5',1],['CD8',1],['CD10',1],['TdT',.5],['CD1a',.5],['CD7',.5]]],
    ['M','Myeloid',[['Anti-MPO (or lysozyme)',2],['CD13',1],['CD33',1],['CDw65',1],['CD117',1],['CD14',.5],['CD15',.5],['CD64',.5]]]];
  w.innerHTML=`<div class="eg-grid">${L.map(([k,h,I])=>`<fieldset class="eg-col"><legend>${h}</legend>${I.map(([l,p],i)=>`<label class="chk" style="font-weight:400"><input type="checkbox" data-k="${k}" data-p="${p}"> ${l} <span class="note">(${p})</span></label>`).join('')}</fieldset>`).join('')}</div><div class="scr-out" id="egOut" aria-live="polite"></div>`;
  function out(){const s={B:0,T:0,M:0};w.querySelectorAll('input:checked').forEach(x=>s[x.dataset.k]+=+x.dataset.p);
    const hi=Object.keys(s).filter(k=>s[k]>2),N={B:'B',T:'T',M:'myeloid'};let v,n;
    if(hi.length>=2){v=`Biphenotypic acute leukaemia (${hi.map(k=>N[k]).join('/')})`;n='EGIL: more than 2 points in two lineages, one of them usually myeloid. WHO now calls this mixed-phenotype acute leukaemia; check the WHO criteria below.'}
    else if(hi.length===1){v=`${hi[0]==='M'?'AML':N[hi[0]]+'-ALL'}, single lineage`;n='Only one lineage scores above 2. Points in another lineage are aberrant expression, not MPAL.'}
    else{v='No lineage scores above 2';n='Consider acute undifferentiated leukaemia if only CD34, HLA-DR, TdT or CD38 are present; extend the panel.'}
    w.querySelector('#egOut').innerHTML=`<div class="verdict"><b>${v}</b><div class="note">B ${s.B} · T ${s.T} · Myeloid ${s.M} points. ${n}</div></div><p class="note">EGIL 1995 score, kept for teaching. Diagnosis today uses the WHO lineage criteria.</p>`}
  w.addEventListener('change',out);out()};

/* ---------- more videos list (switches the chapter player) ---------- */
W.vmore=function(w){const L=data(w);const pl=w.previousElementSibling&&w.previousElementSibling.classList.contains('video')?w.previousElementSibling:null;
  const first=pl?{v:pl.dataset.video,t:pl.dataset.title,list:pl.dataset.list}:null;const all=first?[first,...L]:L;
  w.innerHTML=`<div class="vm-h"><span class="eyebrow">Dr Abeer's lectures for this chapter · ${all.length}</span></div><ol class="vm-list">${all.map((x,i)=>{const href=x.v?`https://www.youtube.com/watch?v=${x.v}${x.list?'&list='+x.list:''}`:`https://www.youtube.com/playlist?list=${x.list}`;
    return `<li><button type="button" class="vm-it${i===0&&first?' on':''}" data-i="${i}"${x.v?'':' data-pl="1"'}>${x.v?`<img src="https://i.ytimg.com/vi/${x.v}/mqdefault.jpg" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`:'<span class="vm-pl" aria-hidden="true">☰</span>'}<span class="vm-t">${esc(x.t)}${x.short?' <small>short</small>':''}${x.v?'':' <small>playlist</small>'}</span></button><a class="vm-yt" href="${href}" target="_blank" rel="noopener" aria-label="Open ${esc(x.t)} on YouTube">YouTube ↗</a></li>`}).join('')}</ol>`;
  w.addEventListener('click',e=>{const b=e.target.closest('.vm-it');if(!b)return;const x=all[+b.dataset.i];
    if(!x.v||!pl){window.open(`https://www.youtube.com/playlist?list=${x.list}`,'_blank','noopener');return}
    pl.dataset.video=x.v;pl.dataset.title=x.t;if(x.list)pl.dataset.list=x.list;else delete pl.dataset.list;pl.dataset.sub=x.short?'Hematology Short Trips':'';
    video(pl);w.querySelectorAll('.vm-it').forEach(y=>y.classList.toggle('on',y===b));
    const p=pl.querySelector('button.play');if(p)p.click();pl.scrollIntoView({block:'nearest',behavior:'smooth'})})};

/* ---------- animated diagrams ---------- */
let ANI=0;
function animFigures(root){root.querySelectorAll('figure.redraw > img[src$=".svg"]').forEach(img=>{
  if(img.closest('figure').querySelector('.an-bar'))return;
  const bar=document.createElement('div');bar.className='an-bar';
  bar.innerHTML=`<button type="button" class="btn sm an-go"><span aria-hidden="true">▶</span> Animate</button>`;
  img.after(bar);bar.querySelector('.an-go').onclick=()=>animStart(img,bar);anEx(img,bar)});
  /* Dr Abeer's original figures (jpg) that have an Arabic narrated explanation get the same voice button */
  root.querySelectorAll('figure img[src$=".jpg"]').forEach(img=>{if(img.nextElementSibling&&img.nextElementSibling.classList.contains('an-bar'))return;
    exData().then(d=>{const o=d[(img.getAttribute('src')||'').replace(/^\.\//,'')];if(!o||!o.fig||(img.nextElementSibling&&img.nextElementSibling.classList.contains('an-bar')))return;
      const bar=document.createElement('div');bar.className='an-bar';img.after(bar);anEx(img,bar)})})}
/* narrated explanation (explain.json) for a diagram: opens it large with the voice and pointer (no written Arabic subtitles) */
let EXD=null;const exData=()=>EXD||(EXD=fetch('explain.json').then(r=>r.ok?r.json():{}).catch(()=>({})));
function anEx(img,bar){exData().then(d=>{
  const o=d[(img.getAttribute('src')||'').replace(/^\.\//,'')];if(!o||!o.ar||bar.querySelector('.an-ex'))return;
  const b=document.createElement('button');b.type='button';b.className='btn sm an-ex';
  b.innerHTML='<span aria-hidden="true">🔊</span> Explain with voice'+(o.en?'':' · <span lang="ar">عربي</span>');
  b.onclick=e=>{e.stopPropagation();img.click();setTimeout(()=>{const g=document.querySelector('#lb .exgo');if(g&&!g.hidden)g.click()},150)};
  bar.prepend(b)})}
async function animStart(img,bar){
  let txt;try{txt=await (await fetch(img.getAttribute('src'))).text()}catch(e){bar.insertAdjacentHTML('beforeend','<span class="note">Could not load the diagram.</span>');return}
  const k='an'+(++ANI)+'_';txt=txt.replace(/id="([^"]+)"/g,`id="${k}$1"`).replace(/url\(#([^)]+)\)/g,`url(#${k}$1)`);
  const box=document.createElement('div');box.className='an-box';box.innerHTML=txt;const svg=box.querySelector('svg');
  svg.removeAttribute('width');svg.removeAttribute('height');svg.setAttribute('role','img');svg.setAttribute('aria-label',img.alt);
  img.hidden=true;img.after(box);
  const els=[...svg.querySelectorAll('rect,circle,ellipse,path,line,polyline,polygon,text,image')].filter(e=>!e.parentNode.closest('defs,marker,text')&&!(e.tagName==='rect'&&e===svg.querySelector(':scope > rect')));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const n=els.length,gap=Math.max(4,Math.min(140,7500/n));let s=0;
  const T=els.map(e=>{const arrow=e.hasAttribute('marker-end')||e.tagName==='line'||(e.tagName==='path'&&e.getAttribute('fill')==='none');
    let L=0;if(arrow&&e.getTotalLength)try{L=e.getTotalLength()}catch(_){}
    const o={e,arrow:arrow&&L>4,L,s,d:arrow?650:380,m:e.getAttribute('marker-end'),ms:e.getAttribute('marker-start')};
    s+=arrow?gap*2.5:(e.tagName==='text'?gap*1.2:gap);return o});
  if(s>6500){const f=6500/s;T.forEach(o=>o.s*=f);s=6500}
  const end=s+700;let t=0,last=0,play=true,raf=0,flows=[];
  function frame(now){const dt=last?Math.min(64,now-last):16;last=now;if(play)t+=dt;
    for(const o of T){const p=Math.max(0,Math.min(1,(t-o.s)/o.d));
      if(o.arrow){o.e.style.strokeDasharray=o.L;o.e.style.strokeDashoffset=o.L*(1-p);o.e.style.opacity=p>0?1:0;
        if(p<1){o.e.removeAttribute('marker-end');o.e.removeAttribute('marker-start')}else{if(o.m)o.e.setAttribute('marker-end',o.m);if(o.ms)o.e.setAttribute('marker-start',o.ms)}}
      else o.e.style.opacity=p}
    upd();
    if(t<end)raf=requestAnimationFrame(frame);else{raf=0;T.forEach(o=>{if(o.arrow){o.e.style.strokeDasharray='';o.e.style.strokeDashoffset=''}});if(!reduce)startFlow();upd()}}
  function startFlow(){stopFlow();const NS='http://www.w3.org/2000/svg';
    T.filter(o=>o.arrow&&o.L>30).forEach((o,i)=>{const e=o.e;let d=e.getAttribute('d');
      if(e.tagName==='line')d=`M${e.getAttribute('x1')} ${e.getAttribute('y1')}L${e.getAttribute('x2')} ${e.getAttribute('y2')}`;
      if(!d)return;const col=e.getAttribute('stroke')||'#a3223a';const dur=Math.max(1.4,o.L/90);
      for(let j=0;j<2;j++){const c=document.createElementNS(NS,'circle');c.setAttribute('r','3.6');c.setAttribute('fill',col);c.setAttribute('class','an-dot');
        const am=document.createElementNS(NS,'animateMotion');am.setAttribute('dur',dur+'s');am.setAttribute('repeatCount','indefinite');am.setAttribute('path',d);am.setAttribute('begin',(-(dur/2)*j-(i%5)*.23)+'s');
        c.appendChild(am);svg.appendChild(c);flows.push(c)}});
    if(!play)svg.pauseAnimations()}
  function stopFlow(){flows.forEach(c=>c.remove());flows=[]}
  function upd(){bar.querySelector('[data-a="pp"]').innerHTML=play&&(raf||flows.length)?'<span aria-hidden="true">❚❚</span> Pause':'<span aria-hidden="true">▶</span> Play'}
  bar.innerHTML=`<button type="button" class="btn sm" data-a="pp"></button><button type="button" class="btn sm" data-a="re"><span aria-hidden="true">↺</span> Replay</button><button type="button" class="btn sm" data-a="st">Still image</button><span class="note an-hint">${reduce?'Reduced motion is on: moving dots are off.':'Dots follow each arrow, like flow along the pathway.'}</span>`;anEx(img,bar);
  bar.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='pp'){play=!play;if(play){svg.unpauseAnimations();if(!raf&&t<end){last=0;raf=requestAnimationFrame(frame)}}else svg.pauseAnimations();upd()}
    else if(a==='re'){stopFlow();svg.unpauseAnimations();t=0;last=0;play=true;if(!raf)raf=requestAnimationFrame(frame);upd()}
    else if(a==='st'){cancelAnimationFrame(raf);box.remove();img.hidden=false;bar.innerHTML=`<button type="button" class="btn sm an-go"><span aria-hidden="true">▶</span> Animate</button>`;bar.querySelector('.an-go').onclick=()=>animStart(img,bar);bar.onclick=null;anEx(img,bar)}};
  raf=requestAnimationFrame(frame);upd()}

/* ---------- 3D lab (lazy-loads three.js) ---------- */
const L3META={thal:['Thalassaemia','Excess α chains in β thalassaemia precipitate in the erythroblast, most erythroblasts die in the marrow, and the survivors are cleared in the spleen and liver. Compare β thalassaemia major, trait, HbH disease and normal.'],cml:['CML: Philadelphia chromosome and TKI','Swap the tips of chromosomes 9 and 22, build the BCR-ABL1 fusion kinase, follow its signalling to the nucleus, then compare imatinib with the T315I resistance mutation.'],ttp:['TTP: ADAMTS13 deficiency','Ultra-large von Willebrand factor strings escape ADAMTS13, trap platelets into microthrombi and shear red cells into schistocytes. Compare with normal ADAMTS13.'],sickle:['Sickle cell anaemia','Deoxygenated HbS polymerises into rigid fibres that bend the red cell into a crescent, then sickled cells wedge at the entrance of a small vessel and starve the tissue downstream. Compare hydroxycarbamide and HbF.'],haemo:['Haematopoiesis','Follow a stem cell from its bone marrow niche as it commits to the myeloid and lymphoid families, with the growth factors that drive each branch: EPO, TPO, G-CSF, M-CSF and IL-7. Watch the red cell extrude its nucleus and mature cells enter the sinusoid.'],flowcyt:['Inside a flow cytometer','Follow cells from the sheath stream through the laser, see forward and side scatter and two fluorescence colours reach their detectors, and watch each cell become a dot on the plot. Compare normal blood, acute leukaemia and a high flow rate.'],spleen:['The spleen as a red cell filter','Follow red cells from an open arteriole through the cords of Billroth and watch them squeeze through the slits of a venous sinus. See pitting and culling, then compare hereditary spherocytosis, sickle cell disease and warm AIHA.'],endo:['Endothelium in haemostasis','One vessel wall, six scenes: the barrier, prostacyclin and nitric oxide, the anticoagulant surface, fibrinolysis, then injury and the switch to a procoagulant surface.'],endoac:['Natural anticoagulants on the endothelium','Watch antithrombin on heparan sulphate, TFPI, thrombomodulin and activated protein C at work. Compare factor V Leiden and protein C deficiency.'],endovwf:['Von Willebrand factor release and ADAMTS13','Weibel–Palade bodies release ultra-large strings that catch platelets until ADAMTS13 trims them. Compare TTP.'],pnh:['Complement and PNH','See CD55 and CD59 on their GPI anchors protect a red cell, then watch C3b and the membrane attack complex punch holes in a PNH cell. Compare eculizumab and proximal inhibitors.'],fib:['Fibrinolysis','Watch tPA and plasminogen meet on fibrin, plasmin cut the fibres and D-dimer break free, then PAI-1 and α2-antiplasmin shut it down. Compare tranexamic acid, thrombolysis and high PAI-1.'],iron:['Iron absorption and hepcidin','Follow iron from the gut lumen through DMT1, ferritin and ferroportin onto transferrin, and see how hepcidin shuts the gate. Compare iron deficiency, inflammation and haemochromatosis.'],
  coag:['Coagulation on cell surfaces','Initiation on the tissue-factor cell, amplification and propagation on the platelet, then fibrin. Compare haemophilia A and B, and heparin with antithrombin.'],
  hb:['Haemoglobin molecule','Watch oxygen load cooperatively as the molecule switches from T to R and 2,3-DPG leaves. Compare HbF and HbS, and see sickle fibres form.'],
  membrane:['Red cell membrane','See the lipid bilayer, band 3, ankyrin and the spectrin net. Stretch it, then compare a vertical defect (spherocytosis) with a horizontal one (elliptocytosis).'],
  platelet:['Platelet activation','Watch a platelet stick, change shape, release its granules and recruit partners. Compare with Bernard–Soulier, von Willebrand disease, Glanzmann and storage pool disease.'],
  rbc:['Red cell shapes','Turn a normal red cell into a spherocyte, target cell, sickle cell and more. Cut it in half to see the profile, or view it from above as on a film.']};
function loadJS(src){return new Promise((ok,no)=>{const old=document.querySelector('script[data-l3="'+src+'"]');if(old){if(old.dataset.ready)ok();else{old.addEventListener('load',ok);old.addEventListener('error',no)}return}
  const s=document.createElement('script');s.src=src;s.dataset.l3=src;s.onload=()=>{s.dataset.ready=1;ok()};s.onerror=no;document.head.appendChild(s)})}
/* ---------- Generic differential diagnosis ranker (data-src JSON {f:[[id,label,group]],dx:[{n,y:[ids],x:[ids],d}]}) ---------- */
W.ddx=function(w){const D=JSON.parse(document.getElementById(w.dataset.src).textContent);
  const groups=[...new Set(D.f.map(f=>f[2]||''))];
  w.innerHTML=groups.map(g=>`<div class="dsec">${g?`<div class="eyebrow">${g}</div>`:''}<div class="ir">${D.f.filter(f=>(f[2]||'')===g).map(f=>`<label class="chk" style="font-weight:400"><input type="checkbox" data-f="${f[0]}"> ${f[1]}</label>`).join('')}</div></div>`).join('')+
    `<div class="ir"><button type="button" class="btn sm" data-clear>Clear all</button></div><div class="scr-out" aria-live="polite"></div>`;
  const out=w.querySelector('.scr-out');
  function r(){const on=new Set([...w.querySelectorAll('input:checked')].map(x=>x.dataset.f));
    if(!on.size){out.innerHTML=`<p class="note">Tick the findings you have. The causes that fit best rise to the top.</p>`;return}
    const L=D.dx.map(d=>{const hit=d.y.filter(f=>on.has(f)).length,miss=(d.x||[]).filter(f=>on.has(f)).length;return{d,hit,miss,s:hit*2-miss*3-(d.y.length?0:1)}}).filter(o=>o.hit>0&&o.s>0).sort((a,b)=>b.s-a.s||b.hit/b.d.y.length-a.hit/a.d.y.length).slice(0,6);
    out.innerHTML=L.length?`<div class="verdict"><b>Best fits</b><ol>${L.map(o=>`<li><b>${o.d.n}</b> <span class="note">(${o.hit} of ${o.d.y.length} features${o.miss?`, ${o.miss} against`:''})</span><div class="note">${o.d.d}</div></li>`).join('')}</ol></div>`:`<div class="verdict">No cause matches this combination well. Re-check the findings or widen the work-up.</div>`}
  w.addEventListener('change',r);w.querySelector('[data-clear]').onclick=()=>{w.querySelectorAll('input').forEach(x=>x.checked=false);r()};r()};

/* ---------- Aplastic anaemia: criteria and severity ---------- */
W.aasev=function(w){
  const f=(id,l,v,st)=>`<label for="aa_${id}">${l}<input id="aa_${id}" type="number" inputmode="decimal" min="0" step="${st||1}" value="${v}"></label>`;
  w.innerHTML=`<div class="ir">${f('hb','Hb (g/dL)',7.8,.1)}${f('plt','Platelets (×10⁹/L)',14)}${f('anc','Neutrophils (×10⁹/L)',.4,.01)}${f('ret','Reticulocytes (×10⁹/L)',15)}</div>
  <div class="ir">${f('cel','Marrow cellularity (%)',15)}${f('res','Residual haemopoietic cells (% of cellular marrow)',40)}</div>
  <div class="ir"><label class="chk" style="font-weight:400"><input id="aa_abn" type="checkbox"> Abnormal cells, blasts, fibrosis or infiltration in the marrow</label></div><div class="scr-out" aria-live="polite"></div>`;
  const g=id=>+w.querySelector('#aa_'+id).value;
  function r(){const hb=g('hb'),plt=g('plt'),anc=g('anc'),ret=g('ret'),cel=g('cel'),res=g('res'),abn=w.querySelector('#aa_abn').checked;
    const two=[hb<10,plt<50,anc<1.5].filter(Boolean).length,hypo=cel<25||(cel<=50&&res<30);
    let t,d;
    if(abn){t='Not aplastic anaemia';d='Aplastic anaemia needs a hypocellular marrow with no abnormal infiltrate and normal reticulin. Think of hypoplastic MDS, hairy cell leukaemia, myelofibrosis or marrow infiltration.'}
    else if(two<2){t='Criteria not met';d='At least two of Hb under 10 g/dL, platelets under 50 ×10⁹/L and neutrophils under 1.5 ×10⁹/L are needed.'}
    else if(!(cel<50)){t='Criteria not met';d='The marrow is not hypocellular. Look for peripheral destruction (hypersplenism, immune) or ineffective haemopoiesis (megaloblastic anaemia, MDS).'}
    else{const sev=[anc<.5,plt<20,ret<20].filter(Boolean).length>=2&&hypo;
      if(sev&&anc<.2){t='Very severe aplastic anaemia';d='Severe criteria plus neutrophils under 0.2 ×10⁹/L. Highest infection risk: isolation, urgent HLA typing and transplant or ATG with ciclosporin.'}
      else if(sev){t='Severe aplastic anaemia';d='Cellularity under 25% (or 25–50% with under 30% residual haemopoietic cells) and two of: neutrophils under 0.5, platelets under 20, reticulocytes under 20 ×10⁹/L.'}
      else{t='Non-severe aplastic anaemia';d='Fulfils the diagnostic criteria but not the severity criteria. Monitor closely; treat if transfusion dependent.'}}
    w.querySelector('.scr-out').innerHTML=`<div class="verdict"><b>${t}</b><div class="note">${d}</div></div><p class="note">Diagnosis needs all three: two cytopenias, a hypocellular marrow, and no abnormal cells. Exclude inherited marrow failure, PNH, MDS and megaloblastic anaemia first.</p>`}
  w.addEventListener('input',r);w.addEventListener('change',r);r()};

/* ---------- Clickable map of the spleen ---------- */
W.spleen=function(w){
  const Z={cap:['Capsule and trabeculae','A dense fibrous capsule sends trabeculae inwards. They support the organ and carry the trabecular arteries and veins.'],
   art:['Central arteriole','Branches of the splenic artery run in the white pulp. Plasma skimming sends plasma and leucocytes into the white pulp, while red cells stay in the axial stream and go on to the red pulp.'],
   pals:['Periarteriolar lymphoid sheath (PALS)','T-cell zone around the central arteriole. The inner PALS has T cells and interdigitating dendritic cells; the outer PALS has B and T cells, macrophages and, after antigen, plasma cells.'],
   gc:['Germinal centre','Inside the follicle. Antigen-stimulated B cells proliferate and undergo somatic hypermutation and class switch.'],
   man:['Mantle zone','Small naive IgM+/IgD+ B cells surrounding the germinal centre. Mantle cell lymphoma arises from this zone.'],
   mz:['Marginal zone','Between white and red pulp: marginal zone macrophages and IgM+/IgD− B cells. Long contact with these macrophages is what clears encapsulated bacteria, so its loss explains post-splenectomy sepsis. Splenic marginal zone lymphoma arises here.'],
   cord:['Red pulp cords (of Billroth)','A meshwork of reticular cells and macrophages. Red cells must squeeze through it, with little oxygen or glucose: conditioning, culling, pitting and phagocytosis of old, rigid or antibody-coated cells. Reticulocytes mature here for 2–3 days.'],
   sin:['Venous sinuses','Lined by endothelial cells with slits about 1–3 µm wide. Flexible red cells pass back into the circulation; rigid ones (spherocytes, sickle cells) are trapped and eaten.']};
  w.innerHTML=`<div class="spl"><svg viewBox="0 0 640 400" role="img" aria-label="Map of the spleen: tap a region">
  <defs><pattern id="splRed" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#c8606a"/><circle cx="4" cy="5" r="2.4" fill="#e58a90"/><circle cx="12" cy="12" r="2.4" fill="#e58a90"/></pattern></defs>
  <g data-z="cord"><path d="M30 40 Q320 5 610 40 L610 370 Q320 400 30 370 Z" fill="url(#splRed)"/></g>
  <g data-z="sin" fill="none" stroke="#7a1e2c" stroke-width="9" stroke-linecap="round" stroke-dasharray="14 5"><path d="M50 90 Q120 60 170 100"/><path d="M500 320 Q560 300 600 330"/><path d="M60 300 Q90 250 70 200"/><path d="M560 80 Q590 140 560 200"/></g>
  <g data-z="cap"><path d="M20 30 Q320 -10 620 30 L620 380 Q320 410 20 380 Z" fill="none" stroke="#8a6a5c" stroke-width="10"/><path d="M180 40 L230 120 M470 40 L430 130 M90 380 L150 300" stroke="#a8877a" stroke-width="14" stroke-linecap="round"/></g>
  <g data-z="mz"><ellipse cx="320" cy="210" rx="210" ry="150" fill="#e9b7a6"/></g>
  <g data-z="man"><circle cx="370" cy="190" r="92" fill="#6d4ca0"/></g>
  <g data-z="gc"><circle cx="370" cy="190" r="56" fill="#cdb8ee"/></g>
  <g data-z="pals"><ellipse cx="250" cy="250" rx="110" ry="58" fill="#4a76c4"/></g>
  <g data-z="art"><path d="M60 330 Q160 270 250 250 Q330 230 400 140" fill="none" stroke="#d8212f" stroke-width="12" stroke-linecap="round"/></g>
  </svg><div class="spl-info verdict" aria-live="polite"></div></div>`;
  const info=w.querySelector('.spl-info');
  const show=k=>{w.querySelectorAll('[data-z]').forEach(g=>g.classList.toggle('on',g.dataset.z===k));info.innerHTML=`<b>${Z[k][0]}</b><div>${Z[k][1]}</div>`};
  w.querySelectorAll('[data-z]').forEach(g=>{g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',Z[g.dataset.z][0]);
    g.addEventListener('click',e=>{e.stopPropagation();show(g.dataset.z)});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(g.dataset.z)}})});
  show('mz')};

/* ---------- Checklist helper used by the criteria widgets ---------- */
function ckList(pfx,items){return items.map(([id,l])=>`<label class="chk ckrow"><input type="checkbox" id="${pfx}_${id}"> ${l}</label>`).join('')}

/* ---------- HLH-2004 diagnostic criteria ---------- */
W.hlh=function(w){
  const C=[['fev','Fever'],['spl','Splenomegaly'],['cyt','Cytopenia in at least 2 lines (Hb under 9 g/dL, or under 10 in infants under 4 weeks; platelets under 100 ×10⁹/L; neutrophils under 1 ×10⁹/L)'],['tg','Fasting triglycerides 3 mmol/L or more and/or fibrinogen under 1.5 g/L'],['fer','Ferritin 500 µg/L or more'],['cd25','Soluble CD25 (sIL-2 receptor) 2400 U/mL or more'],['nk','Low or absent NK-cell activity'],['hph','Haemophagocytosis in marrow, spleen, lymph node or CSF']];
  w.innerHTML=`<div class="ckgrp"><div class="eyebrow">Molecular diagnosis</div><label class="chk ckrow"><input type="checkbox" id="hl_gen"> Familial disease or a known HLH gene defect (PRF1, UNC13D, STX11, STXBP2…)</label></div>
  <div class="ckgrp"><div class="eyebrow">Clinical and laboratory criteria</div>${ckList('hl',C)}</div><div class="scr-out" aria-live="polite"></div>`;
  function r(){const g=w.querySelector('#hl_gen').checked,n=C.filter(([id])=>w.querySelector('#hl_'+id).checked).length;let t,d;
    if(g){t='HLH diagnosis established';d='A molecular diagnosis alone is enough. Start treatment and look for the trigger (EBV, CMV, other infection, malignancy).'}
    else if(n>=5){t='HLH diagnosis established';d=`${n} of 8 criteria met (5 needed). Treat promptly: dexamethasone, etoposide, ciclosporin, treat the trigger, and plan stem cell transplant for familial or refractory disease.`}
    else{t='Criteria not met';d=`${n} of 8 criteria met; 5 are needed. If HLH is still suspected, repeat ferritin, triglycerides and fibrinogen, send soluble CD25 and NK activity, and look for haemophagocytosis in marrow or node.`}
    w.querySelector('.scr-out').innerHTML=`<div class="verdict"><b>${t}</b><div class="note">${d}</div></div><p class="note">Revised criteria of the Histiocyte Society: either a molecular diagnosis, or 5 of the 8 clinical and laboratory criteria.</p>`}
  w.addEventListener('change',r);r()};

/* ---------- ALPS diagnostic criteria ---------- */
W.alps=function(w){
  const R=[['r1','Chronic non-malignant lymphoproliferation: lymphadenopathy and/or splenomegaly for over 6 months'],['r2','Raised double-negative (CD4−CD8−) TCRαβ+ T cells'],['r3','Defective in-vitro FAS-mediated lymphocyte apoptosis'],['r4','Germline or somatic mutation in FAS, FASLG or CASP10']],
        S=[['s1','Family history of ALPS'],['s2','High serum FAS ligand, IL-10, IL-18 or vitamin B12'],['s3','Typical immunohistology of the lymph node'],['s4','Autoimmune cytopenia (haemolytic anaemia, thrombocytopenia or neutropenia)'],['s5','Polyclonal hypergammaglobulinaemia']];
  w.innerHTML=`<div class="ckgrp"><div class="eyebrow">Required criteria</div>${ckList('al',R)}</div><div class="ckgrp"><div class="eyebrow">Supporting criteria</div>${ckList('al',S)}</div><div class="scr-out" aria-live="polite"></div>`;
  const c=id=>w.querySelector('#al_'+id).checked;
  function r(){const base=c('r1')&&c('r2'),oth=c('r3')||c('r4'),sup=S.some(([id])=>c(id));let t,d;
    if(base&&oth){t='Definitive ALPS';d='Both required criteria 1 and 2, plus one more required criterion (defective apoptosis or a mutation).'}
    else if(base&&sup){t='Probable ALPS';d='Required criteria 1 and 2 plus at least one supporting criterion. Treat as ALPS and complete apoptosis and genetic testing.'}
    else if(!c('r1')||!c('r2')){t='Criteria not met';d='Both chronic lymphoproliferation (criterion 1) and raised double-negative T cells (criterion 2) are needed for any ALPS diagnosis. Exclude viral infection, autoimmune disease, lymphoma, leukaemia, IgA deficiency and CVID.'}
    else{t='Criteria not met';d='Criteria 1 and 2 are present. Add one more required criterion for a definitive diagnosis, or one supporting criterion for a probable diagnosis.'}
    w.querySelector('.scr-out').innerHTML=`<div class="verdict"><b>${t}</b><div class="note">${d}</div></div>`}
  w.addEventListener('change',r);r()};

/* ---------- EBV serology interpreter ---------- */
W.ebv=function(w){
  const T=[['vm','VCA IgM'],['vg','VCA IgG'],['ea','EA (early antigen)'],['eb','EBNA-1 IgG'],['het','Heterophile (Paul–Bunnell or Monospot)']];
  w.innerHTML=`<p class="note">Mark each test as positive, negative, or not done.</p><div class="ebvg">${T.map(([id,l])=>`<div class="ebvr"><span>${l}</span><span class="chips" role="group" aria-label="${l}">${['pos','neg','nd'].map((v,i)=>`<button class="chip" data-t="${id}" data-v="${v}" aria-pressed="${i===2}">${['Positive','Negative','Not done'][i]}</button>`).join('')}</span></div>`).join('')}</div><div class="scr-out" aria-live="polite"></div>`;
  const s={vm:'nd',vg:'nd',ea:'nd',eb:'nd',het:'nd'};
  function r(){const p=k=>s[k]==='pos',n=k=>s[k]==='neg';let t,d;
    if(p('vm')&&!p('eb')){t='Acute (primary) EBV infection';d='VCA IgM appears in the incubation period and peaks in week 2, while EBNA antibodies only appear weeks later. A positive EA supports active infection.'}
    else if(p('vm')&&p('eb')){t='Late primary infection or reactivation';d='VCA IgM with EBNA antibodies suggests the tail of a primary infection or a reactivation. Repeat in 2–4 weeks, or measure IgG avidity.'}
    else if(p('vg')&&p('eb')&&!p('vm')){t='Past infection';d='VCA IgG and EBNA-1 persist for life. The current illness is probably not EBV: think of CMV, toxoplasma, HIV or HHV-6.'}
    else if(p('vg')&&n('eb')&&!p('vm')){t='Possibly recent infection';d='VCA IgG without EBNA can mean a recent infection in which IgM has already fallen, or a person who never makes EBNA antibodies (some immunosuppressed patients). Check EA and repeat later.'}
    else if(n('vm')&&n('vg')&&n('eb')){t='No EBV infection (seronegative)';d='Susceptible to primary infection. If the illness is very early, repeat serology in 1–2 weeks.'}
    else if(p('het')){t='Heterophile positive';d='Supports infectious mononucleosis (Paul–Bunnell titre over 1/112). Low titres occur in healthy people, some leukaemias, lymphomas and serum sickness. Confirm with EBV-specific antibodies.'}
    else if(n('het')){t='Heterophile negative';d='The Monospot is often negative in children and in adults over 25. Send VCA IgM, VCA IgG and EBNA.'}
    else{t='Enter results';d='Choose positive or negative for at least one test.'}
    w.querySelector('.scr-out').innerHTML=`<div class="verdict"><b>${t}</b><div class="note">${d}</div></div>`}
  w.addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b)return;s[b.dataset.t]=b.dataset.v;w.querySelectorAll(`button[data-t="${b.dataset.t}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b));r()});r()};

/* ---------- Analyser histograms and scattergram simulator ---------- */
W.cbcsim=function(w){
  const g=(x,m,s)=>Math.exp(-.5*((x-m)/s)**2);
  const RBC={
    normal:{t:'Normal',p:[[90,11,1]],f:'',d:'A symmetrical bell curve that starts and ends on the baseline between the discriminators. MCV and RDW are calculated from the peak area (60–125 fL).'},
    micro:{t:'Microcytosis',p:[[66,9.5,1]],f:'',d:'The curve shifts left: iron deficiency, thalassaemia trait, anaemia of chronic disease.'},
    macro:{t:'Macrocytosis',p:[[112,15,1]],f:'',d:'The curve shifts right and often widens: megaloblastic anaemia, liver disease, reticulocytosis.'},
    wide:{t:'Wide (anisocytosis)',p:[[82,22,1]],f:'DW',d:'A low, broad curve with a high RDW: mixed cell sizes, as in early iron deficiency or after treatment.'},
    bimodal:{t:'Two populations',p:[[68,10,.55],[94,12,.55]],f:'DW',d:'Bimodal curve: transfusion, treated iron or folate deficiency, combined iron and folate deficiency, cold agglutinins, fragmentation, extreme leucocytosis.'},
    rl:{t:'Fragments or giant platelets',p:[[88,13,1],[30,6,.35]],f:'RL',d:'The curve does not return to baseline at the lower discriminator (RL flag): platelet clumps, giant platelets, red cell fragments, severe microcytosis.'},
    ru:{t:'Agglutinates or very high WBC',p:[[90,13,1],[205,25,.28]],f:'RU',d:'Raised tail at the upper discriminator (RU flag): red cell agglutination (cold agglutinins) or extreme leucocytosis such as CLL.'}};
  const WBC={
    normal:{t:'Normal',p:[[62,12,.55],[120,14,.12],[220,32,1]],f:'',d:'Three peaks: small cells (lymphocytes, 35–90 fL), mid cells (monocytes, eosinophils, basophils, 90–160 fL) and large cells (neutrophils, 160–300 fL), separated by troughs T1 and T2.'},
    lym:{t:'Lymphocytosis',p:[[64,12,1],[120,14,.12],[220,32,.45]],f:'',d:'The small-cell peak dominates: viral infection, CLL, pertussis.'},
    wl:{t:'Normoblasts or lysis-resistant red cells',p:[[38,5,.6],[64,12,.5],[120,14,.12],[220,32,1]],f:'WL',d:'A peak at the lower discriminator (WL flag): nucleated red cells, lysis-resistant red cells (HbS, HbC, uraemia, neonates), cold agglutinins or platelet clumps.'},
    f2:{t:'Big mid-cell peak',p:[[62,12,.4],[125,16,.7],[220,32,.7]],f:'F2',d:'T1 and T2 troughs are too high, so the mid-cell result is unreliable (F2): eosinophilia, monocytosis, blasts in AML.'},
    t1:{t:'No clear first trough',p:[[62,12,.5],[95,22,.6],[190,40,1]],f:'T1',d:'Lymphocytes and mid cells cannot be separated (T1 flag): a left-shifted granulocyte series such as CML.'},
    wu:{t:'Clumps or extreme neutrophilia',p:[[62,12,.35],[120,14,.12],[230,40,1],[300,20,.4]],f:'WU',d:'Raised curve at the upper discriminator (WU flag): white cell aggregates or extreme neutrophilia.'}};
  const PLT={
    normal:{t:'Normal',p:[[8,3,1]],f:'',d:'A single right-skewed peak between 2 and 30 fL. MPV 7.4–10.4 fL.'},
    big:{t:'Giant platelets',p:[[13,6,1]],f:'PU',d:'The curve is wide and does not fall to baseline at the upper end (PU flag): giant platelets, platelet clumps, severe microcytosis, fragments.'},
    pl:{t:'Small debris',p:[[2.5,1,.7],[8,3,1]],f:'PL',d:'A rise at the lower discriminator (PL flag): high blank, dust or bubbles, electrical noise, red cell or white cell fragments, bacteria.'},
    mp:{t:'Several peaks',p:[[7,2,1],[16,3,.6]],f:'MP',d:'Multiple peaks (MP flag): platelet anisocytosis, recovery after chemotherapy, platelet clumps.'}};
  const C={n:['Neutrophils','#7b4bb3'],l:['Lymphocytes','#2f6db5'],m:['Monocytes','#2f8a55'],e:['Eosinophils','#d0457a'],b:['Basophils','#8a8f98'],ig:['Immature granulocytes','#b07a1a'],bl:['Blasts','#c0392b'],sm:['Smudge cells','#9a7e6a']};
  const SC={
    normal:{t:'Normal',k:[['n',55,24,7,4,300],['l',20,28,4,4,150],['m',33,50,5,5,40],['e',78,20,5,4,20],['b',47,20,2,2,6]],d:'Neutrophils (violet) form a dense teardrop in the centre; lymphocytes (blue) a thumbprint at the bottom left; monocytes (green) above them; eosinophils (pink) at the right; basophils inside the lower left of the neutrophil area.'},
    lym:{t:'Reactive lymphocytosis',k:[['n',55,24,7,4,180],['l',22,32,5,7,330],['m',33,52,5,5,40],['e',78,20,5,4,15]],d:'The lymphocyte region is denser and elongated, with events above it from reactive cells.'},
    eos:{t:'Eosinophilia',k:[['n',55,24,7,4,220],['l',20,28,4,4,120],['m',33,50,5,5,35],['e',76,22,6,5,170]],d:'The eosinophil region is larger, denser and elongated.'},
    cll:{t:'CLL',k:[['n',55,24,7,4,70],['l',19,32,3,8,520],['sm',14,8,4,2,60],['m',33,50,5,5,15]],d:'A compact lymphocyte cluster touching the y axis and rising, but not as high as in acute leukaemia; smudge cells form a small cluster just above the debris.'},
    cml:{t:'CML',k:[['n',57,28,7,6,340],['ig',58,52,7,8,180],['m',36,62,5,6,40],['b',47,20,3,3,70],['l',20,28,4,4,40],['e',78,22,5,4,40]],d:'A dense neutrophil cluster extending upwards (myelocytes, metamyelocytes, bands), clustering in the upper monocyte area, and a prominent basophil cluster.'},
    lr:{t:'Leukaemoid reaction',k:[['n',57,26,7,5,380],['ig',57,48,6,6,120],['l',20,28,4,4,60],['m',33,50,5,5,35]],d:'A prominent cluster above the neutrophils (immature granulocytes) but no basophil cluster: unlike CML.'},
    all:{t:'ALL',k:[['bl',26,40,6,9,480],['n',55,24,7,4,50],['l',20,28,4,4,40]],d:'A large compact cluster in the lymphocyte region encroaching on the monocyte region.'},
    aml:{t:'AML without maturation',k:[['bl',29,48,6,7,380],['l',19,28,4,4,60],['n',55,24,7,4,40]],d:'A smaller cluster in the lymphocyte region and a larger blast cluster between lymphocytes and monocytes, with monocyte-like fluorescence.'},
    m3:{t:'APL (M3)',k:[['l',20,28,4,4,60],['bl',48,40,9,10,380]],d:'A small lymphocyte cluster and, above it, a large neutrophil-like cluster encroaching on the monocyte region: a teardrop shape.'},
    m5:{t:'Monoblastic (M5a)',k:[['bl',36,78,6,12,380],['l',20,28,4,4,50],['n',55,24,7,4,40]],d:'A large cluster in the monocyte region reaching the top margin: high fluorescence monoblasts.'}};
  let tab='rbc',sel='normal';
  const T={rbc:['Red cell histogram',RBC,[0,250],'Volume (fL)',[[50,'LD'],[220,'UD']]],wbc:['White cell histogram',WBC,[0,320],'Volume (fL)',[[35,'LD'],[96,'T1'],[150,'T2'],[300,'UD']]],plt:['Platelet histogram',PLT,[0,30],'Volume (fL)',[[2,'LD'],[24,'UD']]],sc:['Scattergram',SC]};
  let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};const nrm=()=>{let u=0,v=0;while(!u)u=rnd();v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
  function hist(S){const [, ,[x0,x1],xl,disc]=T[tab],W0=560,H0=250,L=40,B=200,R=540,top=24;const N=200,pts=[];let mx=0;
    for(let i=0;i<=N;i++){const x=x0+(x1-x0)*i/N;let y=0;S.p.forEach(([m,s,a])=>{y+=a*g(x,m,s)});if(tab==='plt'&&x>0)y*=1;pts.push([x,y]);mx=Math.max(mx,y)}
    const X=x=>L+(R-L)*(x-x0)/(x1-x0),Y=y=>B-(B-top)*y/(mx*1.08);
    const d='M'+pts.map(([x,y])=>X(x).toFixed(1)+' '+Y(y).toFixed(1)).join(' L')+` L${R} ${B} L${L} ${B}Z`;
    let ticks='';const st=tab==='plt'?5:50;for(let v=x0;v<=x1;v+=st)ticks+=`<text x="${X(v)}" y="${B+20}" text-anchor="middle">${v}</text>`;
    const ds=disc.map(([v,l])=>`<line x1="${X(v)}" x2="${X(v)}" y1="${top}" y2="${B}" stroke="var(--ink-2)" stroke-dasharray="4 4"/><text x="${X(v)}" y="${top-6}" text-anchor="middle" class="dl">${l}</text>`).join('');
    let extra='';if(tab==='rbc'){let s0=0,s1=0,s2=0;pts.forEach(([x,y])=>{if(x>=40&&x<=180){s0+=y;s1+=x*y;s2+=x*x*y}});const mcv=s1/s0,sd=Math.sqrt(s2/s0-mcv*mcv);extra=`MCV ≈ ${mcv.toFixed(0)} fL · RDW-CV ≈ ${(sd/mcv*100).toFixed(1)}%`}
    if(tab==='plt'){let s0=0,s1=0;pts.forEach(([x,y])=>{if(x>=2&&x<=30){s0+=y;s1+=x*y}});extra=`MPV ≈ ${(s1/s0).toFixed(1)} fL`}
    return `<svg viewBox="0 0 ${W0} ${H0}" class="cbcsvg" role="img" aria-label="${T[tab][0]}: ${S.t}"><line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="var(--ink)"/><line x1="${L}" x2="${L}" y1="${top}" y2="${B}" stroke="var(--ink)"/>${ds}<path d="${d}" fill="var(--haem)" fill-opacity=".22" stroke="var(--haem)" stroke-width="2"/><g class="tk">${ticks}</g><text x="${(L+R)/2}" y="${H0-4}" text-anchor="middle" class="ax">${xl}</text></svg>${extra?`<div class="note" style="text-align:center">${extra}</div>`:''}`}
  function scat(S){seed=7;const W0=420,H0=360,L=40,B=320,R=400,top=16,X=v=>L+(R-L)*v/100,Y=v=>B-(B-top)*v/100;let dots='';const used=new Set();
    S.k.forEach(([c,mx,my,sx,sy,n])=>{used.add(c);for(let i=0;i<n;i++){const x=Math.min(98,Math.max(1,mx+sx*nrm())),y=Math.min(99,Math.max(1,my+sy*nrm()));dots+=`<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="1.9" fill="${C[c][1]}" fill-opacity=".75"/>`}});
    for(let i=0;i<60;i++){const x=Math.abs(nrm()*6)+2,y=Math.abs(nrm()*2)+1;dots+=`<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="1.5" fill="var(--ink-2)" fill-opacity=".5"/>`}
    const leg=[...used].map(c=>`<span class="lg"><i style="background:${C[c][1]}"></i>${C[c][0]}</span>`).join('');
    return `<svg viewBox="0 0 ${W0} ${H0}" class="cbcsvg sc" role="img" aria-label="Scattergram: ${S.t}"><rect x="${L}" y="${top}" width="${R-L}" height="${B-top}" fill="none" stroke="var(--ink)"/>${dots}<text x="${(L+R)/2}" y="${H0-12}" text-anchor="middle" class="ax">Side scatter (granularity) →</text><text x="14" y="${(top+B)/2}" text-anchor="middle" class="ax" transform="rotate(-90 14 ${(top+B)/2})">Side fluorescence (RNA/DNA) →</text></svg><div class="lgs">${leg}</div>`}
  function draw(){const S=T[tab][1][sel];
    w.innerHTML=`<div class="chips" role="group" aria-label="Plot">${Object.entries(T).map(([k,v])=>`<button class="chip" data-tab="${k}" aria-pressed="${k===tab}">${v[0]}</button>`).join('')}</div>
    <div class="chips sm" role="group" aria-label="Pattern" style="margin-top:.6rem">${Object.entries(T[tab][1]).map(([k,v])=>`<button class="chip" data-s="${k}" aria-pressed="${k===sel}">${v.t}</button>`).join('')}</div>
    <div class="cbcplot">${tab==='sc'?scat(S):hist(S)}</div>
    <div class="verdict"><b>${S.t}${S.f?` · flag ${S.f}`:''}</b><div class="note">${S.d}</div></div>${tab==='sc'?'<p class="note">Schematic of a Sysmex 5-part WDF channel, drawn from the descriptions in Dr Abeer\'s notes. Real plots differ between instruments.</p>':''}`}
  w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.tab){tab=b.dataset.tab;sel='normal';draw()}else if(b.dataset.s){sel=b.dataset.s;draw()}});draw()};

/* ---------- PCR cycle stepper ---------- */
W.pcr=function(w){
  const ST=[['Initialisation','94–96 °C, 1–9 min','The template and polymerase are heated once before cycling starts.',95],['Denaturation','94–98 °C, 20–30 s','Hydrogen bonds break and the double helix melts into single strands.',96],['Annealing','50–65 °C, 20–40 s','The two primers bind the 3′ ends of the sense and antisense strands of the target.',58],['Extension','72 °C','Heat-stable DNA polymerase adds dNTPs to each primer, copying the target. Mg²⁺ is the cofactor.',72],['Final elongation','70–74 °C, 5–15 min','After the last cycle, any single strands are completed. Then the products are sized on agarose gel, beside a no-template blank to detect contamination.',72]];
  let cyc=0,st=0;
  function draw(){const s=ST[st],copies=Math.pow(2,cyc);
    const X=i=>40+i*100,Y=t=>150-(t-40)*2;let path=`M${X(0)} ${Y(25)}`;ST.forEach((q,i)=>{path+=` L${X(i)+8} ${Y(q[3])} L${X(i)+92} ${Y(q[3])}`});
    const bars=ST.map((q,i)=>`<rect x="${X(i)+8}" y="${Y(q[3])-4}" width="84" height="8" rx="4" fill="${i===st?'var(--haem)':'var(--rule)'}"/><text x="${X(i)+50}" y="${Y(q[3])-12}" text-anchor="middle" class="ax">${q[3]} °C</text><text x="${X(i)+50}" y="178" text-anchor="middle" class="dl">${['Initial','Denature','Anneal','Extend','Final'][i]}</text>`).join('');
    w.querySelector('.pcrsvg').innerHTML=`<path d="${path}" fill="none" stroke="var(--ink-2)" stroke-dasharray="4 4"/>${bars}`;
    w.querySelector('.pcrout').innerHTML=`<div class="verdict"><b>${s[0]} · ${s[1]}</b><div class="note">${s[2]}</div></div><div style="display:flex;gap:2rem;flex-wrap:wrap;margin-top:.6rem"><div><div class="eyebrow">Cycle</div><div class="big" style="font-size:1.6rem">${cyc}</div></div><div><div class="eyebrow">Copies of the target per template</div><div class="big" style="font-size:1.6rem">${copies.toLocaleString('en')}</div></div></div>`}
  w.innerHTML=`<svg class="pcrsvg cbcsvg" viewBox="0 0 560 190" role="img" aria-label="PCR temperature profile"></svg><div class="chips" style="margin:.6rem 0"><button class="chip" data-a="next">Next step</button><button class="chip" data-a="cyc">Run one full cycle</button><button class="chip" data-a="ten">Run 10 cycles</button><button class="chip" data-a="reset">Reset</button></div><div class="pcrout" aria-live="polite"></div><p class="note">Real runs use 20–40 cycles; copies double each cycle while reagents last, then plateau.</p>`;
  w.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='next'){if(st===0)st=1;else if(st<3)st++;else if(st===3){cyc++;st=cyc>=40?4:1}}
    else if(a==='cyc'){cyc++;st=3}else if(a==='ten'){cyc=Math.min(40,cyc+10);st=3}else{cyc=0;st=0}
    draw()});draw()};

W.teg=function(w){
  const P={
    normal:['Normal',7,2,62,60,3,'All values within range. The clot forms on time, grows quickly, is strong and holds.'],
    factor:['Factor deficiency or anticoagulant',15,6,38,46,2,'Long R and K with a narrow angle: thrombin forms slowly. Give FFP or reverse the anticoagulant; a heparinase cup separates heparin effect.'],
    plt:['Low platelets or platelet dysfunction',7,5,45,38,2,'R is normal but MA is low and K is long: the clot forms on time but is weak. Give platelets (or desmopressin for uraemic or drug-induced dysfunction).'],
    fib:['Low fibrinogen',8,4,48,42,2,'MA is low like a platelet defect. A low MA with ReoPro (functional fibrinogen) points to fibrinogen: give cryoprecipitate or fibrinogen concentrate.'],
    hyper:['Hypercoagulable',3,0.8,78,76,1,'Short R and K, steep angle and high MA (high G value). Seen early in DIC, after surgery, in cancer and pregnancy.'],
    lysis:['Hyperfibrinolysis',7,2,62,55,40,'The clot forms normally, then falls apart: LY30 above 8%. Give tranexamic acid, unless this is DIC.'],
    dic2:['DIC, late (hypocoagulable) stage',14,7,35,32,15,'Long R and K, low MA and increased lysis: consumption of factors and platelets with secondary fibrinolysis. The first stage of DIC looks hypercoagulable.']
  };
  const RG={R:[5,10,'min'],K:[1,3,'min'],A:[53,72,'°'],MA:[50,70,'mm'],LY:[0,8,'%']};
  let cur='normal';
  function amp(p,t){const [,R,K,,MA,LY]=p;if(t<R)return 0;const tau=-K/Math.log(1-20/MA),tm=R+3*tau;let a=MA*(1-Math.exp(-(t-R)/tau));if(t>tm)a*=Math.max(0,1-LY/100*(t-tm)/30);return a}
  function draw(){const p=P[cur],X=t=>40+t*8.2,Y0=120,S=1.25;let up='',dn='';
    for(let t=0;t<=60;t+=0.25){const a=amp(p,t)*S;up+=`${X(t).toFixed(1)},${(Y0-a).toFixed(1)} `;dn=`${X(t).toFixed(1)},${(Y0+a).toFixed(1)} `+dn}
    const R=p[1],K=p[2],tk=[0,10,20,30,40,50,60].map(t=>`<line x1="${X(t)}" y1="225" x2="${X(t)}" y2="230" stroke="var(--ink-2)"/><text x="${X(t)}" y="246" text-anchor="middle">${t}</text>`).join('');
    const mk=(x,l)=>`<line x1="${x}" y1="20" x2="${x}" y2="222" stroke="var(--stain)" stroke-dasharray="3 4"/><text x="${x+4}" y="34" class="dl">${l}</text>`;
    w.querySelector('.tegsvg').innerHTML=`<line x1="40" y1="${Y0}" x2="540" y2="${Y0}" stroke="var(--rule)"/><polygon points="${up}${dn}" fill="var(--haem)" fill-opacity=".22" stroke="var(--haem)" stroke-width="2"/>${mk(X(R),'R')}${mk(X(R+K),'K')}<g class="tk">${tk}</g><text x="290" y="268" text-anchor="middle" class="dl">minutes</text>`;
    const v={R:p[1],K:p[2],A:p[3],MA:p[4],LY:p[5]},nm={R:'R (reaction time)',K:'K (clot kinetics)',A:'α angle',MA:'MA (max amplitude)',LY:'LY30 (lysis at 30 min)'};
    const rows=Object.keys(v).map(k=>{const [lo,hi,u]=RG[k],x=v[k],f=x<lo?'↓ low':x>hi?'↑ high':'normal';return `<tr><td>${nm[k]}</td><td><b>${x}</b> ${u}</td><td>${lo}–${hi}</td><td${f==='normal'?'':' style="color:var(--haem);font-weight:600"'}>${f}</td></tr>`}).join('');
    w.querySelector('.tegout').innerHTML=`<div class="tbl"><table><thead><tr><th>Value</th><th>Result</th><th>Typical range</th><th></th></tr></thead><tbody>${rows}</tbody></table></div><div class="verdict"><b>${p[0]}</b><div class="note">${p[6]}</div></div>`;
    w.querySelectorAll('[data-p]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===cur))}
  w.innerHTML=`<div class="chips">${Object.keys(P).map(k=>`<button class="chip" data-p="${k}" aria-pressed="false">${P[k][0]}</button>`).join('')}</div><svg class="tegsvg cbcsvg" viewBox="0 0 560 275" role="img" aria-label="Thromboelastography tracing"></svg><div class="tegout" aria-live="polite"></div><p class="note">Illustrative kaolin TEG values; each analyser and activator has its own reference ranges.</p>`;
  w.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;cur=b.dataset.p;draw()});draw()};
/* ---------- Imported study tools: flashcards, maturation, oxygen curve, globin switching, tree, checklists, algorithms ---------- */
W.flash=function(w){const F=data(w);let ord=F.map((_,i)=>i),i=0,open=false;
  w.innerHTML=`<div class="score"><span class="qn"></span><button class="btn sm" data-a="shuf">Shuffle</button></div><button type="button" class="fc-card" aria-live="polite"></button><div class="fc-nav"><button class="btn" data-a="prev">‹ Previous</button><button class="btn primary" data-a="flip"></button><button class="btn" data-a="next">Next ›</button></div>`;
  const card=w.querySelector('.fc-card');
  function r(){const f=F[ord[i]];w.querySelector('.qn').textContent=`Card ${i+1} of ${F.length}`;
    card.innerHTML=`<span class="eyebrow">${open?'Answer':'Question'}</span><b>${f[0]}</b>${open?`<span class="fc-a">${f[1]}</span>`:'<span class="note">Tap to see the answer</span>'}`;card.classList.toggle('open',open);
    w.querySelector('[data-a=flip]').textContent=open?'Hide answer':'Show answer'}
  card.onclick=()=>{open=!open;r()};
  w.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='flip')open=!open;else{open=false;if(a==='next')i=(i+1)%F.length;if(a==='prev')i=(i+F.length-1)%F.length;if(a==='shuf'){ord.sort(()=>Math.random()-.5);i=0}}r()});
  r()};
W.matur=function(w){const S=data(w);let i=0,timer=null;
  const G=S.every(s=>s.img&&s.img.indexOf('img/mat-')===0);
  const flow=G?`<ol class="mt-flow" aria-label="Maturation from first stage to last">${S.map((s,k)=>`<li class="${s.div?'div':'nodiv'}"><button type="button" data-k="${k}"><img src="${s.img}" alt=""><span>${s.name.replace('Neutrophil ','').replace(' (stab) neutrophil',' (stab)').replace(' neutrophil','')}</span></button></li>`).join('')}</ol>
   <p class="mt-key"><span class="div">Can divide</span><span class="nodiv">No longer divides</span></p>`:'';
  w.innerHTML=`${flow}<div class="mt-wrap"><div class="mt-pic"></div><div class="mt-side"><div class="mt-info" aria-live="polite"></div>
   <input type="range" min="0" max="${S.length-1}" step="1" value="0" aria-label="Maturation stage"><div class="mt-ticks">${S.map((s,k)=>`<button type="button" data-k="${k}">${k+1}</button>`).join('')}</div>
   <div><button class="btn primary" data-a="play">▶ Play</button></div></div></div>`;
  const rg=w.querySelector('input'),pl=w.querySelector('[data-a=play]');
  function r(){const s=S[i];rg.value=i;
    w.querySelector('.mt-pic').innerHTML=s.img?`<img src="${s.img}" alt="${esc(s.name)}"><small class="cc">${s.credit}</small>`:`<div class="mt-none"><b>${s.name}</b><span>No openly licensed photograph of this stage yet. Use the description.</span></div>`;
    w.querySelector('.mt-info').innerHTML=`<div class="eyebrow">Stage ${i+1} of ${S.length}</div><h3>${s.name}</h3><p><span class="tagp ${s.div?'ok':''}">${s.div?'Can divide':'No longer divides'}</span> <span class="tagp">${s.size}</span></p><dl class="kvl"><dt>Nucleus</dt><dd>${s.nucleus}</dd><dt>Cytoplasm</dt><dd>${s.cyto}</dd><dt>N:C ratio</dt><dd>${s.nc}</dd></dl>`;
    w.querySelectorAll('.mt-ticks button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
    w.querySelectorAll('.mt-flow li').forEach((li,k)=>{li.classList.toggle('done',k<=i);li.firstElementChild.setAttribute('aria-pressed',k===i)})}
  const fl=w.querySelector('.mt-flow');if(fl)fl.onclick=e=>{const b=e.target.closest('button');if(b){stop();i=+b.dataset.k;r()}};
  function stop(){clearInterval(timer);timer=null;pl.textContent='▶ Play'}
  rg.oninput=()=>{stop();i=+rg.value;r()};
  w.querySelector('.mt-ticks').onclick=e=>{const b=e.target.closest('button');if(b){stop();i=+b.dataset.k;r()}};
  pl.onclick=()=>{if(timer){stop();return}if(i===S.length-1)i=0;r();pl.textContent='❚❚ Pause';timer=setInterval(()=>{if(!w.isConnected||i>=S.length-1){stop();return}i++;r()},2200)};
  r()};
W.odc=function(w){
  w.innerHTML=`<div class="mt-wrap"><div><svg viewBox="0 0 420 300" role="img" aria-label="Oxygen dissociation curve" style="width:100%;height:auto;display:block"></svg></div><div class="mt-side">
   <label>pH <b class="v-ph"></b><input type="range" data-k="ph" min="7.0" max="7.8" step="0.01" value="7.40"></label>
   <label>Temperature °C <b class="v-tp"></b><input type="range" data-k="tp" min="34" max="42" step="0.1" value="37"></label>
   <label>2,3-BPG mmol/L <b class="v-bpg"></b><input type="range" data-k="bpg" min="3" max="8" step="0.1" value="5"></label>
   <label class="chk"><input type="checkbox" data-k="hbf"> Fetal haemoglobin (HbF)</label>
   <p class="verdict" aria-live="polite"></p><div><button class="btn sm" data-a="reset">Reset to normal</button></div>
   <p class="note">Teaching model using the Hill equation (n = 2.7). Real curves also depend on CO₂, which acts mainly through pH.</p></div></div>`;
  const q=k=>w.querySelector(`[data-k=${k}]`),svg=w.querySelector('svg');
  function r(){const pH=+q('ph').value,T=+q('tp').value,B=+q('bpg').value,F=q('hbf').checked;
    w.querySelector('.v-ph').textContent=pH.toFixed(2);w.querySelector('.v-tp').textContent=T.toFixed(1);w.querySelector('.v-bpg').textContent=B.toFixed(1);
    const base=F?19:26.6,bk=F?.025:.085,p50=base*Math.pow(10,.48*(7.4-pH))*Math.pow(10,.024*(T-37))*(1+bk*(B-5));
    const n=2.7,Sat=(p,P=p50)=>Math.pow(p,n)/(Math.pow(p,n)+Math.pow(P,n)),X=p=>46+p/100*354,Y=s=>262-s*240;
    let g='';const tx='font-size="11" fill="currentColor" opacity=".75"',gr='stroke="currentColor" opacity=".12"';
    for(let p=0;p<=100;p+=20)g+=`<line ${gr} x1="${X(p)}" y1="22" x2="${X(p)}" y2="262"/><text ${tx} x="${X(p)}" y="278" text-anchor="middle">${p}</text>`;
    for(let s=0;s<=1.001;s+=.25)g+=`<line ${gr} x1="46" y1="${Y(s)}" x2="400" y2="${Y(s)}"/><text ${tx} x="40" y="${Y(s)+4}" text-anchor="end">${Math.round(s*100)}</text>`;
    const path=P=>{let d='';for(let p=0;p<=100;p++)d+=(p?'L':'M')+X(p).toFixed(1)+','+Y(Sat(p,P)).toFixed(1);return d};
    g+=`<path d="${path(26.6)}" fill="none" stroke="currentColor" opacity=".55" stroke-width="1.5" stroke-dasharray="5 4"/><path d="${path(p50)}" fill="none" stroke="var(--haem)" stroke-width="3"/>`;
    g+=`<line x1="${X(p50)}" y1="${Y(.5)}" x2="${X(p50)}" y2="262" stroke="var(--haem)" stroke-dasharray="3 3"/><circle cx="${X(p50)}" cy="${Y(.5)}" r="4.5" fill="var(--haem)"/>`;
    [40,100].forEach(p=>{g+=`<circle cx="${X(p)}" cy="${Y(Sat(p))}" r="4" fill="var(--stain)"/>`});
    g+=`<text ${tx} x="223" y="296" text-anchor="middle">PO₂ (mmHg)</text><text ${tx} x="12" y="142" text-anchor="middle" transform="rotate(-90 12 142)">Saturation (%)</text><text ${tx} x="${X(64)}" y="${Y(.56)}">normal (dashed)</text>`;
    svg.innerHTML=g;const un=(Sat(100)-Sat(40))*100;
    const sh=p50>27.6?'<b>Right shift:</b> oxygen is released more easily to the tissues.':p50<25.6?'<b>Left shift:</b> haemoglobin holds oxygen more tightly.':'Close to the normal curve.';
    w.querySelector('.verdict').innerHTML=`P50 <b>${p50.toFixed(1)} mmHg</b> (${(p50*.1333).toFixed(2)} kPa)<br>Saturation at 100 mmHg <b>${(Sat(100)*100).toFixed(0)}%</b>, at 40 mmHg <b>${(Sat(40)*100).toFixed(0)}%</b><br>Unloaded between arterial and venous blood <b>${un.toFixed(0)}%</b><br>${sh}`}
  w.addEventListener('input',r);w.querySelector('[data-a=reset]').onclick=()=>{q('ph').value=7.4;q('tp').value=37;q('bpg').value=5;q('hbf').checked=false;r()};r()};
W.globin=function(w){
  const G={zeta:t=>100/(1+Math.exp((t-7)/1.2)),eps:t=>100/(1+Math.exp((t-8)/1.3)),beta:t=>(8+89/(1+Math.exp(-(t-44)/4.5)))*(1-G.eps(t)/100),delta:t=>2.6/(1+Math.exp(-(t-46)/5)),gamma:t=>Math.max(0,100-G.eps(t)-G.beta(t)-G.delta(t)),alpha:t=>100-G.zeta(t)};
  const LN=[['zeta','ζ','#9a6aa6','5 4',4],['alpha','α','#6a58c0','5 4',18],['eps','ε','#e46a3a','',3],['gamma','γ','#c9416b','',26],['beta','β','#3f84c8','',80],['delta','δ','#2f8a57','',84]];
  w.innerHTML=`<div class="mt-wrap"><div><svg viewBox="0 0 440 300" role="img" aria-label="Globin chain synthesis before and after birth" style="width:100%;height:auto;display:block"></svg></div><div class="mt-side">
   <label>Age <b class="v-age"></b><input type="range" min="2" max="92" step="1" value="40"></label><p class="verdict" aria-live="polite"></p>
   <p class="note">Dashed lines are α-like chains, solid lines β-like chains. The curves are a smoothed teaching model of the published pattern.</p></div></div>`;
  const rg=w.querySelector('input'),svg=w.querySelector('svg');
  function r(){const t=+rg.value,X=x=>40+x/92*385,Y=v=>255-v*2.25;let g='';const tx='font-size="11" fill="currentColor" opacity=".75"',gr='stroke="currentColor" opacity=".12"';
    for(let v=0;v<=100;v+=25)g+=`<line ${gr} x1="40" y1="${Y(v)}" x2="425" y2="${Y(v)}"/><text ${tx} x="34" y="${Y(v)+4}" text-anchor="end">${v}</text>`;
    [[0,'Conception'],[20,'20 wk'],[40,'Birth'],[66,'6 mo'],[92,'1 yr']].forEach(([x,l])=>{g+=`<line ${gr} x1="${X(x)}" y1="30" x2="${X(x)}" y2="255"/><text ${tx} x="${X(x)}" y="272" text-anchor="${x===0?'start':x===92?'end':'middle'}">${l}</text>`});
    g+=`<line x1="${X(40)}" y1="30" x2="${X(40)}" y2="255" stroke="currentColor" opacity=".5" stroke-width="1.5"/>`;
    LN.forEach(([k,lab,col,dash,lx])=>{let d='';for(let x=0;x<=92;x++)d+=(x?'L':'M')+X(x).toFixed(1)+','+Y(G[k](x)).toFixed(1);
      g+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="2.5"${dash?` stroke-dasharray="${dash}"`:''}/><text x="${X(lx)+4}" y="${Y(G[k](lx))-6}" fill="${col}" font-weight="700" font-size="13">${lab}</text>`});
    g+=`<line x1="${X(t)}" y1="30" x2="${X(t)}" y2="255" stroke="var(--haem)" stroke-width="2"/><text ${tx} x="12" y="142" text-anchor="middle" transform="rotate(-90 12 142)">% of chain synthesis</text>`;
    svg.innerHTML=g;
    w.querySelector('.v-age').textContent=t<40?`${t} weeks of gestation`:t===40?'Birth':`${Math.round((t-40)/4.33)} months after birth`;
    const e=G.eps(t),z=G.zeta(t),a=G.alpha(t),hbF=G.gamma(t)*a/100,hbA=G.beta(t)*a/100,hbA2=G.delta(t)*a/100;
    w.querySelector('.verdict').innerHTML=Math.max(e,z)>10?'<b>Embryonic period.</b> The yolk sac makes ζ and ε chains: Hb Gower 1 (ζ₂ε₂), Gower 2 (α₂ε₂) and Portland (ζ₂γ₂).'
      :`HbF (α₂γ₂) <b>${hbF.toFixed(0)}%</b> · HbA (α₂β₂) <b>${hbA.toFixed(0)}%</b> · HbA₂ (α₂δ₂) <b>${hbA2.toFixed(1)}%</b><br>${t<30?'The liver is the main site; γ chains dominate.':t<=44?'The switch from γ to β is under way. HbF is 60–90% at birth.':t<70?'HbF falls quickly. β thalassaemia major usually presents in this period, as γ chain synthesis falls.':'Close to the adult pattern: HbF under 1–2%, HbA₂ 2.2–3.5%.'}`}
  rg.oninput=r;r()};
W.hptree=function(w){
  const N=[['hsc',300,34,'HSC','#5b45a8',0,null,'Haematopoietic stem cell. CD34+ CD38− CD90+ CD45RA−. Self-renews and gives rise to every blood cell.'],
   ['mpp',300,104,'MPP','#5b45a8',1,'hsc','Multipotent progenitor. Has lost long-term self-renewal but can still make all lineages.'],
   ['cmp',185,180,'CMP','#b93a60',2,'mpp','Common myeloid progenitor. Driven by GATA1 towards MEP, or by PU.1 and C/EBPα towards GMP.'],
   ['clp',470,180,'CLP','#2f6fb0',2,'mpp','Common lymphoid progenitor. IL-7 dependent. PAX5 commits to B cells; Notch and GATA3 to T cells.'],
   ['mep',95,258,'MEP','#b93a60',3,'cmp','Megakaryocyte–erythroid progenitor. GATA1 with FOG1, then KLF1 for red cells or FLI1 for megakaryocytes.'],
   ['gmp',275,258,'GMP','#b93a60',3,'cmp','Granulocyte–monocyte progenitor. G-CSF, GM-CSF and M-CSF steer it towards neutrophils or monocytes. Eosinophil and basophil progenitors arise close to this stage, IL-5 driving eosinophils.'],
   ['rbc',40,345,'Red cell','#d06a78',4,'mep','BFU-E → CFU-E → erythroblasts → reticulocyte → red cell. Needs EPO, iron, B12 and folate.'],
   ['plt',115,345,'Platelets','#9a6aa6',4,'mep','Megakaryocytes form by endomitosis under TPO and shed platelets into sinusoids.'],
   ['neut',192,345,'Neutrophil','#c28aa8',4,'gmp','Myeloblast → promyelocyte → myelocyte → metamyelocyte → band → segmented neutrophil.'],
   ['eos',268,345,'Eos / Baso','#e46a3a',4,'gmp','Eosinophils (IL-5) and basophils (IL-3). Basophils are CD123+ CD203c+.'],
   ['mono',344,345,'Monocyte','#7f84b6',4,'gmp','Monoblast → promonocyte → monocyte → tissue macrophage. Dendritic cells arise close to this branch.'],
   ['b',420,345,'B cell','#2f6fb0',4,'clp','Matures in the marrow (hematogones); the final stage is the plasma cell.'],
   ['t',490,345,'T cell','#2f6fb0',4,'clp','Progenitors leave the marrow and mature in the thymus.'],
   ['nk',560,345,'NK cell','#2f6fb0',4,'clp','Large granular lymphocytes, CD16+ CD56+ CD3−.']];
  const by={};N.forEach(n=>by[n[0]]=n);let lv=4,sel='hsc',timer=null;
  w.innerHTML=`<div class="tcp-top"><button class="btn primary" data-a="play">▶ Play the build-up</button><span class="note">Myeloid branch in red, lymphoid in blue. Tap any cell.</span></div><div class="hp-svg"></div><p class="verdict" aria-live="polite"></p>`;
  function r(){let s='<svg viewBox="0 0 600 395" role="img" aria-label="Haematopoietic tree" style="width:100%;height:auto;display:block">';
    N.forEach(n=>{if(n[6]&&n[5]<=lv){const p=by[n[6]];s+=`<path d="M${p[1]},${p[2]+20} C${p[1]},${(p[2]+n[2])/2} ${n[1]},${(p[2]+n[2])/2} ${n[1]},${n[2]-22}" fill="none" stroke="currentColor" opacity=".4" stroke-width="2"/>`}});
    N.forEach(n=>{if(n[5]>lv)return;s+=`<g data-n="${n[0]}" tabindex="0" role="button" aria-label="${n[3]}" style="cursor:pointer"><circle cx="${n[1]}" cy="${n[2]}" r="${n[5]===4?19:23}" fill="${n[4]}" stroke="${n[0]===sel?'currentColor':'none'}" stroke-width="3"/>`+
      (n[5]<4?`<text x="${n[1]}" y="${n[2]+5}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${n[3]}</text>`:`<circle cx="${n[1]}" cy="${n[2]}" r="7" fill="#fff" opacity=".35"/><text x="${n[1]}" y="${n[2]+37}" text-anchor="middle" font-size="12.5" font-weight="600" fill="currentColor">${n[3]}</text>`)+'</g>'});
    w.querySelector('.hp-svg').innerHTML=s+'</svg>';const n=by[sel];w.querySelector('.verdict').innerHTML=`<b>${n[3]}</b><br>${n[7]}`}
  const pick=e=>{const g=e.target.closest('[data-n]');if(g){sel=g.dataset.n;r()}};
  w.querySelector('.hp-svg').onclick=pick;w.querySelector('.hp-svg').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(e)}};
  w.querySelector('[data-a=play]').onclick=()=>{clearInterval(timer);lv=0;sel='hsc';r();timer=setInterval(()=>{if(!w.isConnected||lv>=4){clearInterval(timer);return}lv++;sel=N.find(n=>n[5]===lv)[0];r()},1100)};
  r()};
W.steps=function(w){const S=data(w),key=w.dataset.key;let done=[];try{done=JSON.parse(store.get(key)||'[]')}catch(e){done=[]}
  function r(){const n=S.filter((_,i)=>done[i]).length;
    w.innerHTML=`<div class="score"><span class="qn">${n} of ${S.length} steps ticked</span><button class="btn sm" data-a="clear">Clear</button></div><ol class="stp">${S.map((s,i)=>`<li><label><input type="checkbox" data-i="${i}"${done[i]?' checked':''}><span><b>${s[0]}</b><br>${s[1]}</span></label></li>`).join('')}</ol>`}
  w.addEventListener('change',e=>{const c=e.target.closest('[data-i]');if(!c)return;done[+c.dataset.i]=c.checked?1:0;store.set(key,JSON.stringify(done));r()});
  w.addEventListener('click',e=>{if(e.target.closest('[data-a=clear]')){done=[];store.set(key,'[]');r()}});r()};
W.dtree=function(w){const N=data(w);let path=['start'];
  function r(){const node=N[path[path.length-1]];
    const trail=path.slice(1).map((k,i)=>{const o=N[path[i]].opts.find(x=>x[1]===k);return o?o[0]:k});
    w.innerHTML=(trail.length?`<div class="dt-trail">${trail.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:'')+
      (node.end?`<div class="verdict dt-end"><span class="eyebrow">Conclusion</span><h3>${esc(node.end)}</h3><p>${esc(node.detail||'')}</p></div>`
       :`<div class="step"><p><b>${esc(node.q)}</b></p><div class="opts">${node.opts.map(o=>`<button class="opt" data-n="${o[1]}">${esc(o[0])}</button>`).join('')}</div></div>`)+
      (path.length>1?`<div class="fc-nav"><button class="btn sm" data-a="back">Back</button><button class="btn sm" data-a="reset">Start again</button></div>`:'')}
  w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.n&&N[b.dataset.n])path.push(b.dataset.n);else if(b.dataset.a==='back')path.pop();else if(b.dataset.a==='reset')path=['start'];else return;r()});r()};

/* ---------- Practice page ---------- */
let PRACT=null;const PR={deck:0,mode:'flash',sub:0};
async function practice(){
  {const pm=/^practice\/(\d+)\/(\w+)(?:\/(\d+))?$/.exec(location.hash.slice(1));if(pm){PR.deck=+pm[1];PR.mode=pm[2];PR.sub=+(pm[3]||0)}}
  view.innerHTML='<p class="col note" style="padding-top:2rem">Loading practice…</p>';
  try{if(!PRACT){const r=await fetch('practice.json');if(!r.ok)throw 0;PRACT=await r.json()}}
  catch(e){view.innerHTML=`<div class="col"><h1>Practice not available</h1><p>Open this page once while online so it is saved for offline use.</p><p><a href="#home">Back to contents</a></p></div>`;return}
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Practice</div><h1>Flashcards, questions and cases</h1>
    <p>Revision decks, multiple choice questions, stepwise cases, diagnostic algorithms and reporting checklists for the whole of haematology.</p>
    <div class="meta"><span>Supplementary material written from standard textbooks and current classifications, not from Dr Abeer's notes</span></div></article>
    <section class="wide" id="prBox"><div class="chips" role="group" aria-label="Topic" data-g="deck">${PRACT.map((d,i)=>`<button class="chip" data-v="${i}">${d.title}</button>`).join('')}</div>
    <div class="chips" role="group" aria-label="Activity" data-g="mode">${[['flash','Flashcards'],['quiz','Questions'],['cases','Cases'],['trees','Algorithms'],['check','Checklist']].map(m=>`<button class="chip" data-v="${m[0]}">${m[1]}</button>`).join('')}</div>
    <div id="prBody"></div></section>`+footer();
  $('#prBox').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const g=b.parentNode.dataset.g;if(!g)return;
    if(g==='sub')PR.sub=+b.dataset.v;else{PR[g]=g==='deck'?+b.dataset.v:b.dataset.v;PR.sub=0}prDraw()});
  document.title='Practice · Interactive Haematology Diagnosis';buildToc('practice');prDraw();scrollTo(0,0)}
function prDraw(){const D=PRACT[PR.deck],body=$('#prBody');
  document.querySelectorAll('#prBox > .chips .chip').forEach(b=>b.setAttribute('aria-pressed',String(PR[b.parentNode.dataset.g])===b.dataset.v));
  const mk=(cls,d)=>{const el=document.createElement('div');el.className=cls;if(cls==='calc')el.style.display='block';el._data=d;return el};
  const sub=(L)=>L.length>1?`<div class="chips" role="group" aria-label="Choose" data-g="sub">${L.map((t,i)=>`<button class="chip" data-v="${i}" aria-pressed="${i===PR.sub}">${t}</button>`).join('')}</div>`:'';
  body.innerHTML='';let el;
  if(PR.mode==='flash'){body.innerHTML=`<p class="note">${D.facts.length} cards. Try to answer before you turn the card.</p>`;el=mk('calc',D.facts);body.appendChild(el);W.flash(el)}
  else if(PR.mode==='quiz'){el=mk('case',D.quiz);el.dataset.key='practice-quiz-'+D.id;body.appendChild(el);W.quiz(el)}
  else if(PR.mode==='cases'){const c=D.cases[PR.sub];body.innerHTML=sub(D.cases.map(x=>x.title));el=mk('case',c.steps);body.appendChild(el);W.case(el)}
  else if(PR.mode==='trees'){const t=D.trees[PR.sub];body.innerHTML=sub(D.trees.map(x=>x.title))+`<p>${esc(t.intro||'')}</p>`;el=mk('calc',t.nodes);body.appendChild(el);W.dtree(el)}
  else{const c=D.check;body.innerHTML=`<h2 class="pr-h">${esc(c.title)}</h2><p>${esc(c.intro||'')}</p>`;el=mk('calc',c.steps.map(s=>[esc(s[0]),esc(s[1])]));el.dataset.key='practice-check-'+D.id;body.appendChild(el);W.steps(el)}}

/* ---------- Mock exam ---------- */
let EXAMQ=null;const EX={n:20,part:'all',timed:true,run:null};
const exPart=c=>{if(!c)return 'Practice decks';const b=BOOK.find(p=>p.items.some(i=>i.n===c));return b?b.p:'Other'};
const exHist=()=>{try{return JSON.parse(store.get('exam-hist')||'[]')}catch(e){return []}};
const exTime=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
async function exam(){
  view.innerHTML='<p class="col note" style="padding-top:2rem">Loading exam…</p>';
  try{if(!EXAMQ){const r=await fetch('exam.json');if(!r.ok)throw 0;EXAMQ=await r.json()}}
  catch(e){view.innerHTML=`<div class="col"><h1>Exam not available</h1><p>Open this page once while online so it is saved for offline use.</p><p><a href="#home">Back to contents</a></p></div>`;return}
  if(EX.run&&EX.run.timer)clearInterval(EX.run.timer);EX.run=null;
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Mock exam</div><h1>Test yourself on the whole book</h1>
    <p>Random single best answer questions drawn from every chapter. Answers and explanations appear at the end, with your score by part.</p></article>
    <section class="col" id="exBox"></section>`+footer();
  document.title='Mock exam · Interactive Haematology Diagnosis';buildToc('exam');exSetup();scrollTo(0,0)}
function exSetup(){const parts=[...new Set(EXAMQ.map(q=>exPart(q.c)))],H=exHist();
  const pool=()=>EXAMQ.filter(q=>EX.part==='all'||exPart(q.c)===EX.part);
  $('#exBox').innerHTML=`<div class="calc" style="display:block"><div class="ex-set">
    <label>Questions from<select id="exPart"><option value="all">The whole book (${EXAMQ.length} questions)</option>${parts.map(p=>`<option${p===EX.part?' selected':''}>${p}</option>`).join('')}</select></label>
    <div><div class="eyebrow">Number of questions</div><div class="chips" data-g="n">${[10,20,40,60,100].map(n=>`<button class="chip" data-v="${n}" aria-pressed="${n===EX.n}">${n}</button>`).join('')}</div></div>
    <label class="chk"><input type="checkbox" id="exTimed"${EX.timed?' checked':''}> Timed: one minute per question</label>
    <p class="note" id="exInfo"></p><div><button class="btn primary" id="exGo">Start the exam</button></div></div></div>
    ${H.length?`<h2 class="pr-h" style="margin-top:var(--s5)">Your last attempts</h2><div class="tbl"><table><thead><tr><th>Date</th><th>Questions from</th><th>Score</th><th>Time</th></tr></thead><tbody>${H.slice().reverse().map(h=>`<tr><td>${h.d}</td><td>${esc(h.p)}</td><td><b>${h.r} / ${h.n}</b> (${Math.round(h.r/h.n*100)}%)</td><td>${exTime(h.t)}</td></tr>`).join('')}</tbody></table></div><p><button class="btn sm" id="exClr">Clear history</button></p>`:''}`;
  const info=()=>{const m=Math.min(EX.n,pool().length);$('#exInfo').textContent=`${m} questions`+(EX.timed?`, ${m} minutes.`:', no time limit.')};
  $('#exPart').onchange=e=>{EX.part=e.target.value;info()};$('#exTimed').onchange=e=>{EX.timed=e.target.checked;info()};
  $('#exBox').querySelector('[data-g=n]').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;EX.n=+b.dataset.v;b.parentNode.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b));info()};
  if($('#exClr'))$('#exClr').onclick=()=>{store.set('exam-hist','[]');exSetup()};
  $('#exGo').onclick=()=>{const qs=pool().sort(()=>Math.random()-.5).slice(0,EX.n).map(q=>{const ord=q.o.map((_,i)=>i).sort(()=>Math.random()-.5);return {q,ord,pick:null,flag:false}});
    EX.run={qs,i:0,t0:Date.now(),left:EX.timed?qs.length*60:null,timer:null};
    if(EX.timed)EX.run.timer=setInterval(()=>{const R=EX.run;if(!R||!$('#exClock')){clearInterval(R&&R.timer);return}R.left--;$('#exClock').textContent=exTime(Math.max(0,R.left));if(R.left<=0)exFinish()},1000);
    exDraw();scrollTo(0,0)};info()}
function exDraw(){const R=EX.run,x=R.qs[R.i],done=R.qs.filter(q=>q.pick!==null).length;
  $('#exBox').innerHTML=`<div class="score ex-bar"><span class="qn">Question ${R.i+1} of ${R.qs.length} · ${done} answered</span>${R.left!==null?`<b class="ex-clock" id="exClock">${exTime(R.left)}</b>`:''}</div>
    <div class="step"><p><b>${x.q.q}</b></p><div class="opts">${x.ord.map(j=>`<button class="opt${x.pick===j?' picked':''}" data-j="${j}">${x.q.o[j]}</button>`).join('')}</div></div>
    <div class="fc-nav"><button class="btn" data-a="prev"${R.i?'':' disabled'}>‹ Previous</button><button class="btn" data-a="flag" aria-pressed="${x.flag}">${x.flag?'⚑ Flagged':'⚐ Flag'}</button><button class="btn" data-a="next"${R.i<R.qs.length-1?'':' disabled'}>Next ›</button><button class="btn primary" data-a="end">Finish</button></div>
    <div class="ex-map">${R.qs.map((q,k)=>`<button data-k="${k}" class="${q.pick!==null?'done':''}${q.flag?' flag':''}${k===R.i?' cur':''}" aria-label="Question ${k+1}">${k+1}</button>`).join('')}</div>`;
  $('#exBox').onclick=e=>{const b=e.target.closest('button');if(!b||!EX.run)return;
    if(b.dataset.j!==undefined){x.pick=+b.dataset.j;if(R.i<R.qs.length-1)R.i++;exDraw()}
    else if(b.dataset.k!==undefined){R.i=+b.dataset.k;exDraw()}
    else if(b.dataset.a==='prev'){R.i--;exDraw()}else if(b.dataset.a==='next'){R.i++;exDraw()}
    else if(b.dataset.a==='flag'){x.flag=!x.flag;exDraw()}
    else if(b.dataset.a==='end'){const left=R.qs.filter(q=>q.pick===null).length;if(!left||b.dataset.sure){exFinish()}else{b.dataset.sure=1;b.textContent=`${left} unanswered. Finish anyway?`}}}}
function exFinish(){const R=EX.run;if(!R)return;clearInterval(R.timer);EX.run=null;const box=$('#exBox');if(!box)return;box.onclick=null;
  const n=R.qs.length,r=R.qs.filter(x=>x.pick===x.q.a).length,t=Math.round((Date.now()-R.t0)/1000),pc=Math.round(r/n*100);
  const H=exHist();H.push({d:new Date().toISOString().slice(0,10),p:EX.part==='all'?'The whole book':EX.part,r,n,t});store.set('exam-hist',JSON.stringify(H.slice(-10)));
  const by={};R.qs.forEach(x=>{const p=exPart(x.q.c);by[p]=by[p]||[0,0];by[p][1]++;if(x.pick===x.q.a)by[p][0]++});
  const wrong=R.qs.filter(x=>x.pick!==x.q.a);
  box.innerHTML=`<div class="verdict ex-res"><span class="eyebrow">Result</span><h2>${r} / ${n} <small>(${pc}%)</small></h2><p>Time ${exTime(t)}. ${pc>=80?'Excellent.':pc>=60?'A pass, with gaps to close below.':'Review the chapters below and try again.'}</p></div>
    <div class="tbl"><table><thead><tr><th>Part</th><th>Score</th></tr></thead><tbody>${Object.entries(by).map(([p,v])=>`<tr><td>${p}</td><td><b>${v[0]} / ${v[1]}</b></td></tr>`).join('')}</tbody></table></div>
    <div class="fc-nav" style="justify-content:flex-start"><button class="btn primary" id="exAgain">New exam</button></div>
    <h2 class="pr-h" style="margin-top:var(--s5)">${wrong.length?`Review: ${wrong.length} to revisit`:'All correct'}</h2>
    <div class="case">${wrong.map(x=>`<div class="step"><div class="eyebrow">${x.q.c?`<a href="#ch${x.q.c}">Chapter ${LABEL[x.q.c]} · ${TITLES[x.q.c]}</a>`:esc(x.q.d||'Practice')}</div><p><b>${x.q.q}</b></p><div class="opts">${x.q.o.map((o,j)=>`<button class="opt${j===x.q.a?' right':j===x.pick?' wrong':''}" disabled>${o}</button>`).join('')}</div><div class="expl">${x.pick===null?'<b>Not answered.</b> ':''}${x.q.e}</div></div>`).join('')}</div>`;
  $('#exAgain').onclick=()=>{exSetup();scrollTo(0,0)};scrollTo(0,0)}

/* ---------- Animations index ---------- */
let ANIM=null;
const AN_EXTRA={platelet:['Platelet adhesion, activation and aggregation','Follow one platelet from rest to plug, then compare Bernard–Soulier, von Willebrand disease, Glanzmann, storage pool and grey platelet.'],rbc:['Red cell shapes','Nine red cell shapes in 3D, with a cut-in-half view and a blood film view.'],membrane:['Red cell membrane skeleton','Spectrin, ankyrin, band 3 and protein 4.1: vertical and horizontal links, and what breaks in spherocytosis and elliptocytosis.'],hb:['Haemoglobin: oxygen loading, HbF and HbS','The tense and relaxed states as oxygen loads, fetal haemoglobin, and sickle haemoglobin fibres.'],coag:['Cell-based coagulation','Initiation on the tissue factor cell, amplification and propagation on the platelet, and the fibrin clot. Compare haemophilia A and B.']};
const AN_ORDER=['haemo','iron','hb','thal','sickle','cml','rbc','membrane','pnh','endo','platelet','endovwf','ttp','coag','endoac','fib'];
async function animations(){
  view.innerHTML='<p class="col note" style="padding-top:2rem">Loading…</p>';
  try{if(!ANIM){const r=await fetch('anim.json');if(!r.ok)throw 0;ANIM=await r.json()}}
  catch(e){view.innerHTML=`<div class="col"><h1>Animations not available</h1><p>Open this page once while online so it is saved for offline use.</p><p><a href="#home">Back to contents</a></p></div>`;return}
  const chl=(c,a)=>`<a href="#ch${c}/${a}">Chapter ${LABEL[c]} · ${TITLES[c]}</a>`;
  const keys=AN_ORDER.filter(k=>ANIM.scenes[k]).concat(Object.keys(ANIM.scenes).filter(k=>!AN_ORDER.includes(k)));
  const sc=keys.map(k=>{const m=L3META[k]||AN_EXTRA[k]||['3D model',''],L=ANIM.scenes[k];
    return `<figure data-q="${esc((m[0]+' '+m[1]).toLowerCase())}"><a href="#ch${L[0][0]}/${L[0][1]}"><img src="img/3d-${k}.jpg" alt="" loading="lazy" width="400" height="250"><span class="an-badge">3D · narrated</span></a><figcaption><b>${m[0]}</b><span>${m[1]}</span><small>${L.map(x=>chl(x[0],x[1])).join(' · ')}</small></figcaption></figure>`}).join('');
  const fg=ANIM.figs.map(f=>`<figure data-q="${esc((f.cap+' '+TITLES[f.c]).toLowerCase())}"><a class="an-svg" href="#ch${f.c}/fig-${f.i}"><img src="${f.src}" alt="" loading="lazy" width="400" height="250"><span class="an-badge">▶ Animate</span></a><figcaption><span>${f.cap}</span><small>${chl(f.c,'fig-'+f.i)}</small></figcaption></figure>`).join('');
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Animations</div><h1>Every animation in one place</h1>
    <p>${keys.length} narrated 3D scenes and ${ANIM.figs.length} animated diagrams. Tap one to open it at its place in the book.</p></article>
    <section class="wide an-idx"><input type="search" id="anQ" placeholder="Search, e.g. platelet, hepcidin, flow" aria-label="Search animations">
      <h2 class="pr-h">3D scenes</h2><p class="note">Press the play button on the scene, then Play. Turn on 🔈 for the voice narration.</p><div class="an-grid" id="anSc">${sc}</div>
      <h2 class="pr-h" style="margin-top:var(--s6)">Animated diagrams</h2><p class="note">Each opens at the diagram; press ▶ Animate under it to watch it build step by step.</p><div class="an-grid" id="anFg">${fg}</div>
      <p class="nomatch note" id="anNone" hidden>No animation matches.</p></section>`+footer();
  $('#anQ').oninput=e=>{const v=e.target.value.trim().toLowerCase();let n=0;view.querySelectorAll('.an-grid figure').forEach(f=>{const ok=!v||f.dataset.q.includes(v);f.hidden=!ok;if(ok)n++});$('#anNone').hidden=n>0};
  document.title='Animations · Interactive Haematology Diagnosis';buildToc('anim');scrollTo(0,0)}

/* ---------- Videos index ---------- */
let VIDS=null;
/* ---- Original notes: book reader ---- */
const BOOKS={flow:{t:'Flow cytometry',sub:'69 pages · Chapters 26 and 27 in the app'},myeloid:{t:'Myeloid proliferations and neoplasms',sub:'337 pages · Chapters 12 to 19 in the app'},lymphoid:{t:'Lymphoid neoplasms',sub:'237 pages · Chapters 20 to 25 in the app'},hemostasis:{t:'Haemostasis and thrombosis',sub:'183 pages · Chapters 28 to 34 in the app'},rbc:{t:'Red cell disorders, full notes',sub:'260 pages · Chapters 1 to 9 in the app'},rbcmini:{t:'Red cell disorders, concise notes',sub:'122 pages · The short version, chapters 1 to 9 in the app'}};
const BKREF={26:['flow',2],27:['flow',17],12:['myeloid',2],13:['myeloid',9],14:['myeloid',113],15:['myeloid',131],16:['myeloid',170],17:['myeloid',193],18:['myeloid',284],19:['myeloid',300],20:['lymphoid',2],21:['lymphoid',29],22:['lymphoid',69],23:['lymphoid',91],24:['lymphoid',130],25:['lymphoid',183],28:['hemostasis',2],29:['hemostasis',47],30:['hemostasis',77],31:['hemostasis',118],32:['hemostasis',155],33:['hemostasis',158],34:['hemostasis',173],1:['rbc',3],2:['rbc',6],3:['rbc',54],4:['rbc',103],5:['rbc',110],6:['rbc',161],7:['rbc',176],8:['rbc',196],9:['rbc',235]};
const BKREF2={1:['rbcmini',3],2:['rbcmini',8],3:['rbcmini',31],4:['rbcmini',45],5:['rbcmini',47],6:['rbcmini',74],7:['rbcmini',83],8:['rbcmini',92],9:['rbcmini',113]};
const BKC={};
function lsGet(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function bookShelf(){
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Original notes</div><h1>Ass. Prof. Abeer Mohammed's lecture notes</h1>
    <p>Her original text, unchanged, laid out for comfortable reading on a tablet or phone. In this public edition her figures are shown as numbered placeholders; the interactive chapters carry redrawn diagrams. Each section links to the matching interactive chapter, and each chapter links back here.</p>
    <div class="meta"><span>Works offline once saved</span></div></article>
    <section class="col">${Object.entries(BOOKS).map(([k,b])=>`<div class="bk-shelf"><a class="at-cta" href="#book/${k}"><span class="eyebrow">Book</span><b>${b.t}</b><span>${b.sub}</span></a></div>`).join('')}
    <p class="note">The text of every book is saved with the app. Figures in the original notes may include third-party material, so they are not published here; each placeholder gives the original page number. See <a href="#credits">Credits and sources</a>.</p></section>`+footer();
  view.querySelectorAll('.bk-save').forEach(btn=>btn.onclick=async()=>{const slug=btn.dataset.slug;btn.disabled=true;let k=0,bytes=0;
    try{for(;;){btn.textContent=`Saving… part ${k+1}`;const r=await fetch(`book/${slug}-img${k}.json`);if(!r.ok||/html/.test(r.headers.get('content-type')||''))break;bytes+=(await r.blob()).size;k++}
      btn.textContent=k?`✓ Saved for offline (${(bytes/1048576).toFixed(1)} MB)`:'Nothing to save'}catch(e){btn.textContent='Could not save. Check the connection and try again.';btn.disabled=false}});
  document.title='Original notes · Interactive Haematology Diagnosis';buildToc('book');scrollTo(0,0)}
function bkPh(body){body.querySelectorAll('figure.bk-fig img[data-n]:not([src])').forEach(im=>{let pg='',e=im.closest('figure').previousElementSibling;while(e&&!(e.classList&&e.classList.contains('bk-pg')))e=e.previousElementSibling;if(e)pg=e.textContent.replace(/\D+/g,'');const f=im.closest('figure');f.className='bk-ph';f.textContent='Figure'+(pg?' on page '+pg:'')+' of the original notes, not shown in the public edition.'})}
async function book(slug,a,b){
  if(!slug||!BOOKS[slug]){bookShelf();return}
  if(!BKC[slug]){view.innerHTML='<p class="col note" style="padding-top:2rem">Loading book…</p>';
    try{const r=await fetch(`book/${slug}.json`);if(!r.ok)throw 0;BKC[slug]=await r.json()}
    catch(e){view.innerHTML=`<div class="col"><h1>Book not available</h1><p>Open this book once while online so it is saved for offline reading.</p><p><a href="#home">Back to contents</a></p></div>`;return}}
  const B=BKC[slug],S=B.sections;let i,spot=b;
  if(a===undefined)i=Math.min(S.length-1,+lsGet('bkpos-'+slug,0)||0);
  else if(/^pg\d+$/.test(a)){const pg=+a.slice(2);i=0;S.forEach((s,k)=>{if(s.p<=pg)i=k});spot=a}
  else i=Math.max(0,Math.min(S.length-1,+a||0));
  const s=S[i];lsSet('bkpos-'+slug,i);
  const chip=n=>READY.includes(n)?`<a class="bk-app" href="#ch${n}">▶ Open in the app: ${LABEL[n]} · ${TITLES[n]}</a>`:'';
  const tools=(s.links||[]).map(([t,h])=>`<a href="${h}">${esc(t)}</a>`).join('');
  const toc=S.map((x,k)=>`<li${k===i?' class="cur"':''}><a href="#book/${slug}/${k}"><span>${esc(x.t)}</span><small>p. ${x.p}</small></a>${k===i&&x.toc.length?`<ol>${x.toc.map((t,j)=>`<li><a href="#book/${slug}/${k}/s${k}-${j}">${esc(t)}</a></li>`).join('')}</ol>`:''}</li>`).join('');
  view.innerHTML=`<div class="col bk" id="top">
    <div class="bk-bar"><button class="btn" id="bkToc" aria-expanded="false">☰ Contents</button>
      <span class="bk-where"><b>${esc(B.title)}</b> · ${i+1} of ${S.length}</span>
      <span class="bk-fs"><button class="btn" id="bkMinus" aria-label="Smaller text">A−</button><button class="btn" id="bkPlus" aria-label="Larger text">A+</button></span>
      ${s.ch&&READY.includes(s.ch)?`<a class="btn primary bk-go" href="#ch${s.ch}">▶ App</a>`:''}</div>
    <nav class="bk-toc" id="bkTocBox" hidden><input type="search" id="bkQ" placeholder="Search this book" aria-label="Search this book"><ol id="bkList">${toc}</ol><ol id="bkHits" hidden></ol></nav>
    <header class="bk-head"><div class="eyebrow">Original notes · Ass. Prof. Abeer Mohammed · from page ${s.p}</div><h1>${esc(s.t)}</h1>
      <p class="bk-links">${chip(s.ch)}${tools?`<span class="bk-tools"><b>Practise:</b> ${tools}</span>`:''}</p></header>
    <div class="bk-body" id="bkBody">${s.html}</div>
    <p class="bk-links bk-end">${chip(s.ch)}</p>
    <nav class="chnav">${i?`<a href="#book/${slug}/${i-1}">← ${esc(S[i-1].t)}</a>`:'<span></span>'}${i<S.length-1?`<a href="#book/${slug}/${i+1}">${esc(S[i+1].t)} →</a>`:`<a href="#book">All books</a>`}</nav></div>`+footer();
  setHdr();const body=$('#bkBody');let fs=+lsGet('bkfs',1)||1;const setFs=()=>{body.style.fontSize=fs+'em'};setFs();
  $('#bkMinus').onclick=()=>{fs=Math.max(.85,+(fs-.1).toFixed(2));lsSet('bkfs',fs);setFs()};$('#bkPlus').onclick=()=>{fs=Math.min(1.6,+(fs+.1).toFixed(2));lsSet('bkfs',fs);setFs()};
  const box=$('#bkTocBox'),tb=$('#bkToc');tb.onclick=()=>{box.hidden=!box.hidden;tb.setAttribute('aria-expanded',String(!box.hidden));if(!box.hidden){const c=box.querySelector('li.cur');if(c)c.scrollIntoView({block:'nearest'})}};
  $('#bkQ').oninput=e=>{const v=e.target.value.trim().toLowerCase(),L=$('#bkList'),H=$('#bkHits');if(v.length<2){L.hidden=false;H.hidden=true;return}
    if(!B._txt)B._txt=S.map(x=>x.html.replace(/<span class="bk-pg".*?<\/span>/g,' ').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' '));
    let out='';B._txt.forEach((t,k)=>{const lo=t.toLowerCase();let at=lo.indexOf(v),n=0;if(at<0&&!S[k].t.toLowerCase().includes(v))return;let c=at;while(c>=0){n++;c=lo.indexOf(v,c+v.length)}
      const sn=at<0?'':esc(t.slice(Math.max(0,at-40),at))+'<mark>'+esc(t.slice(at,at+v.length))+'</mark>'+esc(t.slice(at+v.length,at+v.length+60));
      out+=`<li><a href="#book/${slug}/${k}"><span>${esc(S[k].t)}</span><small>${n} match${n===1?'':'es'}</small></a>${sn?`<p class="bk-sn">…${sn}…</p>`:''}</li>`});
    H.innerHTML=out||'<li class="note">No match in this book.</li>';L.hidden=true;H.hidden=false};
  if(s.pk!=null){const pk=slug+'#'+s.pk;(BKC[pk]||(BKC[pk]=fetch(`book/${slug}-img${s.pk}.json`).then(r=>r.json()))).then(P=>{body.querySelectorAll('img[data-n]').forEach(im=>{const u=P[im.dataset.n];if(u)im.src=u})}).catch(()=>{delete BKC[pk];bkPh(body)})}else bkPh(body)
  body.querySelectorAll('.bk-fig img').forEach(im=>{im.addEventListener('click',()=>im.closest('figure').classList.toggle('big'))});
  document.title=`${s.t} · ${B.title} (original notes)`;lsSet('lastpos',JSON.stringify({h:`#book/${slug}/${i}`,t:`${B.title}: ${s.t} (original notes)`}));buildToc('book');crumbs([['Contents','#home'],['Original notes','#book'],[B.title,`#book/${slug}/0`],[s.t]]);
  const t=spot&&document.getElementById(spot);if(t)setTimeout(()=>t.scrollIntoView({block:'start'}),60);else scrollTo(0,0)}
/* Practical · Virtual Haematology Lab: one landing page for the existing virtual labs (no chapter renumbering) */
function practicalPage(){
  const L=[
   ['#cbc-quiz','cbc','plasma','CBC first','الصورة الدموية أولًا','See the blood count with the blood film, guess the diagnosis, then open the marrow and the other tests if you need them.',[['#cbc-quiz','Start a case'],['#diagnosis','Integrated diagnosis']]],
   ['#diagnosis','dx','haem','Integrated diagnosis','التشخيص المتكامل','Put it all together for each disease: the blood count, the film, the marrow and the special tests, step by step.',[['#diagnosis','Open integrated diagnosis'],['#cbc-quiz','Try CBC first']]],
   ['#count-lab','atlas','plasma','Cell counting lab','معمل عدّ الخلايا','Name every cell on a simulated blood film built from real cell photographs, estimate the platelets and name the pattern. New fields every time. 8 cases.',[['#count-lab','Start counting']]],
   ['#ch49','marrow','stain','Bone marrow examination','فحص نخاع العظم','Aspirate and trephine: 12 short study cards on normal marrow and the biopsy, then the chapter, the marrow images in the Atlas and the marrow step of each integrated diagnosis.',[['#marrow-cards','Study cards'],['#ch49','Marrow structure and examination'],['#ch43/sec-5','Marrow examination in malignancy'],['#atlas','Marrow images in the Atlas','marrow'],['#diagnosis','Integrated diagnosis']]],
   ['#flowedu','flow','ok','Flow cytometry','قياس التدفق الخلوي','FlowEdu course: gating, singlets, compensation, marker glossary and clinical cases, plus the Virtual cytometer that runs narrated samples.',[['#flowedu','Open FlowEdu'],['#flowedu/cytometer','Virtual cytometer']]],
   ['#ch43/sec-8','dna','haem','Cytogenetics and molecular genetics','الوراثة الخلوية والجزيئية','Karyotype, FISH, PCR, sequencing and minimal residual disease from the book, with the PCR stepper and the CML t(9;22) 3D scene.',[['#ch43/sec-8','Cytogenetics'],['#ch43/sec-9','Molecular techniques'],['#ch43/pcrlab','PCR stepper'],['#ch43/sec-10','Minimal residual disease'],['#ch13','CML t(9;22) in 3D']]],
   ['#hb-lab','hb','intr','Haemoglobin lab','معمل الهيموجلوبين','Alkaline and acid electrophoresis and HPLC on 16 unknown samples, with narrated worked examples in English and Egyptian Arabic.',[['#hb-lab','Open the Hb lab']]],
   ['#haemolysis-lab','hb','plasma','Haemolysis lab','معمل الانحلال','Start from the blood count, read the film, decide whether there is haemolysis and where, order the DAT, membrane, enzyme, PNH and other tests, then diagnose. 18 cases.',[['#haemolysis-lab','Open the haemolysis lab'],['#haemolysis-lab/waiha','Warm autoimmune case'],['#haemolysis-lab/hs','Spherocytosis case']]],
   ['#coag-lab','clot','haem','Haemostasis lab','معمل التجلط','Choose the right tube, run PT, APTT, TT, fibrinogen and platelets, do the 1:1 mixing study at 0 h and 2 h, order factor, VWF, inhibitor, anticoagulant and platelet aggregation tests, then diagnose. 20 cases.',[['#coag-lab','Open the haemostasis lab'],['#coag-lab/haemA','Haemophilia A case'],['#coag-lab/la','Lupus anticoagulant case'],['#ch29','Read chapter 29']]]];
  view.innerHTML=`<div class="wide pg-hero pr-hero"><div class="pg-hero-tx"><div class="eyebrow">Practical · المعمل الافتراضي</div><h1>Virtual Haematology Lab</h1>
    <p>Every hands-on, virtual laboratory in the book gathered in one practical part: run the instrument, read the result, make the diagnosis. Chapters keep their numbers; this page links to the labs.</p>
    <p class="pr-ar" dir="rtl" lang="ar">كل المعامل الافتراضية في مكان واحد: شغّل الجهاز، اقرأ النتيجة، واكتب التشخيص.</p></div>
    <div class="pg-stats"><div><b>9</b><span>practical areas ready</span></div><div><b>16</b><span>Hb lab samples</span></div><div><b>20</b><span>haemostasis lab cases</span></div><div><b>EN · ع</b><span>voice in the labs</span></div></div></div>
   <section class="wide pr-grid">${L.map(([h,ic,tone,t,ar,d,B])=>`<article class="pr-card t-${tone}"><a class="pr-top" href="${h}"><span class="hm-ic">${hIco(ic)}</span><span><b>${t}</b><small dir="rtl" lang="ar">${ar}</small></span></a><p>${d}</p><div class="pr-acts">${B.map(([bh,bt,at],k)=>`<a class="btn${k?'':' primary'}" href="${bh}"${at?` data-at="${at}"`:''}>${bt}</a>`).join('')}</div></article>`).join('')}
    </section>`+footer();
  view.querySelectorAll('a[data-at]').forEach(a=>a.addEventListener('click',()=>{AT.type=a.dataset.at;AT.sys='all';AT.src='all';AT.q='';AT.mode='browse';AT.quiz=null}));
  document.title="Practical · Virtual Haematology Lab · Interactive Haematology Diagnosis";buildToc('practical');
  crumbs([['Contents','#home'],['Practical · Virtual Haematology Lab']]);scrollTo(0,0)}
function marrowCards(card){
  view.innerHTML=`<div class="wide pg-hero pr-hero"><div class="pg-hero-tx"><div class="eyebrow">Bone marrow examination · Pilot</div><h1>Study cards: normal marrow and the biopsy</h1>
    <p>Twelve short cards on aspiration and trephine biopsy. Each has key points, a pearl, a pitfall and two questions.</p></div>
    <div class="meta pg-meta"><span>Facts from Dacie and Lewis 12th ed., chapter 7, with the page on every card</span><span>Openly licensed images and our own schematics</span><span>Awaiting review by Ass. Prof. Abeer Mohammed</span></div></div>
    <section class="wide" id="mcHost" style="margin-bottom:2rem"></section>`+footer();
  loadJS('marrowcards.js').then(()=>window.MarrowCards.mount($('#mcHost'),{card})).catch(()=>{$('#mcHost').innerHTML='<p class="note col">The cards could not load. Open this page once while online so they are saved for offline use.</p>'});
  document.title='Bone marrow study cards · Interactive Haematology Diagnosis';buildToc('marrowcards');crumbs([['Contents','#home'],['Practical · Virtual Haematology Lab','#practical'],['Bone marrow study cards']]);scrollTo(0,0)}
function countLab(cs){
  view.innerHTML=`<div class="wide pg-hero hb-hero"><div class="pg-hero-tx"><div class="eyebrow">Virtual lab · Blood film</div><h1>Cell counting lab</h1>
    <p>Count a simulated blood film the way you count a real one: name every white cell, estimate the platelets from their ratio to red cells, correct for nucleated red cells when needed, then name the pattern. New fields every time.</p></div>
    <div class="pg-stats"><div><b>8</b><span>cases</span></div><div><b>8</b><span>cell types to name</span></div><div><b>100</b><span>cells in a full count</span></div><div><b>100</b><span>points per report</span></div></div>
    <div class="meta pg-meta"><span>Method and reference ranges from Dacie and Lewis 12th ed. (ch. 2, 3, 5), with pages on screen</span><span>Composite simulated fields from real cell photographs (CC BY 4.0)</span><span>Case values are illustrative</span><span>Works offline</span><span>Awaiting review by Ass. Prof. Abeer Mohammed</span></div></div>
    <section class="wide hb-host" id="knHost" style="margin-bottom:2rem"></section>`+footer();
  loadJS('countlab.js').then(()=>window.CountLab.mount($('#knHost'),{caseId:cs})).catch(()=>{$('#knHost').innerHTML='<p class="note col">The lab could not load. Open this page once while online so it is saved for offline use.</p>'});
  document.title='Cell counting lab · Interactive Haematology Diagnosis';buildToc('countlab');scrollTo(0,0)}
function coagLab(cs){
  const ST=[['1','Tube','Citrate 9:1, fill line'],['2','Screen','PT, APTT, TT, fibrinogen, platelets'],['3','Mixing','1:1 at 0 h and 2 h'],['4','Specific tests','Factors, VWF, inhibitors, drugs, platelets'],['5','Diagnose','100-point report']];
  view.innerHTML=`<div class="wide pg-hero hb-hero"><div class="pg-hero-tx"><div class="eyebrow">Virtual lab · Haemostasis</div><h1>Virtual haemostasis lab</h1>
    <p>Work up a bleeding or clotting question the way a coagulation laboratory does: the right tube, the first-line screen, the mixing study, then only the specific tests the pattern needs. 14 core cases and 6 advanced traps, from haemophilia and von Willebrand disease to DOACs, lupus anticoagulant and platelet function defects.</p></div>
    <div class="pg-stats"><div><b>20</b><span>cases</span></div><div><b>17</b><span>specific tests</span></div><div><b>20</b><span>diagnoses to choose from</span></div><div><b>100</b><span>points per report</span></div></div>
    <ol class="hb-flow cl-flow">${ST.map(([n,t,d])=>`<li><b>${n}</b><span>${t}<small>${d}</small></span></li>`).join('')}</ol>
    <div class="meta pg-meta"><span>Ranges and patterns from Dacie and Lewis 12th ed. (ch. 2, 18–20) and Laboratory Hematology Practice (2012), with pages on screen</span><span>Patient values are illustrative</span><span>All graphics simulated; no textbook figures</span><span>Works offline</span><span>Awaiting review by Ass. Prof. Abeer Mohammed</span></div></div>
    <section class="wide hb-host" id="clHost" style="margin-bottom:2rem"></section>`+footer();
  loadJS('coaglab.js').then(()=>window.CoagLab.mount($('#clHost'),{caseId:cs})).catch(()=>{$('#clHost').innerHTML='<p class="note col">The lab could not load. Open this page once while online so it is saved for offline use.</p>'});
  document.title='Virtual haemostasis lab · Interactive Haematology Diagnosis';buildToc('coaglab');scrollTo(0,0)}
function haemLab(cs){
  const ST=[['1','CBC','Read the blood count'],['2','Film','What the red cells show'],['3','Haemolysis?','Is it, and where'],['4','Specific tests','DAT, membrane, enzymes, PNH and more'],['5','Diagnose','100-point report']];
  view.innerHTML=`<div class="wide pg-hero hb-hero"><div class="pg-hero-tx"><div class="eyebrow">Virtual lab · Haemolysis</div><h1>Virtual haemolysis lab</h1>
    <p>Work up an anaemia the way a laboratory does when red cells may be breaking down: the blood count, the film, the haemolysis screen, then only the tests that find the cause. 14 core cases and 4 advanced traps.</p></div>
    <div class="pg-stats"><div><b>18</b><span>cases</span></div><div><b>17</b><span>specific tests</span></div><div><b>16</b><span>answers to choose from</span></div><div><b>100</b><span>points per report</span></div></div>
    <ol class="hb-flow cl-flow">${ST.map(([n,t,d])=>`<li><b>${n}</b><span>${t}<small>${d}</small></span></li>`).join('')}</ol>
    <div class="meta pg-meta"><span>Ranges and patterns from Dacie and Lewis 12th ed. (ch. 2, 11–14), with pages on screen</span><span>Patient values are illustrative</span><span>Blood films and graphics are drawn, not photographs</span><span>Works offline</span><span>Awaiting review by Ass. Prof. Abeer Mohammed</span></div></div>
    <section class="wide hb-host" id="hmHost" style="margin-bottom:2rem"></section>`+footer();
  loadJS('haemlab.js').then(()=>window.HaemLab.mount($('#hmHost'),{caseId:cs})).catch(()=>{$('#hmHost').innerHTML='<p class="note col">The lab could not load. Open this page once while online so it is saved for offline use.</p>'});
  document.title='Virtual haemolysis lab · Interactive Haematology Diagnosis';buildToc('haemlab');scrollTo(0,0)}
function hbLab(cs){
  const ST=[['1','Load the sample','Pipette, cathode or anode'],['2','Alkaline strip','Cellulose acetate, pH 8.4'],['3','Acid gel','Citrate agar, pH 6.0'],['4','HPLC','Cation-exchange chromatogram'],['5','Compare','Patient against controls'],['6','Diagnose','100-point report']];
  view.innerHTML=`<div class="wide pg-hero hb-hero"><div class="pg-hero-tx"><div class="eyebrow">Virtual lab · Haemoglobinopathies</div><h1>Haemoglobin electrophoresis and HPLC</h1>
    <p>Run an unknown sample the way a haemoglobin laboratory does: alkaline electrophoresis, acid electrophoresis and cation-exchange HPLC, then put the three together. 12 core cases and 4 advanced traps, with worked examples.</p></div>
    <div class="pg-stats"><div><b>16</b><span>unknown samples</span></div><div><b>3</b><span>narrated worked examples</span></div><div><b>100</b><span>points per report</span></div><div><b>EN · ع</b><span>voice</span></div></div>
    <ol class="hb-flow">${ST.map(([n,t,d])=>`<li><b>${n}</b><span>${t}<small>${d}</small></span></li>`).join('')}</ol>
    <div class="meta pg-meta"><span>Numbers from Dacie and Lewis 12th ed. (ch. 14), checked against Variant Haemoglobins (2010) and Williams (2022)</span><span>All graphics simulated; no textbook figures</span><span>Works offline</span><span>Values awaiting review by Ass. Prof. Abeer Mohammed are flagged</span></div></div>
    <section class="wide hb-host" id="hlHost" style="margin-bottom:2rem"></section>`+footer();
  loadJS('hblab.js').then(()=>window.HbLab.mount($('#hlHost'),{caseId:cs})).catch(()=>{$('#hlHost').innerHTML='<p class="note col">The lab could not load. Open this page once while online so it is saved for offline use.</p>'});
  document.title='Virtual Hb lab · Interactive Haematology Diagnosis';buildToc('hblab');scrollTo(0,0)}
const DOCS=[['ep1','The journey of a blood cell','From marrow to blood in about three minutes. A narrated film that follows one stem cell through the bone marrow niche, the choice between the myeloid and lymphoid families, and the growth factors that steer each branch, until mature cells enter the bloodstream.','Opening scenes: AI video made with Google Veo','',1],
  ['ep2','120 days in the life of a red cell','One red cell, from start to finish in about three minutes: its flexible shape, the haemoglobin it carries from the lungs to the tissues, the test it faces in the spleen, its end inside a macrophage, and how its iron returns to the marrow.','Scenes from the app\'s own 3D models','',1],
  ['ep3','Sickle cell disease, step by step','About eight minutes on sickle cell disease: the β6 mutation and sickling in the app\'s 3D models, the spleen, the clinical picture, the blood film, the sickling and solubility tests, electrophoresis and HPLC in the virtual Hb lab, severity and treatment. Episode 1 of the YouTube series.','Egyptian Arabic narration (no on-screen subtitles)','الأنيميا المنجلية خطوة بخطوة · بالعامية المصرية'],
  ['ep4','Iron absorption and hepcidin','A 90-second film inside the duodenal enterocyte: DCYTB and DMT1 at the brush border, storage in ferritin, export by ferroportin and hephaestin, transferrin in plasma, and how hepcidin from the liver shuts the gate. Choose English or Egyptian Arabic narration above the video.','Preview: the Arabic voice is still under review','',1]];
function documentary(epId){
  const k=Math.max(0,DOCS.findIndex(d=>d[0]===epId)),D=DOCS[k];
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Documentary · Episode ${k+1}</div><h1>${D[1]}</h1>${D[4]?`<p class="dc-ar" lang="ar" dir="rtl">${D[4]}</p>`:''}
    <nav class="dc-eps" aria-label="Episodes">${DOCS.map((d,i)=>`<a href="#documentary${i?'/'+d[0]:''}"${i===k?' aria-current="page"':''}><b>Episode ${i+1}</b>${d[1]}</a>`).join('')}</nav>
    <p>${D[2]}</p>
    <div class="meta"><span>${D[5]?'English or Egyptian Arabic · switch above the video':D[4]?'Screen recording of the app':'English narration with captions'}</span><span>${D[3]}</span><span>Works offline</span><span>Tell us what you think on the <a href="#feedback">feedback page</a></span></div></article>
    <section class="col dc-wrap" id="dcHost"></section>`+footer();
  const load3d=()=>loadJS('vendor/three.min.js').then(()=>loadJS('lab3d.js'));
  loadJS('doc.js').then(()=>window.DocPlayer.mount($('#dcHost'),D[0],load3d)).catch(()=>{$('#dcHost').innerHTML='<p class="note">The player could not load. Open this page once while online so it is saved for offline use.</p>'});
  document.title=D[1]+' · Documentary · Interactive Haematology Diagnosis';buildToc('documentary');scrollTo(0,0)}
async function videos(){
  view.innerHTML='<p class="col note" style="padding-top:2rem">Loading…</p>';
  try{if(!VIDS){const r=await fetch('videos.json');if(!r.ok)throw 0;VIDS=await r.json()}}
  catch(e){view.innerHTML=`<div class="col"><h1>Videos not available</h1><p>Open this page once while online so it is saved for offline use.</p><p><a href="#home">Back to contents</a></p></div>`;return}
  const by={};VIDS.forEach(c=>by[c.c]=c.items);let total=0,html='';
  BOOK.forEach(({p,items})=>{const chs=items.filter(i=>by[i.n]);if(!chs.length)return;
    html+=`<section class="vd-part"><h2 class="pr-h">${p}</h2>`+chs.map(({n,c})=>{const L=by[n];total+=L.length;
      return `<div class="vd-ch"><h3><a href="#ch${n}/vid-${L[0].k}"><span class="n">${LABEL[n]}</span> ${c}</a> <small>${L.length} video${L.length===1?'':'s'}</small></h3><ol class="vm-list">${L.map(x=>{const yt=x.v?`https://www.youtube.com/watch?v=${x.v}${x.list?'&list='+x.list:''}`:`https://www.youtube.com/playlist?list=${x.list}`;
        return `<li data-q="${esc((x.t+' '+c).toLowerCase())}"><a class="vm-it" href="#ch${n}/vid-${x.k}">${x.v?`<img src="https://i.ytimg.com/vi/${x.v}/mqdefault.jpg" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`:'<span class="vm-pl" aria-hidden="true">☰</span>'}<span class="vm-t">${esc(x.t)}${x.short?' <small>short</small>':''}${x.v&&!x.list?'':' <small>playlist</small>'}</span></a><a class="vm-yt" href="${yt}" target="_blank" rel="noopener" aria-label="Open ${esc(x.t)} on YouTube">YouTube ↗</a></li>`}).join('')}</ol></div>`}).join('')+'</section>'});
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Videos</div><h1>Every lecture video in one place</h1>
    <p>${total} lectures and playlists by Ass. Prof. Abeer Mohammed, listed by chapter. Tap a title to open it in its chapter, or YouTube to watch it there.</p>
    <div class="meta"><span>Videos stream from YouTube and need an internet connection</span></div></article>
    <section class="col vd-idx"><input type="search" id="vdQ" placeholder="Search videos, e.g. thalassemia, platelet, flow" aria-label="Search videos">${html}<p class="note" id="vdNone" hidden>No video matches.</p></section>`+footer();
  $('#vdQ').oninput=e=>{const v=e.target.value.trim().toLowerCase();let n=0;view.querySelectorAll('.vd-ch').forEach(ch=>{let k=0;ch.querySelectorAll('li').forEach(li=>{const ok=!v||li.dataset.q.includes(v);li.hidden=!ok;if(ok)k++});ch.hidden=!k;n+=k});
    view.querySelectorAll('.vd-part').forEach(p=>p.hidden=!p.querySelector('.vd-ch:not([hidden])'));$('#vdNone').hidden=n>0};
  document.title='Videos · Interactive Haematology Diagnosis';buildToc('videos');scrollTo(0,0)}

W.lab3d=function(w){const sc=w.dataset.scene,m=L3META[sc]||['3D model',''];
  w.innerHTML='<div class="l3-poster" style="background-image:url(img/3d-'+sc+'.jpg)"><div class="l3-pin"><span class="l3-badge">3D</span><h3>'+esc(m[0])+'</h3><p>'+esc(m[1])+'</p><button type="button" class="l3-go">▶ Open the 3D model</button><small>Works offline. Drag to rotate, pinch to zoom.</small></div></div>';
  const b=w.querySelector('.l3-go');
  b.onclick=()=>{b.disabled=true;b.textContent='Loading…';loadJS('vendor/three.min.js').then(()=>loadJS('lab3d.js')).then(()=>window.Lab3D.mount(w,sc)).catch(()=>{b.disabled=false;b.textContent='Could not load. Try again'})}};

/* ---------- My progress (device only), search page, feedback ---------- */
const PG={
  rd(k){try{return JSON.parse(store.get(k)||'{}')||{}}catch(e){return {}}},
  done(){return PG.rd('pg-done')},seenM(){return PG.rd('pg-seen')},
  seen(n){const m=PG.seenM();if(!m[n]){m[n]=Date.now();store.set('pg-seen',JSON.stringify(m))}},
  toggle(n){const m=PG.done();if(m[n])delete m[n];else m[n]=Date.now();store.set('pg-done',JSON.stringify(m))},
  total(){return ORDER.length},
  nDone(){const d=PG.done();return ORDER.filter(n=>d[n]).length},
  line(){const k=PG.nDone(),t=PG.total();return k?`${k} of ${t} chapters completed`:'Track your progress'}
};
function progressPage(){
  const d=PG.done(),sn=PG.seenM(),tot=PG.total(),k=PG.nDone();
  const q=n=>PG.rd('qres-quiz-ch'+n),hist=exHist();
  const qa=ORDER.map(n=>q(n)).filter(x=>x&&x.d);const qr=qa.reduce((a,x)=>a+x.r,0),qd=qa.reduce((a,x)=>a+x.d,0);
  const best=hist.length?Math.max(...hist.map(h=>Math.round(h.r/h.n*100))):null;
  const bar=(a,b)=>`<div class="pg-bar" role="img" aria-label="${a} of ${b}"><i style="width:${b?Math.round(a/b*100):0}%"></i></div>`;
  const parts=BOOK.map(({p,items})=>{const ch=items.filter(i=>READY.includes(i.n));if(!ch.length)return '';const dn=ch.filter(i=>d[i.n]).length;
    return `<details class="pg-part"${dn&&dn<ch.length?' open':''}><summary><b>${p}</b><span>${dn}/${ch.length}</span>${bar(dn,ch.length)}</summary><ol>${ch.map(({n,c})=>{const r=q(n);
      return `<li><a href="#ch${n}"><span class="pg-st ${d[n]?'on':sn[n]?'seen':''}" aria-hidden="true">${d[n]?'✓':sn[n]?'●':'○'}</span><span class="n">${LABEL[n]}</span>${c}</a><small>${r&&r.d?`Quiz ${r.r}/${r.d}`:''}</small></li>`}).join('')}</ol></details>`}).join('');
  const pr=[];try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(/^qres-practice-quiz-/.test(key)){const v=JSON.parse(localStorage.getItem(key));if(v&&v.d)pr.push([key.replace('qres-practice-quiz-',''),v])}}}catch(e){}
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">My progress</div><h1>Your learning dashboard</h1>
    <p>Saved only on this device, in this browser. There is no account and nothing is sent anywhere. Clearing the browser data removes it, so use <b>Back up</b> if you want to keep or move it.</p></article>
    <section class="wide pg-dash">
    <div class="pg-tiles"><div><b>${k}<small>/${tot}</small></b><span>chapters completed</span>${bar(k,tot)}</div>
      <div><b>${qd?Math.round(qr/qd*100)+'%':'–'}</b><span>${qd?`quiz answers correct (${qr}/${qd})`:'chapter quiz answers correct'}</span></div>
      <div><b>${hist.length}</b><span>mock exams taken${best!==null?`, best ${best}%`:''}</span></div>
      <div><b>${Object.keys(sn).length}</b><span>chapters opened</span></div>${(()=>{const R=cqRd(),k=Object.keys(R).filter(x=>R[x].b);return k.length?`<div><b>${k.length}</b><span><a href="#cbc-quiz">CBC first</a> cases solved, ${k.reduce((a,x)=>a+R[x].b,0)} stars</span></div>`:''})()}</div>
    ${k===0&&!Object.keys(sn).length?'<p class="note">Nothing yet. Open a chapter and tap <b>Mark this chapter as completed</b> at its end. Chapter quiz scores are saved automatically.</p>':''}
    <h2 class="pr-h">Chapters</h2><p class="note">✓ completed · ● opened · ○ not started</p><div class="pg-parts">${parts}</div>
    ${pr.length?`<h2 class="pr-h">Practice deck quizzes</h2><div class="tbl"><table><tbody>${pr.map(([id,v])=>`<tr><td>Deck ${esc(id)}</td><td><b>${v.r} / ${v.d}</b></td></tr>`).join('')}</tbody></table></div>`:''}
    <h2 class="pr-h">Mock exams</h2>${hist.length?`<div class="tbl"><table><thead><tr><th>Date</th><th>Questions from</th><th>Score</th></tr></thead><tbody>${hist.slice().reverse().map(h=>`<tr><td>${h.d}</td><td>${esc(h.p)}</td><td><b>${h.r} / ${h.n}</b> (${Math.round(h.r/h.n*100)}%)</td></tr>`).join('')}</tbody></table></div>`:'<p class="note">No exam taken yet. <a href="#exam">Start a mock exam</a>.</p>'}
    <h2 class="pr-h">Your data</h2><div class="fc-nav" style="justify-content:flex-start"><button class="btn" id="pgExp">Back up (download file)</button><button class="btn" id="pgImp">Restore from file</button><button class="btn" id="pgClr">Reset my progress</button><input type="file" id="pgFile" accept="application/json,.json" hidden></div><p class="note" id="pgMsg" role="status"></p>
    </section>`+footer();
  document.title='My progress · Interactive Haematology Diagnosis';buildToc('progress');scrollTo(0,0);
  const RX=/^(pg-|qres-|quiz-|exam-hist|practice-|lastpos)/;
  const keys=()=>{const a=[];try{for(let i=0;i<localStorage.length;i++){const x=localStorage.key(i);if(RX.test(x))a.push(x)}}catch(e){}return a};
  $('#pgExp').onclick=()=>{const o={app:'haem-progress',v:1};keys().forEach(x=>o[x]=store.get(x));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='haematology-progress.json';
    if(window.HaemApp){HaemApp.saveFile(a.download,JSON.stringify(o));return}a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
  $('#pgImp').onclick=()=>$('#pgFile').click();
  $('#pgFile').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{const o=JSON.parse(t);if(o.app!=='haem-progress')throw 0;Object.keys(o).forEach(x=>{if(RX.test(x)&&typeof o[x]==='string')store.set(x,o[x])});progressPage();$('#pgMsg').textContent='Progress restored.'}).catch(()=>{$('#pgMsg').textContent='That file is not a progress backup from this app.'})};
  $('#pgClr').onclick=function(){if(!this.dataset.s){this.dataset.s=1;this.textContent='Tap again to erase all progress on this device';return}keys().forEach(x=>{try{localStorage.removeItem(x)}catch(e){}});progressPage()}}
function searchPage(q0){
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Search</div><h1>Search the whole book</h1>
    <p>Chapters and their sections, the original books, videos, atlas images, flashcards, questions and cases. Works offline once the book is installed.</p>
    <input type="search" id="pgQ" class="pg-q" placeholder="e.g. Philadelphia, hepcidin, DIC score, spherocyte" autocomplete="off" aria-label="Search the whole book"></article>
    <section class="wide sx-page"><div id="pgHits" class="sx-hits"></div></section>`+footer();
  document.title='Search · Interactive Haematology Diagnosis';buildToc('search');scrollTo(0,0);
  const i=$('#pgQ');i.value=q0||'';sxLoad();i.oninput=()=>{gsearch(i.value,true);try{history.replaceState(null,'','#search/'+encodeURIComponent(i.value.trim()))}catch(e){}};
  if(q0)gsearch(q0,true);else i.focus()}
const FEEDBACK={email:'nakeepislam@gmail.com',form:'https://docs.google.com/forms/d/17dLuD7WfEJxFGIet4eBIW28WxzO6_0BVksU763mc4Kc/viewform'}; /* authors: fill in an address for the Email button, or a Google Form link */
const V0='v98';
function feedbackPage(ch){
  const kinds=[['opinion','Opinion'],['error','Error or typo'],['idea','Suggestion']];let kind=ch?'error':'opinion',rate=0;
  view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Feedback</div><h1>Tell the authors what you think</h1>
    <p>Anonymous and short. The app does not store or send your message. You share it yourself with a button, so no name or account is involved.</p></article>
    <section class="col fb"><div class="eyebrow">What is it about?</div><div class="chips" id="fbKind">${kinds.map(([k,t])=>`<button class="chip" data-k="${k}" aria-pressed="${k===kind}">${t}</button>`).join('')}</div>
    <label>Where<select id="fbWhere"><option value="0">The whole app</option>${ORDER.map(n=>`<option value="${n}"${n===ch?' selected':''}>${LABEL[n]} · ${esc(TITLES[n])}</option>`).join('')}</select></label>
    <div class="eyebrow" id="fbRL">How useful is the app for you? (optional)</div><div class="fb-stars" role="group" aria-labelledby="fbRL">${[1,2,3,4,5].map(i=>`<button type="button" data-r="${i}" aria-label="${i} of 5" aria-pressed="false">★</button>`).join('')}</div>
    <label>Your message<textarea id="fbMsg" rows="6" maxlength="1500" placeholder="What is wrong, unclear, or missing? What did you like?"></textarea></label>
    <label class="chk"><input type="checkbox" id="fbDev" checked> Add the device type, date and app version (no personal data)</label>
    <div class="fc-nav" style="justify-content:flex-start"><button class="btn primary" id="fbCopy">Copy message</button><button class="btn" id="fbShare" hidden>Share…</button><a class="btn" id="fbMail" href="#feedback" style="text-decoration:none">Email it</a>${FEEDBACK.form?`<a class="btn" id="fbForm" href="${esc(FEEDBACK.form)}" target="_blank" rel="noopener" style="text-decoration:none">Open the feedback form</a>`:''}</div>
    <p class="note" id="fbNote" role="status">Copy the message and paste it into any chat or email to the authors. The Email button opens your mail app with the text filled in; you choose the recipient.</p></section>`+footer();
  document.title='Feedback · Interactive Haematology Diagnosis';buildToc('feedback');scrollTo(0,0);
  const txt=()=>{const w=+$('#fbWhere').value,m=$('#fbMsg').value.trim();return `[Interactive Haematology Diagnosis] ${kinds.find(k=>k[0]===kind)[1]}\nWhere: ${w?LABEL[w]+' · '+TITLES[w]:'The whole app'}${rate?`\nUsefulness: ${rate}/5`:''}\n\n${m}${$('#fbDev').checked?`\n\n(${innerWidth<700?'phone':'computer'}, ${new Date().toISOString().slice(0,10)}, app ${V0})`:''}`};
  const upd=()=>{$('#fbMail').href='mailto:'+encodeURIComponent(FEEDBACK.email)+'?subject='+encodeURIComponent('Feedback: Interactive Haematology Diagnosis')+'&body='+encodeURIComponent(txt())};
  const need=()=>{if($('#fbMsg').value.trim().length<3){$('#fbNote').textContent='Please write a few words first.';$('#fbMsg').focus();return false}return true};
  $('#fbKind').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;kind=b.dataset.k;$('#fbKind').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b));upd()};
  view.querySelector('.fb-stars').onclick=e=>{const b=e.target.closest('button');if(!b)return;rate=rate===+b.dataset.r?0:+b.dataset.r;view.querySelectorAll('.fb-stars button').forEach(x=>{x.setAttribute('aria-pressed',+x.dataset.r<=rate);x.classList.toggle('on',+x.dataset.r<=rate)});upd()};
  ['fbMsg','fbWhere','fbDev'].forEach(i=>$('#'+i).addEventListener('input',upd));upd();
  $('#fbCopy').onclick=async()=>{if(!need())return;try{await navigator.clipboard.writeText(txt());$('#fbNote').textContent='Copied. Paste it in a message or email to the authors.'}catch(e){$('#fbMsg').value=txt();$('#fbMsg').select();$('#fbNote').textContent='Select all and copy the text above.'}};
  $('#fbMail').onclick=e=>{if(!need())e.preventDefault()};
  if(navigator.share){const b=$('#fbShare');b.hidden=false;b.onclick=()=>{if(need())navigator.share({text:txt()}).catch(()=>{})}}}
/* ---------- start ---------- */
/* Start here: a short guided tour of the app plus three study tracks (Student, Resident, MD candidate).
   Navigation only: every step links to existing chapters and pages; no new scientific content. */
const TOUR=[
 ['home','#home','Contents and chapters','The book is arranged in parts, from normal blood and marrow to laboratory haematology. Open the menu at any time to jump to a chapter, and the book remembers where you stopped.'],
 ['atlas','#atlas','Haematology atlas','Every blood film, marrow and laboratory image in one place, with filters, narrated explanations and an Identify quiz.'],
 ['dx','#diagnosis','Integrated diagnosis','Disease pages that bring the blood count, film, marrow and other tests together, linked back to the chapters.'],
 ['anim','#animations','Animations and 3D','Narrated 3D scenes and animated diagrams, each linked to its place in the book.'],
 ['flowedu','#flowedu/cytometer','FlowEdu and the virtual cytometer','A flow cytometry simulator: run, compensate and gate a sample yourself.'],
 ['practice','#practice','Practice and mock exam','Flashcards, questions and stepwise cases, then timed mock exams with a review of every mistake.'],
 ['progress','#progress','My progress','Completed chapters and scores are saved only on this device. No account is needed.']];
const TRK={
 student:{t:'Student',s:'Medical students',d:'Start from normal blood and marrow, then the common red cell, white cell and bleeding topics, with plenty of practice.',
  steps:[44,45,46,47,48,50,40,1,2,3,4,5,10,28,29,['#atlas','Atlas: browse the images and try the Identify quiz'],['#animations','Animations: watch the 3D scenes'],['#practice','Practice: flashcards and questions'],['#exam','Mock exam: test yourself']]},
 resident:{t:'Resident',s:'Haematology residents',d:'Work through the full laboratory pathway: marrow examination, each disease group, flow cytometry and the diagnostic pages.',
  steps:[49,6,7,8,9,11,['#who-classification','Part 3: WHO classification explained'],13,15,17,20,21,24,26,27,['#flowedu/cytometer','FlowEdu: run the virtual cytometer'],30,31,32,41,42,43,['#diagnosis','Integrated diagnosis: work through the disease pages'],['#practice','Practice: stepwise cases'],['#exam','Mock exam: test yourself']]},
 md:{t:"Master's / MD candidate",s:'Master\'s and MD candidates',d:'Cover every part of the book in depth, including the less common entities, the original notes and the lecture videos, then revise with mock exams.',
  steps:[['#who-classification','Part 3: WHO classification explained'],12,14,16,18,19,22,23,25,33,34,35,36,37,38,39,['#diagnosis','Integrated diagnosis: all disease pages'],['#book','Original notes: read Ass. Prof. Abeer Mohammed\'s books'],['#videos','Videos: the lecture playlists'],['#atlas','Atlas: the Identify quiz across all images'],['#exam','Mock exam: full-length practice']]}};
const trkStep=(x,i)=>typeof x==='number'?{id:'ch'+x,h:'#ch'+x,t:`${LABEL[x]} · ${TITLES[x]}`,ch:x}:{id:'p'+i+x[0],h:x[0],t:x[1]};
const trkDoneM=()=>PG.rd('trk-done');
function trkIsDone(st){return st.ch?!!PG.done()[st.ch]:!!trkDoneM()[st.id]}
function trkList(k){const T=TRK[k];return T?T.steps.map(trkStep).filter(s=>!s.ch||READY.includes(s.ch)):[]}
function trkNext(k){const L=trkList(k);return L.find(s=>!trkIsDone(s))||null}
const WVC=["أهلا بيك في كتاب Interactive Haematology Diagnosis، من إعداد الأستاذ الدكتور عبير محمد والأستاذ الدكتور إسلام فتحي النقيب. الصفحة دي اسمها Start here، وفيها جولة قصيرة تعرّفك على الكتاب، وبعدها تختار مسار مذاكرة يناسبك.", "الجولة سبع خطوات. كل خطوة في كارت، وتحته زرار Back وزرار Next، والنقط اللي في النص بتوديك لأي خطوة على طول. وكل كارت فيه زرار Open يفتح لك الجزء ده من الكتاب.", "الخطوة الأولى: الفهرس والفصول. الكتاب متقسم أجزاء، من الدم والنخاع الطبيعي لحد الـ laboratory haematology. تقدر تفتح القايمة في أي وقت وتروح لأي فصل، والكتاب بيفتكر إنت وقفت فين.", "الخطوة التانية: الأطلس. كل صور الـ blood film والـ bone marrow وصور المعمل في مكان واحد، معاها فلاتر، وشرح بالصوت لكل صورة، واختبار Identify تتعرف فيه على الصورة بنفسك.", "الخطوة التالتة: Integrated diagnosis. صفحات للأمراض بتجمع الـ blood count والـ film والنخاع وباقي التحاليل مع بعض، ومربوطة بالفصول بتاعتها في الكتاب.", "الخطوة الرابعة: Animations and 3D. مشاهد ثلاثية الأبعاد ورسومات متحركة، بشرح بالصوت، وكل واحدة مربوطة بمكانها في الكتاب.", "الخطوة الخامسة: FlowEdu والـ virtual cytometer. محاكي للـ flow cytometry، تشغّل فيه العينة، وتعمل compensation وgating بإيدك.", "الخطوة السادسة: Practice والـ mock exam. فيها flashcards وأسئلة وحالات خطوة بخطوة، وبعدها امتحانات بوقت، ومراجعة لكل غلطة.", "الخطوة السابعة: My progress. الفصول اللي خلصتها ودرجاتك بتتحفظ على جهازك إنت بس، ومش محتاج تعمل أكونت. ولما توصل لآخر خطوة، زرار Next بيتغير لـ Choose a track وبينزلك على المسارات.", "تحت الجولة فيه تلات مسارات للمذاكرة. المسار بيقترح عليك ترتيب للفصول والصفحات الموجودة بس، ومش بيقفل عليك حاجة، وتقدر تسيبه في أي وقت. كل كارت مكتوب عليه عدد الخطوات، وتحته شريط بيوريك خلصت قد إيه.", "مسار الـ Student لطلبة الطب: تسعتاشر خطوة. بيبدأ من الدم والنخاع الطبيعي، وبعدين أشهر مواضيع الكرات الحمرا والكرات البيضا والنزيف، ومعاه تمرين كتير.", "مسار الـ Resident لنواب أمراض الدم: خمسة وعشرين خطوة. بيمشي معاك في الطريق المعملي كله: فحص النخاع، وكل مجموعة أمراض، والـ flow cytometry، وصفحات التشخيص.", "ومسار الماجستير والدكتوراه: واحد وعشرين خطوة. بيغطي كل أجزاء الكتاب بعمق، حتى الحاجات الأقل شيوعا، والكتب الأصلية بتاعة الأستاذ الدكتور عبير، وفيديوهات المحاضرات، وفي الآخر مراجعة بالـ mock exams. اختار المسار اللي يناسبك، وابدأ."];
/* Welcome screen voice: one clip per part (EN | Egyptian AR). While it speaks the whole screen is dimmed and only the
   part being explained stays lit (a moving spotlight), and the Egypt-flag pointer glides over that part, element by element,
   in time with the voice. ONE play/stop control that stays in its own place (sticky under the top bar while playing). */
const WVPTR='<svg viewBox="0 0 64 64" aria-hidden="true"><defs><clipPath id="wvhd"><path d="M2 2 L22 52 L31 31 L52 22 Z"/></clipPath></defs><g clip-path="url(#wvhd)"><rect width="64" height="18.67" fill="#CE1126"/><rect y="18.67" width="64" height="16.67" fill="#fff"/><rect y="35.33" width="64" height="30" fill="#000"/><g transform="translate(25.5 27) scale(.68)" fill="#C09300"><path d="M-3 -1.5H3V3Q3 6 0 7Q-3 6-3 3Z"/><circle cy="-4.6" r="1.7"/></g></g><path d="M2 2 L22 52 L31 31 L52 22 Z" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M2 2 L22 52 L31 31 L52 22 Z" fill="none" stroke="#222" stroke-width="1" stroke-linejoin="round"/></svg>';
/* ONE control with two language halves (English | عربي); the last choice is remembered and highlighted.
   While playing, the half you pressed turns into Stop in the same place; the other half switches language. */
const wvLang=()=>{const l=lsGet('wv-lang','')||lsGet('exlang','en');return l==='ar'?'ar':'en'};
const WVLBL=(play,k,n)=>{const l=play?play:wvLang();
  const h=(L,txt)=>play===L?`<button type="button" class="wv-l wv-x on" data-l="${L}" lang="${L}"${L==='ar'?' dir="rtl"':''}><span aria-hidden="true">■</span> ${L==='ar'?'إيقاف':'Stop'} <small><bdi dir="ltr">${k} / ${n}</bdi></small></button>`
    :`<button type="button" class="wv-l${!play&&l===L?' on':''}" data-l="${L}" lang="${L}"${L==='ar'?' dir="rtl"':''}><span aria-hidden="true">▶</span> ${txt}</button>`;
  return h('en','Explain with voice · English')+h('ar','شرح بالصوت · عربي')};
let WV=null;
function wvStop(){if(!WV)return;const w=WV;WV=null;try{w.au.pause()}catch(e){}cancelAnimationFrame(w.raf);w.spot.remove();w.ptr.remove();
  document.querySelectorAll('.wv-slot.wv-on').forEach(e=>e.classList.remove('wv-on'));
  const b=document.getElementById('stVoice');if(b){b.innerHTML=WVLBL();b.classList.remove('wv-on')}}
addEventListener('hashchange',wvStop);
/* the sub-parts the pointer visits for each clip, in the order the voice mentions them */
function wvParts(k,el){const q=s=>[...el.querySelectorAll(s)].filter(x=>x.offsetWidth);
  if(k===0)return q('.eyebrow,h1,p');
  if(k===1)return [$('#stCard b'),$('#stPrev'),$('#stNext'),$('#stDots'),$('#stCard .btn')].filter(Boolean);
  if(k<=8)return q('b,p,.btn');
  if(k===9)return q('.st-trk b,.st-trk small,.st-trk .pg-bar');
  return q('b,span:not(.eyebrow),small,.pg-bar')}
function wvStart(goTour,lang,from){wvStop();lang=lang==='ar'?'ar':'en';lsSet('wv-lang',lang);const au=new Audio();
  const spot=document.createElement('div');spot.className='wv-spot';spot.innerHTML='<svg width="100%" height="100%" aria-hidden="true"><path fill-rule="evenodd" class="wv-dim"/><rect class="wv-rim" fill="none"/></svg>';const ptr=document.createElement('div');ptr.className='wv-ptr';ptr.innerHTML=WVPTR;
  document.body.append(spot,ptr);const w=WV={au,k:0,lang,spot,ptr,el:null,parts:[],raf:0,S:null,P:null};
  const b=$('#stVoice');b.classList.add('wv-on');b.parentNode.classList.add('wv-on');
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const tgt=k=>{if(k===0)return $('#top');if(k===1)return $('.st-tour');if(k<=8){goTour(k-2);return $('#stCard')}
    if(k===9)return $('.st-tracks');return view.querySelectorAll('.st-trk')[k-10]};
  /* each frame: spotlight eases to the lit part; pointer eases to its current sub-part and "reads" across it */
  const L=(a,c,f)=>a+(c-a)*f;
  const tick=()=>{if(WV!==w)return;w.raf=requestAnimationFrame(tick);if(!w.el)return;
    const r=w.el.getBoundingClientRect(),pd=10,T={x:r.left-pd,y:r.top-pd,w:r.width+2*pd,h:r.height+2*pd};
    w.S=w.S&&!still?{x:L(w.S.x,T.x,.14),y:L(w.S.y,T.y,.14),w:L(w.S.w,T.w,.14),h:L(w.S.h,T.h,.14)}:T;
    {const {x,y,w:ww,h}=w.S,R=Math.min(14,ww/2,h/2),W=innerWidth,H=innerHeight;
     spot.firstChild.firstChild.setAttribute('d',`M0 0H${W}V${H}H0Z M${x+R} ${y}H${x+ww-R}A${R} ${R} 0 0 1 ${x+ww} ${y+R}V${y+h-R}A${R} ${R} 0 0 1 ${x+ww-R} ${y+h}H${x+R}A${R} ${R} 0 0 1 ${x} ${y+h-R}V${y+R}A${R} ${R} 0 0 1 ${x+R} ${y}Z`);
     const rm=spot.firstChild.lastChild;rm.setAttribute('x',x);rm.setAttribute('y',y);rm.setAttribute('width',Math.max(0,ww));rm.setAttribute('height',Math.max(0,h));rm.setAttribute('rx',R)}
    const n=w.parts.length||1,d=au.duration>0&&isFinite(au.duration)?au.duration:8,f=Math.min(.999,Math.max(0,au.currentTime/d)),
      i=Math.min(n-1,Math.floor(f*n)),u=f*n-i,p=w.parts[i]||w.el,q=p.getBoundingClientRect(),rtl=getComputedStyle(p).direction==='rtl';
    /* glide along the part like a reading finger: 15% -> 75% of its width (right to left for Arabic text), gentle wave */
    const sp=Math.min(q.width,360),fr=.15+.6*(u<.15?0:Math.min(1,(u-.15)/.8)),
      x=rtl?q.right-sp*fr:q.left+Math.min(q.width,sp)*fr,y=q.top+Math.min(q.height*.55,22)+Math.sin(performance.now()/380)*2.5;
    w.P=w.P&&!still?{x:L(w.P.x,x,.09),y:L(w.P.y,y,.09)}:{x,y};
    ptr.style.transform=`translate(${w.P.x}px,${w.P.y}px)`};
  const play=k=>{if(WV!==w)return;if(k>=WVC.length){wvStop();return}w.k=k;
    const el=tgt(k);w.el=el;w.parts=el?wvParts(k,el):[];if(el)el.scrollIntoView({block:'center',behavior:'smooth'});
    b.innerHTML=WVLBL(lang,k+1,WVC.length);
    au.src=`audio/welcome/welcome_s${k+1}_${lang}.mp3`;au.onended=()=>setTimeout(()=>play(k+1),350);
    au.play().catch(()=>{if(WV===w)setTimeout(()=>play(k+1),6000)})};
  tick();play(from||0)}
function startPage(){let i=+lsGet('tour-i','0')||0;const my=lsGet('track','');
  view.innerHTML=`<article class="col chead st-head" id="top"><div class="eyebrow">Start here</div><h1>Welcome to the book</h1>
    <p>A short tour of what is inside, then pick a study track. A track only suggests an order through the existing chapters and pages; you can leave it at any time.</p>
    </article><div class="col wv-slot st-vslot"><span class="wv-btn" id="stVoice" role="group" aria-label="Explain this page with voice">${WVLBL()}</span></div>
    <section class="wide st-tour" aria-label="Guided tour"><div class="st-card" id="stCard"></div>
    <div class="st-nav"><button class="btn" id="stPrev">← Back</button><span class="st-dots" id="stDots"></span><button class="btn primary" id="stNext">Next →</button></div></section>
    <section class="wide"><h2 id="tracks">Choose your study track</h2><div class="st-tracks">${Object.keys(TRK).map(k=>{const L=trkList(k),dn=L.filter(trkIsDone).length;
      return `<a class="st-trk${my===k?' on':''}" href="#track/${k}"><span class="eyebrow">${TRK[k].s}${my===k?' · your track':''}</span><b>${TRK[k].t}</b><span>${TRK[k].d}</span><small>${L.length} steps${dn?` · ${dn} done`:''}</small><div class="pg-bar"><i style="width:${Math.round(dn/L.length*100)}%"></i></div></a>`}).join('')}</div></section>`+footer();
  const draw=()=>{const [ic,h,t,d]=TOUR[i];$('#stCard').innerHTML=`<span class="st-ic">${nvi(ic)}</span><div><small class="eyebrow">Step ${i+1} of ${TOUR.length}</small><b>${t}</b><p>${d}</p><a class="btn" href="${h}">Open →</a></div>`;
    $('#stDots').innerHTML=TOUR.map((_,k)=>`<button class="${k===i?'on':''}" data-k="${k}" aria-label="Step ${k+1}"></button>`).join('');
    $('#stPrev').disabled=i===0;$('#stNext').textContent=i===TOUR.length-1?'Choose a track ↓':'Next →';lsSet('tour-i',String(i))};
  $('#stPrev').onclick=()=>{if(i>0){i--;draw()}};
  $('#stNext').onclick=()=>{if(i<TOUR.length-1){i++;draw()}else{i=0;lsSet('tour-i','0');$('#tracks').scrollIntoView({behavior:'smooth'});draw()}};
  $('#stDots').onclick=e=>{const b=e.target.closest('button');if(b){i=+b.dataset.k;draw()}};draw();
  $('#stVoice').onclick=e=>{const c=e.target.closest('[data-l]');if(!c)return;
    if(WV){if(c.dataset.l===WV.lang){wvStop();return}wvStart(k=>{i=k;draw()},c.dataset.l,WV.k);return}  /* other half while playing = same part, other language */
    wvStart(k=>{i=k;draw()},c.dataset.l)};
  document.title='Start here · Interactive Haematology Diagnosis';buildToc('start');crumbs([['Contents','#home'],['Start here']]);scrollTo(0,0)}
function trackPage(k){const T=TRK[k];if(!T){startPage();return}
  const draw=()=>{const L=trkList(k),dn=L.filter(trkIsDone).length,nx=trkNext(k),my=lsGet('track','')===k;
    view.innerHTML=`<article class="col chead" id="top"><div class="eyebrow">Study track · ${T.s}</div><h1>${T.t} track</h1><p>${T.d}</p>
      <p class="note">Chapters tick themselves when you mark them complete at the end of the chapter. Other steps have a <b>Done</b> button. Saved only on this device.</p>
      <div class="st-sum"><div class="pg-bar" role="img" aria-label="${dn} of ${L.length}"><i style="width:${Math.round(dn/L.length*100)}%"></i></div><span>${dn} of ${L.length} steps done</span></div>
      <p class="st-act">${my?'<span class="note">This is your track.</span>':`<button class="btn primary" id="trkMine">Make this my track</button>`} ${nx?`<a class="btn${my?' primary':''}" href="${nx.h}">Next step: ${esc(nx.t)} →</a>`:'<b>Track complete. Well done.</b>'}</p></article>
      <section class="col"><ol class="st-steps">${L.map(s=>{const d=trkIsDone(s);return `<li class="${d?'dn':''}${nx&&s.id===nx.id?' nx':''}"><span class="pg-st ${d?'on':''}" aria-hidden="true">${d?'✓':'○'}</span><a href="${s.h}">${esc(s.t)}</a>${s.ch?'':`<button class="btn st-dn" data-id="${s.id}" aria-pressed="${d}">${d?'Undo':'Done'}</button>`}</li>`}).join('')}</ol>
      <p class="note"><a href="#start">← All tracks and the tour</a></p></section>`+footer();
    const b=$('#trkMine');if(b)b.onclick=()=>{lsSet('track',k);draw()};
    view.querySelectorAll('.st-dn').forEach(b=>b.onclick=()=>{const m=trkDoneM();if(m[b.dataset.id])delete m[b.dataset.id];else m[b.dataset.id]=Date.now();store.set('trk-done',JSON.stringify(m));draw()})};
  draw();document.title=`${T.t} track · Interactive Haematology Diagnosis`;buildToc('start');crumbs([['Contents','#home'],['Start here','#start'],[T.t+' track']]);scrollTo(0,0)}
function startCta(){const k=lsGet('track','');if(TRK[k]){const nx=trkNext(k),L=trkList(k),dn=L.filter(trkIsDone).length;
    return `<a class="at-cta st-cta" href="#track/${k}"><span class="eyebrow">My study track · ${TRK[k].t} · ${dn}/${L.length}</span><b>${nx?'Next: '+esc(nx.t):'Track complete'}</b><span>Open your track. You can change it at any time from Start here.</span></a>`}
  return `<a class="at-cta st-cta" href="#start"><span class="eyebrow">New here? · Start here</span><b>Take the tour and pick a study track</b><span>A two-minute tour of the book, then a suggested order for students, residents, or Master's and MD candidates.</span></a>`}
function trkBack(n){const k=lsGet('track','');return TRK[k]&&trkList(k).some(s=>s.ch===n)?`<a href="#track/${k}">Back to my ${TRK[k].t} track</a>`:''}
buildToc(0);route();
if('serviceWorker' in navigator){try{
  const had=!!navigator.serviceWorker.controller;let rl=0;const t0=Date.now();
  const toast=()=>{if(document.getElementById('upd'))return;const d=document.createElement('div');d.id='upd';d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:99999;background:#1f2937;color:#fff;padding:10px 16px;border-radius:24px;box-shadow:0 4px 16px #0006;font:600 14px system-ui;cursor:pointer';d.textContent='New version available \u2014 tap to update';d.onclick=()=>location.reload();document.body.appendChild(d)};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||rl)return;rl=1;
    /* at most one automatic reload, and only early in a visit; otherwise ask */
    let did=0;try{did=+sessionStorage.getItem('swReload')||0;sessionStorage.setItem('swReload',Date.now())}catch(e){}
    if(Date.now()-t0<15000&&Date.now()-did>60000)location.reload();else toast()});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    const chk=()=>reg.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});
    window.addEventListener('online',chk);setInterval(chk,30*60*1000);
    const pc=()=>{const w=navigator.serviceWorker.controller||reg.active;if(w)w.postMessage('precache')};
    if('requestIdleCallback' in window)requestIdleCallback(()=>setTimeout(pc,3000),{timeout:15000});else setTimeout(pc,8000);
    navigator.serviceWorker.addEventListener('controllerchange',()=>setTimeout(pc,3000));
  }).catch(()=>{})}catch(e){}}
})();

/* Intro: promo video plays full screen on first open of each visit, with Skip */
(function(){
  let seen=false;try{seen=sessionStorage.getItem('introSeen')==='1'||localStorage.getItem('introOff')==='1'}catch(e){}
  const h=location.hash.slice(1);
  if(seen||(h&&h!=='home'))return;
  try{sessionStorage.setItem('introSeen','1')}catch(e){}
  const ov=document.createElement('div');ov.className='intro';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Introduction video');
  ov.innerHTML='<video playsinline autoplay preload="auto" poster="media/promo.jpg"></video>'+
    '<button type="button" class="intro-snd" hidden>🔊 Sound on · <bdi lang="ar">تشغيل الصوت</bdi></button>'+
    '<div class="intro-bar"><label class="intro-off"><input type="checkbox"> Don\'t show again · <bdi lang="ar">لا تعرضه مرة أخرى</bdi></label>'+
    '<button type="button" class="intro-skip intro-lang" title="Voice language / لغة الصوت"></button><button type="button" class="intro-skip">Skip · <bdi lang="ar">تخطي</bdi> ⏭</button></div><i class="intro-prog"><b></b></i>';
  document.body.appendChild(ov);document.body.classList.add('intro-on');
  const v=ov.querySelector('video'),snd=ov.querySelector('.intro-snd'),sk=ov.querySelector('.intro-skip:not(.intro-lang)'),lb=ov.querySelector('.intro-lang'),pb=ov.querySelector('.intro-prog b');
  /* voice language: each language has its own cut with its own sound track (English default, Arabic one tap away) */
  let lang='en';try{lang=localStorage.getItem('introLang3')==='ar'?'ar':'en'}catch(e){}
  const SRC={en:'media/promo-en.mp4',ar:'media/promo-ar.mp4'};v.src=SRC[lang];
  const lbl=()=>{lb.innerHTML=lang==='en'?'English · <bdi lang="ar">الصوت: إنجليزي</bdi>':'العربية · <bdi lang="ar">الصوت: عربي</bdi>'};
  const setLang=l=>{if(l===lang)return;lang=l;try{localStorage.setItem('introLang3',l)}catch(e){}lbl();v.pause();v.src=SRC[l];v.currentTime=0;const q=v.play();if(q&&q.catch)q.catch(()=>{v.muted=true;snd.hidden=false})};
  lb.onclick=()=>setLang(lang==='en'?'ar':'en');lbl();
  let done=false;
  function close(){if(done)return;done=true;try{v.pause()}catch(e){}
    if(ov.querySelector('.intro-off input').checked){try{localStorage.setItem('introOff','1')}catch(e){}}
    ov.classList.add('out');document.body.classList.remove('intro-on');setTimeout(()=>ov.remove(),400)}
  sk.onclick=close;v.onended=close;v.onerror=close;
  document.addEventListener('keydown',function k(e){if(e.key==='Escape'&&!done){close();document.removeEventListener('keydown',k)}});
  v.ontimeupdate=()=>{if(v.duration)pb.style.width=(100*v.currentTime/v.duration)+'%'};
  snd.onclick=()=>{snd.hidden=true;v.muted=false;v.play().catch(()=>{})};
  v.onclick=()=>{if(v.muted){snd.onclick()}else if(v.paused){v.play().catch(()=>{})}else v.pause()};
  const p=v.play();
  if(p&&p.catch)p.catch(()=>{v.muted=true;snd.hidden=false;v.play().catch(()=>{snd.hidden=false})});
  setTimeout(()=>{if(!done&&v.readyState<2&&!navigator.onLine)close()},4000);
  sk.focus();
})();

/* UI refresh: More sheet, quick text size */
(function(){const ms=document.getElementById('moreSheet'),tb=document.getElementById('tabMore');if(!ms||!tb)return;
const set=on=>{ms.hidden=!on;tb.setAttribute('aria-expanded',String(on));tb.classList.toggle('on',on)};
tb.onclick=e=>{e.stopPropagation();set(ms.hidden)};
ms.addEventListener('click',e=>{if(e.target.closest('a')||e.target===ms)set(false)});
addEventListener('hashchange',()=>set(false));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!ms.hidden){set(false);tb.focus()}});
document.addEventListener('click',e=>{if(!ms.hidden&&!e.target.closest('#moreSheet,#tabMore'))set(false)});
const steps=[88,94,100,110,122,135];
function cur(){const f=parseFloat(document.documentElement.style.fontSize);return isNaN(f)?100:f}
function bump(d){let c=cur(),i=steps.reduce((b,s,k)=>Math.abs(s-c)<Math.abs(steps[b]-c)?k:b,0);i=Math.max(0,Math.min(steps.length-1,i+d));const v=steps[i]===100?'':steps[i]+'%';document.documentElement.style.fontSize=v;try{localStorage.setItem('tsize',v)}catch(e){}}
const dn=document.getElementById('szDn'),up=document.getElementById('szUp');if(dn)dn.onclick=()=>bump(-1);if(up)up.onclick=()=>bump(1);
})();

/* ---------- Extra images per item (up to 5): "My images" on this device + published folder img/items/<id>/1..5.jpg ---------- */
(function(){
const MAX=5,REPO='nakeepislam-Ghub/INTERACTIVE-HAEMATOLOGY-DIAGNOSIS';
const lb=document.getElementById('lb');if(!lb)return;
let db=null;
const idb=()=>db?Promise.resolve(db):new Promise((ok,no)=>{const r=indexedDB.open('haem-my-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('imgs',{keyPath:'k'});r.onsuccess=()=>ok(db=r.result);r.onerror=()=>no(r.error)});
const itemId=src=>(src||'').split('?')[0].split('/').pop().replace(/\.[a-z0-9]+$/i,'');
const getAll=async id=>{const d=await idb();return new Promise(ok=>{const q=d.transaction('imgs').objectStore('imgs').get(id);q.onsuccess=()=>ok(q.result?q.result.list:[]);q.onerror=()=>ok([])})};
const putAll=async(id,list)=>{const d=await idb();return new Promise(ok=>{const t=d.transaction('imgs','readwrite');t.objectStore('imgs').put({k:id,list});t.oncomplete=ok})};
const shrink=f=>new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const s=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.85))};im.onerror=no;im.src=u});
const owner=()=>{if(/[?&]owner=1/.test(location.search)||/owner=1/.test(location.hash))try{localStorage.setItem('haem-owner','1')}catch(e){}if(/owner=0/.test(location.search))try{localStorage.removeItem('haem-owner')}catch(e){}try{return localStorage.getItem('haem-owner')==='1'}catch(e){return false}};
const esc2=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let panel=null,cur='',ORI='';
const OV={};
const ovLoad=async()=>{const d=await idb();return new Promise(ok=>{const q=d.transaction('imgs').objectStore('imgs').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return ok();if(/^main:/.test(c.value.k))OV[c.value.k.slice(5)]=c.value.url;c.continue()};q.onerror=()=>ok()})};
const setMain=async(id,url)=>{const d=await idb();await new Promise(ok=>{const t=d.transaction('imgs','readwrite'),o=t.objectStore('imgs');if(url){o.put({k:'main:'+id,url});OV[id]=url}else{o.delete('main:'+id);delete OV[id]}t.oncomplete=ok});patchAll()};
function patch(im){if(im.id==='lbImg'||im.closest&&im.closest('.mi'))return;const o=im.getAttribute('data-orig'),s=o||im.getAttribute('src')||'';if(!/^(\.\/)?img\/[^/]+$/.test(s))return;const u=OV[itemId(s)];if(u){if(!o)im.setAttribute('data-orig',s);if(im.getAttribute('src')!==u)im.setAttribute('src',u)}else if(o){im.setAttribute('src',o);im.removeAttribute('data-orig')}}
function patchAll(root){(root||document).querySelectorAll('img').forEach(patch)}
ovLoad().then(()=>{patchAll();new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes'){if(m.target.tagName==='IMG')patch(m.target)}else m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.tagName==='IMG')patch(n);else patchAll(n)}})}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']})});
const big=u=>{const im=document.getElementById('lbImg');im.src=u;im.scrollIntoView({block:'nearest',behavior:'smooth'})};
const btns=(u,extra)=>`<span class="mi-b"><button type="button" class="btn" data-big="${esc2(u)}">Show large</button><button type="button" class="btn" data-use="${esc2(u)}">Use in app</button>${extra||''}</span>`;
async function draw(){
  if(!panel)return;const id=cur,list=await getAll(id);
  panel.innerHTML=`<div class="mi-h"><b>My images</b><span>Saved on this device only · ${list.length}/${MAX}</span></div>
  <div class="mi-orig"><b>Original</b>${btns(ORI)}${OV[id]?'<button type="button" class="btn" data-restore="1">Restore original in app</button>':''}</div>
  <div class="mi-pub" hidden></div>
  <div class="mi-list">${list.map((x,i)=>`<figure><img src="${x.data}" alt=""><figcaption>${esc2(x.cap)}${x.src?` <small>· ${esc2(x.src)}</small>`:''}${x.stain||x.mag?` <small>· ${esc2([x.stain,x.mag].filter(Boolean).join(', '))}</small>`:''}${btns(x.data,`<button type="button" class="btn" data-mv="${i}" data-d="-1" ${i?'':'disabled'}>◀</button><button type="button" class="btn" data-mv="${i}" data-d="1" ${i<list.length-1?'':'disabled'}>▶</button><button type="button" class="btn" data-del="${i}">Delete</button>`)}</figcaption></figure>`).join('')}</div>
  ${list.length<MAX?`<div class="mi-add"><label class="btn mi-pick">+ Add image<input type="file" accept="image/*" multiple hidden></label> <span class="note">or paste a screenshot (Ctrl+V)</span>
   <div class="mi-f"><input data-f="cap" placeholder="Caption"><input data-f="src" placeholder="Source"><input data-f="stain" placeholder="Stain, e.g. MGG"><input data-f="mag" placeholder="Magnification, e.g. ×100 oil"></div></div>`:'<p class="note">Maximum of 5 images reached. Delete one to add another.</p>'}
  ${owner()?`<p class="mi-own"><a class="btn" target="_blank" rel="noopener" href="https://github.com/${REPO}/upload/main/img/items/${id}">Owner: publish for everyone (upload as 1.jpg … 5.jpg)</a></p>`:''}`;
  const inp=panel.querySelector('input[type=file]');
  if(inp)inp.onchange=()=>addFiles([...inp.files]);
  panel.onclick=async e=>{const t=e.target.closest('button');if(!t||t.disabled)return;
    if(t.dataset.big){big(t.dataset.big);return}
    if(t.dataset.use){await setMain(cur,t.dataset.use);big(t.dataset.use);draw();return}
    if(t.dataset.restore){await setMain(cur,null);big(ORI);draw();return}
    const l=await getAll(cur);
    if(t.dataset.mv){const i=+t.dataset.mv,j=i+ +t.dataset.d;[l[i],l[j]]=[l[j],l[i]];await putAll(cur,l);draw();return}
    if(t.dataset.del){const x=l.splice(+t.dataset.del,1)[0];if(x&&OV[cur]===x.data)await setMain(cur,null);await putAll(cur,l);draw()}};
  pubProbe(id);
}
async function addFiles(files){
  const id=cur,fld=k=>(panel.querySelector(`[data-f=${k}]`)||{}).value||'';
  const meta={cap:fld('cap'),src:fld('src'),stain:fld('stain'),mag:fld('mag')};
  const l=await getAll(id);
  for(const f of files){if(l.length>=MAX)break;if(!/^image\//.test(f.type))continue;try{l.push({...meta,data:await shrink(f)})}catch(e){}}
  await putAll(id,l);draw()}
function pubProbe(id){
  const box=panel.querySelector('.mi-pub');if(!box)return;
  for(let n=1;n<=MAX;n++){const im=new Image();im.onload=()=>{if(id!==cur)return;box.hidden=false;if(!box.firstChild)box.innerHTML='<div class="mi-h"><b>More images</b></div>';const f=document.createElement('figure');im.alt='Extra image '+n;f.appendChild(im);f.insertAdjacentHTML('beforeend',btns(im.src.replace(location.origin+location.pathname.replace(/[^/]*$/,''),'')));box.appendChild(f)};im.src=`img/items/${id}/${n}.jpg`}
}
function open(){
  const src0=document.getElementById('lbImg').getAttribute('src')||'';if(/^data:/.test(src0))return;const id=itemId(src0);if(!id)return;cur=id;ORI=src0;if(OV[id])document.getElementById('lbImg').src=OV[id];
  const fig=lb.querySelector('figure');
  if(!panel){panel=document.createElement('section');panel.className='mi';fig.appendChild(panel);
    document.addEventListener('paste',e=>{if(lb.hidden)return;const fs=[...(e.clipboardData&&e.clipboardData.files||[])];if(fs.length)addFiles(fs)})}
  panel.innerHTML='';draw()}
new MutationObserver(()=>{if(!lb.hidden)open()}).observe(lb,{attributes:true,attributeFilter:['hidden']});
})();

/* video language switch inside a chapter (e.g. ch28 coagulation video): buttons [data-vsrc] in a .vlang group swap the next video's file, keep the position, and remember the choice (docLang) */
document.addEventListener('click',e=>{const b=e.target.closest('.vlang [data-vsrc]');if(!b)return;const g=b.closest('.vlang'),v=g.parentElement.querySelector('video');if(!v)return;
  g.querySelectorAll('[data-vsrc]').forEach(x=>x.setAttribute('aria-pressed',x===b));try{localStorage.setItem('docLang',b.dataset.vl)}catch(_){}
  if(v.getAttribute('src')===b.dataset.vsrc)return;const t=v.currentTime||0,go=!v.paused&&!v.ended;v.setAttribute('src',b.dataset.vsrc);
  if(t||go)v.addEventListener('loadedmetadata',()=>{try{v.currentTime=Math.min(t,(v.duration||t+1)-.1)}catch(_){}if(go)v.play().catch(()=>{})},{once:true});v.load()});
