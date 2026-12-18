/* FlowEdu · Virtual flow cytometer (phase 2).
   The learner prepares a tube, builds a 4-colour panel, runs the instrument (3D flow cell + live dot plot),
   compensates spill-over by hand, gates by dragging, and reads the result. A voice coach (English / Egyptian Arabic)
   comments on each decision. Plain JS; three.js is loaded only when the Run step opens. */
(function(){'use strict';
if(window.VCyto)return;
const MAX=262144,POOL=40000,TARGET=20000;
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[].slice.call((r||document).querySelectorAll(s));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=n=>Math.round(n).toLocaleString('en-GB');
const pct=v=>(v*100).toFixed(1)+'%';
const SLOW=Math.min(screen.width,screen.height)<700||(navigator.hardwareConcurrency||8)<=4;

/* ---------- reagents ---------- */
const DYES=[
  {id:'FITC',name:'FITC',em:'525 nm',bright:1.0,col:'#3ddc84',stars:1},
  {id:'PE',name:'PE',em:'575 nm',bright:4.0,col:'#ffb020',stars:4},
  {id:'PC55',name:'PerCP-Cy5.5',em:'695 nm',bright:1.6,col:'#ff4d6d',stars:2},
  {id:'APC',name:'APC',em:'660 nm',bright:2.6,col:'#b06bff',stars:3}];
/* true spill-over: SPILL[from][to] (fraction of dye "from" light seen by detector "to") */
const SPILL=[[1,.22,.012,0],[.018,1,.14,.004],[0,.01,1,.06],[0,0,.04,1]];
/* the three values the learner sets by hand */
const CPAIRS=[{f:0,t:1,label:'FITC → PE'},{f:1,t:2,label:'PE → PerCP-Cy5.5'},{f:2,t:3,label:'PerCP-Cy5.5 → APC'}];
const MK=['CD45','CD34','CD117','HLA-DR','CD13','CD33','CD19','CD10','CD20','CD5','CD3','cCD3','CD7','CD11c','CD25','CD103','CD38','CD138','CD56'],NM=MK.length;
const MKINFO={CD45:'All white cells (leucocyte common antigen). Dim on blasts.',CD19:'B-cell lineage, from early precursors to mature B cells.',
  CD10:'Common ALL antigen; also on germinal-centre B cells and mature neutrophils.',CD34:'Stem cells and many blasts. Usually a dim antigen.',
  CD20:'Mature B cells (bright). Dim on CLL, absent on most B-lymphoblasts.',CD5:'T cells; aberrant on CLL and mantle cell lymphoma B cells.',
  CD3:'Surface CD3: mature T cells. Usually negative on T-lymphoblasts.',CD13:'Myeloid: blasts, promyelocytes, granulocytes and monocytes.',
  CD117:'KIT receptor: myeloblasts, promyelocytes and mast cells. Not on mature neutrophils.',CD33:'Myeloid: blasts, monocytes (bright) and granulocytes. Very bright in APL.',
  'HLA-DR':'Class II antigen: myeloblasts, monocytes and B cells. Typically absent in APL.',cCD3:'Cytoplasmic CD3: the defining T-lineage marker. The cells must be fixed and permeabilised.',
  CD7:'T and NK cells. Bright on T-lymphoblasts; sometimes aberrant on AML blasts.',CD11c:'Monocytes, granulocytes and NK cells. Bright on hairy cells.',
  CD25:'IL-2 receptor alpha: activated T cells and hairy cells.',CD103:'Integrin alpha E: hairy cells (bright). Rare on other B-cell neoplasms.',
  CD38:'Very bright on plasma cells; dimmer on precursors and activated cells.',CD138:'Syndecan-1: the most specific plasma-cell marker.',
  CD56:'NK cells. Aberrant on neoplastic plasma cells and some AML.'};
const mi=m=>MK.indexOf(m);

/* ---------- populations ---------- */
/* fsc/ssc are relative (0-1); ag are antigen copies in arbitrary units. kind: leu, debris, rbc */
const POPS={
  lymT:{name:'T lymphocytes',kind:'leu',col:'#4f9bff',fsc:.27,ssc:.065,ag:{CD45:9000,CD3:6000,cCD3:6000,CD5:5200,CD7:4200,CD38:300}},
  lymB:{name:'B lymphocytes',kind:'leu',col:'#33c3ff',fsc:.27,ssc:.065,ag:{CD45:8000,CD19:2600,CD20:7000,'HLA-DR':5000,CD38:300}},
  nk:{name:'NK cells',kind:'leu',col:'#7a8cff',fsc:.29,ssc:.08,ag:{CD45:8500,CD7:3500,CD56:3000,CD11c:900,CD38:1500}},
  mono:{name:'Monocytes',kind:'leu',col:'#2fd09a',fsc:.44,ssc:.2,ag:{CD45:6000,CD13:3200,CD33:6000,'HLA-DR':4500,CD11c:5000,CD38:900}},
  gran:{name:'Neutrophils',kind:'leu',col:'#ffb020',fsc:.49,ssc:.52,ag:{CD45:3000,CD13:4200,CD10:2600,CD33:1200,CD11c:2200}},
  eos:{name:'Eosinophils',kind:'leu',col:'#ff8a3d',fsc:.5,ssc:.66,ag:{CD45:5000,CD13:1500,CD33:900,CD11c:1500}},
  blast:{name:'B-lymphoblasts',kind:'leu',col:'#ff3b5c',fsc:.31,ssc:.075,ag:{CD45:550,CD19:2100,CD10:3600,CD34:950,CD20:60,'HLA-DR':5000,CD38:1600}},
  hgon:{name:'Haematogones',kind:'leu',col:'#ff8aa6',fsc:.27,ssc:.06,ag:{CD45:2600,CD19:2200,CD10:2400,CD34:300,CD20:1200,'HLA-DR':4000,CD38:2500}},
  nrbc:{name:'Nucleated red cells',kind:'leu',col:'#9b5f6a',fsc:.25,ssc:.05,ag:{}},
  cll:{name:'CLL cells',kind:'leu',col:'#ff3b5c',fsc:.25,ssc:.055,ag:{CD45:7500,CD19:1900,CD5:950,CD20:650,'HLA-DR':4000}},
  myb:{name:'Myeloblasts',kind:'leu',col:'#ff3b5c',fsc:.33,ssc:.1,ag:{CD45:700,CD34:2200,CD117:1600,'HLA-DR':3800,CD13:1800,CD33:2400,CD38:1200}},
  apl:{name:'Abnormal promyelocytes',kind:'leu',col:'#ff3b5c',fsc:.45,ssc:.42,ag:{CD45:1100,CD33:9000,CD13:1600,CD117:900,CD38:1000}},
  tbl:{name:'T-lymphoblasts',kind:'leu',col:'#ff3b5c',fsc:.3,ssc:.07,ag:{CD45:1400,cCD3:3500,CD7:8000,CD5:2500,CD34:900,CD10:500,CD38:1500}},
  hcl:{name:'Hairy cells',kind:'leu',col:'#ff3b5c',fsc:.38,ssc:.14,ag:{CD45:11000,CD19:3000,CD20:12000,CD11c:9000,CD25:2500,CD103:2200,'HLA-DR':5000}},
  pc:{name:'Plasma cells (clonal)',kind:'leu',col:'#ff3b5c',fsc:.4,ssc:.13,ag:{CD45:120,CD38:12000,CD138:5000,CD56:3500}},
  debris:{name:'Debris and platelets',kind:'debris',col:'#7d8799',fsc:.04,ssc:.03,ag:{}},
  rbc:{name:'Red cells (not lysed)',kind:'rbc',col:'#c0392b',fsc:.22,ssc:.045,ag:{}}};
/* Cases. ar = [title, story] in Egyptian Arabic for on-screen text. coach = case hint line (English text; Arabic audio to come).
   Marker patterns of the new cases are teaching approximations, pending Dr Abeer's review. */
const SAMPLES=[
  {id:'ball',title:'Bone marrow · child, 4 years',story:'Pallor, bone pain and bruising for three weeks. Blood film shows blasts.',
   ar:['نخاع عظم · طفل، 4 سنين','شحوب وألم في العضم وكدمات من 3 أسابيع. في الـ blood film فيه blasts.'],
   mix:{blast:.46,hgon:.03,lymT:.08,lymB:.02,mono:.04,gran:.27,nrbc:.07,eos:.01,nk:.02},target:['blast'],targetName:'the blasts',
   need:[['CD19'],['CD10','CD34']],needTxt:'a B-lineage marker (CD19) and an immaturity marker (CD10 or CD34)',
   ideal:'CD45 · CD19 · CD10 · CD34',dx:'ball'},
  {id:'aml',title:'Bone marrow · woman, 58 years',story:'Fever, gum bleeding and tiredness for two weeks. Cytopenias from marrow failure: Hb 8.1 g/dL, platelets 45 × 10⁹/L, neutrophils 1.7 × 10⁹/L; the white count is raised (28 × 10⁹/L) by circulating blasts (WHO 5th ed. 2022, p361). The marrow is full of blasts, a few with Auer rods.',
   ar:['نخاع عظم · ست، 58 سنة','سخونية ونزيف من اللثة وتعب من أسبوعين. نقص في الخلايا بسبب فشل النخاع: Hb 8.1 g/dL، صفايح 45 × 10⁹/L، neutrophils 1.7 × 10⁹/L؛ والكرات البيضا عالية (28 × 10⁹/L) بسبب الـ blasts في الدم (WHO 5th ed. 2022، ص 361). والنخاع مليان blasts، وفي شوية منهم Auer rods.'],
   mix:{myb:.55,gran:.12,mono:.03,lymT:.1,lymB:.02,nk:.02,nrbc:.15,eos:.01},target:['myb'],targetName:'the blasts',
   need:[['CD13','CD33','CD117'],['CD34','CD117','HLA-DR']],needTxt:'a myeloid marker (CD13, CD33 or CD117) and an immaturity marker (CD34, CD117 or HLA-DR)',
   ideal:'CD45 · CD34 · CD117 · CD33',dx:'aml',coach:'c32'},
  {id:'apl',title:'Bone marrow · woman, 32 years',story:'Gum bleeding and large bruises. Low fibrinogen and high D-dimer (DIC). Heavily granular cells, some with bundles of Auer rods.',
   ar:['نخاع عظم · ست، 32 سنة','نزيف من اللثة وكدمات كبيرة. الفيبرينوجين واطي والـ D-dimer عالي (DIC). خلايا مليانة حبيبات، وفي منها حزم Auer rods.'],
   mix:{apl:.72,gran:.05,mono:.01,lymT:.1,lymB:.02,nk:.02,nrbc:.07,eos:.01},target:['apl'],targetName:'the abnormal promyelocytes',
   need:[['CD33','CD13','CD117'],['HLA-DR','CD34']],needTxt:'a myeloid marker (CD33 or CD13) and HLA-DR or CD34, to show they are absent',
   ideal:'CD45 · CD33 · CD34 · HLA-DR',dx:'apl',coach:'c33',okCoach:'c37'},
  {id:'tall',title:'Peripheral blood · boy, 15 years',story:'Breathlessness and a mediastinal mass on the chest X-ray. White cells 180 × 10⁹/L, mostly blasts.',
   ar:['دم طرفي · ولد، 15 سنة','نهجان وكتلة في المنصف في أشعة الصدر. الكرات البيضا 180 × 10⁹/L، ومعظمها blasts.'],
   mix:{tbl:.72,lymT:.06,lymB:.01,nk:.01,mono:.03,gran:.17},target:['tbl'],targetName:'the blasts',
   need:[['cCD3'],['CD7','CD5']],needTxt:'cytoplasmic CD3 (cCD3, the T-lineage marker) and CD7 or CD5',
   ideal:'CD45 · cCD3 · CD7 · CD34',dx:'tall',coach:'c34'},
  {id:'cll',title:'Peripheral blood · man, 68 years',story:'Routine count: lymphocytes 38 × 10⁹/L. Small lymph nodes in the neck. Smudge cells on the film.',
   ar:['دم طرفي · راجل، 68 سنة','عدّ دم روتيني: الـ lymphocytes ‏38 × 10⁹/L. غدد ليمفاوية صغيرة في الرقبة، وsmudge cells في الفيلم.'],
   mix:{cll:.8,lymT:.06,nk:.02,mono:.03,gran:.09},target:['cll'],targetName:'the abnormal lymphocytes',
   need:[['CD19'],['CD5']],needTxt:'a B-cell marker (CD19) and CD5',ideal:'CD45 · CD19 · CD5 · CD20',dx:'cll'},
  {id:'hcl',title:'Peripheral blood · man, 52 years',story:'Massive spleen, pancytopenia and almost no monocytes. Dry tap on marrow aspiration. Cells with hair-like projections on the film.',
   ar:['دم طرفي · راجل، 52 سنة','طحال كبير جداً، ونقص في كل الخلايا، والـ monocytes تقريباً مش موجودة. سحب النخاع طلع dry tap. خلايا ليها بروزات زي الشعر في الفيلم.'],
   mix:{hcl:.35,lymT:.2,lymB:.03,nk:.05,gran:.35,eos:.02},target:['hcl'],targetName:'the hairy cells',
   need:[['CD19','CD20'],['CD103','CD25','CD11c']],needTxt:'a B-cell marker (CD19 or CD20) and a hairy-cell marker (CD103, CD25 or CD11c)',
   ideal:'CD45 · CD19 · CD103 · CD25 (or CD11c)',dx:'hcl',coach:'c35'},
  {id:'pcm',title:'Bone marrow · man, 66 years',story:'Back pain, anaemia, high calcium and a monoclonal band on serum protein electrophoresis.',
   ar:['نخاع عظم · راجل، 66 سنة','ألم في الضهر، وأنيميا، وكالسيوم عالي، وband وحيدة النسيلة (monoclonal) في الـ serum protein electrophoresis.'],
   mix:{pc:.3,gran:.38,lymT:.1,lymB:.03,mono:.04,nk:.02,nrbc:.05,eos:.02},target:['pc'],targetName:'the plasma cells',
   need:[['CD38','CD138'],['CD56','CD19']],needTxt:'plasma-cell markers (CD38 or CD138) and an aberrancy marker (CD56 or CD19)',
   ideal:'CD45 · CD38 · CD138 · CD56',dx:'pcm',coach:'c36'},
  {id:'norm',title:'Peripheral blood · healthy donor',story:'Training sample from a healthy adult. Can you prove it is normal?',
   ar:['دم طرفي · متبرع سليم','عينة تدريب من شخص بالغ سليم. تقدر تثبت إنها طبيعية؟'],
   mix:{lymT:.2,lymB:.04,nk:.04,mono:.07,gran:.62,eos:.03},target:['lymT','lymB','nk'],targetName:'the lymphocytes',
   need:[['CD3','CD19']],needTxt:'T- and B-cell markers (CD3, CD19)',ideal:'CD45 · CD3 · CD19 · CD13',dx:'norm'}];
const DX=[
  {id:'ball',t:'B-lymphoblastic leukaemia',why:'CD45 dim blasts with low SSC that carry CD19 with CD10 and CD34, and lack CD20: immature B cells (common B-ALL pattern).'},
  {id:'tall',t:'T-lymphoblastic leukaemia',why:'CD45 dim blasts that carry cytoplasmic CD3 and bright CD7 (often CD5, CD34 or CD1a) but lack surface CD3 and B markers. Often a mediastinal mass.'},
  {id:'aml',t:'Acute myeloid leukaemia',why:'CD45 dim, low-SSC blasts with CD34, CD117 and HLA-DR plus myeloid CD13/CD33, and no B or T lineage markers. Confirm myeloid lineage with MPO.'},
  {id:'apl',t:'Acute promyelocytic leukaemia',why:'High-SSC cells with bright homogeneous CD33; CD117 usually positive (variable intensity), but CD34 and HLA-DR negative (Bain, Leukaemia Diagnosis 5e, p151–152; Dacie and Lewis 12e, p338; WHO 5th ed. 2022, p269): abnormal promyelocytes. An emergency (DIC): start ATRA at once and confirm PML::RARA, t(15;17).'},
  {id:'cll',t:'Chronic lymphocytic leukaemia',why:'A monotonous small B-cell population, CD19+ with aberrant CD5 and dim CD20, CD10 negative. In practice add CD23, CD200 and light chains.'},
  {id:'mcl',t:'Mantle cell lymphoma',why:'Also CD5+ B cells, but CD20 is bright and CD23 is usually negative. Confirm with cyclin D1 or t(11;14).'},
  {id:'hcl',t:'Hairy cell leukaemia',why:'Large B cells (CD19, bright CD20) with bright CD11c, CD25 and CD103, and very few monocytes. Confirm with annexin A1 or BRAF V600E.'},
  {id:'pcm',t:'Plasma cell myeloma',why:'CD45-negative cells with very bright CD38 and CD138 (plasma cells), aberrant CD56 and loss of CD19. Confirm clonality with cytoplasmic kappa or lambda.'},
  {id:'norm',t:'No abnormal population (normal)',why:'Normal proportions: neutrophils, monocytes, T cells more than B cells, all with their expected maturation pattern.'}];

/* ---------- voice coach ---------- */
const LINES={"c01":["Welcome to the virtual cytometer. You will prepare a sample, run it, gate it and compensate it yourself. I will comment on each decision.","أهلاً بيك في السيتومتر الافتراضي. إنت اللي هتحضّر العينة، وتشغّلها، وتعمل الـ gating والـ compensation بنفسك، وأنا هعلّق على كل قرار."],
"c02":["Start by choosing a sample. Each one hides a different story.","ابدأ باختيار العينة. كل عينة وراها حكاية مختلفة."],
"c03":["You skipped red cell lysis. Red cells outnumber white cells about a thousand to one, so they will flood the plot.","إنت ما عملتش lysis لكرات الدم الحمرا. الكرات الحمرا أكتر من البيضا حوالي ألف مرة، فهتغرق الرسمة."],
"c04":["Good. Lysis removes the red cells, so the white cells can be seen.","كويس. الـ lysis بيشيل الكرات الحمرا، فالكرات البيضا تبان."],
"c05":["Without a wash, free antibody stays in the tube, and negative cells look brighter than they really are.","من غير wash، الأجسام المضادة الحرة بتفضل في الأنبوبة، والخلايا السالبة بتبان أنور من حقيقتها."],
"c06":["Your panel has no CD45. Without it you cannot separate blasts from mature white cells. Add CD45.","الـ panel بتاعك مفيهوش CD45. من غيره مش هتقدر تفرّق الـ blasts عن الكرات البيضا الناضجة. ضيف CD45."],
"c07":["You put a dim antigen on a dim dye. Weak antigens need bright dyes, such as PE or APC.","إنت حطيت antigen ضعيف على صبغة ضعيفة. الـ antigens الضعيفة محتاجة صبغات قوية زي PE أو APC."],
"c08":["This is a well designed panel. Bright dyes carry the weak antigens, and CD45 is there for gating.","الـ panel ده متصمم كويس. الصبغات القوية شايلة الـ antigens الضعيفة، و CD45 موجود للـ gating."],
"c09":["This panel cannot answer the question for this sample. Think about which lineage markers you need.","الـ panel ده مش هيجاوب على سؤال العينة دي. فكّر محتاج markers لأنهي lineage."],
"c10":["The sample is running. Watch each cell cross the laser, and see its dot appear on the plot.","العينة شغالة. بص على كل خلية وهي بتعدّي قدام الليزر، وشوف النقطة بتاعتها وهي بتظهر على الرسمة."],
"c11":["The threshold is too low. Debris and noise are being counted as cells.","الـ threshold واطي قوي. الفتافيت والـ noise بيتحسبوا على إنهم خلايا."],
"c12":["The threshold is too high. Small cells, like lymphocytes, are being lost.","الـ threshold عالي قوي. الخلايا الصغيرة زي الـ lymphocytes بتضيع."],
"c13":["The voltage is too high. Cells are piling up at the top edge of the scale. They are off scale.","الـ voltage عالي قوي. الخلايا متكوّمة على الحافة العليا للمقياس، يعني off scale."],
"c14":["The voltage is too low. Everything is squeezed against zero, so you cannot tell the populations apart.","الـ voltage واطي قوي. كل حاجة لازقة في الصفر، ومش هتعرف تفرّق بين المجموعات."],
"c15":["High flow rate. The core stream widens, cells pass together, so you get more doublets and broader clusters.","الـ flow rate عالي. الـ core stream بيوسع، والخلايا بتعدّي مع بعض، فبيزيد الـ doublets والمجموعات بتفرش."],
"c16":["Settings look good. The populations are on scale and well separated.","الإعدادات كويسة. المجموعات جوه المقياس ومنفصلة عن بعض."],
"c17":["Tap any cell in the stream to follow it. Its dot will flash on the plot when it crosses the laser.","دوس على أي خلية في التيار عشان تتابعها. النقطة بتاعتها هتنوّر على الرسمة لما تعدّي الليزر."],
"c18":["Acquisition complete. Twenty thousand events are saved. Now let us gate.","خلصنا التجميع. عشرين ألف event اتسجلوا. يلا نعمل gating."],
"c19":["Draw a gate by dragging on the plot. Drag inside it to move it, and drag a corner to resize it.","ارسم الـ gate بإنك تسحب على الرسمة. اسحب من جوه عشان تحركه، واسحب من الركن عشان تكبّره أو تصغّره."],
"c20":["Your first gate includes debris in the bottom left corner. Move it up, away from the axis.","الـ gate الأولاني فيه فتافيت في الركن اللي تحت على الشمال. طلّعه بعيد عن المحور."],
"c21":["Your gate is cutting off part of the white cells. Make it wider.","الـ gate بتاعك قاطع جزء من الكرات البيضا. وسّعه شوية."],
"c22":["Your singlet gate still contains doublets. Keep only the diagonal.","الـ singlet gate لسه فيه doublets. خلي بس الخط القطري."],
"c23":["Excellent gate. Most of the target cells are in, and very few others.","gate ممتاز. معظم الخلايا المطلوبة جوه، وخلايا تانية قليلة جداً."],
"c24":["Your gate is not pure. It contains many normal cells. Tighten it.","الـ gate مش نضيف، فيه خلايا طبيعية كتير. ضيّقه."],
"c25":["You are missing a large part of the target population. Enlarge the gate.","إنت سايب جزء كبير من المجموعة المطلوبة برّه. كبّر الـ gate."],
"c26":["Each dye leaks some light into its neighbour's detector. Move the slider until the positive population stands straight.","كل صبغة بتسرّب شوية نور لكاشف الصبغة اللي جنبها. حرّك المؤشر لحد ما المجموعة الموجبة تقف مستقيمة."],
"c27":["Under-compensated. The positive population still leans upwards into the other channel.","under-compensated. المجموعة الموجبة لسه مايلة لفوق في القناة التانية."],
"c28":["Over-compensated. The population is pushed below the negatives. Reduce the value.","over-compensated. المجموعة نزلت تحت السالبين. قلّل القيمة."],
"c29":["Correct. The medians of the positive and negative populations now line up.","مظبوط. الـ median بتاع الموجب والسالب بقوا على نفس الخط."],
"c30":["Correct diagnosis. You prepared, ran, gated and read this sample yourself.","تشخيص صح. إنت حضّرت العينة وشغّلتها وعملت gating وقريتها بنفسك."],
"c31":["Not quite. Look again at which markers the gated cells carry.","مش بالظبط. بص تاني على الـ markers اللي على الخلايا اللي عملتلها gate."],
/* new case hints (2026-12-16): English audio not made yet, Arabic to be recorded by the user (see project-files vcyto/coach-lines-c32-c37.md) */
"c32":["This marrow is full of blasts. Find their lineage: myeloid markers such as CD13, CD33 and CD117, with CD34 for immaturity.","النخاع ده مليان blasts. اعرف هما من أنهي lineage: markers الـ myeloid زي CD13 وCD33 وCD117، ومعاهم CD34 للـ immaturity."],
"c33":["Bleeding with DIC is a warning sign. Look at the side scatter, and check whether CD34 and HLA-DR are present or absent.","النزيف مع الـ DIC علامة خطر. بص على الـ side scatter، وشوف CD34 وHLA-DR موجودين ولا مش موجودين."],
"c34":["A mediastinal mass in a teenager. The T-lineage marker is cytoplasmic CD3, so the cells must be permeabilised. Add CD7 too.","كتلة في المنصف عند مراهق. الـ marker بتاع الـ T-lineage هو الـ CD3 اللي جوه السيتوبلازم، فلازم نعمل permeabilisation للخلايا. وضيف CD7 كمان."],
"c35":["Notice the missing monocytes. Use a B-cell marker with the hairy-cell trio: CD11c, CD25 and CD103.","خد بالك إن الـ monocytes مش موجودة. استخدم marker للـ B cells ومعاه التلاتي بتاع الـ hairy cell: CD11c وCD25 وCD103."],
"c36":["Plasma cells lose CD45. Use CD38 and CD138 to find them, and CD56 or CD19 to show that they are abnormal.","الـ plasma cells بتفقد الـ CD45. استخدم CD38 وCD138 عشان تلاقيهم، وCD56 أو CD19 عشان تثبت إنهم مش طبيعيين."],
"c37":["Correct. This is acute promyelocytic leukaemia, a medical emergency. Start ATRA at once, even before the genetic result.","صح. ده acute promyelocytic leukaemia، وده طوارئ. ابدأ ATRA فوراً، حتى قبل ما نتيجة الجينات تطلع."]};
const Coach={mode:'en',au:null,last:{},packs:{},cur:null,
  init(){let m=null;try{m=localStorage.getItem('vc_voice')}catch(e){}if(!m){const f=window.__fea;m=f&&f.lang==='eg'?'eg':'en'}this.mode=m;this.btn()},
  btn(){const b=$('#vcvoice');if(!b)return;const n=innerWidth<640;b.textContent=this.mode==='off'?(n?'🔇':'🔇 Coach: muted'):this.mode==='eg'?(n?'🔊 EG':'🔊 Coach: Egyptian'):(n?'🔊 EN':'🔊 Coach: English');b.title='Voice coach: English, Egyptian Arabic or muted';b.setAttribute('aria-pressed',this.mode!=='off')},
  cycle(){this.mode=this.mode==='en'?'eg':this.mode==='eg'?'off':'en';try{localStorage.setItem('vc_voice',this.mode)}catch(e){}this.btn();if(this.mode==='off')this.stopAudio();else if(this.cur)this.say(this.cur,1)},
  pack(L){if(this.packs[L])return this.packs[L];return this.packs[L]=fetch(L==='eg'?'vcyto-audio-eg.json':'vcyto-audio.json').then(r=>r.ok?r.json():{}).catch(()=>({}))},
  stopAudio(){if(this.au){try{this.au.pause()}catch(e){}this.au=null}},
  say(id,force){const L=LINES[id];if(!L)return;if(Demo.on&&force!=='demo')return;const now=performance.now();if(!force&&this.last[id]&&now-this.last[id]<15000&&this.cur===id)return;this.last[id]=now;this.cur=id;
    const box=$('#vccoach');if(!box)return;const ar=this.mode==='eg';const p=box.querySelector('p');p.textContent=L[0];p.dir='ltr';box.classList.remove('pop');void box.offsetWidth;box.classList.add('on','pop');box.dataset.id=id;clearTimeout(this.hT);const hide=ms=>{clearTimeout(this.hT);this.hT=setTimeout(()=>{if(this.cur===id&&!box.classList.contains('talk'))box.classList.remove('on')},ms)};this.hide=hide;hide(12000);
    this.stopAudio();if(this.mode==='off'||window.__vcmute)return;const lang=ar?'eg':'en';
    this.pack(lang).then(d=>{if(this.cur!==id||this.mode==='off')return;const b=d&&d[id];if(!b){if(ar)box.querySelector('small').textContent='Arabic voice for this line is not recorded yet';return}box.querySelector('small').textContent='';
      const a=new Audio('data:audio/mpeg;base64,'+b);this.au=a;box.classList.add('talk');clearTimeout(this.hT);a.onended=a.onpause=()=>{box.classList.remove('talk');this.hide(5000)};a.play().catch(()=>box.classList.remove('talk'))})}};

/* ---------- random ---------- */
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gauss(R){let u=0,v=0;while(u===0)u=R();v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}

/* ---------- state ---------- */
const st={stage:0,reached:0,sample:null,panel:[null,null,null,null],lyse:true,wash:true,
  flow:1,thr:9000,sv:50,fv:50,comp:[0,0,0],compOk:[false,false,false],
  pool:null,ptr:0,done:false,running:false,gates:[null,null,null],gtool:['rect','rect','rect'],q:[.42,.42],p4:[null,null],reveal:false,back:false,
  dxPick:null,said:{},vis:[1,0,0,0,0]};

/* ---------- event pool (true values) ---------- */
function makePool(){const S=st.sample,R=rng(1234+SAMPLES.indexOf(S)*77+st.flow*13);
  const mix=Object.assign({},S.mix);mix.debris=.25;if(!st.lyse)mix.rbc=7.5;
  const keys=Object.keys(mix),tot=keys.reduce((s,k)=>s+mix[k],0),cum=[];let c=0;keys.forEach(k=>{c+=mix[k]/tot;cum.push(c)});
  const N=POOL,pop=new Uint8Array(N),dbl=new Uint8Array(N),fsc=new Float32Array(N),ssc=new Float32Array(N),ag=new Float32Array(N*NM),nz=new Float32Array(N*8),pid=keys.map(k=>Object.keys(POPS).indexOf(k));
  const dblRate=[.02,.05,.14][st.flow],cvw=[1,1.15,1.6][st.flow];
  const PK=Object.keys(POPS);
  for(let i=0;i<N;i++){const r=R();let j=0;while(j<cum.length-1&&r>cum[j])j++;const p=POPS[keys[j]];pop[i]=pid[j];
    const isD=p.kind!=='debris'&&R()<dblRate;dbl[i]=isD?1:0;
    const sz=p.kind==='debris'?Math.exp(.55*gauss(R)):Math.exp(.09*cvw*gauss(R));
    fsc[i]=p.fsc*sz*(isD?1.95:1);ssc[i]=p.ssc*Math.exp((p.kind==='debris'?.5:.14*cvw)*gauss(R))*(isD?1.8:1);
    for(let m=0;m<NM;m++){const a=p.ag[MK[m]]||0;ag[i*NM+m]=a?a*Math.exp(.32*cvw*gauss(R))*(isD?1.9:1):0}for(let m=0;m<8;m++)nz[i*8+m]=gauss(R)}
  st.pool={N,pop,dbl,fsc,ssc,ag,nz,PK,R2:rng(99)};st.ptr=Math.min(st.ptr,N);measure()}

/* ---------- instrument: measured values for the current settings ---------- */
let M=null,CINV=null;
function compMatrix(){const S=SPILL.map(r=>r.slice());CPAIRS.forEach((p,i)=>{S[p.f][p.t]=st.comp[i]/100});return invert(S)}
function invert(A){const n=4,a=A.map((r,i)=>r.concat([0,0,0,0].map((_,j)=>i===j?1:0)));
  for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(a[r][i])>Math.abs(a[p][i]))p=r;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];for(let j=0;j<2*n;j++)a[i][j]/=d;
    for(let r=0;r<n;r++)if(r!==i){const f=a[r][i];for(let j=0;j<2*n;j++)a[r][j]-=f*a[i][j]}}return a.map(r=>r.slice(n))}
