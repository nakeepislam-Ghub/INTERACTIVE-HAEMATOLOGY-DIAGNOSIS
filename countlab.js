/* Virtual cell-counting lab: a simulated blood film built from real cells, a manual differential, a platelet estimate
   from the platelet : red cell ratio, the nucleated red cell correction and a pattern diagnosis.
   FIELDS: each field is a COMPOSITE SIMULATION. Real cell photographs (img/count/, Acevedo et al., CC BY 4.0, cut out,
   colour-matched, resized) are placed by this code on a drawn background, so the true count is known. Not a patient film.
   SCIENCE RULE: counting method, platelet estimate, NRBC correction, band handling and reference ranges are from
   Dacie and Lewis Practical Haematology 12e (2017), with page on screen. Every case value is an illustrative teaching
   value; none is a real patient result. The score weights and tolerances are choices of this app, not of the book.
   Awaiting review by Ass. Prof. Abeer Mohammed. Plain JS, no libraries. */
(function(){'use strict';
if(window.CountLab)return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const KEY='quiz-countlab';
const rd=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
const wr=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const f1=v=>(Math.round(v*10)/10).toFixed(1),f2=v=>v>=10?f1(v):(Math.round(v*100)/100).toFixed(2);

/* class shown to the student; sprites = which cut-out sets belong to it. Bands are counted with neutrophils (D&L p.26). */
const CL=[
 ['neut','Neutrophil','متعادلة'],['band','Band','عصوية'],['lym','Lymphocyte','ليمفاوية'],['mono','Monocyte','وحيدة'],
 ['eos','Eosinophil','حمضية'],['baso','Basophil','قاعدية'],['ig','Immature granulocyte','غير ناضجة'],['nrbc','Nucleated red cell','كرة حمراء منواة']];
const SHORT={neut:'Neutro',band:'Band',lym:'Lymph',mono:'Mono',eos:'Eosin',baso:'Baso',ig:'IG',nrbc:'NRBC'};
const NAME=Object.fromEntries(CL.map(c=>[c[0],c[1]]));
const OF={seg:'neut',band:'band',lym:'lym',mono:'mono',eos:'eos',baso:'baso',meta:'ig',myelo:'ig',pro:'ig',nrbc:'nrbc'};
const DIFF=[['neut','Neutrophils (with bands)','2.0–7.0','40–80%'],['lym','Lymphocytes','1.0–3.0','20–40%'],['mono','Monocytes','0.2–1.0','2–10%'],
 ['eos','Eosinophils','0.02–0.5','1–6%'],['baso','Basophils','0.02–0.1','<1–2%'],['ig','Myelocytes, metamyelocytes, promyelocytes','0',''],['nrbc','Nucleated red cells','0','']];
const grp=k=>k==='band'?'neut':k;

/* Cases. mix = cells per 100 by sprite set. Values are illustrative. */
const CASES=[
 {h:'Routine pre-employment check. No complaints.',wbc:6.4,rcc:4.8,hb:142,plt:265,mix:{seg:55,band:3,lym:31,mono:7,eos:3,baso:1},
  dx:'Normal differential',alt:['Reactive neutrophilia','Lymphocytosis','Eosinophilia'],
  why:'Every absolute count lies inside the adult reference range (Dacie and Lewis p.11). Bands are counted with the neutrophils and are normally under 6% of them (p.26).',ch:[[50,'Reference values'],[46,'Granulocytes']]},
 {h:'Fever and productive cough for three days.',wbc:18.5,rcc:4.6,hb:135,plt:340,mix:{seg:68,band:14,meta:3,myelo:1,lym:9,mono:5},
  dx:'Neutrophilia with a left shift (reactive)',alt:['Chronic myeloid leukaemia pattern','Leucoerythroblastic picture','Monocytosis'],
  why:'Raised neutrophils with many bands and a few metamyelocytes and myelocytes: a left shift, common in sepsis (Dacie and Lewis p.85). There is no basophilia and immature cells are few.',ch:[[35,'Neutrophil disorders']]},
 {h:'Itching and abdominal discomfort after travel.',wbc:12.0,rcc:4.7,hb:138,plt:300,mix:{seg:42,band:2,lym:24,mono:5,eos:26,baso:1},
  dx:'Eosinophilia',alt:['Basophilia','Normal differential','Neutrophilia'],
  why:'Eosinophils are far above 0.02–0.5 ×10⁹/L (Dacie and Lewis p.11). Allergy and parasitic infection are among the causes of eosinophilia (p.86).',ch:[[36,'Eosinophil disorders']]},
 {h:'Tiredness and a large spleen.',wbc:86,rcc:3.8,hb:105,plt:610,mix:{seg:38,band:8,meta:14,myelo:18,pro:3,lym:3,mono:2,eos:5,baso:9},
  dx:'Chronic myeloid leukaemia pattern',alt:['Neutrophilia with a left shift (reactive)','Leucoerythroblastic picture','Eosinophilia'],
  why:'Very high white cell count, the whole granulocyte series in the blood and basophilia. Basophils are especially prominent in chronic myeloid leukaemia (Dacie and Lewis p.87). The diagnosis needs genetic confirmation (BCR::ABL1). This simulation has no blasts, so it cannot teach blast counting.',ch:[[13,'Myeloproliferative neoplasms']]},
 {h:'Weight loss and anaemia in an older patient.',wbc:9.6,rcc:3.1,hb:88,plt:130,mix:{seg:48,band:6,meta:6,myelo:5,lym:16,mono:6,eos:1,nrbc:12},
  dx:'Leucoerythroblastic picture',alt:['Chronic myeloid leukaemia pattern','Neutrophilia with a left shift (reactive)','Normal differential'],
  why:'Nucleated red cells together with immature granulocytes: a leucoerythroblastic film, which calls for a cause in the marrow to be looked for (see Dacie and Lewis p.85 and the primary myelofibrosis film, Fig. 5-63). Real films may also show teardrop cells, which this simulation does not draw.',ch:[[13,'Myelofibrosis'],[11,'Marrow failure']]},
 {h:'Seen in the emergency room after a road accident.',wbc:12.5,rcc:4.9,hb:140,plt:250,mix:{seg:24,band:1,lym:68,mono:5,eos:2},
  dx:'Lymphocytosis with a reversed neutrophil : lymphocyte ratio',alt:['Neutrophilia','Monocytosis','Normal differential'],
  why:'Lymphocytes are far above 1.0–3.0 ×10⁹/L. A transient lymphocytosis with a reversed ratio occurs in adults with physical stress or trauma (Dacie and Lewis p.15), so the count should be followed.',ch:[[37,'Lymphocyte disorders']]},
 {h:'Fever and weight loss over two months.',wbc:11.0,rcc:4.2,hb:118,plt:390,mix:{seg:51,band:1,lym:21,mono:24,eos:3},
  dx:'Monocytosis',alt:['Lymphocytosis','Neutropenia','Eosinophilia'],
  why:'Monocytes are above 0.2–1.0 ×10⁹/L. Chronic infections and inflammation such as tuberculosis, and chronic myelomonocytic leukaemia, raise the monocyte count (Dacie and Lewis p.87).',ch:[[35,'Monocyte disorders'],[16,'MDS/MPN overlap']]},
 {h:'Mouth ulcers and fever.',wbc:1.6,rcc:4.4,hb:128,plt:220,mix:{seg:9,band:1,lym:74,mono:14,eos:2},
  dx:'Severe neutropenia',alt:['Lymphocytosis','Monocytosis','Normal differential'],
  why:'The percentage of lymphocytes is high, but their absolute number is not. The problem is the very low absolute neutrophil count, far below 2.0 ×10⁹/L (Dacie and Lewis p.11). This is why results are reported in absolute numbers (p.26).',ch:[[35,'Neutrophil disorders'],[11,'Marrow failure']]}
];

const PXUM=7.5;
/* The field is round, like the view down a microscope eyepiece: a circle of radius FR inside a W×W square, with a
   caption strip under it. Phones get a smaller circle with fewer cells, so they stay large enough to tap. */
let W=1100,H=1158,FR=540,PER=8;
function shape(narrow){[W,H,FR,PER]=narrow?[860,918,420,6]:[1100,1158,540,8]}
const off=(x,y)=>Math.hypot(x-W/2,y-W/2);
/* a random point inside the circle, at least m from its edge */
const spot=m=>{const d=(FR-m)*Math.sqrt(Math.random()),t=rnd(0,6.283);return{x:W/2+d*Math.cos(t),y:W/2+d*Math.sin(t)}};
/* white cells whole inside the field and clear of each other; start again if the random layout gets stuck */
function place(rs){
  for(let go=0;go<200;go++){const out=[];
    for(const r of rs){let p=null;for(let t=0;t<80&&!p;t++){const c=spot(r+34);if(out.every(o=>Math.hypot(c.x-o.x,c.y-o.y)>r+o.r+46))p=c}
      if(!p)break;out.push({x:p.x,y:p.y,r})}
    if(out.length===rs.length)return out}
  return rs.map((r,i)=>({x:W/2+(FR-r-34)*Math.cos(i*6.283/rs.length),y:W/2+(FR-r-34)*Math.sin(i*6.283/rs.length),r}));
}
let DATA=null;
function load(){
  if(DATA)return DATA;
  const img=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
  /* white-cell rects are [x,y,w,h,sheet]; the list of sheet files is in the JSON */
  return DATA=fetch('img/count/cells-v2.json').then(r=>r.json()).then(J=>
      Promise.all([J.files.rbc,...J.files.wbc].map(f=>img('img/count/'+f))).then(([rbc,...wbc])=>({J,rbc,wbc})))
    .catch(e=>{DATA=null;throw e});
}

/* spread the per-100 mix over n cells (largest remainder), so the field contents equal the case values */
function deck(mix,n){
  const e=Object.entries(mix).map(([k,v])=>({k,x:v*n/100}));
  let left=n-e.reduce((a,o)=>a+Math.floor(o.x),0);
  [...e].sort((a,b)=>(b.x%1)-(a.x%1)).forEach(o=>{o.n=Math.floor(o.x)+(left-->0?1:0)});
  return shuffle(e.flatMap(o=>Array(o.n).fill(o.k)));
}

/* make one field: white cells (or platelets) plus a monolayer of red cells */
function makeField(D,kinds,nPlt){
  const bags={};
  const chosen=kinds.map(k=>{if(!bags[k]||!bags[k].length)bags[k]=shuffle(D.J.sheets.wbc[k].slice());const rc=bags[k].pop();return{k,rc,r:Math.max(rc[2],rc[3])/2}});
  const at=place(chosen.map(c=>c.r));
  const whites=chosen.map((c,i)=>({k:c.k,rc:c.rc,sh:'wbc',x:at[i].x,y:at[i].y,a:rnd(0,6.283),fl:Math.random()<.5,r:c.r,lab:null}));
  const reds=[],step=8.3*PXUM;
  /* red cells run past the edge and are clipped by it, as in a real field */
  for(let row=0;row*step*.9<W;row++)for(let c=0;c*step<W;c++){
    const x=c*step+(row%2)*step/2+rnd(-12,12)+22,y=row*step*.9+rnd(-12,12)+24;
    if(Math.random()<.1||off(x,y)>FR+22)continue;
    if(whites.some(w=>Math.hypot(x-w.x,y-w.y)<w.r+30))continue;
    reds.push({rc:pick(D.J.sheets.rbc.rbc),sh:'rbc',x,y,a:rnd(0,6.283),fl:Math.random()<.5});
  }
  shuffle(reds);
  /* "red cells in the field" = those whose centre is inside the circle */
  return {whites,reds,nRed:reds.filter(o=>off(o.x,o.y)<=FR).length,plts:[],addPlt(n){
    while(this.plts.length<n){const{x,y}=spot(30);
      if(this.plts.some(p=>Math.hypot(x-p.x,y-p.y)<34))continue;
      this.plts.push({rc:pick(D.J.sheets.rbc.plt),sh:'rbc',x,y,a:rnd(0,6.283),fl:false,mark:false})}return this}}.addPlt(nPlt);
}
function sprite(g,D,o){const[sx,sy,w,h]=o.rc;g.save();g.translate(o.x,o.y);g.rotate(o.a);if(o.fl)g.scale(-1,1);g.drawImage(o.sh==='rbc'?D.rbc:D.wbc[o.rc[4]],sx,sy,w,h,-w/2,-h/2,w,h);g.restore()}
function paint(cv,D,F){
  const g=cv.getContext('2d'),c=W/2;g.fillStyle='#0d0b10';g.fillRect(0,0,W,H);
  g.save();g.beginPath();g.arc(c,c,FR,0,6.283);g.clip();g.fillStyle=`rgb(${D.J.bg})`;g.fillRect(0,0,W,W);
  F.reds.forEach(o=>sprite(g,D,o));F.whites.forEach(o=>sprite(g,D,o));F.plts.forEach(o=>sprite(g,D,o));
  const v=g.createRadialGradient(c,c,FR*.86,c,c,FR);v.addColorStop(0,'rgba(25,10,20,0)');v.addColorStop(1,'rgba(25,10,20,.4)');g.fillStyle=v;g.fillRect(0,0,W,W);g.restore();
  F.base=F.base||g.getImageData(0,0,W,H);
}
function overlay(cv,F,sel){
  const g=cv.getContext('2d');g.putImageData(F.base,0,0);g.lineWidth=3;g.textAlign='center';g.textBaseline='middle';
  F.whites.forEach(w=>{
    if(w===sel){g.strokeStyle='#d97706';g.lineWidth=5;g.setLineDash([12,8]);g.beginPath();g.arc(w.x,w.y,w.r+10,0,6.283);g.stroke();g.setLineDash([])}
    if(w.lab){g.font='600 22px sans-serif';const t=NAME[w.lab],tw=g.measureText(t).width+16;
      /* keep the name inside the circle */
      let y=w.y+w.r+14;if(off(w.x,y+15)>FR-6)y=w.y-w.r-18;
      const half=Math.sqrt(Math.max(0,FR*FR-(Math.abs(y-W/2)+15)**2)),x=Math.max(W/2-half+tw/2,Math.min(W/2+half-tw/2,w.x));
      g.fillStyle='rgba(30,20,50,.85)';g.fillRect(x-tw/2,y-15,tw,30);g.fillStyle='#fff';g.fillText(t,x,y+1)}
  });
  F.plts.forEach(p=>{if(p.mark){g.strokeStyle='#d97706';g.lineWidth=3;g.beginPath();g.arc(p.x,p.y,22,0,6.283);g.stroke()}});
  const L=W<1000?['Composite simulation, not a patient film','Real cells: Acevedo et al., CC BY 4.0 (modified)']:['Composite simulation · real cells: Acevedo et al., CC BY 4.0 (modified) · not a patient film'];
  g.font='600 19px sans-serif';g.fillStyle='#e9e4ef';L.forEach((t,i)=>g.fillText(t,W/2,H-16-(L.length-1-i)*26));
}

function mount(host,opt){
  const root=document.createElement('div');root.className='kl';host.textContent='';host.appendChild(root);
  let S=null,D=null;
  const q=s=>root.querySelector(s);
  const top=()=>{const t=root.getBoundingClientRect().top;if(t<0)scrollBy(0,t-70)};
  const CREDIT=`<p class="kl-cred">Cells: Acevedo A, Merino A, Alférez S, Molina Á, Boldú L, Rodellar J, <a href="https://data.mendeley.com/datasets/snkd93bnjr/1" target="_blank" rel="noopener">peripheral blood cell image dataset</a> (2020), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Modified: cut out, colour-matched, resized and rearranged into simulated fields. May-Grünwald-Giemsa stain. <span dir="rtl" lang="ar">حقل محاكاة مُجمَّع من خلايا حقيقية، وليس فيلم مريض.</span></p>`;

  function menu(){
    S=null;const R=rd();
    root.innerHTML=`<div class="kl-pad"><p class="kl-ar" dir="rtl" lang="ar">عِدّ الخلايا في حقول جديدة كل مرة، قدّر الصفائح، ثم سمِّ الصورة.</p>
      <fieldset class="kl-len"><legend>Cells to count</legend><label><input type="radio" name="kln" value="100" checked> 100 (routine count, Dacie and Lewis p.26)</label><label><input type="radio" name="kln" value="50"> 50 (quick practice)</label></fieldset>
      <div class="kl-cases">${CASES.map((c,i)=>{const r=R[i];return `<button type="button" class="kl-case" data-case="${i}"><b>Case ${i+1}</b><span>${esc(c.h)}</span><small>${r?`Best score ${r.best}/100 · ${esc(c.dx)}`:'Not tried yet'}</small></button>`}).join('')}</div>${CREDIT}</div>`;
  }
  async function start(i){
    const n=+(q('input[name=kln]:checked')||{value:S?S.n:100}).value;
    root.innerHTML='<p class="kl-pad">Preparing the film…</p>';
    try{D=await load()}catch(e){root.innerHTML='<p class="kl-pad">The cell images could not load. Open this page once while online so they are saved for offline use.</p>';return}
    shape(host.clientWidth<600);
    const c=CASES[i],d=deck(c.mix,n),fields=[];for(let k=0;k<d.length;k+=PER)fields.push(d.slice(k,k+PER));
    S={i,c,n,fields,f:0,F:null,sel:null,done:[],plt:null,cw:null,tries:0};
    showField();top();
  }
  const cbc=()=>{const c=S.c,nr=c.mix.nrbc;return `<div class="kl-cbc"><span><small>${nr?'WBC on analyser (includes any nucleated cells)':'WBC'}</small><b>${c.wbc}</b> ×10⁹/L</span><span><small>RBC</small><b>${c.rcc}</b> ×10¹²/L</span><span><small>Hb</small><b>${c.hb}</b> g/L</span><span><small>Platelets</small><b>?</b> you estimate</span></div>`};
  function tally(){
    const t={};S.done.concat(S.F?S.F.whites:[]).forEach(w=>{if(w.lab)t[w.lab]=(t[w.lab]||0)+1});
    return t;
  }
  function showField(){
    S.F=makeField(D,S.fields[S.f],0);S.sel=null;
    root.innerHTML=`<div class="kl-pad"><div class="kl-head"><b>Case ${S.i+1}</b> · ${esc(S.c.h)} <button type="button" class="kl-link" data-act="menu">All cases</button></div>${cbc()}
      <p class="kl-task">Tap every white cell (and any nucleated red cell) and name it. <b>Field ${S.f+1} of ${S.fields.length}</b> · <span data-k="left"></span></p></div>
      <div class="kl-view"><canvas width="${W}" height="${H}" aria-label="Simulated blood film field. Press N to select the next cell, then 1 to 8 to name it." tabindex="0"></canvas></div>
      <div class="kl-bar"><canvas class="kl-eye" width="180" height="180" aria-label="Selected cell, enlarged"></canvas><div class="kl-btns">${CL.map(([k,n,ar],j)=>`<button type="button" data-lab="${k}" disabled><b class="kl-long">${n}</b><b class="kl-short" aria-hidden="true">${SHORT[k]}</b><small lang="ar" dir="rtl">${ar}</small></button>`).join('')}</div></div>
      <div class="kl-pad"><div class="kl-tally" aria-live="polite"></div><div class="kl-nav"><button type="button" class="btn primary" data-act="next" disabled>${S.f+1<S.fields.length?'Next field':'Platelet estimate'}</button></div>${CREDIT}</div>`;
    const cv=q('.kl-view canvas');paint(cv,D,S.F);overlay(cv,S.F,null);update();
  }
  function update(){
    const left=S.F.whites.filter(w=>!w.lab).length,t=tally(),tot=Object.values(t).reduce((a,b)=>a+b,0);
    q('[data-k=left]').textContent=left?`${left} cell${left>1?'s':''} left in this field`:'field complete';
    q('[data-act=next]').disabled=!!left;
    q('.kl-tally').innerHTML=`<b>Counted ${tot} / ${S.n}</b>`+CL.filter(c=>t[c[0]]).map(c=>`<span>${c[1]} <b>${t[c[0]]}</b></span>`).join('');
    root.querySelectorAll('[data-lab]').forEach(b=>{b.disabled=!S.sel;b.classList.toggle('on',!!S.sel&&S.sel.lab===b.dataset.lab)});
  }
  function select(w){
    S.sel=w;const cv=q('.kl-view canvas'),eye=q('.kl-eye'),g=eye.getContext('2d');
    g.clearRect(0,0,180,180);
    if(w){cv.getContext('2d').putImageData(S.F.base,0,0);const s=Math.max(150,w.r*2+36);g.drawImage(cv,w.x-s/2,w.y-s/2,s,s,0,0,180,180)}
    overlay(cv,S.F,w);update();
  }
  function label(k){
    if(!S.sel)return;S.sel.lab=k;const next=S.F.whites.find(w=>!w.lab);
    overlay(q('.kl-view canvas'),S.F,S.sel);update();
    if(!next)q('[data-act=next]').focus({preventScroll:true});
  }
  /* crop kept for the review of misnamed cells */
  function keep(){
    const cv=q('.kl-view canvas'),g=cv.getContext('2d');g.putImageData(S.F.base,0,0);
    S.F.whites.forEach(w=>{const c=document.createElement('canvas');c.width=c.height=120;const s=Math.max(150,w.r*2+36);c.getContext('2d').drawImage(cv,w.x-s/2,w.y-s/2,s,s,0,0,120,120);
      S.done.push({k:w.k,lab:w.lab,url:grp(OF[w.k])===grp(w.lab)?null:c.toDataURL('image/jpeg',.85)})});
    S.F=null;
  }
  function platelet(){
    const F=makeField(D,[],0),R=F.nRed,n=Math.max(1,Math.round(S.c.plt*R/(S.c.rcc*1000)));F.addPlt(n);S.F=F;S.R=R;S.P=n;
    root.innerHTML=`<div class="kl-pad"><div class="kl-head"><b>Case ${S.i+1}</b> · platelet estimate</div>${cbc()}
      <p class="kl-task">Count the platelets in this field (tap each one to mark it). Then estimate the count from the platelet : red cell ratio: <b>platelets ÷ red cells × RBC count × 1000 = ×10⁹/L</b> (method: Dacie and Lewis p.27). This field holds <b>${R} red cells</b> (counted for you).</p></div>
      <div class="kl-view"><canvas width="${W}" height="${H}" aria-label="Simulated field for platelet counting" tabindex="0"></canvas></div>
      <div class="kl-pad"><p class="kl-tally"><b>Platelets marked: <span data-k="marked">0</span></b></p>
      <form class="kl-form"><label>Your platelet estimate (×10⁹/L) <input type="number" min="0" max="3000" step="1" required inputmode="numeric" name="plt"></label>
      ${S.c.mix.nrbc?`<label>Nucleated red cells were counted among your ${S.n} cells. Corrected WBC (×10⁹/L) = WBC − (WBC × NRBC% ÷ 100), p.26 <input type="number" min="0" max="500" step="0.1" required inputmode="decimal" name="cw"></label>`:''}
      <button class="btn primary">Continue to diagnosis</button></form>${CREDIT}</div>`;
    const cv=q('.kl-view canvas');paint(cv,D,F);overlay(cv,F,null);
    q('form').addEventListener('submit',e=>{e.preventDefault();const f=e.target;S.plt=+f.plt.value;S.cw=f.cw?+f.cw.value:null;diagnose();top()});
  }
  function counts(){
    const you={},tru={};S.done.forEach(w=>{const a=grp(w.lab),b=grp(OF[w.k]);you[a]=(you[a]||0)+1;tru[b]=(tru[b]||0)+1});return{you,tru};
  }
  function table(withTruth){
    const{you,tru}=counts(),c=S.c,wbc=c.wbc;
    return `<div class="kl-scroll"><table class="kl-tbl"><thead><tr><th>Cell</th><th>Yours %</th><th>Yours ×10⁹/L</th>${withTruth?'<th>True %</th><th>True ×10⁹/L</th>':''}<th>Adult range ×10⁹/L (p.11)</th></tr></thead><tbody>${DIFF.filter(d=>d[2]!=='0'||you[d[0]]||tru[d[0]]).map(([k,n,r,p])=>{const a=(you[k]||0)*100/S.n,b=(tru[k]||0)*100/S.n;
      return `<tr><th>${n}</th><td>${Math.round(a)}</td><td>${f2(a*wbc/100)}</td>${withTruth?`<td>${Math.round(b)}</td><td>${f2(b*wbc/100)}</td>`:''}<td>${r}${p?` (${p})`:''}</td></tr>`}).join('')}</tbody></table></div>`;
  }
  function diagnose(){
    S.opts=S.opts||shuffle([S.c.dx,...S.c.alt]);S.F=null;
    root.innerHTML=`<div class="kl-pad"><div class="kl-head"><b>Case ${S.i+1}</b> · ${esc(S.c.h)}</div>${cbc()}<h3>Your differential</h3>${table(false)}
      <p>Your platelet estimate: <b>${S.plt} ×10⁹/L</b>${S.cw!=null?` · your corrected WBC: <b>${S.cw} ×10⁹/L</b>`:''}</p>
      <h3>Which pattern is this?</h3><div class="kl-dx">${S.opts.map((o,k)=>`<button type="button" data-dx="${k}">${esc(o)}</button>`).join('')}</div><div data-k="fb" aria-live="polite"></div></div>`;
  }
  function answer(btn){
    const o=S.opts[+btn.dataset.dx];btn.disabled=true;
    if(o===S.c.dx){report();top();return}
    S.tries++;btn.classList.add('bad');
    q('[data-k=fb]').innerHTML=`<p class="kl-bad">Not this one. Look at the absolute counts again, or read ${S.c.ch.map(([n,t])=>`<a href="#ch${n}">${esc(t)}</a>`).join(' or ')}, then choose again.</p>`;
  }
  function report(){
    const c=S.c,ok=S.done.filter(w=>grp(OF[w.k])===grp(w.lab)).length,nr=c.mix.nrbc;
    const cellMax=nr?50:60,cells=Math.round(cellMax*ok/S.done.length);
    const perr=Math.abs(S.plt-c.plt)/c.plt,pl=perr<=.2?20:perr<=.4?10:0;
    const nrTrue=S.done.filter(w=>w.k==='nrbc').length*100/S.n,cwTrue=c.wbc-c.wbc*nrTrue/100;
    const nrYou=S.done.filter(w=>w.lab==='nrbc').length*100/S.n,cwYou=c.wbc-c.wbc*nrYou/100;
    const cwOk=nr&&Math.abs(S.cw-cwYou)<=.2,cwp=cwOk?10:0;
    const dxp=[20,10,5,0][Math.min(3,S.tries)],score=cells+pl+cwp+dxp;
    const R=rd();R[S.i]={best:Math.max(score,(R[S.i]||{}).best||0)};wr(R);
    const wrong=S.done.filter(w=>w.url);
    root.innerHTML=`<div class="kl-pad"><div class="kl-score"><b>${score}<small>/100</small></b><div><h3>${esc(c.dx)}</h3><p>Cell naming ${cells}/${cellMax} · platelet estimate ${pl}/20${nr?` · corrected WBC ${cwp}/10`:''} · diagnosis ${dxp}/20</p></div></div>
      <p>${esc(c.why)}</p><p>Read: ${c.ch.map(([n,t])=>`<a href="#ch${n}">${esc(t)}</a>`).join(' · ')}</p>
      <h3>Differential: yours and the true one</h3>${table(true)}
      <p class="kl-note">You named ${ok} of ${S.done.length} cells correctly. Band and segmented neutrophils are scored together: bands are generally included in the neutrophil count and telling them apart is imprecise (Dacie and Lewis p.26). On a real film, chance moves the result: for neutrophils that are truly 50%, 95% of 100-cell counts fall between about 36% and 64%, and of 200-cell counts between 40% and 60% (p.26).${S.n<100?' A 50-cell count is less precise still, so use it for practice only.':''}</p>
      <h3>Platelets</h3><p>True value <b>${c.plt}</b>, your estimate <b>${S.plt}</b> ×10⁹/L. The platelet field held ${S.P} platelets and ${S.R} red cells: ${S.P} ÷ ${S.R} × ${c.rcc} × 1000 ≈ ${Math.round(S.P/S.R*c.rcc*1000)}. Full marks within 20%, half within 40% (this app's own tolerance). It is an approximation, not a substitute for the measured count (p.27).</p>
      ${nr?`<h3>Nucleated red cells</h3><p>True: ${Math.round(nrTrue)}% of nucleated cells, so corrected WBC = ${c.wbc} − (${c.wbc} × ${Math.round(nrTrue)} ÷ 100) = <b>${f1(cwTrue)}</b> ×10⁹/L (p.26). With your own NRBC count (${Math.round(nrYou)}%) the answer would be ${f1(cwYou)}; you entered ${S.cw}${cwOk?', which is correct for your count.':'.'} The absolute counts above are each cell's percentage of the uncorrected total, as the book describes.</p>`:''}
      <h3>Cells to look at again</h3>${wrong.length?`<div class="kl-wrong">${wrong.map(w=>`<figure><img src="${w.url}" alt="${esc(NAME[OF[w.k]])}" width="120" height="120"><figcaption><b>${esc(NAME[OF[w.k]])}</b><s>${esc(NAME[w.lab])}</s></figcaption></figure>`).join('')}</div>`:'<p>None. Every cell was named correctly.</p>'}
      <div class="kl-nav"><button type="button" class="btn primary" data-case="${(S.i+1)%CASES.length}">Next case</button><button type="button" class="btn" data-case="${S.i}">Count this case again (new fields)</button><button type="button" class="btn" data-act="menu">All cases</button></div>${CREDIT}</div>`;
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b){
      if(b.dataset.case!=null)start(+b.dataset.case);
      else if(b.dataset.lab)label(b.dataset.lab);
      else if(b.dataset.dx!=null)answer(b);
      else if(b.dataset.act==='menu'){menu();top()}
      else if(b.dataset.act==='next'){keep();S.f++;if(S.f<S.fields.length)showField();else platelet();q('.kl-view').scrollIntoView()}
      return;
    }
    const cv=e.target.closest('.kl-view canvas');if(!cv||!S||!S.F)return;
    const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height,slop=10*W/r.width;
    const near=(list,rad)=>list.map(o=>({o,d:Math.hypot(x-o.x,y-o.y)})).filter(t=>t.d<rad(t.o)).sort((a,b)=>a.d-b.d)[0];
    if(S.f<S.fields.length){const h=near(S.F.whites,o=>o.r+slop);if(h)select(h.o)}
    else{const h=near(S.F.plts,()=>18+slop);if(h){h.o.mark=!h.o.mark;overlay(cv,S.F,null);q('[data-k=marked]').textContent=S.F.plts.filter(p=>p.mark).length}}
  });
  root.addEventListener('keydown',e=>{
    if(!S||!S.F||S.f>=S.fields.length||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='n'||e.key==='N'){const l=S.F.whites,k=l.indexOf(S.sel);select(l.slice(k+1).concat(l).find(w=>!w.lab)||l[(k+1)%l.length]);e.preventDefault()}
    else if(/^[1-8]$/.test(e.key)&&S.sel){label(CL[+e.key-1][0]);e.preventDefault()}
  });
  menu();
  if(opt&&opt.caseId){const i=+opt.caseId-1;if(CASES[i])start(i)}
}
window.CountLab={mount};
})();
