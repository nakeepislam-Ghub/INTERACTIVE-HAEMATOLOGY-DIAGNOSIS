/* Bone marrow study cards (pilot): normal marrow, aspiration and trephine biopsy.
   All facts: Dacie and Lewis Practical Haematology, 12th ed. (2017), chapter 7; wording is our own.
   Images: existing openly licensed Atlas entries (credit comes from atlas.json) and our own schematics.
   Awaiting review by Ass. Prof. Abeer Mohammed. */
(function(){
'use strict';
const KEY='marrowcards';

const SVG_SITES=`<svg viewBox="0 0 360 250" role="img" aria-label="Schematic of the back of the pelvis with the two posterior superior iliac spines marked"><g fill="var(--paper-2)" stroke="var(--ink-2)" stroke-width="2" stroke-linejoin="round"><path d="M168 92C150 52 108 24 62 34C28 42 18 72 30 104C40 134 72 146 96 160C108 178 104 204 122 218C140 230 158 214 156 196C154 180 166 170 168 158Z"/><path d="M192 92C210 52 252 24 298 34C332 42 342 72 330 104C320 134 288 146 264 160C252 178 256 204 238 218C220 230 202 214 204 196C206 180 194 170 192 158Z"/><path d="M168 86H192L200 110L188 182L180 196L172 182L160 110Z"/></g><g fill="var(--haem)"><circle cx="147" cy="96" r="8"/><circle cx="213" cy="96" r="8"/></g><g stroke="var(--haem)" stroke-width="1.5" fill="none"><path d="M213 96L262 196"/></g><g fill="var(--ink)" font-size="14" font-family="var(--body)"><text x="232" y="214">Posterior superior</text><text x="232" y="232">iliac spine (PSIS)</text><text x="40" y="66">Ilium</text><text x="162" y="74">Sacrum</text></g></svg>`;

const SVG_FILM=`<svg viewBox="0 0 360 150" role="img" aria-label="Schematic of a marrow film: particles at the tail, each followed back by a trail of cells"><rect x="6" y="30" width="348" height="90" rx="6" fill="var(--card)" stroke="var(--ink-2)" stroke-width="2"/><rect x="296" y="31" width="57" height="88" fill="var(--paper-2)"/><path d="M262 40C270 60 270 92 262 110L84 100C70 84 70 66 84 50Z" fill="var(--stain)" opacity=".18"/><g stroke="var(--stain)" stroke-width="5" opacity=".45" stroke-linecap="round"><path d="M98 56H158M88 76H170M102 95H150"/></g><g fill="var(--stain)"><circle cx="94" cy="56" r="6"/><circle cx="83" cy="76" r="7"/><circle cx="97" cy="95" r="5"/></g><g fill="var(--ink)" font-size="13" font-family="var(--body)"><text x="307" y="79">Label</text><text x="40" y="20">Particles at the tail</text><text x="170" y="142">Count in the trails</text></g><g stroke="var(--ink-2)" fill="none"><path d="M92 25L94 48M196 130L140 96"/></g></svg>`;

const C=[
{t:'Two samples, two different questions',p:'p. 112',
 take:'The aspirate shows the cells; the trephine shows how they are arranged. They complement each other.',
 key:['Normal marrow is organised: cells keep fixed numerical and spatial relationships.','Each cell also has a recognisable appearance for its lineage and stage.','Disease may disturb the numbers, the arrangement or the appearance.','Aspirate: numbers and cytology. Trephine: architecture and spatial relationships.'],
 img:['img/cc-b2-trilineage.jpg','img/cc-b3-trephine-panorama.jpg'],
 pearl:'Marrow assessment is one part of the work-up: read it with the blood count, film and clinical details.',
 pit:'Treating a normal-looking aspirate as proof that the marrow architecture is normal.',
 q:[['Which sample best preserves the relationships between cells, bone and stroma?',['Aspirate film','Trephine biopsy','Peripheral blood film'],1,'The trephine is an intact core, so position and architecture are kept.'],
    ['Which sample is used for numerical and cytological assessment of marrow cells?',['Aspirate','Trephine reticulin stain','Neither'],0,'Spread aspirate gives single, unsectioned cells that can be classified and counted.']]},
{t:'What the aspirate can and cannot tell you',p:'pp. 117–118',
 take:'Excellent for single-cell detail and further tests, weak for structure and for cells that do not come out.',
 key:['Oil immersion on unsectioned cells gives the best cytological detail.','Well suited to flow cytometry, cytogenetics and molecular tests.','Valuable for abnormal maturation and for classifying and counting acute leukaemia.','Lymphoid aggregates and granulomas are often missed.','Fibrosis or cohesive infiltrates (some carcinomas and lymphomas) may leave the sample unrepresentative.'],
 img:['img/cc-megakaryocyte.jpg'],
 pearl:'Fibrosis of hairy cell leukaemia or myelofibrosis, and sometimes myeloma or mastocytosis, can keep the cells of interest in the marrow.',
 pit:'Excluding marrow infiltration because the aspirate shows no abnormal cells.',
 q:[['Which finding is most likely to be missed on an aspirate?',['Cytoplasmic granules','A granuloma','Nuclear chromatin pattern'],1,'Granulomas are a structural feature; the trephine shows them.'],
    ['In which setting is aspiration especially valuable?',['Cytological classification of acute leukaemia','Measuring trabecular thickness','Mapping paratrabecular deposits'],0,'Classification and counting of blasts need individual cells.']]},
{t:'Consent and safety',p:'pp. 112–113',
 take:'A safe procedure when done properly, but serious events happen, mostly bleeding.',
 key:['Consent follows local procedure and includes risks and benefits.','Reported risk is low, around 0.1%, and does not depend on operator experience.','Haemorrhage is the commonest adverse event.','Bleeding is mostly seen with myeloproliferative neoplasms, thrombocytopenia, other bleeding disorders and antiplatelet drugs.','Sternal puncture carries extra risk and needs a very specific indication.'],
 img:[],
 pearl:'Ask about antiplatelet drugs and bleeding disorders before you start.',
 pit:'Using the sternum in a disorder with increased bone resorption, such as myeloma.',
 q:[['What is the most frequent adverse event after marrow sampling?',['Infection','Haemorrhage','Nerve injury'],1,'Dacie and Lewis identify bleeding as the commonest reported problem.'],
    ['Why is the sternum hazardous?',['The needle can pass through and damage great vessels or the right atrium','The marrow there is always fatty','Films from it cannot be stained'],0,'A guard is essential to stop the needle perforating the inner cortex.']]},
{t:'Choosing the site',p:'pp. 113–115',
 take:'In most adults the posterior superior iliac spine is the site of choice.',
 key:['Posterior superior iliac spine: large marrow area, and a trephine can follow at once if the tap fails.','Alternative: anterior superior iliac spine (sometimes easier in very obese people).','Sternum (manubrium or first part of the body): aspiration only, with a guarded needle. Never for a trephine.','Children: iliac puncture. Very small babies: upper medial tibia, with caution. Avoid the sternum.','Repeat procedures: choose a different spot to avoid blood-diluted marrow.'],
 svg:SVG_SITES,svgCap:'Schematic (our own drawing): back of the pelvis with the posterior superior iliac spines marked. Not to scale.',
 img:[],
 pearl:'Cellularity and maturation are usually similar between sites, but patchy disease such as aplastic anaemia can mislead from one site.',
 pit:'Puncturing a previously irradiated area and taking it to represent the whole marrow.',
 q:[['Preferred adult site for combined aspirate and trephine?',['Sternum','Posterior superior iliac spine','Tibia'],1,'It allows both samples and avoids sternal risks.'],
    ['A dry tap occurs at one site. What is reasonable?',['Conclude the marrow is normal','Consider sampling another site and take a trephine','Repeat from a child’s tibia'],1,'Another site may give cellular marrow or support a widespread change such as fibrosis or hypoplasia.']]},
{t:'Performing the aspiration',p:'pp. 113–115',
 take:'Anaesthetise down to the periosteum, enter the marrow cavity, and take the morphology sample first.',
 key:['Sterile technique; clean the skin, then local anaesthetic to skin, tissue and periosteum (for example 2–5 ml of 2% lidocaine).','Advance with a boring movement, perpendicular to the bone.','Remove the stilette and aspirate with a small (1 ml) syringe for films.','Take any larger sample for immunophenotyping or cytogenetics with a second syringe.','Needles are stout, about 7–8 cm, with a well-fitting stilette and an adjustable guard.'],
 img:[],
 pearl:'In a dry tap, push out whatever is in the needle lumen onto a slide and spread it; it may be enough for a diagnosis.',
 pit:'Ignoring a dry tap as a technical failure: it suggests fibrosis or infiltration.',
 q:[['A “dry tap” most suggests:',['Iron overload','Marrow fibrosis or infiltration','A normal young marrow'],1,'It is a finding that needs a trephine, not just a failed attempt.'],
    ['Which sample is taken first?',['The large-volume sample for flow cytometry','The small sample for films','A blood culture'],1,'The first small draw is the least diluted with blood.']]},
{t:'Films, anticoagulant and samples',p:'pp. 114, 116',
 take:'Marrow clots fast: make films at the bedside straight away.',
 key:['For morphology, little is gained by taking more than 0.3 ml from one site: more blood dilution.','Spread 3–5 cm films toward the label, with a spreader no wider than 2 cm.','Add a squash preparation of fragments.','Fix in methanol for at least 20 minutes; keep unstained films for Perls stain.','Remainder: EDTA for morphology; preservative-free heparin if immunophenotyping or cytogenetics are needed.','Take a blood sample or film at the same time.'],
 svg:SVG_FILM,svgCap:'Schematic (our own drawing): a film is satisfactory only when particles and free marrow cells are seen.',
 img:[],
 pearl:'Count in the trails behind particles, working from the particle toward the head of the film, to include fewer blood cells.',
 pit:'Putting a few drops of marrow into far too much EDTA: pink amorphous material and clumping appear on the films.',
 q:[['Where should the differential count be made?',['At the thickest end of the film','In the cellular trails behind particles','Only inside the particle'],1,'The trails hold well-spread marrow cells with less blood.'],
    ['Which anticoagulant is preferred for immunophenotyping or cytogenetics?',['EDTA only','Preservative-free heparin','Citrate'],1,'Dacie and Lewis advise preservative-free heparin for these studies.']]},
{t:'Reading the aspirate in order',p:'pp. 119–120',
 take:'Low power first for cellularity and large cells, then high power for maturation and detail.',
 key:['Choose well-spread films with visible particles.','×10: cellularity over several particles; megakaryocytes; clumps of non-haemopoietic cells; macrophages (look at them again at high power).','×40 and ×100: every stage of the erythroid and myeloid series.','Determine the myeloid:erythroid ratio and a differential count.','Look for necrosis, assess iron, then write a report ending in a clear conclusion.'],
 img:['img/cc-megakaryocyte.jpg'],
 pearl:'Metastatic clumps and megakaryocytes collect toward the tail of the film.',
 pit:'Jumping straight to oil immersion and missing a clump of carcinoma cells or an increase in erythroid cells.',
 q:[['What is judged first, at low power?',['Auer rods','Cellularity and megakaryocytes','Siderotic granules'],1,'Fine cytology comes later at high power.'],
    ['Why work backwards from mature to immature cells?',['It helps identify every stage of maturation','It removes blood dilution','It replaces the differential count'],0,'Starting with cells you know, then moving to earlier stages, makes recognition easier.']]},
{t:'Cellularity and age',p:'p. 118',
 take:'Cellularity only makes sense next to the patient’s age.',
 key:['Film particles, rough guide: under 25% haemopoietic cells is hypocellular; over 75–80% is hypercellular.','Point counting on sections (anterior iliac spine) gives a normal range of 30–80%.','Iliac crest sections: mean 79% under 10 years (59–95%), 50% at 30 years, 30% at 70 years (11–47%).','Marrow shows slight to moderate hyperplasia in pregnancy.'],
 img:['img/cc-b3-aplastic-trephine.jpg','img/cc-b3-cml-trephine.jpg'],
 pearl:'Compare the two pictures: mostly fat (aplastic anaemia) against almost no fat (chronic myeloid leukaemia).',
 pit:'Quoting a percentage from the aspirate as if it were exact: particle size and blood dilution make it unreliable.',
 q:[['A 70-year-old has 30% cellularity on an iliac crest section. This is:',['Close to the reported mean for age','Severe aplasia','Hypercellular'],0,'The reported mean at 70 years is 30%.'],
    ['Which gives a less subjective measure of cellularity?',['Point counting of sections','Counting particles on the film','The volume aspirated'],0,'Sections keep the marrow as it lay in the bone.']]},
{t:'Normal differential and M:E ratio',p:'pp. 118–119',
 take:'Normal values are wide and are only an approximate guide.',
 key:['200–500 cells are enough when the picture is normal.','Count 500 when an exact figure matters (blasts near 5, 10 or 20%, or raised plasma cells).','Myeloid:erythroid ratio (neutrophils and precursors to erythroid precursors): 2:1 to 4:1.','Spread, blood dilution and reticulin all change the counts.'],
 table:[['Cell','95% range (%)'],['Myeloblasts','0–3'],['Promyelocytes','3–12'],['Neutrophil myelocytes','2–13'],['Metamyelocytes','2–6'],['Neutrophils','22–46'],['Eosinophil myelocytes','0–3'],['Eosinophils','0.3–4'],['Basophils','0–0.5'],['Lymphocytes','5–20'],['Monocytes','0–3'],['Plasma cells','0–3.5'],['Erythroblasts','5–35'],['Megakaryocytes','0–2'],['Macrophages','0–2']],
 img:['img/cc-promyelocyte.jpg','img/cc-myelocyte.jpg','img/cc-metamyelocyte.jpg','img/cc-polychromatic-normoblast.jpg'],
 differ:'The same chapter gives plasma cells 0–3.5% in its table (p. 118) and says they should be under 2% in its reporting scheme (pp. 119–120). Use your laboratory’s range.',
 pearl:'In infants the picture differs: lymphocytes may reach 40% in small infants.',
 pit:'Overlooking erythroid increase (blood loss or destruction) because no formal count was done.',
 q:[['The normal myeloid:erythroid ratio given by Dacie and Lewis is:',['1:2 to 1:4','2:1 to 4:1','8:1 to 12:1'],1,'Myeloid cells normally outnumber erythroid precursors.'],
    ['Blasts are close to a diagnostic threshold. How many cells do you count?',['100','500','50'],1,'Precision matters, so count 500 cells.']]},
{t:'Iron on the aspirate (Perls stain)',p:'p. 120',
 take:'Judge iron in macrophages and in erythroblasts, on enough particles.',
 key:['Perls (Prussian blue) stain.','Assess storage iron in macrophages.','Look for iron granules in erythroid cells.','Examine at least seven particles for iron stores.','Sideroblastic anaemia: granules form an incomplete ring around the nucleus.'],
 img:['img/cc-iron-stain.jpg','img/cc-ring-sideroblasts.jpg'],
 pearl:'Abnormal iron patterns also occur in dyserythropoietic anaemias such as the thalassaemias.',
 pit:'Reporting firm iron deficiency from very few particles: it can only be tentative.',
 q:[['Minimum number of particles for a good assessment of iron stores?',['Two','Seven','Twenty-five'],1,'With fewer, a diagnosis of iron deficiency is only tentative.'],
    ['Granules partly circling the erythroblast nucleus suggest:',['Sideroblastic anaemia','Normal marrow storage iron','Marrow necrosis'],0,'This is the ring pattern.']]},
{t:'The trephine biopsy',p:'pp. 120–122',
 take:'A core keeps everything in it, including cells that fibrosis or cohesion would hold back.',
 key:['Usual site: posterior superior iliac spine (longer, larger cores than anterior).','Rotate the needle back and forth, then rock it gently to free the core.','Jamshidi needle: tapered tip to reduce crushing. Islam needle: holds the core.','Normal pattern: early myeloid cells near the trabeculae; erythroid cells in small islands.','Imprints: dab or roll the fresh core on a slide before fixation.'],
 img:['img/cc-b3-trephine-panorama.jpg','img/cc-megakaryocytes-trephine.jpg'],
 pearl:'An imprint can give a diagnosis days before the sections are ready, especially when the aspirate is inadequate.',
 pit:'Accepting a crushed core: crushing distorts the architecture you took the biopsy to see.',
 q:[['Where do early myeloid cells normally mature?',['Close to bony trabeculae','Only around fat cells','In the cortex'],0,'Paratrabecular early precursors are normal for the myeloid series.'],
    ['When are imprints made?',['After decalcification','Before the core goes into fixative','After the H&E section'],1,'Cells fall from the fresh core onto the slide.']]},
{t:'Processing and stains; reticulin',p:'p. 123',
 take:'Fix well, stain with H&E and reticulin, and add others as the question requires.',
 key:['Fix in neutral buffered 10% formal saline for 12–48 h, then decalcify and embed.','Routine: H&E and a silver stain for reticulin.','Perls for iron; Giemsa helps with haemopoietic cells, mast cells and bone.','Normal marrow always has a little reticulin.','Increase shows as more, thicker and longer fibres.'],
 img:['img/cc-b3-cml-reticulin-mf0.jpg','img/cc-reticulin.jpg'],
 pearl:'Reticulin rises in myeloproliferative and lymphoproliferative disorders, metastatic carcinoma, some bone diseases and inflammation.',
 pit:'Forgetting that decalcification causes shrinkage and distortion that can obscure cell detail.',
 q:[['Which two stains are routine on every trephine?',['H&E and reticulin silver','Perls and PAS','Giemsa and MPO'],0,'These show cellularity, pattern and fibrosis.'],
    ['How does increased reticulin appear?',['Fewer, shorter fibres','More, thicker and longer fibres','Only as blue granules'],1,'All three features increase.']]}
];

const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}};