function measure(){const P=st.pool;if(!P)return;const N=P.N;if(!M||M.N!==N)M={N,fa:new Float32Array(N),fh:new Float32Array(N),sa:new Float32Array(N),raw:new Float32Array(N*4),c:new Float32Array(N*4),pass:new Uint8Array(N),rec:new Int32Array(N)};
  const gS=Math.pow(10,(st.sv-50)/40),gF=Math.pow(10,(st.fv-50)/30),bg=st.wash?0:220,cvw=[1,1.15,1.6][st.flow];
  const chan=st.panel.map(m=>m==null?-1:mi(m));
  for(let i=0;i<N;i++){const fs=P.fsc[i],ss=P.ssc[i],d=P.dbl[i];
    const fa=Math.min(MAX,fs*170000*gS*(1+.03*P.nz[i*8+7]));const fh=Math.min(MAX,fs*170000*gS*(d?.56:.93)*(1+.035*P.nz[i*8+6]));
    M.fa[i]=fa;M.fh[i]=fh;M.sa[i]=Math.min(MAX,ss*210000*gS*(1+.04*P.nz[i*8+5]));
    const T=[0,0,0,0];for(let c=0;c<4;c++){const m=chan[c];T[c]=(m>=0?P.ag[i*NM+m]*DYES[c].bright:0)+35+170*ss+(m>=0?bg:0)}
    for(let c=0;c<4;c++){let o=0;for(let k=0;k<4;k++)o+=T[k]*SPILL[k][c];o*=gF;o=o*(1+.06*cvw*P.nz[i*8+c])+Math.sqrt(o)*1.4*P.nz[i*8+((c+3)&7)]+18*P.nz[i*8+((c+4)&7)];M.raw[i*4+c]=Math.min(MAX,o)}}
  recomp();threshold()}
function recomp(){CINV=compMatrix();const N=M.N;for(let i=0;i<N;i++){for(let c=0;c<4;c++){let v=0;for(let k=0;k<4;k++)v+=M.raw[i*4+k]*CINV[k][c];M.c[i*4+c]=v}}}
function threshold(){let n=0;for(let i=0;i<M.N;i++){const ok=M.fh[i]>=st.thr;M.pass[i]=ok?1:0;if(ok)M.rec[n++]=i}M.nrec=n}
/* recorded events so far (indices) */
function recorded(){const out=[];const lim=st.ptr;for(let j=0;j<M.nrec&&out.length<TARGET;j++){const i=M.rec[j];if(i>=lim)break;out.push(i)}return out}

/* ---------- scales ---------- */
const AW=150,AL=Math.asinh(-800/AW),AH=Math.asinh(MAX/AW);
const bx=v=>(Math.asinh(v/AW)-AL)/(AH-AL);
const ibx=u=>AW*Math.sinh(u*(AH-AL)+AL);
const lin=v=>v/MAX;
/* parameter accessors: return display coordinate 0-1 */
function param(id){if(id==='FSC-A')return{n:'FSC-A',lin:1,f:i=>lin(M.fa[i])};if(id==='FSC-H')return{n:'FSC-H',lin:1,f:i=>lin(M.fh[i])};if(id==='SSC-A')return{n:'SSC-A',lin:1,f:i=>lin(M.sa[i])};
  const c=st.panel.indexOf(id);if(c<0)return null;return{n:id+' '+DYES[c].name,c,col:DYES[c].col,f:i=>bx(M.c[i*4+c])}}
function rawParam(c){return{n:DYES[c].name+' (uncompensated)',c,f:i=>bx(M.raw[i*4+c])}}

/* ---------- plots ---------- */
const CMAP=(()=>{const s=[[0,[40,60,200]],[.25,[0,170,255]],[.5,[40,220,120]],[.75,[255,220,0]],[1,[255,40,40]]],o=[];for(let i=0;i<256;i++){const t=i/255;let k=0;while(k<s.length-2&&t>s[k+1][0])k++;const a=s[k],b=s[k+1],u=(t-a[0])/(b[0]-a[0]);o.push(a[1].map((v,j)=>Math.round(v+(b[1][j]-v)*u)))}return o})();
const PKC={};Object.keys(POPS).forEach(k=>{const h=POPS[k].col;PKC[k]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]});
function Plot(cv,opt){this.cv=cv;this.o=opt||{};this.ml=46;this.mb=36;this.mt=8;this.mr=10;this.dpr=Math.min(2,devicePixelRatio||1)}
Plot.prototype.size=function(){const r=this.cv.getBoundingClientRect();const w=Math.max(120,r.width|0),h=Math.max(120,r.height|0);if(this.w!==w||this.h!==h){this.w=w;this.h=h;this.cv.width=w*this.dpr;this.cv.height=h*this.dpr}this.pw=this.w-this.ml-this.mr;this.ph=this.h-this.mt-this.mb};
Plot.prototype.toPx=function(x,y){return[this.ml+x*this.pw,this.mt+(1-y)*this.ph]};
Plot.prototype.toU=function(px,py){return[(px-this.ml)/this.pw,1-(py-this.mt)/this.ph]};
Plot.prototype.draw=function(idx,X,Y,o){o=o||{};this.size();const g=this.cv.getContext('2d'),d=this.dpr;g.setTransform(d,0,0,d,0,0);
  g.fillStyle='#0a1220';g.fillRect(0,0,this.w,this.h);g.fillStyle='#050a14';g.fillRect(this.ml,this.mt,this.pw,this.ph);
  const bw=Math.max(1,Math.round(this.pw*d/1.6)),bh=Math.max(1,Math.round(this.ph*d/1.6));
  const nb=bw*bh;if(!this.bf||this.bf.n!==nb){this.bf={n:nb,cnt:new Uint16Array(nb),cr:null,hi:null,im:null}}const B=this.bf;B.cnt.fill(0);
  if(o.reveal){if(!B.cr)B.cr=new Float32Array(nb*3);else B.cr.fill(0)}if(o.hi){if(!B.hi)B.hi=new Uint8Array(nb);else B.hi.fill(0)}
  const cnt=B.cnt,cr=o.reveal?B.cr:null,hi=o.hi?B.hi:null;let mx=1;const P=st.pool;
  for(let j=0;j<idx.length;j++){const i=idx[j];const x=X.f(i),y=Y.f(i);const bxi=Math.floor(clamp(x,0,.9999)*bw),byi=Math.floor((1-clamp(y,0,.9999))*bh);if(x<-.02||y<-.02)continue;const b=byi*bw+bxi;const v=++cnt[b];if(v>mx)mx=v;
    if(cr){const c=PKC[P.PK[P.pop[i]]];cr[b*3]+=c[0];cr[b*3+1]+=c[1];cr[b*3+2]+=c[2]}if(hi&&o.hi(i))hi[b]=1}
  if(!B.im||B.im.width!==bw||B.im.height!==bh)B.im=g.createImageData(bw,bh);const im=B.im,D=im.data,lm=Math.log(mx+1);D.fill(0);
  for(let b=0;b<bw*bh;b++){const v=cnt[b];if(!v)continue;let r,gg,bb;if(hi&&hi[b]){r=255;gg=60;bb=230}else if(cr){r=cr[b*3]/v;gg=cr[b*3+1]/v;bb=cr[b*3+2]/v}else{const c=CMAP[Math.min(255,Math.round(255*Math.log(v+1)/lm*1.05))];r=c[0];gg=c[1];bb=c[2]}D[b*4]=r;D[b*4+1]=gg;D[b*4+2]=bb;D[b*4+3]=255}
  if(!this.tmp)this.tmp=document.createElement('canvas');const t=this.tmp;t.width=bw;t.height=bh;t.getContext('2d').putImageData(im,0,0);
  g.imageSmoothingEnabled=false;g.drawImage(t,this.ml,this.mt,this.pw,this.ph);
  this.axes(g,X,Y);if(o.after)o.after(g,this)};
Plot.prototype.axes=function(g,X,Y){g.strokeStyle='#38496a';g.lineWidth=1;g.strokeRect(this.ml+.5,this.mt+.5,this.pw,this.ph);g.fillStyle='#9fb0cc';g.font='10px system-ui,sans-serif';
  const tick=(p,isX)=>{const T=p.lin?[[0,'0'],[50000,'50k'],[100000,'100k'],[150000,'150k'],[200000,'200k'],[250000,'250k']].map(a=>[a[0]/MAX,a[1]]):[[0,'0'],[1000,'10³'],[10000,'10⁴'],[100000,'10⁵']].map(a=>[bx(a[0]),a[1]]);
    T.forEach(([u,l])=>{if(isX){const x=this.ml+u*this.pw;g.fillRect(x,this.mt+this.ph,1,4);g.textAlign='center';g.fillText(l,x,this.mt+this.ph+14)}else{const y=this.mt+(1-u)*this.ph;g.fillRect(this.ml-4,y,4,1);g.textAlign='right';g.fillText(l,this.ml-6,y+3)}})};
  tick(X,1);tick(Y,0);g.font='600 11px system-ui,sans-serif';g.fillStyle=X.col||'#d4deef';g.textAlign='center';g.fillText(X.n,this.ml+this.pw/2,this.h-4);
  g.save();g.translate(11,this.mt+this.ph/2);g.rotate(-Math.PI/2);g.fillStyle=Y.col||'#d4deef';g.fillText(Y.n,0,0);g.restore()};

/* ---------- gates ---------- */
function inGate(G,x,y){if(!G)return true;if(G.t==='rect')return x>=G.x0&&x<=G.x1&&y>=G.y0&&y<=G.y1;
  const p=G.pts;let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function drawGate(g,pl,G,label,col){if(!G)return;g.save();g.strokeStyle=col||'#ffd36b';g.lineWidth=2;g.setLineDash([6,3]);g.fillStyle='rgba(255,211,107,.08)';g.beginPath();
  if(G.t==='rect'){const a=pl.toPx(G.x0,G.y1),b=pl.toPx(G.x1,G.y0);g.rect(a[0],a[1],b[0]-a[0],b[1]-a[1])}else{G.pts.forEach((p,k)=>{const q=pl.toPx(p[0],p[1]);k?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath()}
  g.fill();g.stroke();g.setLineDash([]);
  if(G.t==='rect'){g.fillStyle=col||'#ffd36b';[[G.x0,G.y0],[G.x1,G.y0],[G.x0,G.y1],[G.x1,G.y1]].forEach(c=>{const q=pl.toPx(c[0],c[1]);g.fillRect(q[0]-5,q[1]-5,10,10)})}
  if(label){const q=G.t==='rect'?pl.toPx(G.x0,G.y1):pl.toPx(G.pts[0][0],G.pts[0][1]);g.font='700 11px system-ui,sans-serif';g.fillStyle=col||'#ffd36b';g.textAlign='left';g.fillText(label,q[0]+3,q[1]-5)}g.restore()}


/* ====================================================================== UI */
const CSS=`
#vcov{position:fixed;inset:0;z-index:2147483300;background:rgba(4,7,14,.86);display:none;font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#e8eefb}
#vcov.on{display:flex}#vcw{position:relative;flex:1;min-width:0;max-width:100%;display:flex;flex-direction:column;background:#0b1322;min-height:0}
#vcov{height:100vh;height:100dvh}#vcw{overflow:hidden}
@media(max-height:500px){#vctask .now,#vctask ul{display:none}#vctask{padding:4px 10px}#vcw>header{padding:4px 8px}#vccoach p{font-size:12.5px}#vcdemo .lb{display:none}#vcdemo p{font-size:13px;margin-top:2px}#vcdemo{padding:4px 10px}}
#vcw>header{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid #223049;background:#0d1729;flex-wrap:wrap}
#vcw>header .tt{font-weight:800;font-size:15px;color:#fff;white-space:nowrap}#vcw>header .tt i{font-style:normal;color:#ff8aa6;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-right:6px}
#vcsteps{display:flex;gap:4px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}#vcsteps::-webkit-scrollbar{display:none}
#vcsteps button{flex:none;display:flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;border:1px solid #2b3a55;background:#111c30;color:#8da2c4;font:600 12.5px system-ui,sans-serif;cursor:pointer}
#vcsteps button b{display:inline-grid;place-items:center;width:19px;height:19px;border-radius:50%;background:#223049;color:#cfe0ff;font-size:11px}
#vcsteps button.on{background:linear-gradient(90deg,#9b1236,#5b2a86);border-color:transparent;color:#fff}#vcsteps button.on b{background:rgba(255,255,255,.25)}
#vcsteps button.ok b{background:#1f8f5a;color:#fff}#vcsteps button:disabled{opacity:.4;cursor:default}
.vcb{font:600 13px system-ui,sans-serif;padding:7px 13px;border-radius:999px;border:1px solid #38496a;background:#16233a;color:#e8eefb;cursor:pointer;white-space:nowrap}
.vcb:hover{border-color:#ff5a82}.vcb.pri{background:linear-gradient(90deg,#9b1236,#5b2a86);border-color:transparent;color:#fff}.vcb:disabled{opacity:.45;cursor:default}
.vcb:focus-visible,#vcsteps button:focus-visible{outline:2px solid #ff8aa6;outline-offset:2px}
#vcx{flex:none;font-weight:800;border-color:#ff5a82!important;color:#fff;background:linear-gradient(90deg,#8a1538,#5b2a86)!important}#vcfs{flex:none;font-size:15px;line-height:1;padding:5px 9px}#vcfs[hidden]{display:none}
#vcm{flex:1;min-height:0;overflow:auto;position:relative}
.vc-pad{padding:14px 16px 90px;max-width:1280px;margin:0 auto}
.vc-pad h3{margin:.2rem 0 .5rem;font-size:15px;color:#fff}.vc-sub{color:#9fb0cc;font-size:13px;margin:.1rem 0 .6rem}
.vc-sec{background:#0f1a2e;border:1px solid #223049;border-radius:14px;padding:12px 14px;margin-bottom:12px}
.vc-samples{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.vc-samples button{text-align:left;padding:11px 13px;border-radius:12px;border:1px solid #2b3a55;background:#111c30;color:#dfe8f7;cursor:pointer;font:13px/1.45 system-ui,sans-serif}
@keyframes vcin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}#vcm>.vc-in{animation:vcin .45s ease-out both}
#vcdemo p{transition:opacity .25s}#vcdemo p.fd{opacity:0}
.vc-demo-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;color:#9fb0cc;font-size:13px}.vc-demo-row span{flex:1 1 100%}
#vcdemo{flex:none;padding:8px 12px;border-bottom:1px solid #6b2140;background:linear-gradient(180deg,#3a0f22,#240a16)}#vcdemo .r{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#vcdemo .lb{flex:1;color:#ffb3c6;font-size:12px;letter-spacing:.04em;text-transform:uppercase;min-width:140px}
#vcdemo p{margin:6px 0 0;color:#fff;font-size:14.5px;line-height:1.5}#vcdemo .vcb{padding:5px 10px;font-size:12.5px}
#vcw.demo #vcm,#vcw.demo #vcsteps{pointer-events:none}
@media(max-width:640px){#vcw.demo #vctask .now,#vcw.demo #vctask ul{display:none}#vcdemo{padding:6px 10px}#vcdemo .lb{display:none}#vcdemo .r{flex-wrap:nowrap;justify-content:flex-end}#vcdemo p{font-size:13.5px;margin-top:4px}}#vcw.demo #vcm .vc-foot{opacity:.55}
.vc-samples button b{display:block;color:#fff;font-size:14px;margin-bottom:3px}.vc-samples button.on{border-color:#ff5a82;background:rgba(155,18,54,.22);box-shadow:0 0 0 1px #ff5a82 inset}
.vc-pgrid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px}@media(max-width:820px){.vc-pgrid{grid-template-columns:1fr}}
.vc-slots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(max-width:420px){.vc-slots{grid-template-columns:1fr}}
.vc-slot{display:grid;grid-template-columns:14px 1fr;gap:2px 8px;align-items:center;padding:9px 10px;border-radius:12px;border:1px solid #2b3a55;background:#0b1424;border-left:4px solid var(--c)}
.vc-slot i{width:12px;height:12px;border-radius:50%;background:var(--c);box-shadow:0 0 10px var(--c)}.vc-slot b{color:#fff}.vc-slot small{grid-column:2;color:#8da2c4;font-size:11.5px}
.vc-slot select{grid-column:1/3;margin-top:5px;width:100%;padding:7px 8px;border-radius:9px;border:1px solid #38496a;background:#16233a;color:#fff;font:600 13.5px system-ui,sans-serif}
.vc-chips{display:flex;flex-wrap:wrap;gap:6px}.vc-chip{padding:4px 10px;border-radius:999px;border:1px solid #38496a;background:#16233a;color:#dfe8f7;font:600 12px system-ui,sans-serif;cursor:pointer}
.vc-chip.used{border-color:var(--c);box-shadow:0 0 0 1px var(--c) inset}.vc-chip.arm{background:#ff5a82;color:#fff;border-color:#ff5a82}
.vc-info{margin-top:8px;font-size:12.5px;color:#c9d6ea;min-height:3em}
.vc-tube{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.vc-tube svg{width:74px;height:150px;flex:none}
.vc-tog{display:flex;align-items:flex-start;gap:10px;margin:6px 0;cursor:pointer;max-width:520px}.vc-tog input{appearance:none;flex:none;width:42px;height:24px;border-radius:999px;background:#2b3a55;position:relative;cursor:pointer;margin-top:1px;transition:background .2s}
.vc-tog input::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .2s}.vc-tog input:checked{background:#1f8f5a}.vc-tog input:checked::after{left:21px}
.vc-tog span b{color:#fff}.vc-tog span small{display:block;color:#8da2c4;font-size:12px}
.vc-chk{list-style:none;margin:0;padding:0}.vc-chk li{display:flex;gap:8px;margin:5px 0;font-size:13px}.vc-chk li::before{content:"✓";flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:#1f8f5a;color:#fff;font-size:12px;font-weight:800}
.vc-chk li.bad::before{content:"!";background:#c9772b}.vc-chk li.no::before{content:"✕";background:#b3263f}
.vc-run{display:grid;grid-template-columns:minmax(0,1fr) 400px;height:100%;min-height:0}
.vc-3d{position:relative;min-height:0;background:#060912;overflow:hidden}.vc-3d canvas.gl{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
.vc-ld{position:absolute;inset:0;display:grid;place-items:center;color:#8da2c4;font-weight:600}
.vc-lbs{position:absolute;inset:0;pointer-events:none}.vc-lb{position:absolute;left:0;top:0;padding:1px 7px;border-radius:6px;background:rgba(8,12,24,.72);border:1px solid rgba(255,255,255,.14);font:600 11.5px system-ui,sans-serif;color:#dfe8f7;white-space:nowrap;will-change:transform}
.vc-lb.col{color:var(--c);border-color:var(--c)}
.vc-sel{position:absolute;left:10px;top:10px;width:min(290px,calc(100% - 20px));padding:9px 11px;border-radius:12px;background:rgba(10,14,28,.92);border:1px solid rgba(255,211,107,.5);font-size:12.5px;z-index:2}
.vc-sel h4{margin:0 0 4px;color:#ffd36b;font-size:13px}.vc-sel table{border-collapse:collapse;width:100%}.vc-sel td{padding:1px 4px;border-bottom:1px solid #1d2a42}.vc-sel td:last-child{text-align:right;font-variant-numeric:tabular-nums}
.vc-leg{position:absolute;right:8px;top:44px;display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:flex-end;max-width:70%;font-size:11px;color:#b8c6dd;pointer-events:none}.vc-leg span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--c);margin-right:4px;vertical-align:-1px}
.vc-tip3{position:absolute;left:50%;top:10px;transform:translateX(-50%);padding:5px 12px;border-radius:999px;background:rgba(10,14,28,.8);border:1px solid #38496a;font-size:12px;color:#cfe0ff;pointer-events:none;white-space:nowrap}
.vc-side{overflow:auto;border-left:1px solid #223049;padding:10px 12px 90px;background:#0b1322}
.vc-tabs{display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap}.vc-tabs button{padding:4px 10px;border-radius:999px;border:1px solid #2b3a55;background:#111c30;color:#9fb0cc;font:600 12px system-ui,sans-serif;cursor:pointer}.vc-tabs button.on{background:#223a63;color:#fff;border-color:#4f7bd0}.vc-tabs button:disabled{opacity:.35}
.vc-pw{position:relative;width:100%;aspect-ratio:1/0.86}.vc-pw canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.vc-prog{display:flex;align-items:center;gap:8px;margin:8px 0 4px;font-size:12.5px;color:#cfe0ff;font-variant-numeric:tabular-nums}.vc-prog .bar{flex:1;height:7px;border-radius:9px;background:#1d2a42;overflow:hidden}.vc-prog .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#3aa0ff,#ff5a82)}
#vcpulse{width:100%;height:96px;display:block;border-radius:10px;background:#050a14;border:1px solid #223049}
.vc-ctl{margin-top:8px;display:grid;gap:7px}.vc-ctl label{display:grid;grid-template-columns:118px 1fr 58px;align-items:center;gap:8px;font-size:12.5px;color:#cfe0ff}
.vc-ctl output{text-align:right;font-variant-numeric:tabular-nums;color:#fff;font-weight:600}.vc-ctl input[type=range]{width:100%;accent-color:#ff5a82}
.vc-seg{display:flex;gap:4px}.vc-seg button{flex:1;padding:5px 0;border-radius:8px;border:1px solid #2b3a55;background:#111c30;color:#9fb0cc;font:600 12px system-ui,sans-serif;cursor:pointer}.vc-seg button.on{background:#223a63;color:#fff;border-color:#4f7bd0}
.vc-iss{list-style:none;padding:0;margin:8px 0 0;font-size:12.5px}.vc-iss li{padding:5px 8px;border-radius:8px;margin:4px 0;background:#13213a;border-left:3px solid #1f8f5a}.vc-iss li.w{border-left-color:#e0a02b;background:#251d10}
.vc-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.vc-cg .vc-pw{max-width:560px;margin:0 auto}.vc-cg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}@media(max-width:820px){.vc-cg{grid-template-columns:1fr}}
.vc-fb{margin-top:8px;padding:8px 10px;border-radius:10px;background:#13213a;border-left:4px solid #8da2c4;font-size:13px;min-height:2.6em}.vc-fb.ok{border-left-color:#1f8f5a;background:#0f2a20}.vc-fb.w{border-left-color:#e0a02b;background:#2a2110}
.vc-big{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;margin:10px 0}.vc-big input{width:100%;accent-color:#ff5a82;height:28px}.vc-big output{font:700 20px system-ui,sans-serif;color:#fff;min-width:70px;text-align:right}
.vc-big button{width:34px;height:34px;border-radius:50%;border:1px solid #38496a;background:#16233a;color:#fff;font:700 18px system-ui,sans-serif;cursor:pointer}
.vc-gg{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:10px}#vcov canvas,.vc-card,.vc-3d{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.vc-card{background:#0f1a2e;border:1px solid #223049;border-radius:14px;padding:9px 10px}.vc-card header{display:flex;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap}.vc-card header h4{margin:0;font-size:13.5px;color:#fff;flex:1;min-width:120px}
.vc-card header h4 small{display:block;color:#8da2c4;font-weight:500;font-size:11.5px;margin-top:1px}.vc-tool{width:30px;height:28px;border-radius:8px;border:1px solid #2b3a55;background:#111c30;color:#cfe0ff;cursor:pointer;font-size:14px}.vc-tool.on{background:#223a63;border-color:#4f7bd0;color:#fff}
.vc-card select{padding:3px 6px;border-radius:7px;border:1px solid #38496a;background:#16233a;color:#fff;font:600 12px system-ui,sans-serif}
.vc-st{font-size:12.5px;color:#cfe0ff;margin-top:4px;font-variant-numeric:tabular-nums}
.vc-dx{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;margin-top:8px}.vc-dx button{text-align:left;padding:10px 12px;border-radius:12px;border:1px solid #2b3a55;background:#111c30;color:#fff;font:600 13.5px system-ui,sans-serif;cursor:pointer}
.vc-dx button.ok{border-color:#1f8f5a;background:#0f2a20}.vc-dx button.no{border-color:#b3263f;background:#2a0f17}.vc-dx button small{display:block;font-weight:400;color:#b8c6dd;margin-top:4px;font-size:12.5px}
.vc-hg{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.vc-hg canvas{width:100%;height:110px;display:block;border-radius:10px;background:#050a14;border:1px solid #223049}
.vc-score{width:100%;border-collapse:collapse;font-size:13px}.vc-score td{padding:5px 6px;border-bottom:1px solid #1d2a42}.vc-score td:last-child{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.vc-foot{position:relative;z-index:2;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;padding:10px 0 4px}
#vccoach{position:absolute;left:12px;bottom:12px;z-index:5;display:none;align-items:flex-start;gap:9px;max-width:min(560px,calc(100% - 24px));padding:9px 12px 9px 9px;border-radius:16px;background:rgba(17,26,46,.97);border:1px solid #ff5a82;box-shadow:0 10px 30px rgba(0,0,0,.5)}
#vccoach.on{display:flex}#vccoach.pop{animation:vcpop .35s ease-out}@keyframes vcpop{from{transform:translateY(10px);opacity:0}}
#vccoach .av{flex:none;width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#9b1236,#5b2a86);display:grid;place-items:center;font-size:20px}
#vccoach.talk .av{animation:vctalk .6s ease-in-out infinite}@keyframes vctalk{50%{box-shadow:0 0 0 6px rgba(255,90,130,.25)}}
#vccoach p{margin:0;font-size:13.5px;color:#fff}#vccoach small{display:block;color:#8da2c4;font-size:11px}#vccoach .cx{background:none;border:0;color:#8da2c4;font-size:18px;cursor:pointer;line-height:1;padding:0 2px}
@media(max-width:899px){.vc-run{grid-template-columns:1fr;grid-template-rows:44vh auto;grid-template-rows:44dvh auto;height:auto}.vc-side{border-left:0;border-top:1px solid #223049;overflow:visible}
#vcw>header .tt span{display:none}#vccoach{left:8px;right:8px;bottom:8px;max-width:none}}
@media(max-width:640px){#vcsteps{order:3;flex:1 1 100%}#vcw>header{gap:6px 8px;padding:7px 10px}#vcw>header .tt{flex:1}.vc-leg{display:none}.vc-sel{font-size:12px;padding:7px 9px}.vc-pad{padding:10px 10px 96px}}
@media(prefers-reduced-motion:reduce){#vccoach.pop,#vccoach.talk .av{animation:none}}
#vctask{flex:none;padding:7px 12px 8px;border-bottom:1px solid #223049;background:linear-gradient(180deg,#121f38,#0e182b);font-size:13px}
#vctask .r1{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap}#vctask .n{flex:none;padding:2px 9px;border-radius:999px;background:#ff5a82;color:#fff;font-size:11.5px;font-weight:800;letter-spacing:.02em}
#vctask .t{flex:1;min-width:120px;font-weight:800;color:#fff;font-size:14px}#vctask .r1 button{flex:none;padding:4px 10px;border-radius:999px;border:1px solid #38496a;background:#16233a;color:#e8eefb;font:600 12px system-ui,sans-serif;cursor:pointer}
#vctask .r1 button:hover{border-color:#ff5a82}#vctask .pc{flex:none;color:#8da2c4;font-size:12px;font-variant-numeric:tabular-nums}
#vctask .now{margin:5px 0 0;color:#e8eefb;line-height:1.45}#vctask .now b{color:#ffd36b}
#vctask ul{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:5px}#vctask li{display:flex;align-items:center;gap:5px;padding:3px 9px 3px 4px;border-radius:999px;background:#16233a;border:1px solid #2b3a55;color:#b8c6dd;font-size:12px}
#vctask li::before{content:"";flex:none;width:15px;height:15px;border-radius:50%;border:2px solid #4a5d80;box-sizing:border-box}#vctask li.ok{color:#d9f7e8;border-color:#1f8f5a;background:#0f2a20}#vctask li.ok::before{content:"✓";border:0;background:#1f8f5a;color:#fff;font-size:10px;font-weight:800;display:grid;place-items:center}
#vctask li.no{color:#ffd0d8;border-color:#b3263f;background:#2a0f17}#vctask li.no::before{content:"✕";border:0;background:#b3263f;color:#fff;font-size:10px;font-weight:800;display:grid;place-items:center}#vctask li i{font-style:normal;color:#8da2c4}
#vctask.min .now,#vctask.min ul{display:none}#vctask[dir=rtl] .now,#vctask[dir=rtl] li{font-size:13.5px}
.vcb.pri.cue{animation:vccue 1.6s ease-in-out infinite}@keyframes vccue{50%{box-shadow:0 0 0 6px rgba(255,90,130,.35)}}
#vcbrief{position:absolute;inset:0;z-index:4;background:rgba(4,7,14,.9);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:18px 12px 90px}#vcbrief[hidden]{display:none}
#vcbrief .bx{max-width:620px;width:100%;background:#0f1a2e;border:1px solid #ff5a82;border-radius:18px;padding:16px 18px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
#vcbrief h2{margin:0 0 6px;font-size:19px;color:#fff}#vcbrief .ld{margin:0 0 10px;color:#dfe8f7;font-size:14px;line-height:1.55}
#vcbrief ol{list-style:none;margin:0;padding:0;display:grid;gap:7px}#vcbrief li{display:grid;grid-template-columns:28px 1fr;gap:9px;align-items:start;padding:8px 10px;border-radius:12px;background:#111c30;border:1px solid #223049;font-size:13.5px;color:#cfe0ff}
#vcbrief li b.k{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#9b1236,#5b2a86);color:#fff;font-size:13px}#vcbrief li strong{color:#fff}
#vcbrief .ft{margin:10px 0 0;color:#9fb0cc;font-size:12.5px}#vcbrief .bt{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px}
@media(max-width:640px){#vctask{padding:6px 10px 7px}#vctask .r1{flex-wrap:nowrap}#vctask .t{font-size:13.5px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#vctask .r1 .lb{display:none}#vctask .now{font-size:12.5px}#vctask ul{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:1px}#vctask ul::-webkit-scrollbar{display:none}#vctask li{flex:none}#vcbrief{padding:10px 8px 90px}#vcbrief .bx{padding:13px 13px}#vcbrief h2{font-size:17px}}
@media(prefers-reduced-motion:reduce){.vcb.pri.cue{animation:none}}
`;

let ov,mEl,raf=0,last3=0,plotLive=null,pulseEv=-1,sel=null,ringEvs=[],evalT=0,G3D=null,liveAx=null,redrawT=0;
const STEPS=['Prepare','Run','Compensate','Gate','Diagnose'];
function build(){if(ov)return;const s=document.createElement('style');s.id='vccss';s.textContent=CSS;document.head.appendChild(s);
  ov=document.createElement('div');ov.id='vcov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Virtual flow cytometer');
  ov.innerHTML='<div id="vcw"><header><button type="button" class="vcb" id="vcx" aria-label="Back to FlowEdu" title="Back to FlowEdu (Esc)">← Back</button><div class="tt"><i>FlowEdu lab</i><span>Virtual cytometer</span></div><nav id="vcsteps" aria-label="Steps">'+STEPS.map((t,i)=>'<button type="button" data-s="'+i+'"><b>'+(i+1)+'</b>'+t+'</button>').join('')+
  '</nav><button type="button" class="vcb" id="vcvoice"></button><button type="button" class="vcb" id="vcfs" aria-label="Full screen" title="Full screen">⛶</button></header><div id="vctask" aria-live="polite"></div><div id="vcm"></div><div id="vcbrief" role="dialog" aria-label="Mission" hidden></div>'+
  '<div id="vccoach" aria-live="polite"><div class="av" aria-hidden="true">🧑‍🔬</div><div><p></p><small></small></div><button type="button" class="cx" aria-label="Hide coach">&times;</button></div></div>';
  document.body.appendChild(ov);mEl=$('#vcm');
  $('#vcx').onclick=()=>close();$('#vcfs').onclick=()=>FS.toggle();document.addEventListener('fullscreenchange',()=>FS.btn());document.addEventListener('webkitfullscreenchange',()=>FS.btn());FS.btn();$('#vcvoice').onclick=()=>Coach.cycle();$('#vccoach .cx').onclick=()=>{$('#vccoach').classList.remove('on');Coach.stopAudio()};
  $('#vcsteps').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)go(+b.dataset.s)};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ov.classList.contains('on')){if(!$('#vcbrief').hidden){hideBrief();return}close()}});Coach.init()}