function mount(host,opt){
  opt=opt||{};
  const st=load();st.done=st.done||{};
  let i=Math.min(C.length-1,Math.max(0,(+opt.card||st.last||1)-1)),atlas=null;
  host.innerHTML='<div class="mc"><nav class="mc-nav" aria-label="Study cards"></nav><article class="mc-card"></article></div><dialog class="mc-lb" aria-label="Figure"><img alt=""><div class="mc-cap"></div><button class="btn" type="button">Close</button></dialog>';
  const nav=host.querySelector('.mc-nav'),card=host.querySelector('.mc-card'),lb=host.querySelector('dialog');
  lb.addEventListener('click',e=>{if(e.target===lb||e.target.closest('button'))lb.close()});

  function figs(c){
    let h='';
    if(c.svg)h+=`<figure class="mc-fig mc-svg">${c.svg}<figcaption>${c.svgCap}</figcaption></figure>`;
    c.img.forEach(src=>{const a=atlas&&atlas.find(x=>x.src===src);if(!a)return;
      h+=`<figure class="mc-fig"><button type="button" data-src="${a.src}" aria-label="Enlarge ${a.name}"><img src="${a.src}" alt="${a.name}" loading="lazy"></button><figcaption>${a.cap}</figcaption></figure>`});
    return h?`<div class="mc-figs">${h}</div>`:'';
  }
  function draw(){
    const c=C[i],n=Object.keys(st.done).length;
    st.last=i+1;save(st);
    nav.innerHTML=`<p class="mc-count">${n} of ${C.length} cards done</p><ol>${C.map((x,k)=>`<li><button type="button" data-go="${k}"${k===i?' aria-current="true"':''}><span>${st.done[k]?'✓':k+1}</span>${x.t}</button></li>`).join('')}</ol>`;
    card.innerHTML=`<header><p class="mc-n">Card ${i+1} of ${C.length}</p><h2>${c.t}</h2><p class="mc-take">${c.take}</p></header>
      <section><h3>Key points</h3><ul>${c.key.map(k=>`<li>${k}</li>`).join('')}</ul></section>
      ${c.table?`<table class="mc-tb"><caption>Normal adult aspirate differential (Table 7-1)</caption>${c.table.map((r,k)=>`<tr>${r.map(v=>k?`<td>${v}</td>`:`<th>${v}</th>`).join('')}</tr>`).join('')}</table>`:''}
      ${figs(c)}
      <div class="mc-pp"><p class="mc-pearl"><b>Pearl</b>${c.pearl}</p><p class="mc-pit"><b>Pitfall</b>${c.pit}</p></div>
      ${c.differ?`<p class="mc-differ"><b>Figures differ</b>${c.differ}</p>`:''}
      <section><h3>Check yourself</h3>${c.q.map((q,a)=>`<fieldset class="mc-q" data-q="${a}"><legend>${q[0]}</legend>${q[1].map((o,b)=>`<button type="button" data-a="${b}">${o}</button>`).join('')}<p class="mc-why" aria-live="polite"></p></fieldset>`).join('')}</section>
      <p class="mc-src">Source: Dacie and Lewis Practical Haematology, 12th ed. (2017), chapter 7, ${c.p}.</p>
      <div class="mc-act"><button type="button" class="btn" data-go="${i-1}"${i?'':' disabled'}>← Previous</button><button type="button" class="btn mc-done" aria-pressed="${!!st.done[i]}">${st.done[i]?'✓ Done':'Mark as done'}</button><button type="button" class="btn primary" data-go="${i+1}"${i<C.length-1?'':' disabled'}>Next →</button></div>`;
  }
  host.querySelector('.mc').addEventListener('click',e=>{
    const go=e.target.closest('[data-go]');
    if(go){i=+go.dataset.go;draw();card.scrollIntoView({block:'start'});return}
    if(e.target.closest('.mc-done')){if(st.done[i])delete st.done[i];else st.done[i]=1;save(st);draw();return}
    const z=e.target.closest('[data-src]');
    if(z){const f=z.closest('figure');lb.querySelector('img').src=z.dataset.src;lb.querySelector('img').alt=z.querySelector('img').alt;lb.querySelector('.mc-cap').innerHTML=f.querySelector('figcaption').innerHTML;lb.showModal();return}
    const a=e.target.closest('[data-a]');
    if(a){const f=a.closest('.mc-q'),q=C[i].q[+f.dataset.q],ok=+a.dataset.a===q[2];
      f.querySelectorAll('[data-a]').forEach(b=>{b.classList.remove('yes','no');if(+b.dataset.a===q[2])b.classList.add('yes')});
      if(!ok)a.classList.add('no');
      f.querySelector('.mc-why').textContent=(ok?'Correct. ':'Not quite. ')+q[3]}
  });
  draw();
  fetch('atlas.json').then(r=>r.json()).then(a=>{atlas=a;draw()}).catch(()=>{});
}
window.MarrowCards={mount,cards:C};
})();