/* full screen: Fullscreen API where it exists (Android, desktop, iPad); on iPhone the fixed overlay already fills the screen */
const FS={de:document.documentElement,
  api(){return !!(this.de.requestFullscreen||this.de.webkitRequestFullscreen)},
  is(){return !!(document.fullscreenElement||document.webkitFullscreenElement)},
  enter(){if(!this.api()||this.is())return;this.mine=1;try{const p=this.de.requestFullscreen?this.de.requestFullscreen({navigationUI:'hide'}):this.de.webkitRequestFullscreen();if(p&&p.catch)p.catch(()=>{this.mine=0})}catch(e){this.mine=0}},
  exit(){if(!this.is()||!this.mine)return;this.mine=0;try{const p=document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen();if(p&&p.catch)p.catch(()=>{})}catch(e){}},
  toggle(){if(this.is()){this.mine=1;this.exit()}else this.enter();setTimeout(()=>this.btn(),300)},
  btn(){const b=$('#vcfs');if(!b)return;b.hidden=!this.api();const on=this.is();b.textContent=on?'🗗':'⛶';b.title=on?'Leave full screen':'Full screen';b.setAttribute('aria-pressed',on);setTimeout(fit,80)}};
addEventListener('popstate',()=>{if(ov&&ov.classList.contains('on')&&!(history.state&&history.state.vc))close(1)});
/* the FlowEdu page can be wider than a phone screen; pin the dialog to the visible viewport */
function fit(){if(!ov||!ov.classList.contains('on'))return;const v=window.visualViewport;if(!v||document.documentElement.scrollWidth<=innerWidth+1&&Math.abs(v.width-innerWidth)<2){ov.style.left=ov.style.top=ov.style.width=ov.style.height='';ov.style.right=ov.style.bottom='';return}
  ov.style.right=ov.style.bottom='auto';ov.style.left=v.offsetLeft+'px';ov.style.top=v.offsetTop+'px';ov.style.width=v.width+'px';ov.style.height=v.height+'px'}
if(window.visualViewport){visualViewport.addEventListener('resize',fit);visualViewport.addEventListener('scroll',fit)}addEventListener('resize',fit);
function open(){build();const was=ov.classList.contains('on');ov.classList.add('on');if(!was){FS.enter();try{if(!(history.state&&history.state.vc))history.pushState({vc:1},'')}catch(e){}}document.documentElement.style.overflow='hidden';scrollTo(0,scrollY);fit();
  let seen=null;try{seen=localStorage.getItem('vc_seen')}catch(e){}go(st.stage||0);let bs=null;try{bs=localStorage.getItem('vc_brief')}catch(e){}if(!bs)showBrief();clearInterval(taskI);taskI=setInterval(taskTick,700);if(!seen){try{localStorage.setItem('vc_seen','1')}catch(e){}Coach.say('c01');setTimeout(()=>{if(!st.sample)Coach.say('c02')},9500)}else if(!st.sample)Coach.say('c02')}
function close(fromPop){if(!ov||!ov.classList.contains('on'))return;FS.exit();if(!fromPop){try{if(history.state&&history.state.vc)history.back()}catch(e){}}Demo.stop(1);clearInterval(taskI);ov.classList.remove('on');document.documentElement.style.overflow='';Coach.stopAudio();st.running=false;stopLoop();if(G3D){G3D.dispose();G3D=null}}
function navState(){$$('#vcsteps button').forEach((b,i)=>{b.classList.toggle('on',i===st.stage);b.disabled=i>st.reached;b.classList.toggle('ok',i<st.reached&&i!==st.stage)})}
function go(i){if(i>st.reached)return;if(st.stage===1&&i!==1){st.running=false;stopLoop();if(G3D){G3D.dispose();G3D=null}}st.stage=i;st.vis[i]=1;navState();mEl.scrollTop=0;[stPrep,stRun,stComp,stGate,stDx][i]();const f=mEl.firstElementChild;if(f)f.classList.add('vc-in');task()}
function reach(i){if(i>st.reached){st.reached=i}navState()}
function resetRun(){st.ptr=0;st.done=false;st.running=false;st.pool=null;M=null;st.gates=[null,null,null];st.compOk=[false,false,false];st.dxPick=null;st.reached=Math.min(st.reached,1);st.said={};st.vis=st.vis.map((v,i)=>i<=st.stage?v:0);st.runIssues=undefined;navState()}

/* ---------------------------------------------------------------- mission + "what you do now" bar */
/* Text only on screen (EN or Egyptian Arabic); the coach lines are unchanged. Each task is [EN, AR, done(), optional] */
let taskI=0,taskSig='',TL=null;
/* all on-screen text is English (user's choice 2026-12-17); the Egyptian Arabic voice is an audio option only */
function tlang(){return 'en'}
const gk=k=>!!(st.gok&&st.gok[k]);
const TASKS=[
 {t:['Prepare the tube','حضّر الأنبوبة'],
  now:['Pick one patient sample, put a marker on each of the 4 colour detectors (include CD45), keep Lyse and Wash on, then load the tube.',
       'اختار عينة مريض واحدة، وحط marker على كل لون من الـ 4 ألوان (ومنهم CD45)، وسيب الـ Lyse والـ Wash شغالين، وبعدين حمّل الأنبوبة.'],
  todo:[['Sample chosen','اخترت العينة',()=>!!st.sample],
        ['4 markers, CD45 included','4 markers ومنهم CD45',()=>st.panel.filter(Boolean).length===4&&st.panel.indexOf('CD45')>=0],
        ['Panel check all green','الـ Panel check كله أخضر',()=>!!st.sample&&panelCheck().every(x=>x.ok)],
        ['Press “Load the tube and run ▶”','دوس “Load the tube and run ▶”',()=>!!st.vis[1]]],cue:'#vcgo'},
 {t:['Run the sample','شغّل العينة'],
  now:['Watch the cells cross the laser one by one and collect 20,000 events. If an orange warning shows under the plot, fix it with the sliders (threshold, voltage, flow rate).',
       'اتفرّج على الخلايا وهي بتعدّي قدام الليزر واحدة واحدة، واجمع 20,000 event. لو ظهر تحذير برتقاني تحت الرسم، صلّحه بالـ sliders (threshold، voltage، flow rate).'],
  todo:[['Tap a cell to follow it','دوس على خلية وتابعها',()=>!!sel,1],
        ['No warnings','مفيش تحذيرات',()=>st.runIssues===0],
        ['20,000 events collected','اتجمع 20,000 event',()=>!!st.done],
        ['Press “Next: compensation →”','دوس “Next: compensation →”',()=>!!st.vis[2]]],cue:'#vcnext2'},
 {t:['Compensate','اعمل Compensation'],
  now:['Remove the colour that leaks from one dye into the next detector. In each of the 3 tabs, move the slider until the positive beads sit level with the negative beads.',
       'شيل اللون اللي بيسرّب من صبغة للـ detector اللي جنبها. في كل tab من الـ 3، حرّك الـ slider لحد ما الـ beads الموجبة تبقى على نفس مستوى السالبة.'],
  todo:CPAIRS.map((p,k)=>[p.label,p.label,()=>!!st.compOk[k]]).concat([['Press “Next: gating →”','دوس “Next: gating →”',()=>!!st.vis[3]]]),cue:'#vcnext3'},
 {t:['Gate the cells','اعمل Gating'],
  now:['Draw 3 gates in order on plots 1, 2 and 3: drag a rectangle ▭ or draw free hand ✎. Then use plot 4 to see which markers your cells carry.',
       'ارسم 3 gates بالترتيب على الرسومات 1 و2 و3: اسحب مستطيل ▭ أو ارسم بإيدك ✎. وبعدين استخدم الرسم رقم 4 عشان تشوف الخلايا عليها أنهي markers.'],
  todo:[['Gate 1: cells','Gate 1: الخلايا',()=>gk(0)],['Gate 2: single cells','Gate 2: الخلايا المفردة',()=>gk(1)],
        ['Gate 3: target cells','Gate 3: الخلايا المستهدفة',()=>gk(2)],['Press “Next: diagnosis →”','دوس “Next: diagnosis →”',()=>!!st.vis[4]]],cue:'#vcnext4'},
 {t:['Make the diagnosis','قول التشخيص'],
  now:['Read the histograms of your gated cells: right of the dashed line means positive. Choose the diagnosis that fits, then read your score.',
       'اقرا الـ histograms بتاعة الخلايا اللي عملتلها gate: يمين الخط المتقطع يعني موجب. اختار التشخيص المناسب، وبعدين شوف درجتك.'],
  todo:[['Diagnosis chosen','اخترت التشخيص',()=>!!st.dxPick],['Diagnosis correct','التشخيص صح',()=>!!st.sample&&st.dxPick===st.sample.dx]]}];
const BRIEF={
 en:{h:'🎯 Your mission',ld:'You are the lab doctor today. A patient sample arrives. Run it on the flow cytometer yourself, find out which cells are in it, and give the diagnosis from the markers they carry (the immunophenotype).',
  st:[['Prepare','choose a sample, build a 4-colour antibody panel, lyse and wash.'],['Run','send the tube through the laser and collect 20,000 cells with good settings.'],
      ['Compensate','remove the colour that leaks from one dye into the next detector.'],['Gate','draw gates to keep whole single cells, then the abnormal cells.'],['Diagnose','read the markers on your gated cells and choose the diagnosis.']],
  ft:'About 10 to 15 minutes. The bar at the top always tells you what to do now and ticks each task when it is done. The voice coach comments on your choices.',go:'Start step 1',re:'Continue',lg:'عربي'},
 ar:{h:'🎯 مهمتك',ld:'إنت النهارده دكتور المعمل. جات عينة مريض. هتشغّلها بنفسك على الـ flow cytometer، وتعرف فيها خلايا إيه، وتقول التشخيص من الـ markers اللي عليها (الـ immunophenotype).',
  st:[['تحضير','اختار العينة، واعمل panel من 4 ألوان، واعمل lyse وwash.'],['تشغيل','عدّي الأنبوبة على الليزر واجمع 20,000 خلية بإعدادات مظبوطة.'],
      ['Compensation','شيل اللون اللي بيسرّب من صبغة للـ detector اللي جنبها.'],['Gating','ارسم gates تفضّل بيها الخلايا السليمة المفردة، وبعدين الخلايا الغريبة.'],['تشخيص','اقرا الـ markers على الخلايا اللي اخترتها واختار التشخيص.']],
  ft:'حوالي 10 لـ 15 دقيقة. الشريط اللي فوق بيقولك دايماً تعمل إيه دلوقتي، وبيعلّم ✓ على كل مهمة لما تخلص. والمدرّب الصوتي بيعلّق على اختياراتك.',go:'ابدأ الخطوة 1',re:'كمّل',lg:'English'}};
function showBrief(){const b=$('#vcbrief');if(!b)return;const L=tlang(),B=BRIEF[L],ar=L==='ar';b.dir=ar?'rtl':'ltr';
  b.innerHTML='<div class="bx"><h2>'+B.h+'</h2><p class="ld">'+esc(B.ld)+'</p><ol>'+B.st.map((x,i)=>'<li><b class="k">'+(i+1)+'</b><span><strong>'+esc(x[0])+':</strong> '+esc(x[1])+'</span></li>').join('')+'</ol><p class="ft">'+esc(B.ft)+'</p>'+
  '<p class="ft" style="margin-top:10px" dir="ltr">First time? Watch a worked example that plays by itself:</p><div class="bt" style="margin-bottom:8px" dir="ltr">'+Object.keys(DEMOS).map(k=>'<button type="button" class="vcb" data-demo="'+k+'">▶ '+esc(DEMOS[k].lab)+'</button>').join('')+'</div>'+
  '<div class="bt"><button type="button" class="vcb pri" id="vcbgo">'+(st.reached>0||st.sample?B.re:B.go)+'</button></div></div>';
  b.hidden=false;$('#vcbgo').onclick=hideBrief;$$('[data-demo]',b).forEach(x=>x.onclick=()=>Demo.start(x.dataset.demo));$('#vcbgo').focus()}
function hideBrief(){const b=$('#vcbrief');if(b)b.hidden=true;try{localStorage.setItem('vc_brief','1')}catch(e){}}
function setTL(l){TL=l;try{localStorage.setItem('vc_tlang',l)}catch(e){}task()}
function task(){const el=$('#vctask');if(!el)return;const L=tlang(),ar=L==='ar',j=ar?1:0,T=TASKS[st.stage];let mn=false;try{mn=localStorage.getItem('vc_tmin')==='1'}catch(e){}
  el.dir=ar?'rtl':'ltr';el.classList.toggle('min',mn);
  el.innerHTML='<div class="r1"><b class="n">'+(ar?'الخطوة '+(st.stage+1)+' من 5':'Step '+(st.stage+1)+' of 5')+'</b><span class="t">'+esc(T.t[j])+'</span><span class="pc"></span>'+
  '<button type="button" data-b="m" title="'+(ar?'المهمة':'Mission')+'">🎯<span class="lb"> '+(ar?'المهمة':'Mission')+'</span></button><button type="button" data-b="c" aria-expanded="'+!mn+'" title="'+(ar?'إخفاء/إظهار':'Hide or show the tasks')+'">'+(mn?'▾':'▴')+'</button></div>'+
  '<p class="now"><b>'+(ar?'إنت هتعمل إيه دلوقتي: ':'What you do now: ')+'</b>'+esc(T.now[j])+'</p><ul></ul>';
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.b;if(k==='m')showBrief();else if(k==='l')setTL(ar?'en':'ar');else if(k==='c'){try{localStorage.setItem('vc_tmin',mn?'0':'1')}catch(e){}task()}};
  taskSig='';taskTick()}
function taskTick(){const el=$('#vctask');if(!el||!ov||!ov.classList.contains('on'))return;const T=TASKS[st.stage],ar=tlang()==='ar',j=ar?1:0;
  const r=T.todo.map(x=>{let v=false;try{v=!!x[2]()}catch(e){}return v});
  const bad=st.stage===4&&st.dxPick&&!r[1];const sig=st.stage+'|'+ar+'|'+r.join()+'|'+bad;if(sig===taskSig)return;taskSig=sig;
  const req=T.todo.map((x,i)=>i).filter(i=>!T.todo[i][3]),dn=req.filter(i=>r[i]).length;
  el.querySelector('ul').innerHTML=T.todo.map((x,i)=>'<li class="'+(r[i]?'ok':bad&&i===1?'no':'')+'">'+esc(x[j])+(x[3]?' <i>'+(ar?'(اختياري)':'(optional)')+'</i>':'')+'</li>').join('');
  el.querySelector('.pc').textContent=dn+'/'+req.length+(ar?' مهام':' done');
  /* the "next" button pulses once every other required task of this step is done */
  if(T.cue){const nb=$(T.cue);if(nb){const last=req[req.length-1];nb.classList.toggle('cue',req.every(i=>i===last||r[i])&&!r[last])}}}

/* ---------------------------------------------------------------- 1 PREPARE */
function panelCheck(){const S=st.sample,P=st.panel,out=[];if(!S)return out;const has=m=>P.indexOf(m)>=0;
  out.push(has('CD45')?{ok:1,t:'CD45 is in the panel: you can separate cell families by CD45 against SSC.'}:{no:1,id:'c06',t:'No CD45: blasts cannot be told from mature white cells.'});
  const lin=S.need.every(g=>g.some(has));out.push(lin?{ok:1,t:'Lineage markers present for this question ('+S.needTxt+').'}:{no:1,id:'c09',t:'Missing lineage markers. This sample needs '+S.needTxt+'.'});
  const dim=[];S.target.forEach(k=>{const ag=POPS[k].ag;P.forEach((m,c)=>{if(!m)return;const a=ag[m]||0;if(a>150&&a<1500&&DYES[c].bright<1.5&&dim.indexOf(m)<0)dim.push(m)})});
  out.push(dim.length?{bad:1,id:'c07',t:dim.join(', ')+' is weakly expressed on '+S.targetName+' but sits on '+DYES[0].name+', the dimmest dye. Swap it to PE or APC.'}:{ok:1,t:'Weak antigens are on bright dyes.'});
  out.push(st.lyse?{ok:1,t:'Red cells lysed.'}:{bad:1,t:'Red cells not lysed: they will flood the run.'});
  out.push(st.wash?{ok:1,t:'Washed: no free antibody left.'}:{bad:1,t:'Not washed: higher background on every colour.'});
  return out}
function stPrep(){const S=st.sample,AR=false;/* sample list and worked examples stay in English (user's choice 2026-12-17) */
  mEl.innerHTML='<div class="vc-pad"><div class="vc-sec"><h3>1 · Choose the sample</h3><div class="vc-samples">'+SAMPLES.map((s,i)=>'<button type="button" data-i="'+i+'" class="'+(S===s?'on':'')+'"'+(AR?' dir="rtl"':'')+'><b>'+esc(AR?s.ar[0]:s.title)+'</b>'+esc(AR?s.ar[1]:s.story)+'</button>').join('')+'</div>'+
  '<div class="vc-demo-row"><span>'+(AR?'أمثلة محلولة بتشتغل لوحدها:':'Worked examples that play by themselves:')+'</span>'+Object.keys(DEMOS).map(k=>'<button type="button" class="vcb" data-demo="'+k+'">▶ '+esc(DEMOS[k].lab)+'</button>').join('')+'</div></div>'+
  '<div class="vc-pgrid"><div class="vc-sec"><h3>2 · Build your 4-colour panel</h3><p class="vc-sub">Each detector reads one dye. Brighter dyes (more ★) make weakly expressed antigens visible. Tap a marker, then a detector, or use the menus.</p>'+
  '<div class="vc-chips" id="vcchips">'+MK.map(m=>'<button type="button" class="vc-chip" data-m="'+m+'">'+m+'</button>').join('')+'</div><div class="vc-info" id="vcmi">'+esc(MKINFO.CD45)+'</div>'+
  '<div class="vc-slots">'+DYES.map((d,c)=>'<label class="vc-slot" style="--c:'+d.col+'" data-c="'+c+'"><i></i><b>'+d.name+'</b><small>emission '+d.em+' · brightness '+'★'.repeat(d.stars)+'☆'.repeat(4-d.stars)+'</small><select data-c="'+c+'" aria-label="Marker on '+d.name+'"><option value="">none</option>'+MK.map(m=>'<option'+(st.panel[c]===m?' selected':'')+'>'+m+'</option>').join('')+'</select></label>').join('')+'</div></div>'+
  '<div class="vc-sec"><h3>3 · Prepare the tube</h3><div class="vc-tube"><svg viewBox="0 0 74 150" id="vctube" aria-hidden="true"></svg><div>'+
  '<label class="vc-tog"><input type="checkbox" id="vclyse"'+(st.lyse?' checked':'')+'><span><b>Lyse red cells</b><small>Ammonium chloride lysis for 10 minutes. Removes the red cells.</small></span></label>'+
  '<label class="vc-tog"><input type="checkbox" id="vcwash"'+(st.wash?' checked':'')+'><span><b>Wash once</b><small>Spin, discard the supernatant and resuspend. Removes unbound antibody.</small></span></label></div></div>'+
  '<h3 style="margin-top:10px">Panel check</h3><ul class="vc-chk" id="vcchk"></ul></div></div>'+
  '<div class="vc-foot"><button type="button" class="vcb pri" id="vcgo">Load the tube and run ▶</button></div></div>';
  let arm=null;const chips=$('#vcchips'),mi_=$('#vcmi');
  $$('.vc-samples button').forEach(b=>b.onclick=()=>{st.sample=SAMPLES[+b.dataset.i];$$('.vc-samples button').forEach(x=>x.classList.toggle('on',x===b));resetRun();upd();if(st.sample.coach&&!Demo.on)Coach.say(st.sample.coach,1)});
  $$('.vc-demo-row [data-demo]').forEach(b=>b.onclick=()=>Demo.start(b.dataset.demo));
  chips.onclick=e=>{const b=e.target.closest('.vc-chip');if(!b)return;arm=arm===b.dataset.m?null:b.dataset.m;mi_.innerHTML='<b>'+b.dataset.m+'</b>: '+esc(MKINFO[b.dataset.m])+(arm?' <i style="color:#ff8aa6">Now tap a detector.</i>':'');upd()};
  $$('.vc-slot').forEach(l=>l.addEventListener('click',e=>{if(e.target.tagName==='SELECT'||e.target.tagName==='OPTION'||!arm)return;e.preventDefault();assign(+l.dataset.c,arm);arm=null}));
  $$('.vc-slot select').forEach(s=>s.onchange=()=>assign(+s.dataset.c,s.value||null));
  function assign(c,m){const j=st.panel.indexOf(m);if(m&&j>=0&&j!==c)st.panel[j]=st.panel[c];st.panel[c]=m;$$('.vc-slot select').forEach(s=>{s.value=st.panel[+s.dataset.c]||''});resetRun();upd(1)}
  $('#vclyse').onchange=e=>{st.lyse=e.target.checked;resetRun();Coach.say(st.lyse?'c04':'c03',1);upd()};
  $('#vcwash').onchange=e=>{st.wash=e.target.checked;resetRun();if(!st.wash)Coach.say('c05',1);upd()};
  $('#vcgo').onclick=()=>{if(!st.sample){Coach.say('c02',1);return}reach(1);go(1)};
  let pt=0;function upd(spoke){chips.querySelectorAll('.vc-chip').forEach(b=>{const c=st.panel.indexOf(b.dataset.m);b.classList.toggle('used',c>=0);b.style.setProperty('--c',c>=0?DYES[c].col:'#38496a');b.classList.toggle('arm',arm===b.dataset.m)});
    const ck=panelCheck();$('#vcchk').innerHTML=st.sample?ck.map(x=>'<li class="'+(x.no?'no':x.bad?'bad':'')+'">'+esc(x.t)+'</li>').join(''):'<li class="bad">Choose a sample first.</li>';tube();
    if(spoke&&st.sample){clearTimeout(pt);pt=setTimeout(()=>{if(st.panel.filter(Boolean).length<4&&st.panel.indexOf('CD45')>=0)return;const p=ck.find(x=>x.id&&(x.no||x.bad));if(p)Coach.say(p.id);else if(st.panel.filter(Boolean).length===4)Coach.say('c08')},900)}
    $('#vcgo').disabled=!st.sample||st.panel.filter(Boolean).length<2}
  function tube(){const n=st.panel.filter(Boolean).length,liq=st.lyse?'#f3c6cf':'#a3122f',h=40+n*8;let g='<defs><clipPath id="vctc"><path d="M14 6h46v108a23 23 0 0 1-46 0z"/></clipPath><linearGradient id="vctg" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".4" stop-color="#fff" stop-opacity=".05"/></linearGradient></defs>';
    g+='<g clip-path="url(#vctc)"><rect x="0" y="'+(140-h)+'" width="74" height="'+h+'" fill="'+liq+'" opacity=".85"><animate attributeName="y" from="140" to="'+(140-h)+'" dur=".6s"/></rect>';
    st.panel.forEach((m,c)=>{if(m)g+='<circle cx="'+(24+c*9)+'" cy="'+(140-h+10+(c%2)*8)+'" r="3.2" fill="'+DYES[c].col+'"/>'});if(!st.wash&&n)g+='<rect x="0" y="'+(140-h)+'" width="74" height="'+h+'" fill="#b06bff" opacity=".18"/>';g+='</g>';
    g+='<path d="M14 6h46v108a23 23 0 0 1-46 0z" fill="url(#vctg)" stroke="#9fb0cc" stroke-width="2"/><rect x="10" y="2" width="54" height="8" rx="3" fill="#38496a"/><text x="37" y="76" font-size="9" fill="#0b1322" text-anchor="middle" font-weight="700">'+(st.sample?esc(st.sample.id.toUpperCase()):'')+'</text>';$('#vctube').innerHTML=g}
  upd()}

/* ---------------------------------------------------------------- 2 RUN */
const RATE=[700,1500,3400],VRATE=[2.6,4,7],SPEED=[3,3.6,4.6];
function ensurePool(){if(!st.pool){makePool()}}
function recCount(){let lo=0,hi=M.nrec;while(lo<hi){const m=(lo+hi)>>1;if(M.rec[m]<st.ptr)lo=m+1;else hi=m}return Math.min(lo,TARGET)}
function liveAxes(){const has=st.panel.indexOf('CD45')>=0;if(!liveAx)liveAx=has?'cd45':'fs';if(liveAx==='cd45'&&!has)liveAx='fs';
  return liveAx==='cd45'?[param('CD45'),param('SSC-A')]:liveAx==='fh'?[param('FSC-A'),param('FSC-H')]:[param('FSC-A'),param('SSC-A')]}
function stRun(){ensurePool();
  mEl.innerHTML='<div class="vc-run"><div class="vc-3d" id="vc3d"><div class="vc-ld">Loading the 3D instrument…</div><div class="vc-lbs"></div><div class="vc-tip3">Drag to rotate · tap a cell to follow it</div><div class="vc-sel" hidden></div><div class="vc-leg"></div></div>'+
  '<div class="vc-side"><div class="vc-tabs" id="vcltab"><button type="button" data-a="cd45"'+(st.panel.indexOf('CD45')<0?' disabled title="CD45 is not in your panel"':'')+'>CD45 / SSC</button><button type="button" data-a="fs">FSC / SSC</button><button type="button" data-a="fh">FSC-A / FSC-H</button></div>'+
  '<div class="vc-pw"><canvas id="vcp0"></canvas><canvas id="vcp0o"></canvas></div>'+
  '<div class="vc-prog"><div class="bar"><i id="vcbar"></i></div><span id="vccount"></span></div>'+
  '<canvas id="vcpulse" aria-label="Pulse of the last cell at the forward scatter detector"></canvas>'+
  '<div class="vc-ctl"><label>Flow rate<div class="vc-seg" id="vcflow">'+['Low','Medium','High'].map((t,i)=>'<button type="button" data-f="'+i+'">'+t+'</button>').join('')+'</div><output id="vcrate"></output></label>'+
  '<label for="vcthr">FSC threshold<input type="range" id="vcthr" min="0" max="60000" step="500"><output id="vcthro"></output></label>'+
  '<label for="vcsv">Scatter voltage<input type="range" id="vcsv" min="0" max="100" step="1"><output id="vcsvo"></output></label>'+
  '<label for="vcfv">Colour voltage (PMT)<input type="range" id="vcfv" min="0" max="100" step="1"><output id="vcfvo"></output></label></div>'+
  '<ul class="vc-iss" id="vciss"></ul>'+
  '<div class="vc-row"><button type="button" class="vcb" id="vcpause"></button><button type="button" class="vcb" id="vcrest">↺ Restart</button><button type="button" class="vcb pri" id="vcnext2">Next: compensation →</button></div></div></div>';
  const leg={};st.pool&&Object.keys(st.sample.mix).concat(['debris'],st.lyse?[]:['rbc']).forEach(k=>leg[k]=1);
  $('.vc-leg').innerHTML=Object.keys(leg).map(k=>'<span style="--c:'+POPS[k].col+'">'+esc(POPS[k].name)+'</span>').join('');
  plotLive=new Plot($('#vcp0'));
  $('#vcltab').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;liveAx=b.dataset.a;tabs();drawLive()};
  function tabs(){liveAxes();$$('#vcltab button').forEach(b=>b.classList.toggle('on',b.dataset.a===liveAx))}tabs();
  const fl=$('#vcflow');fl.onclick=e=>{const b=e.target.closest('button');if(!b)return;st.flow=+b.dataset.f;const p=st.ptr;st.pool=null;makePool();st.ptr=p;ctl();if(G3D)G3D.setFlow(st.flow);if(st.flow===2)Coach.say('c15',1);schedEval()};
  const bind=(id,k,f)=>{const el=$('#'+id);el.value=st[k];el.oninput=()=>{st[k]=+el.value;f();ctl();schedRedraw();schedEval()}};
  bind('vcthr','thr',threshold);bind('vcsv','sv',measure);bind('vcfv','fv',measure);
  function ctl(){$$('#vcflow button').forEach(b=>b.classList.toggle('on',+b.dataset.f===st.flow));$('#vcrate').textContent=fmt(RATE[st.flow])+'/s';$('#vcthro').textContent=fmt(st.thr);$('#vcsvo').textContent=st.sv;$('#vcfvo').textContent=st.fv}ctl();
  $('#vcpause').onclick=()=>{if(st.done)return;st.running=!st.running;pbtn();if(st.running)startLoop()};
  $('#vcrest').onclick=()=>{st.ptr=0;st.done=false;st.running=true;sel=null;$('.vc-sel').hidden=true;pbtn();startLoop();drawLive()};
  $('#vcnext2').onclick=()=>{reach(2);go(2)};
  function pbtn(){$('#vcpause').textContent=st.done?'✓ Done':st.running?'⏸ Pause':'▶ Run';$('#vcnext2').disabled=!st.done}
  window.__vcpbtn=pbtn;
  if(!st.done){st.running=true;Coach.say('c10',1);setTimeout(()=>{if(st.stage===1&&!sel)Coach.say('c17')},9000)}pbtn();
  load3().then(()=>{if(st.stage!==1)return;const host=$('#vc3d');G3D=make3D(host);$('.vc-ld').remove();if(!G3D){host.insertAdjacentHTML('afterbegin','<p class="vc-ld">3D needs WebGL. The run continues without the 3D view.</p>')}}).catch(()=>{const l=$('.vc-ld');if(l)l.textContent='3D could not load (offline before first visit?). The run continues without it.'});
  startLoop();drawLive();drawPulse(-1);evalRun()}
function load3(){return window.THREE?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/three.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
function schedRedraw(){if(redrawT)return;redrawT=requestAnimationFrame(()=>{redrawT=0;drawLive()})}
function drawLive(){if(!plotLive||!M)return;const [X,Y]=liveAxes();const idx=recorded();plotLive.draw(idx,X,Y,{hi:sel&&sel.ev>=0&&sel.crossed?(i=>i===sel.ev):null});
  const n=recCount();$('#vcbar').style.width=(100*n/TARGET)+'%';$('#vccount').textContent=fmt(n)+' / '+fmt(TARGET)+' events'}
function drawRings(dt){const cv=$('#vcp0o');if(!cv||!plotLive||!plotLive.w)return;const pl=plotLive,d=pl.dpr;if(cv.width!==pl.cv.width){cv.width=pl.cv.width;cv.height=pl.cv.height}const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,pl.w,pl.h);
  const [X,Y]=liveAxes();ringEvs=ringEvs.filter(r=>(r.t+=dt)<.9);for(const r of ringEvs){const q=pl.toPx(clamp(X.f(r.ev),0,1),clamp(Y.f(r.ev),0,1)),u=r.t/.9;g.strokeStyle='rgba('+(r.rec?'255,255,255':'255,90,90')+','+(1-u)+')';g.lineWidth=2;g.beginPath();g.arc(q[0],q[1],3+u*14,0,7);g.stroke()}
  if(sel&&sel.crossed){const q=pl.toPx(clamp(X.f(sel.ev),0,1),clamp(Y.f(sel.ev),0,1)),p=.5+.5*Math.sin(performance.now()/160);g.strokeStyle='#ffd36b';g.lineWidth=2.5;g.beginPath();g.arc(q[0],q[1],8+p*4,0,7);g.stroke();g.fillStyle='#ffd36b';g.font='700 11px system-ui';g.fillText(M.pass[sel.ev]?'your cell':'below threshold',q[0]+12,q[1]-8)}}
function drawPulse(ev){const cv=$('#vcpulse');if(!cv)return;const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),w=r.width|0,h=r.height|0;if(!w)return;cv.width=w*d;cv.height=h*d;const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);
  g.fillStyle='#050a14';g.fillRect(0,0,w,h);g.font='600 10.5px system-ui';g.fillStyle='#8da2c4';g.fillText('FSC pulse of the last cell (time →)',8,13);
  const base=h-14,top=20,sc=(base-top)/Math.max(110000,st.thr*1.3);g.strokeStyle='#1d2a42';g.beginPath();g.moveTo(0,base+.5);g.lineTo(w,base+.5);g.stroke();
  const ty=base-st.thr*sc;g.setLineDash([4,3]);g.strokeStyle='#e0a02b';g.beginPath();g.moveTo(0,ty);g.lineTo(w,ty);g.stroke();g.setLineDash([]);g.fillStyle='#e0a02b';g.fillText('threshold',8,ty-3);
  if(ev<0||!M)return;const H=M.fh[ev],A=M.fa[ev],dbl=st.pool.dbl[ev],cx=w*.3,sg=w*.055,off=dbl?sg*1.25:0;
  const f=x=>{const a=Math.exp(-Math.pow((x-cx+off)/sg,2)/2),b=dbl?Math.exp(-Math.pow((x-cx-off)/sg,2)/2):0;return a+b};let pk=0;for(let x=0;x<w;x++)pk=Math.max(pk,f(x));
  g.beginPath();g.moveTo(0,base);for(let x=0;x<w;x++)g.lineTo(x,Math.max(top,base-f(x)/pk*H*sc));g.lineTo(w,base);g.closePath();g.fillStyle=M.pass[ev]?'rgba(255,211,107,.28)':'rgba(255,90,90,.2)';g.fill();g.strokeStyle=M.pass[ev]?'#ffd36b':'#ff6a6a';g.lineWidth=2;g.stroke();
  g.fillStyle='#fff';g.font='600 11px system-ui';g.fillText('H '+fmt(H),w*.6,30);g.fillText('A '+fmt(A),w*.6,44);g.fillStyle=dbl?'#ff8aa6':'#9fb0cc';g.fillText(dbl?'wide pulse: doublet (two cells)':'W '+(dbl?'wide':'normal'),w*.6,58);
  if(!M.pass[ev]){g.fillStyle='#ff6a6a';g.fillText('below threshold: not recorded',w*.6,72)}}
function evalRun(){if(!M||st.stage!==1)return;const idx=recorded(),P=st.pool,list=[];if(idx.length<400){$('#vciss').innerHTML='';return}
  let deb=0,clip=0;for(const i of idx){if(POPS[P.PK[P.pop[i]]].kind==='debris')deb++;if(M.fa[i]>=MAX||M.sa[i]>=MAX||M.raw[i*4]>=MAX||M.raw[i*4+1]>=MAX||M.raw[i*4+2]>=MAX||M.raw[i*4+3]>=MAX)clip++}
  let leu=0,lost=0;for(let i=0;i<st.ptr&&i<P.N;i++){if(POPS[P.PK[P.pop[i]]].kind==='leu'){leu++;if(!M.pass[i])lost++}}
  const fa=idx.map(i=>M.fa[i]).sort((a,b)=>a-b),p95=fa[Math.floor(fa.length*.95)];let fmx=0;for(let c=0;c<4;c++){if(!st.panel[c])continue;const v=idx.map(i=>M.raw[i*4+c]).sort((a,b)=>a-b);fmx=Math.max(fmx,v[Math.floor(v.length*.99)])}
  if(deb/idx.length>.15)list.push({w:1,id:'c11',t:'Threshold too low: '+pct(deb/idx.length)+' of events are debris.'});
  if(leu&&lost/leu>.06)list.push({w:1,id:'c12',t:'Threshold too high: '+pct(lost/leu)+' of white cells are not recorded.'});
  if(clip/idx.length>.03)list.push({w:1,id:'c13',t:'Voltage too high: '+pct(clip/idx.length)+' of events are off scale.'});
  if(p95<35000||(st.panel.some(Boolean)&&fmx<3000))list.push({w:1,id:'c14',t:'Voltage too low: '+(p95<35000?'scatter':'colours')+' squeezed near zero.'});
  if(st.flow===2)list.push({w:1,t:'High flow rate: more doublets and broader clusters.'});
  if(!st.lyse)list.push({w:1,t:'Red cells were not lysed: most events are red cells.'});
  if(!list.length)list.push({t:'Settings look good: populations on scale and separated.'});
  $('#vciss').innerHTML=list.map(x=>'<li class="'+(x.w?'w':'')+'">'+esc(x.t)+'</li>').join('');st.runIssues=list.filter(x=>x.w).length;
  const sp=list.find(x=>x.id);if(sp)Coach.say(sp.id);else if(!list[0].w&&recCount()>TARGET*.3&&!st.said.c16){st.said.c16=1;Coach.say('c16')}}
function schedEval(){clearTimeout(evalT);evalT=setTimeout(evalRun,1100)}
let lastT=0,lastDraw=0,lastEval=0;
function startLoop(){if(!raf){lastT=performance.now();raf=requestAnimationFrame(loop)}}
function stopLoop(){if(raf)cancelAnimationFrame(raf);raf=0}
function loop(now){raf=0;if(!ov.classList.contains('on')||st.stage!==1)return;if(SLOW&&now-lastT<30){raf=requestAnimationFrame(loop);return}const dt=Math.min(.06,(now-lastT)/1000);lastT=now;
  if(st.running&&!st.done){st.ptr=Math.min(st.pool.N,st.ptr+RATE[st.flow]*dt);const n=recCount();if(n>=TARGET||st.ptr>=st.pool.N){st.done=true;st.running=false;reach(2);window.__vcpbtn&&window.__vcpbtn();drawLive();evalRun();Coach.say('c18',1)}
    if(now-lastDraw>(SLOW?180:110)){lastDraw=now;drawLive()}if(now-lastEval>2500){lastEval=now;evalRun()}}
  if(G3D)G3D.tick(dt,st.running&&!st.done);drawRings(dt);
  if(G3D||st.running)raf=requestAnimationFrame(loop)}
function onCross(ev){if(ev<0||!M)return;ringEvs.push({ev,t:0,rec:!!M.pass[ev]});if(ringEvs.length>14)ringEvs.shift();pulseEv=ev;drawPulse(ev);if(sel&&sel.ev===ev){sel.crossed=true;selCard();drawLive()}}
function selCard(){const b=$('.vc-sel');if(!b||!sel)return;b.hidden=false;const P=st.pool,i=sel.ev,p=POPS[P.PK[P.pop[i]]];
  let h='<button type="button" class="cx" aria-label="Stop following" style="float:right;background:none;border:0;color:#9fb0cc;font-size:17px;cursor:pointer;line-height:1">&times;</button><h4>Following: '+esc(p.name)+(P.dbl[i]?' (two cells stuck together)':'')+'</h4>';
  if(!sel.crossed){h+='<p style="margin:0;color:#cfe0ff">Waiting for the laser…</p>'}else{h+='<table><tr><td>FSC-A</td><td>'+fmt(M.fa[i])+'</td></tr><tr><td>FSC-H</td><td>'+fmt(M.fh[i])+'</td></tr><tr><td>SSC-A</td><td>'+fmt(M.sa[i])+'</td></tr>';
    st.panel.forEach((m,c)=>{if(m)h+='<tr><td style="color:'+DYES[c].col+'">'+m+' '+DYES[c].name+'</td><td>'+fmt(M.c[i*4+c])+' '+(M.c[i*4+c]>1000?'<b style="color:#7fe0a8">pos</b>':'<span style="color:#8da2c4">neg</span>')+'</td></tr>'});
    h+='</table><p style="margin:4px 0 0;color:#9fb0cc;font-size:11.5px">'+(M.pass[i]?'This row is now one dot in your data file. It flashes yellow on the plot.':'Below the threshold: the instrument ignored it.')+'</p>'}
  b.innerHTML=h;b.querySelector('.cx').onclick=()=>{sel=null;b.hidden=true;drawLive()}}

/* ---------------------------------------------------------------- 3D instrument */
function make3D(host){const T=window.THREE;const cv=document.createElement('canvas');cv.className='gl';host.prepend(cv);let ren;
  try{ren=new T.WebGLRenderer({canvas:cv,antialias:!SLOW,powerPreference:'high-performance'})}catch(e){cv.remove();return null}
  ren.setPixelRatio(Math.min(devicePixelRatio||1,SLOW?1:1.5));ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.1;
  const scene=new T.Scene();scene.background=new T.Color(0x060912);scene.fog=new T.Fog(0x060912,26,60);
  const cam=new T.PerspectiveCamera(36,1,.1,120);
  scene.add(new T.HemisphereLight(0xa8c8ff,0x201020,.75));const dl=new T.DirectionalLight(0xffffff,1.2);dl.position.set(6,10,8);scene.add(dl);
  const spotL=new T.PointLight(0x55aaff,0,8);scene.add(spotL);
  const grid=new T.GridHelper(40,40,0x1b2a44,0x0f1a2e);grid.position.y=-8.2;scene.add(grid);
  const glass=(o)=>new T.MeshStandardMaterial({color:0x8fd3ff,transparent:true,opacity:o||.12,roughness:.08,metalness:.1,depthWrite:false,side:T.DoubleSide});
  const metal=c=>new T.MeshStandardMaterial({color:c,roughness:.5,metalness:.3});
  const add=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);scene.add(m);return m};
  /* flow cell: cuvette + focusing cone + chamber + sample needle */
  const cuv=add(new T.BoxGeometry(1.5,9.5,1.5),glass(.1),0,1.75,0);const e=new T.LineSegments(new T.EdgesGeometry(cuv.geometry),new T.LineBasicMaterial({color:0x5d8fc4,transparent:true,opacity:.7}));cuv.add(e);
  add(new T.CylinderGeometry(.75,1.6,2.2,40,1,true),glass(.14),0,-4.1,0);add(new T.CylinderGeometry(1.6,1.6,2.6,40,1,true),glass(.12),0,-6.5,0);
  add(new T.CylinderGeometry(1.6,1.6,.12,40),metal(0x2a3550),0,-7.85,0);
  add(new T.CylinderGeometry(.09,.09,4,16),metal(0xb8c4d8),0,-6.2,0);
  [-1,1].forEach(s=>{const p=add(new T.CylinderGeometry(.22,.22,2.6,16),glass(.22),s*2.7,-6.6,0);p.rotation.z=Math.PI/2});
  const sheath=add(new T.CylinderGeometry(.68,1.5,2,32,1,true),new T.MeshBasicMaterial({color:0x2a6fb0,transparent:true,opacity:.07,depthWrite:false,side:T.DoubleSide}),0,-4.1,0);
  const core=add(new T.CylinderGeometry(1,1,12,20,1,true),new T.MeshBasicMaterial({color:0xff6f96,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false}),0,.6,0);
  /* laser */
  const lh=add(new T.BoxGeometry(3,1.1,1.1),metal(0x3a4766),-8.6,0,0);add(new T.BoxGeometry(.06,.7,.7),new T.MeshBasicMaterial({color:0x3aa0ff}),-7.08,0,0);
  const beamM=new T.MeshBasicMaterial({color:0x46a6ff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false});
  const beam=add(new T.CylinderGeometry(.04,.04,11.3,10),beamM,-1.45,0,0);beam.rotation.z=Math.PI/2;
  const halo=add(new T.CylinderGeometry(.16,.16,11.3,12,1,true),new T.MeshBasicMaterial({color:0x3a8aff,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false}),-1.45,0,0);halo.rotation.z=Math.PI/2;
  /* forward scatter: lens, obscuration bar, photodiode */
  const fl=add(new T.CylinderGeometry(.9,.9,.14,32),glass(.25),3.2,0,0);fl.rotation.z=Math.PI/2;
  add(new T.BoxGeometry(.12,.5,.5),metal(0x0c0f18),4.3,0,0);
  add(new T.BoxGeometry(.7,1.4,1.4),metal(0x3a4766),5.4,0,0);const fsd=add(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.15}),5.04,0,0);fsd.rotation.y=-Math.PI/2;
  const gradTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
  const sprite=c=>{const s=new T.Sprite(new T.SpriteMaterial({map:gradTex,color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0}));scene.add(s);return s};
  const spot=sprite(0x66b8ff);spot.scale.setScalar(1.4);spot.material.opacity=.55;const flash=sprite(0xffffff);
  /* side collection: lens and detector bank (SSC + 4 colours) */
  const sl=add(new T.CylinderGeometry(1.1,1.1,.16,36),glass(.25),0,0,2.4);sl.rotation.x=Math.PI/2;
  const PM=[{n:'SSC',c:0x5aa8ff}].concat(DYES.map(d=>({n:d.name,c:parseInt(d.col.slice(1),16)})));
  const pm=PM.map((p,k)=>{const x=(k-2)*1.75,tube=add(new T.CylinderGeometry(.45,.45,1.6,24),metal(0x354262),x,0,6.6);tube.rotation.x=Math.PI/2;
    const fm=new T.MeshStandardMaterial({color:p.c,emissive:p.c,emissiveIntensity:.15,roughness:.3});const f=add(new T.CylinderGeometry(.47,.47,.08,24),fm,x,0,5.76);f.rotation.x=Math.PI/2;
    const g=sprite(p.c);g.position.set(x,0,5.6);g.scale.setScalar(1.6);
    const lm=new T.LineBasicMaterial({color:p.c,transparent:true,opacity:0,blending:T.AdditiveBlending});const ln=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,2.5),new T.Vector3(x,0,5.7)]),lm);scene.add(ln);
    return{fm,g,lm,v:0,x}});
  const fwdM=new T.LineBasicMaterial({color:0xffe08a,transparent:true,opacity:0,blending:T.AdditiveBlending});scene.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,0),new T.Vector3(5,0,0)]),fwdM));
  const sideM=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:T.AdditiveBlending});scene.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,0),new T.Vector3(0,0,2.35)]),sideM));
  /* cells */
  const NS=48,cellG=new T.IcosahedronGeometry(.26,2),cellM=new T.MeshStandardMaterial({roughness:.3,metalness:.05,transparent:true,opacity:.72});
  const inst=new T.InstancedMesh(cellG,cellM,NS*2);inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.frustumCulled=false;scene.add(inst);
  const nucM=new T.MeshStandardMaterial({color:0x3a1f6a,roughness:.6});const nuc=new T.InstancedMesh(new T.IcosahedronGeometry(.15,1),nucM,NS*2);nuc.frustumCulled=false;scene.add(nuc);
  const slots=[];for(let i=0;i<NS;i++)slots.push({on:false});const dum=new T.Object3D(),col=new T.Color(),wht=new T.Color(1,1,1);
  const ring=new T.Mesh(new T.TorusGeometry(.42,.035,8,40),new T.MeshBasicMaterial({color:0xffd36b}));ring.visible=false;scene.add(ring);
  let coreR=[.05,.09,.17][st.flow];function setFlow(f){coreR=[.05,.09,.17][f];core.scale.set(coreR,1,coreR)}setFlow(st.flow);
  /* labels */
  const lbs=host.querySelector('.vc-lbs');const LB=[['Laser 488 nm',-8.6,1,0],['Flow cell',.9,5.2,0],['Core stream (your sample)',0,-2.6,0,1],['Sheath fluid',2.7,-6.6,0],['FSC detector (size)',5.4,1.1,0],['Collection lens',0,1.3,2.4]]
    .concat(PM.map((p,k)=>[p.n,(k-2)*1.75,.75,6.6,0,'#'+p.c.toString(16).padStart(6,'0')])).map(a=>{const d=document.createElement('div');d.className='vc-lb'+(a[5]?' col':'');if(a[5])d.style.setProperty('--c',a[5]);d.textContent=a[0];lbs.appendChild(d);return{d,p:new T.Vector3(a[1],a[2],a[3])}});
  /* orbit */
  const O={th:.55,ph:1.16,r:16,tx:new T.Vector3(-.4,-.2,2)};let W=0,H=0,lastIn=0,rendered=0;
  function resize(){const r=host.getBoundingClientRect();W=Math.max(1,r.width|0);H=Math.max(1,r.height|0);ren.setSize(W,H,false);cam.aspect=W/H;cam.fov=W<H?52:36;O.r=W<H?21:16;cam.updateProjectionMatrix();rendered=0}
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  const ptr=new Map();let drag=null,moved=0;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);moved=0;drag={x:e.clientX,y:e.clientY};const t=host.querySelector('.vc-tip3');if(t)t.remove()});
  cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;lastIn=performance.now();const p=ptr.get(e.pointerId);const dx=e.clientX-p[0],dy=e.clientY-p[1];
    if(ptr.size===2){const a=[...ptr.values()],d0=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);ptr.set(e.pointerId,[e.clientX,e.clientY]);const b=[...ptr.values()],d1=Math.hypot(b[0][0]-b[1][0],b[0][1]-b[1][1]);if(d0>0)O.r=clamp(O.r*d0/d1,6,48);moved=99;return}
    ptr.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);O.th-=dx*.006;O.ph=clamp(O.ph-dy*.006,.2,1.65)});
  const up=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(moved<7&&drag)pick(e.clientX,e.clientY);drag=null};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();O.r=clamp(O.r*(e.deltaY>0?1.1:.9),6,48);lastIn=performance.now()},{passive:false});
  const rc=new T.Raycaster(),mv=new T.Vector2();
  function pick(x,y){const r=cv.getBoundingClientRect();mv.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);rc.setFromCamera(mv,cam);inst.computeBoundingSphere();const h=rc.intersectObject(inst);if(!h.length)return;const id=h[0].instanceId%NS,s=slots[id];if(!s.on)return;
    sel={slot:id,ev:s.ev,crossed:s.y>=0};selCard();if(sel.crossed)drawLive();O.tx.lerp(new T.Vector3(0,0,1),.4);O.r=Math.max(9,O.r*.75)}
  /* spawning */
  let acc=0;function spawn(){const i=slots.findIndex(s=>!s.on);if(i<0)return;const P=st.pool;const ahead=Math.floor(st.ptr+RATE[st.flow]*(4.5/SPEED[st.flow]));const ev=clamp(ahead+Math.floor(Math.random()*40),0,P.N-1);
    const p=POPS[P.PK[P.pop[ev]]],a=Math.random()*6.28,rr=Math.sqrt(Math.random())*coreR*.9;slots[i]={on:true,ev,y:-4.6,x:Math.cos(a)*rr,z:Math.sin(a)*rr,col:new T.Color(p.col),kind:p.kind,s:clamp(Math.sqrt(P.fsc[ev]/(P.dbl[ev]?1.95:1)/.27),.35,1.5),dbl:P.dbl[ev],fl:0,rot:Math.random()*6.28,crossed:false}}
  function tick(dt,running){if(running){acc+=dt*VRATE[st.flow];while(acc>1){acc-=1;spawn()}}
    const sp=SPEED[st.flow]*(running?1:.15);let n=0;
    for(let i=0;i<NS;i++){const s=slots[i];if(!s.on){dum.position.set(0,-99,0);dum.scale.setScalar(.001);dum.updateMatrix();inst.setMatrixAt(i,dum.matrix);inst.setMatrixAt(i+NS,dum.matrix);nuc.setMatrixAt(i,dum.matrix);nuc.setMatrixAt(i+NS,dum.matrix);continue}
      const y0=s.y;s.y+=sp*dt;if(y0<0&&s.y>=0){s.crossed=true;s.fl=1;cross(s);if(sel&&sel.slot===i&&sel.ev===s.ev){onCross(s.ev)}else onCross(s.ev)}if(s.y>6.4){s.on=false;if(sel&&sel.slot===i)sel.slot=-1;continue}
      s.fl=Math.max(0,s.fl-dt*2.2);s.rot+=dt;const sc=s.s,isR=s.kind==='rbc',dy=s.dbl?.2*sc:0;
      dum.position.set(s.x,s.y-dy,s.z);dum.rotation.set(s.rot,s.rot*.7,0);if(isR)dum.scale.set(sc*1.1,sc*.42,sc*1.1);else dum.scale.setScalar(s.kind==='debris'?.28:sc);dum.updateMatrix();inst.setMatrixAt(i,dum.matrix);
      if(s.kind==='leu'){dum.scale.multiplyScalar(1);dum.updateMatrix();nuc.setMatrixAt(i,dum.matrix)}else{dum.scale.setScalar(.001);dum.updateMatrix();nuc.setMatrixAt(i,dum.matrix)}
      col.copy(s.col).lerp(wht,s.fl*.8);inst.setColorAt(i,col);
      if(s.dbl){dum.position.set(s.x+.05,s.y+dy,s.z);dum.scale.setScalar(sc);dum.updateMatrix();inst.setMatrixAt(i+NS,dum.matrix);nuc.setMatrixAt(i+NS,dum.matrix);inst.setColorAt(i+NS,col)}else{dum.scale.setScalar(.001);dum.updateMatrix();inst.setMatrixAt(i+NS,dum.matrix);nuc.setMatrixAt(i+NS,dum.matrix)}n++}
    inst.instanceMatrix.needsUpdate=true;nuc.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
    /* decay flashes */
    flash.material.opacity=Math.max(0,flash.material.opacity-dt*3);flash.scale.setScalar(.8+flash.material.opacity*1.8);spotL.intensity=flash.material.opacity*6;
    fwdM.opacity=Math.max(0,fwdM.opacity-dt*3);sideM.opacity=Math.max(0,sideM.opacity-dt*3);fsd.material.opacity=.15+fwdM.opacity*.8;
    pm.forEach(p=>{p.v=Math.max(0,p.v-dt*2.2);p.fm.emissiveIntensity=.15+p.v*2.2;p.g.material.opacity=p.v*.9;p.lm.opacity=p.v*.8});
    spot.material.opacity=.45+.1*Math.sin(performance.now()/120);
    if(sel&&sel.slot>=0&&slots[sel.slot]&&slots[sel.slot].on){const s=slots[sel.slot];ring.visible=true;ring.position.set(s.x,s.y,s.z);ring.lookAt(cam.position)}else ring.visible=false;
    const cx=O.tx.x+O.r*Math.sin(O.ph)*Math.sin(O.th),cy=O.tx.y+O.r*Math.cos(O.ph),cz=O.tx.z+O.r*Math.sin(O.ph)*Math.cos(O.th);cam.position.set(cx,cy,cz);cam.lookAt(O.tx);
    const busy=running||n>0||flash.material.opacity>0||performance.now()-lastIn<400||sel;if(!busy&&rendered)return;rendered=1;
    ren.render(scene,cam);
    const v=new T.Vector3();for(const L of LB){v.copy(L.p).project(cam);if(v.z>1||Math.abs(v.x)>1.05||Math.abs(v.y)>1.05){L.d.style.display='none';continue}if(L.d.style.display)L.d.style.display='';if(!L.w)L.w=L.d.offsetWidth||80;const t='translate('+((v.x+1)/2*W-L.w/2).toFixed(0)+'px,'+((1-v.y)/2*H-10).toFixed(0)+'px)';if(t!==L.t){L.t=t;L.d.style.transform=t}}}
  function cross(s){const i=s.ev;flash.material.color.set(0xffffff);flash.material.opacity=1;flash.position.set(s.x,0,s.z);
    if(M){fwdM.opacity=clamp(M.fa[i]/120000,.15,1);sideM.opacity=clamp(M.sa[i]/90000,.15,1);pm[0].v=clamp(M.sa[i]/110000,.1,1);let best=-1,bv=0;
      for(let c=0;c<4;c++){const u=st.panel[c]?clamp((bx(M.raw[i*4+c])-.3)/.6,0,1):0;pm[c+1].v=u;if(u>bv){bv=u;best=c}}if(best>=0&&bv>.25)flash.material.color.set(DYES[best].col)}}
  function dispose(){ro.disconnect();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}});ren.dispose();try{ren.forceContextLoss()}catch(e){}}
  return{tick,setFlow,dispose,O,slots,cam}}

/* ---------------------------------------------------------------- 3 COMPENSATE */
let beadSet=[],compK=0;
function makeBeads(k){const p=CPAIRS[k],R=rng(500+k),n=4000,raw=new Float32Array(n*4),pos=new Uint8Array(n),gF=Math.pow(10,(st.fv-50)/30);
  for(let j=0;j<n;j++){const ps=j%2;pos[j]=ps;const T=[30,30,30,30];if(ps)T[p.f]+=26000*Math.exp(.12*gauss(R));
    for(let c=0;c<4;c++){let o=0;for(let q=0;q<4;q++)o+=T[q]*SPILL[q][c];o*=gF;o=o*(1+.05*gauss(R))+Math.sqrt(o)*1.4*gauss(R)+18*gauss(R);raw[j*4+c]=Math.min(MAX,o)}}return{raw,pos,n}}
function med(a){if(!a.length)return 0;a.sort((x,y)=>x-y);return a[a.length>>1]}
function compEval(k){const p=CPAIRS[k],B=beadSet[k],C=CINV;const tp=[],tn=[],fp=[];for(let j=0;j<B.n;j++){let vt=0,vf=0;for(let q=0;q<4;q++){vt+=B.raw[j*4+q]*C[q][p.t];vf+=B.raw[j*4+q]*C[q][p.f]}(B.pos[j]?tp:tn).push(vt);if(B.pos[j])fp.push(vf)}
  const mp=med(tp),mn=med(tn),mf=med(fp),tol=Math.max(40,.009*mf);return{mp,mn,mf,d:mp-mn,tol,st:mp-mn>tol?'under':mp-mn<-tol?'over':'ok'}}
function stComp(){if(!M){go(1);return}reach(3);CINV=compMatrix();if(!beadSet.length||beadSet.fv!==st.fv){beadSet=CPAIRS.map((_,k)=>makeBeads(k));beadSet.fv=st.fv}
  mEl.innerHTML='<div class="vc-pad"><div class="vc-sec"><h3>Compensation: remove the colour that leaks between detectors</h3><p class="vc-sub">Each tube of compensation beads is stained with one dye only. Half the beads are negative, half are positive. Move the slider until the positive beads sit at the same height as the negative ones in the other detector (equal medians).</p>'+
  '<div class="vc-tabs" id="vcctab">'+CPAIRS.map((p,k)=>'<button type="button" data-k="'+k+'">'+p.label+'</button>').join('')+'</div>'+
  '<div class="vc-cg"><div><div class="vc-pw"><canvas id="vcc0"></canvas></div></div><div><div class="vc-big"><button type="button" id="vcminus" aria-label="Decrease">−</button><input type="range" id="vccs" min="0" max="40" step="0.1" aria-label="Spill-over value"><button type="button" id="vcplus" aria-label="Increase">+</button></div>'+
  '<div style="display:flex;justify-content:space-between;align-items:center"><span class="vc-sub" id="vccl"></span><output id="vcco" style="font:700 22px system-ui;color:#fff"></output></div><div class="vc-fb" id="vccfb"></div>'+
  '<h3 style="margin-top:12px;font-size:13.5px">Your sample with this value</h3><div class="vc-pw" style="aspect-ratio:1/.7"><canvas id="vcc1"></canvas></div><p class="vc-sub" id="vccn"></p></div></div></div>'+
  '<div class="vc-foot"><button type="button" class="vcb" id="vcback2">← Run</button><button type="button" class="vcb pri" id="vcnext3">Next: gating →</button></div></div>';
  const p0=new Plot($('#vcc0')),p1=new Plot($('#vcc1'));const sl=$('#vccs');
  $('#vcctab').onclick=e=>{const b=e.target.closest('button');if(!b)return;compK=+b.dataset.k;show()};
  const setV=v=>{st.comp[compK]=Math.round(clamp(v,0,40)*10)/10;sl.value=st.comp[compK];CINV=compMatrix();draw()};
  sl.oninput=()=>setV(+sl.value);sl.onchange=()=>judge(1);$('#vcminus').onclick=()=>{setV(st.comp[compK]-.1);judge(1)};$('#vcplus').onclick=()=>{setV(st.comp[compK]+.1);judge(1)};
  $('#vcback2').onclick=()=>go(1);$('#vcnext3').onclick=()=>{recomp();reach(3);go(3)};
  function show(){$$('#vcctab button').forEach((b,k)=>{b.classList.toggle('on',k===compK);b.textContent=(st.compOk[k]?'✓ ':'')+CPAIRS[k].label});sl.value=st.comp[compK];$('#vccl').textContent='Spill-over of '+CPAIRS[compK].label;draw();judge(0)}
  function draw(){const p=CPAIRS[compK],B=beadSet[compK],C=CINV,idx=[];for(let j=0;j<B.n;j++)idx.push(j);
    const X={n:DYES[p.f].name+' beads',col:DYES[p.f].col,f:j=>{let v=0;for(let q=0;q<4;q++)v+=B.raw[j*4+q]*C[q][p.f];return bx(v)}},Y={n:DYES[p.t].name+' detector',col:DYES[p.t].col,f:j=>{let v=0;for(let q=0;q<4;q++)v+=B.raw[j*4+q]*C[q][p.t];return bx(v)}};
    const ev=compEval(compK);$('#vcco').textContent=st.comp[compK].toFixed(1)+' %';
    p0.draw(idx,X,Y,{after:(g,pl)=>{[[ev.mn,'#9fb0cc','negative median'],[ev.mp,ev.st==='ok'?'#7fe0a8':'#ff8aa6','positive median']].forEach(([m,c,l],k)=>{const y=pl.toPx(0,bx(m))[1];g.strokeStyle=c;g.lineWidth=2;g.setLineDash(k?[]:[5,4]);g.beginPath();g.moveTo(pl.ml+(k?pl.pw*.55:0),y);g.lineTo(pl.ml+(k?pl.pw:pl.pw*.5),y);g.stroke();g.setLineDash([]);g.fillStyle=c;g.font='600 10.5px system-ui';g.textAlign=k?'right':'left';g.fillText(l,k?pl.ml+pl.pw-4:pl.ml+4,y-5)})}});
    const mf=st.panel[p.f],mt=st.panel[p.t];if(mf&&mt){M&&recomp();const all=recorded(),sub=all.filter((_,j)=>j%2===0);p1.draw(sub,param(mf),param(mt));$('#vccn').textContent='Watch '+mf+' and '+mt+': with too little compensation, '+mf+'-positive cells climb into '+mt+' and look falsely double positive.'}
    else{p1.size();const g=p1.cv.getContext('2d');g.setTransform(p1.dpr,0,0,p1.dpr,0,0);g.fillStyle='#050a14';g.fillRect(0,0,p1.w,p1.h);g.fillStyle='#8da2c4';g.font='13px system-ui';g.textAlign='center';g.fillText('Your panel has no marker on one of these dyes.',p1.w/2,p1.h/2);$('#vccn').textContent=''}}
  function judge(say){const ev=compEval(compK),fb=$('#vccfb');const p=CPAIRS[compK];
    if(ev.st==='ok'){fb.className='vc-fb ok';fb.innerHTML='<b>Correct.</b> The positive beads now sit at the level of the negatives in '+DYES[p.t].name+' (difference '+fmt(ev.d)+').';st.compOk[compK]=true;if(say)Coach.say('c29',1)}
    else if(ev.st==='under'){fb.className='vc-fb w';fb.innerHTML='<b>Under-compensated.</b> Positive beads are '+fmt(ev.d)+' units higher than the negatives in '+DYES[p.t].name+'. Increase the value.';st.compOk[compK]=false;if(say)Coach.say('c27',1)}
    else{fb.className='vc-fb w';fb.innerHTML='<b>Over-compensated.</b> Positive beads are pushed '+fmt(-ev.d)+' units below the negatives. Reduce the value.';st.compOk[compK]=false;if(say)Coach.say('c28',1)}
    $$('#vcctab button').forEach((b,k)=>b.textContent=(st.compOk[k]?'✓ ':'')+CPAIRS[k].label)}
  if(!st.said.c26){st.said.c26=1;Coach.say('c26',1)}show()}

/* ---------------------------------------------------------------- 4 GATE */
let GS=null,gateUI=null;
function gateSets(){const r=recorded(),X=[param('FSC-A'),param('FSC-A'),st.panel.indexOf('CD45')>=0?param('CD45'):param('FSC-A')],Y=[param('SSC-A'),param('FSC-H'),param('SSC-A')];
  const s0=r,s1=s0.filter(i=>inGate(st.gates[0],X[0].f(i),Y[0].f(i))),s2=s1.filter(i=>inGate(st.gates[1],X[1].f(i),Y[1].f(i))),s3=s2.filter(i=>inGate(st.gates[2],X[2].f(i),Y[2].f(i)));
  const inT=new Uint8Array(M.N);if(st.gates[2])s3.forEach(i=>inT[i]=1);GS={X,Y,s:[s0,s1,s2,s3],inT};return GS}
function kindOf(i){return POPS[st.pool.PK[st.pool.pop[i]]].kind}
function isTarget(i){return st.sample.target.indexOf(st.pool.PK[st.pool.pop[i]])>=0}
function gateEval(k){const G=st.gates[k],s=GS.s;if(!G)return{t:'Draw a gate on this plot.',c:''};const par=s[k],ins=s[k+1];
  if(k===0){const leuP=par.filter(i=>kindOf(i)==='leu').length,leuI=ins.filter(i=>kindOf(i)==='leu').length,deb=ins.filter(i=>kindOf(i)==='debris').length,rbc=ins.filter(i=>kindOf(i)==='rbc').length;
    const r={ok:0,rec:leuI/Math.max(1,leuP),deb:deb/Math.max(1,ins.length)};let t='White cells kept '+pct(r.rec)+' · debris inside '+pct(r.deb)+'.';
    if(r.deb>.05){r.id='c20';r.c='w';t+=' Too much debris: lift the lower-left edge away from the axes.'}else if(r.rec<.9){r.id='c21';r.c='w';t+=' You are cutting off white cells: widen the gate.'}else{r.ok=1;r.c='ok';t+=' Good cell gate.'}
    if(rbc/Math.max(1,ins.length)>.3)t+=' Red cells overlap lymphocytes on scatter, so a gate cannot remove them: this is why we lyse.';r.t=t;return r}
  if(k===1){const dP=par.filter(i=>st.pool.dbl[i]).length,dI=ins.filter(i=>st.pool.dbl[i]).length,sP=par.length-dP,sI=ins.length-dI;const r={ok:0,dbl:dI/Math.max(1,dP),rec:sI/Math.max(1,sP)};
    let t='Doublets left inside '+pct(r.dbl)+' · single cells kept '+pct(r.rec)+'.';if(r.dbl>.25){r.id='c22';r.c='w';t+=' Tighten around the diagonal.'}else if(r.rec<.85){r.c='w';t+=' You are throwing away single cells: widen along the diagonal.'}else{r.ok=1;r.c='ok';t+=' Clean singlet gate.'}r.t=t;return r}
  const tP=par.filter(isTarget).length,tI=ins.filter(isTarget).length,r={ok:0,pur:tI/Math.max(1,ins.length),rec:tI/Math.max(1,tP)};
  let t='Purity '+pct(r.pur)+' · '+st.sample.targetName+' captured '+pct(r.rec)+'.';
  if(r.pur<.85){r.id='c24';r.c='w';t+=' Too many other cells inside: tighten the gate.'}else if(r.rec<.8){r.id='c25';r.c='w';t+=' A large part of the target is outside: enlarge the gate.'}else{r.ok=1;r.id='c23';r.c='ok';t+=' Excellent gate.'}r.t=t;return r}
function stGate(){if(!M){go(1);return}recomp();reach(4);
  const hasCD45=st.panel.indexOf('CD45')>=0,pm=st.panel.filter(Boolean);if(!st.p4[0]||pm.indexOf(st.p4[0])<0)st.p4=[pm.find(m=>m!=='CD45')||pm[0],pm.filter(m=>m!=='CD45')[1]||pm[1]||pm[0]];
  const T=[['1 · Cells','FSC-A against SSC-A: leave out debris near the axes'],['2 · Single cells','FSC-A against FSC-H: keep the diagonal, drop doublets'],['3 · '+(st.sample.targetName.replace(/^the /,'').replace(/^./,c=>c.toUpperCase())),(hasCD45?'CD45 against SSC-A':'FSC-A against SSC-A (no CD45 in panel)')+': gate '+st.sample.targetName],['4 · Phenotype of your gate','Drag the crosshair to set positive and negative']];
  mEl.innerHTML='<div class="vc-pad"><div class="vc-sec" style="padding:9px 12px"><div class="vc-row" style="margin:0;align-items:center"><b style="flex:1;min-width:200px">Gate step by step. Each plot shows only the cells inside the gate before it.</b>'+
  '<button type="button" class="vcb" id="vcrev" aria-pressed="false">👁 Reveal true identity</button><button type="button" class="vcb" id="vcbg" aria-pressed="false">↩ Back-gate target</button></div></div><div class="vc-gg">'+
  T.map((t,k)=>'<div class="vc-card" data-k="'+k+'"><header><h4>'+esc(t[0])+'<small>'+esc(t[1])+'</small></h4>'+(k<3?'<button type="button" class="vc-tool" data-t="rect" title="Rectangle gate">▭</button><button type="button" class="vc-tool" data-t="poly" title="Free-hand gate">✎</button><button type="button" class="vc-tool" data-t="clr" title="Clear gate">✕</button>':
  '<select data-a="0" aria-label="X axis">'+pm.map(m=>'<option'+(st.p4[0]===m?' selected':'')+'>'+m+'</option>').join('')+'</select><span style="color:#8da2c4">vs</span><select data-a="1" aria-label="Y axis">'+pm.map(m=>'<option'+(st.p4[1]===m?' selected':'')+'>'+m+'</option>').join('')+'</select>')+
  '</header><div class="vc-pw"><canvas></canvas></div><div class="vc-st"></div>'+(k<3?'<div class="vc-fb"></div>':'')+'</div>').join('')+'</div>'+
  '<div class="vc-foot"><button type="button" class="vcb" id="vcback3">← Compensation</button><button type="button" class="vcb pri" id="vcnext4">Next: diagnosis →</button></div></div>';
  const cards=$$('.vc-card'),plots=cards.map(c=>new Plot(c.querySelector('canvas')));gateSets();
  function draw(k){const pl=plots[k],c=cards[k];let X,Y,idx;if(k<3){X=GS.X[k];Y=GS.Y[k];idx=GS.s[k]}else{X=param(st.p4[0]);Y=param(st.p4[1]);idx=st.gates[2]?GS.s[3]:GS.s[2]}
    const hi=st.back&&k<2&&st.gates[2]?(i=>GS.inT[i]===1):null;
    pl.draw(idx,X,Y,{reveal:st.reveal,hi,after:(g,p)=>{if(k<3)drawGate(g,p,st.gates[k],['Cells','Singlets','Target'][k]);else quad(g,p,idx,X,Y)}});
    if(k<3){const G=st.gates[k],n=GS.s[k+1].length;c.querySelector('.vc-st').textContent=G?'In gate: '+fmt(n)+' events ('+pct(n/Math.max(1,idx.length))+' of '+fmt(idx.length)+')':'No gate yet: all '+fmt(idx.length)+' events pass to the next plot.';
      c.querySelectorAll('.vc-tool').forEach(b=>b.classList.toggle('on',b.dataset.t===st.gtool[k]))}}
  function quad(g,p,idx,X,Y){const q=st.q,a=p.toPx(q[0],q[1]);g.strokeStyle='#7ee8ff';g.lineWidth=1.5;g.beginPath();g.moveTo(a[0],p.mt);g.lineTo(a[0],p.mt+p.ph);g.moveTo(p.ml,a[1]);g.lineTo(p.ml+p.pw,a[1]);g.stroke();
    const n=[0,0,0,0];idx.forEach(i=>{const x=X.f(i)>q[0],y=Y.f(i)>q[1];n[(y?0:2)+(x?1:0)]++});const N=Math.max(1,idx.length);g.font='700 12px system-ui';g.fillStyle='#7ee8ff';
    g.textAlign='left';g.fillText(pct(n[0]/N),p.ml+5,p.mt+15);g.textAlign='right';g.fillText(pct(n[1]/N),p.ml+p.pw-5,p.mt+15);g.textAlign='left';g.fillText(pct(n[2]/N),p.ml+5,p.mt+p.ph-6);g.textAlign='right';g.fillText(pct(n[3]/N),p.ml+p.pw-5,p.mt+p.ph-6);
    cards[3].querySelector('.vc-st').textContent=(st.gates[2]?'Cells in your target gate: ':'No target gate yet, showing all single cells: ')+fmt(idx.length)+'. Upper right = positive for both.'}
  function all(from){gateSets();for(let k=from;k<4;k++)draw(k)}
  gateUI={all,fb:(k,say)=>fb(k,say),p4:()=>{$$('.vc-card[data-k="3"] select').forEach(x=>x.value=st.p4[+x.dataset.a]);draw(3)}};
  function fb(k,say){const r=gateEval(k),el=cards[k].querySelector('.vc-fb');el.className='vc-fb '+(r.c||'');el.textContent=r.t;st.gok=st.gok||[0,0,0];st.gok[k]=r.ok?1:0;if(say&&r.id)Coach.say(r.id,1)}
  cards.forEach((c,k)=>{const cv=c.querySelector('canvas'),pl=plots[k];
    if(k<3)c.querySelector('header').onclick=e=>{const b=e.target.closest('.vc-tool');if(!b)return;if(b.dataset.t==='clr'){st.gates[k]=null;all(k);fb(k);for(let j=k+1;j<3;j++)fb(j);return}st.gtool[k]=b.dataset.t;draw(k)};
    else c.querySelectorAll('select').forEach(s=>s.onchange=()=>{st.p4[+s.dataset.a]=s.value;draw(3)});
    let mode=null,a0=null,g0=null;const U=e=>{const r=cv.getBoundingClientRect();return pl.toU(e.clientX-r.left,e.clientY-r.top)};const PX=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);const u=U(e),px=PX(e);
      if(k===3){const q=pl.toPx(st.q[0],st.q[1]);mode=Math.abs(px[0]-q[0])<14&&Math.abs(px[1]-q[1])>14?'qx':Math.abs(px[1]-q[1])<14&&Math.abs(px[0]-q[0])>14?'qy':'qxy';move(e);return}
      const G=st.gates[k];
      if(G&&G.t==='rect'){const cs=[[G.x0,G.y0],[G.x1,G.y0],[G.x0,G.y1],[G.x1,G.y1]];for(const c_ of cs){const q=pl.toPx(c_[0],c_[1]);if(Math.hypot(q[0]-px[0],q[1]-px[1])<16){mode='rs';a0=[c_[0]===G.x0?G.x1:G.x0,c_[1]===G.y0?G.y1:G.y0];return}}}
      if(G&&inGate(G,u[0],u[1])){mode='mv';a0=u;g0=JSON.parse(JSON.stringify(G));return}
      if(st.gtool[k]==='poly'){mode='poly';st.gates[k]={t:'poly',pts:[u]}}else{mode='new';a0=u;st.gates[k]={t:'rect',x0:u[0],x1:u[0],y0:u[1],y1:u[1]}}draw(k)});
    function move(e){const u=U(e).map(v=>clamp(v,-.02,1.02));if(!mode)return;
      if(mode[0]==='q'){if(mode!=='qy')st.q[0]=clamp(u[0],0,1);if(mode!=='qx')st.q[1]=clamp(u[1],0,1);draw(3);return}
      const G=st.gates[k];if(mode==='new'||mode==='rs'){G.x0=Math.min(a0[0],u[0]);G.x1=Math.max(a0[0],u[0]);G.y0=Math.min(a0[1],u[1]);G.y1=Math.max(a0[1],u[1])}
      else if(mode==='mv'){const dx=u[0]-a0[0],dy=u[1]-a0[1];if(G.t==='rect'){G.x0=g0.x0+dx;G.x1=g0.x1+dx;G.y0=g0.y0+dy;G.y1=g0.y1+dy}else G.pts=g0.pts.map(p=>[p[0]+dx,p[1]+dy])}
      else if(mode==='poly'){const l=G.pts[G.pts.length-1];if(Math.hypot(l[0]-u[0],l[1]-u[1])>.012)G.pts.push(u)}
      GS.s[k+1]=GS.s[k].filter(i=>inGate(G,GS.X[k].f(i),GS.Y[k].f(i)));draw(k)}
    cv.addEventListener('pointermove',move);
    const up=()=>{if(!mode)return;const m=mode;mode=null;if(m[0]==='q')return;const G=st.gates[k];
      if(G&&((G.t==='rect'&&(G.x1-G.x0<.02||G.y1-G.y0<.02))||(G.t==='poly'&&G.pts.length<4)))st.gates[k]=null;all(k);fb(k,1);for(let j=k+1;j<3;j++)if(st.gates[j])fb(j)};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up)});
  $('#vcrev').onclick=e=>{st.reveal=!st.reveal;e.currentTarget.setAttribute('aria-pressed',st.reveal);e.currentTarget.classList.toggle('pri',st.reveal);all(0)};
  $('#vcbg').onclick=e=>{st.back=!st.back;e.currentTarget.setAttribute('aria-pressed',st.back);e.currentTarget.classList.toggle('pri',st.back);all(0)};
  $('#vcback3').onclick=()=>go(2);$('#vcnext4').onclick=()=>{reach(4);go(4)};
  all(0);for(let k=0;k<3;k++)fb(k);if(!st.said.c19){st.said.c19=1;Coach.say('c19',1)}
  const ro=new ResizeObserver(()=>{if(st.stage===3)for(let k=0;k<4;k++)draw(k)});ro.observe(mEl.querySelector('.vc-gg'))}

/* ---------------------------------------------------------------- 5 DIAGNOSE */
function stDx(){if(!M){go(1);return}recomp();gateSets();const idx=st.gates[2]?GS.s[3]:GS.s[2];
  mEl.innerHTML='<div class="vc-pad"><div class="vc-sec"><h3>Read your gated cells</h3><p class="vc-sub">'+(st.gates[2]?'Histograms of the '+fmt(idx.length)+' cells inside your target gate.':'You have no target gate, so these are all single cells.')+' The dashed line marks 10³, a usual positive cut-off.</p><div class="vc-hg" id="vchg"></div></div>'+
  '<div class="vc-sec"><h3>What is your diagnosis?</h3><p class="vc-sub">'+esc(st.sample.title)+'. '+esc(st.sample.story)+'</p><div class="vc-dx" id="vcdx">'+DX.map(d=>'<button type="button" data-d="'+d.id+'">'+esc(d.t)+'</button>').join('')+'</div></div>'+
  '<div class="vc-sec" id="vcrep" hidden></div><div class="vc-foot"><button type="button" class="vcb" id="vcback4">← Gating</button></div></div>';
  const hg=$('#vchg');st.panel.forEach((m,c)=>{if(!m)return;const w=document.createElement('div');w.innerHTML='<canvas></canvas>';hg.appendChild(w);const cv=w.firstChild;requestAnimationFrame(()=>hist(cv,idx,c,m))});
  $('#vcback4').onclick=()=>go(3);
  $('#vcdx').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.dxPick=b.dataset.d;const ok=st.dxPick===st.sample.dx;
    $$('#vcdx button').forEach(x=>{const d=DX.find(q=>q.id===x.dataset.d);x.classList.toggle('ok',x.dataset.d===st.sample.dx&&(ok||x===b));x.classList.toggle('no',x===b&&!ok);
      x.innerHTML=esc(d.t)+((x===b||(ok&&x.dataset.d===st.sample.dx))?'<small>'+esc(d.why)+'</small>':'')});Coach.say(ok?(st.sample.okCoach||'c30'):'c31',1);report()};
  if(st.dxPick)$('#vcdx [data-d="'+st.dxPick+'"]').click()}
function hist(cv,idx,c,m){const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),w=r.width|0,h=r.height|0;cv.width=w*d;cv.height=h*d;const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);
  const B=60,n=new Array(B).fill(0);let pos=0;idx.forEach(i=>{const v=M.c[i*4+c],u=bx(v);n[clamp(Math.floor(u*B),0,B-1)]++;if(v>1000)pos++});const mx=Math.max(1,...n),L=8,R=w-8,T=22,Bm=h-18;
  g.fillStyle='#050a14';g.fillRect(0,0,w,h);g.fillStyle=DYES[c].col;g.font='700 12px system-ui';g.fillText(m+' · '+DYES[c].name,8,15);g.fillStyle='#fff';g.textAlign='right';g.fillText(pct(pos/Math.max(1,idx.length))+' positive',w-8,15);g.textAlign='left';
  g.beginPath();g.moveTo(L,Bm);n.forEach((v,k)=>g.lineTo(L+(k+.5)/B*(R-L),Bm-v/mx*(Bm-T)));g.lineTo(R,Bm);g.closePath();g.globalAlpha=.45;g.fill();g.globalAlpha=1;g.strokeStyle=DYES[c].col;g.lineWidth=1.5;g.stroke();
  const x3=L+bx(1000)*(R-L);g.setLineDash([4,3]);g.strokeStyle='#9fb0cc';g.beginPath();g.moveTo(x3,T);g.lineTo(x3,Bm);g.stroke();g.setLineDash([]);g.fillStyle='#8da2c4';g.font='10px system-ui';g.fillText('10³',x3+3,Bm+12)}
function report(){const ck=panelCheck(),pOk=ck.filter(x=>x.ok).length,gok=st.gok||[0,0,0],cOk=st.compOk.filter(Boolean).length,iss=st.runIssues||0,dOk=st.dxPick===st.sample.dx;
  const rows=[['Tube and panel ('+pOk+' of 5 checks)',Math.round(20*pOk/5)],['Instrument settings ('+(iss?iss+' warning'+(iss>1?'s':''):'no warnings')+')',Math.max(0,20-7*iss)],['Compensation ('+cOk+' of 3 correct)',Math.round(20*cOk/3)],['Gating ('+gok.reduce((a,b)=>a+b,0)+' of 3 gates good)',Math.round(20*gok.reduce((a,b)=>a+b,0)/3)],['Diagnosis',dOk?20:0]];
  const tot=rows.reduce((s,r)=>s+r[1],0);const el=$('#vcrep');el.hidden=false;
  el.innerHTML='<h3>Your run report · '+tot+' / 100</h3><table class="vc-score">'+rows.map(r=>'<tr><td>'+esc(r[0])+'</td><td>'+r[1]+' / 20</td></tr>').join('')+'</table><p class="vc-sub" style="margin-top:8px">Ideal panel for this sample: <b>'+esc(st.sample.ideal)+'</b>. Try the same sample again with a different choice to see what changes, or pick a new sample.</p>'+
  '<div class="vc-row"><button type="button" class="vcb pri" id="vcagain">Try another sample</button><button type="button" class="vcb" id="vcsame">Change settings and rerun</button>'+(DXLINK[st.sample.id]?'<button type="button" class="vcb" id="vcdxl" title="Blood count, film, marrow, flow cytometry and genetics of this disease in the book">📖 See integrated diagnosis</button>':'')+'</div>';
  try{const k='vc_best_'+st.sample.id,b=+localStorage.getItem(k)||0;if(tot>b)localStorage.setItem(k,tot)}catch(e){}
  $('#vcagain').onclick=()=>{const i=(SAMPLES.indexOf(st.sample)+1)%SAMPLES.length;st.sample=SAMPLES[i];resetRun();st.comp=[0,0,0];go(0)};$('#vcsame').onclick=()=>go(1);const dl=$('#vcdxl');if(dl)dl.onclick=()=>toDx(DXLINK[st.sample.id])}


/* ---------------------------------------------------------------- worked examples (auto-play) */
/* The app runs one case by itself through all five steps with the controls a student uses. A continuous voice narration
   (lines c38-c64, English voice Kokoro af_heart; Egyptian voice when recorded) explains every step; the caption shows the same words. */
const NAR={"c38":"Worked example one: acute myeloid leukaemia. I will run the whole test for you, step by step. Watch, and press pause at any time.",
"c39":"Our patient is a woman of fifty-eight with fever, bleeding gums and low blood counts. Her marrow is full of blasts. The question is: what lineage are these blasts?",
"c40":"We build a four-colour panel. CD45 separates blasts from mature cells. CD34 and CD117 mark immature cells, and CD33 marks the myeloid lineage.",
"c41":"Weak antigens need bright dyes. CD45 is dim on blasts, so we keep it away from FITC, the weakest dye, and put it on PerCP-Cy5.5.",
"c42":"Next we lyse the red cells, because they outnumber white cells about a thousand to one. Then we wash once to remove unbound antibody. Every check is green, so we load the tube.",
"c43":"The tube is running. Sheath fluid squeezes the sample into a narrow core stream, so the cells pass the laser one at a time.",
"c44":"Each cell scatters light. Forward scatter tells us its size, and side scatter tells us how granular it is. The dyes glow, and each detector measures one colour.",
"c45":"Watch the plot of CD45 against side scatter. The blasts gather as a cloud with dim CD45 and low side scatter, below the granular neutrophils.",
"c46":"We collect twenty thousand events. That is enough to describe even a small abnormal population.",
"c47":"Step three is compensation. Every dye leaks a little light into the next detector. If we ignore it, single-positive cells look falsely double positive.",
"c48":"We use beads stained with one dye at a time. We raise the value until the positive beads sit level with the negative beads in the neighbouring detector.",
"c49":"All three pairs now line up. The data are clean, so we can gate.",
"c50":"Step four is gating. The first gate keeps whole cells, and leaves out debris and dead fragments near the corner of the plot.",
"c51":"The second gate compares pulse area with pulse height. Single cells lie on the diagonal. Doublets, two cells stuck together, fall below it, so we drop them.",
"c52":"The third gate selects the blasts: dim CD45 and low side scatter. This is the classic blast gate.",
"c53":"Now we read only the gated blasts. They are positive for both CD34 and CD117. These are immature myeloid cells.",
"c54":"Reveal true identity colours each dot by its real cell type. The gate holds almost only the abnormal cells, so our gating was accurate.",
"c55":"Finally, the histograms. CD33, CD34 and CD117 are positive, and there are no B or T lineage markers. The diagnosis is acute myeloid leukaemia. In practice, we confirm with MPO and genetic studies.",
"c56":"That is the whole test, from tube to diagnosis. Now it is your turn: choose a sample and run it yourself.",
"c57":"Worked example two: chronic lymphocytic leukaemia. I will run the whole test for you, step by step. Watch, and press pause at any time.",
"c58":"Our patient is a man of sixty-eight. His lymphocytes are thirty-eight thousand per microlitre, with small neck nodes and smudge cells. Is this a clone of B cells?",
"c59":"We choose CD45 for gating, CD19 to mark B cells, and CD5 and CD20 to define the CLL pattern.",
"c60":"CD5 and CD20 are dim on CLL cells, so they go on the bright dyes, PE and APC.",
"c61":"Watch the plot of CD45 against side scatter. Most dots are small lymphocytes, with bright CD45 and low side scatter.",
"c62":"The third gate selects the lymphocytes: bright CD45 and low side scatter.",
"c63":"Now CD19 against CD5. Most B cells also carry CD5, a T-cell marker. This aberrant co-expression is the signature of CLL.",
"c64":"The cells are CD19 positive, with CD5 and dim CD20. The diagnosis is chronic lymphocytic leukaemia. In practice, we add CD23, CD200 and kappa or lambda to prove clonality."};
const DEMOS={
 aml:{lab:'Example 1: AML',s:'aml',panel:['CD33','CD34','CD45','CD117'],p4:['CD34','CD117'],n:{intro:'c38',sample:'c39',panel:'c40',dye:'c41',run3:'c45',g2:'c52',p4:'c53',dx:'c55'}},
 cll:{lab:'Example 2: CLL',s:'cll',panel:['CD45','CD5','CD19','CD20'],p4:['CD19','CD5'],n:{intro:'c57',sample:'c58',panel:'c59',dye:'c60',run3:'c61',g2:'c62',p4:'c63',dx:'c64'}}};
const Demo={on:false,paused:false,skip:false,id:null,txt:null,au:null,packs:{},
  el(){return $('#vcdemo')},
  pack(L){return this.packs[L]||(this.packs[L]=fetch(L==='eg'?'vcyto-demo-eg.json':'vcyto-demo-en.json').then(r=>r.ok?r.json():{}).catch(()=>({})))},
  cap(t){const nw=t&&t!==this.txt;if(t)this.txt=t;const e=this.el();if(!e||!this.on||!this.txt)return;const p=e.querySelector('p');
    if(nw&&p.textContent){p.classList.add('fd');clearTimeout(this.fT);this.fT=setTimeout(()=>{p.textContent=this.txt;p.classList.remove('fd')},200)}else p.textContent=this.txt;
    e.querySelector('.lb').textContent='Worked example · '+DEMOS[this.id].lab.replace(/^.*?: /,'');
    e.querySelector('[data-d="p"]').textContent=this.paused?'▶ Play':'⏸ Pause';e.querySelector('[data-d="n"]').textContent='⏭ Next';e.querySelector('[data-d="x"]').textContent='✕ Try it myself'},
  async wait(ms){let used=0,last=performance.now();
    while(true){if(!this.on)throw 'stop';const n=performance.now();if(!this.paused)used+=n-last;last=n;if(this.skip||used>=ms)break;await new Promise(r=>setTimeout(r,50))}},
  async until(f,max){const t0=performance.now();while(!f()){if(!this.on)throw 'stop';if(performance.now()-t0>max)break;await new Promise(r=>setTimeout(r,100))}},
  stopAu(){if(this.au){try{this.au.onended=null;this.au.pause()}catch(e){}this.au=null}},
  /* one narration line: caption + voice; resolves when the voice ends (or after reading time when muted) */
  async say(id){if(!this.on)throw 'stop';this.skip=false;const t=NAR[id];this.cap(t);this.stopAu();const mode=Coach.mode;
    if(mode==='off'||window.__vcmute){await this.wait(Math.max(2500,t.length*58));this.skip=false;return}
    let b=null;if(mode==='eg'){const d=await this.pack('eg');b=d&&d[id]}if(!b){const d=await this.pack('en');b=d&&d[id]}
    if(!b){await this.wait(Math.max(2500,t.length*58));this.skip=false;return}
    const a=new Audio('data:audio/mpeg;base64,'+b);this.au=a;let end=false;a.onended=()=>{end=true};a.onerror=()=>{end=true};
    try{await a.play()}catch(e){end=true;await this.wait(Math.max(2500,t.length*58))}
    while(!end){if(!this.on){this.stopAu();throw 'stop'}if(this.skip){this.stopAu();break}await new Promise(r=>setTimeout(r,60))}
    this.skip=false;await this.wait(250)},
  /* run a narration line and an on-screen action at the same time */
  async both(id,act){await Promise.all([this.say(id),act()])},
  start(id){if(!DEMOS[id])return;this.stop(1);hideBrief();this.on=true;this.paused=false;this.id=id;const w=$('#vcw');w.classList.add('demo');$('#vccoach').classList.remove('on');Coach.stopAudio();
    let e=this.el();if(!e){e=document.createElement('div');e.id='vcdemo';e.setAttribute('aria-live','polite');e.innerHTML='<div class="r"><b class="lb"></b><button type="button" class="vcb" data-d="p"></button><button type="button" class="vcb" data-d="n"></button><button type="button" class="vcb pri" data-d="x"></button></div><p></p>';
      $('#vctask').after(e);e.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset.d;if(d==='p')this.pause(!this.paused);else if(d==='n'){this.skip=true;if(this.paused)this.pause(false)}else this.stop()}}
    e.hidden=false;e.querySelector('[data-d="p"]').hidden=e.querySelector('[data-d="n"]').hidden=false;this.txt=null;e.querySelector('p').textContent='';this.pack('en');if(Coach.mode==='eg')this.pack('eg');
    this.run().catch(x=>{if(x!=='stop')console.error(x)})},
  pause(v){this.paused=v;if(st.stage===1&&!st.done){st.running=!v;if(window.__vcpbtn)window.__vcpbtn();if(!v)startLoop()}if(this.au){try{v?this.au.pause():this.au.play()}catch(e){}}this.cap()},
  stop(silent){if(!this.on)return;this.on=false;this.paused=false;this.stopAu();const w=$('#vcw');if(w)w.classList.remove('demo');const e=this.el();if(e)e.hidden=true;if(!silent&&ov&&ov.classList.contains('on')){Coach.stopAudio();resetRun();st.sample=null;st.panel=[null,null,null,null];st.reached=0;go(0)}},
  async run(){const D=DEMOS[this.id],N=D.n,S=SAMPLES.find(x=>x.id===D.s);
    st.running=false;stopLoop();if(G3D){G3D.dispose();G3D=null}st.stage=0;st.sample=null;st.panel=[null,null,null,null];st.lyse=true;st.wash=true;st.flow=1;st.thr=9000;st.sv=50;st.fv=50;st.comp=[0,0,0];st.reveal=false;st.back=false;st.p4=[null,null];st.q=[.42,.42];resetRun();st.reached=0;go(0);
    sc('.vc-samples');await this.say(N.intro);
    await this.both(N.sample,async()=>{await this.wait(600);$('.vc-samples button[data-i="'+SAMPLES.indexOf(S)+'"]').click()});
    sc('.vc-slots');
    await this.both(N.panel,async()=>{for(let c=0;c<4;c++){await this.wait(1500);const sl=$('.vc-slot select[data-c="'+c+'"]');sl.value=D.panel[c];sl.dispatchEvent(new Event('change'))}});
    await this.say(N.dye);
    sc('#vcchk');await this.say('c42');
    $('#vcgo').click();await this.say('c43');await this.say('c44');await this.say(N.run3);await this.say('c46');
    await this.until(()=>st.done,90000);
    $('#vcnext2').click();await this.say('c47');
    await this.both('c48',async()=>{for(let k=0;k<3;k++){$('#vcctab button[data-k="'+k+'"]').click();await this.wait(500);const p=CPAIRS[k],tv=Math.round(SPILL[p.f][p.t]*1000)/10,sl=$('#vccs');
      for(let j=1;j<=16;j++){const e=j/16,v=tv*(1-Math.pow(1-e,3));sl.value=Math.round(v*10)/10;sl.dispatchEvent(new Event('input'));await this.wait(60)}sl.dispatchEvent(new Event('change'));await this.wait(900)}});
    await this.say('c49');
    $('#vcnext3').click();await this.wait(300);
    for(const [k,id] of [[0,'c50'],[1,'c51'],[2,N.g2]]){sc('.vc-card[data-k="'+k+'"]');await this.both(id,async()=>{await this.wait(1200);await this.drawGate(k);gateUI.fb(k);for(let j=k+1;j<3;j++)gateUI.fb(j)})}
    st.p4=D.p4.slice();st.q=[bx(1000),bx(1000)];sc('.vc-card[data-k="3"]');gateUI.p4();await this.say(N.p4);
    sc('.vc-card[data-k="2"]');$('#vcrev').click();await this.say('c54');$('#vcrev').click();
    $('#vcnext4').click();await this.both(N.dx,async()=>{await this.wait(5500);$('#vcdx [data-d="'+S.dx+'"]').click()});
    const r=$('#vcrep');if(r)r.scrollIntoView({behavior:'smooth',block:'nearest'});
    const e=this.el();e.querySelector('[data-d="p"]').hidden=e.querySelector('[data-d="n"]').hidden=true;await this.say('c56');
    await this.until(()=>false,600000)},
  /* the gate grows smoothly from its centre to its final shape */
  async drawGate(k){const G=autoGate(k),N=14;
    if(G.t==='rect'){const cx=(G.x0+G.x1)/2,cy=(G.y0+G.y1)/2;for(let j=1;j<=N;j++){const e=1-Math.pow(1-j/N,3);st.gates[k]={t:'rect',x0:cx+(G.x0-cx)*e,x1:cx+(G.x1-cx)*e,y0:cy+(G.y0-cy)*e,y1:cy+(G.y1-cy)*e};gateUI.all(k);await this.wait(40)}}
    else{const c=G.pts.reduce((a,p)=>[a[0]+p[0]/G.pts.length,a[1]+p[1]/G.pts.length],[0,0]);for(let j=1;j<=N;j++){const e=1-Math.pow(1-j/N,3);st.gates[k]={t:'poly',pts:G.pts.map(p=>[c[0]+(p[0]-c[0])*e,c[1]+(p[1]-c[1])*e])};gateUI.all(k);await this.wait(40)}}
    st.gates[k]=G;gateUI.all(k)}};
function sc(q){const e=$(q);if(e)e.scrollIntoView({behavior:'smooth',block:'center'})}
function gFeed(k){const r=gateEval(k);st.gok=st.gok||[0,0,0];st.gok[k]=r.ok?1:0;if(r.id)Coach.say(r.id,1)}
/* gate drawn by the demo: chosen from the true populations so that it passes the same checks a student's gate must pass */
function q_(a,p){if(!a.length)return 0;const b=Float32Array.from(a).sort();return b[Math.min(b.length-1,Math.max(0,Math.floor(p*b.length)))]}
function autoGate(k){gateSets();const X=GS.X[k],Y=GS.Y[k],par=GS.s[k];
  if(k===1){const sg=par.filter(i=>!st.pool.dbl[i]);const xs=sg.map(i=>X.f(i)),rs=sg.map(i=>Y.f(i)/Math.max(1e-4,X.f(i)));
    const x0=q_(xs,.002)*.9,x1=Math.min(1,q_(xs,.998)*1.08),r0=q_(rs,.01)*.985,r1=q_(rs,.995)*1.03;return{t:'poly',pts:[[x0,x0*r0],[x1,x1*r0],[x1,Math.min(1.01,x1*r1)],[x0,x0*r1]]}}
  const want=k===0?(i=>kindOf(i)==='leu'):isTarget,W=par.filter(want);let best=null,bs=-1;
  for(const lo of [.002,.01,.02,.04,.07])for(const pad of [.03,.015,0]){const xs=W.map(i=>X.f(i)),ys=W.map(i=>Y.f(i));
    const G={t:'rect',x0:q_(xs,lo)-pad,x1:Math.min(1.01,q_(xs,1-lo)+pad),y0:q_(ys,lo)-pad,y1:Math.min(1.01,q_(ys,1-lo)+pad)};
    const ins=par.filter(i=>inGate(G,X.f(i),Y.f(i)));const tI=ins.filter(want).length,pur=tI/Math.max(1,ins.length),rec=tI/Math.max(1,W.length);
    let sc=k===0?(pur>.95&&rec>=.9?2+rec:pur+rec*.5):(pur>=.85&&rec>=.8?2+rec+pur:pur+rec*.5);if(k===0){const deb=ins.filter(i=>kindOf(i)==='debris').length/Math.max(1,ins.length);if(deb>.05)sc-=1}
    if(sc>bs){bs=sc;best=G}}return best}

/* ---------------------------------------------------------------- links with the book's Integrated diagnosis pages (#diagnosis/<id>) */
const DXLINK={ball:'all',tall:'all',aml:'aml-m2',apl:'apl',cll:'cll',hcl:'hcl',pcm:'plasma'};
function toDx(id){FS.exit();const h='#diagnosis/'+id;
  try{if(window.top!==window&&window.top.location.pathname){window.top.location.hash=h;return}}catch(e){}
  location.href='./'+h}
/* open the cytometer with one case already chosen (from a book link: flowedu.html#cytometer/<case>) */
function pick(id){const S=SAMPLES.find(x=>x.id===id);open();if(!S)return;Demo.stop(1);st.sample=S;resetRun();st.reached=0;go(0);
  setTimeout(()=>{const b=$('.vc-samples button.on');if(b)b.scrollIntoView({block:'nearest'})},120);if(S.coach)Coach.say(S.coach,1)}

window.VCyto={open,close,pick,demo:id=>{open();Demo.start(id)},_:{Demo,autoGate,gateEval,panelCheck,DX,st,get M(){return M},go,POPS,SAMPLES,Coach,makePool,recorded,gateSets,get G3D(){return G3D}}};
if(window.__vcpending){window.__vcpending=0;if(window.__vccase){const c=window.__vccase;window.__vccase=0;pick(c)}else open()}
})();
