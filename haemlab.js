/* Virtual haemolysis lab: the CBC, the blood film, the haemolysis screen (is it haemolysis, and where?), specific
   tests (DAT, cold agglutinins, Donath-Landsteiner, EMA, osmotic fragility, G6PD, PK, Heinz bodies, Hb stability,
   PNH flow, ADAMTS13) and the diagnosis (100-point report). The same cases feed "CBC first".
   SCIENCE RULE: reference ranges, test patterns and rules come from Dacie and Lewis Practical Haematology 12e (2017)
   ch. 2, 11, 12, 13 and 14, with the printed page on screen. Every PATIENT number is an illustrative teaching value
   chosen to fit the book pattern; none is a real patient result. LDH is not part of the book's scheme and is shown
   only as a multiple of the laboratory's upper limit. Items that need Ass. Prof. Abeer Mohammed's review are flagged.
   COPYRIGHT RULE: films, tubes and plots are drawn by this code; no book figure or table is reproduced. */
(function(){'use strict';
if(window.HaemLab)return;
const $=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const SLOW=Math.min(screen.width,screen.height)<700||(navigator.hardwareConcurrency||8)<=4;
const DPR=Math.min(window.devicePixelRatio||1,SLOW?1.5:2);
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

/* ---------- reference ranges (D&L Table 2-1 p11; every laboratory sets its own) ---------- */
const CBC={
  hb:{n:'Haemoglobin',u:'g/L',r:s=>s==='f'?[120,150]:[130,170]},
  mcv:{n:'MCV',u:'fL',r:()=>[83,101]},
  mchc:{n:'MCHC',u:'g/L',r:()=>[315,345]},
  ret:{n:'Reticulocytes',u:'×10⁹/L',r:()=>[50,100]},
  wbc:{n:'White cells',u:'×10⁹/L',r:()=>[4,10]},
  plt:{n:'Platelets',u:'×10⁹/L',r:()=>[150,410]}};
const CORD=['hb','mcv','mchc','ret','wbc','plt'],ASK=['hb','mcv','mchc','ret','plt'];
const cls=(c,k)=>{const [lo,hi]=CBC[k].r(c.sex),v=c.cbc[k];return v<lo?'low':v>hi?'high':'n'};
const rng=(c,k)=>CBC[k].r(c.sex).join('–');

/* ---------- film features ---------- */
const FEAT={sph:'Spherocytes',poly:'Polychromasia (young red cells)',schi:'Fragments (schistocytes)',agg:'Red cell agglutination',
  bite:'Bite / blister cells',icc:'Irregularly contracted cells',phago:'Erythrophagocytosis',nrbc:'Nucleated red cells',none:'No specific red cell abnormality'};

/* ---------- haemolysis screen ---------- */
const SCR={
  bili:{n:'Bilirubin (mostly unconjugated)',ref:'<17 µmol/L',src:'D&L p221–222',d:'9 µmol/L'},
  ldh:{n:'LDH',ref:'laboratory upper limit (ULN)',src:'not in the D&L scheme (p215–216); illustrative',d:'0.8 × ULN'},
  hapt:{n:'Haptoglobin',ref:'0.8–2.7 g/L (RID)',src:'D&L p219',d:'1.4 g/L'},
  phb:{n:'Plasma haemoglobin',ref:'10–40 mg/L',src:'D&L p216–217',d:'20 mg/L'},
  uhs:{n:'Urine haemosiderin (Perls)',ref:'negative',src:'D&L p221',d:'negative'},
  malb:{n:'Methaemalbumin (Schumm)',ref:'absent',src:'D&L p220',d:'absent'}};
const SITE=[['extra','Haemolysis, mainly extravascular (spleen, liver)'],['intra','Haemolysis, mainly intravascular'],['both','Haemolysis with both components'],['none','No convincing haemolysis']];

/* ---------- specific tests: [group, [key, name, normal result, reference, source]] ---------- */
const TESTS=[
 ['Immune',[
  ['dat','Direct antiglobulin test (IgG, C3d)','negative: anti-IgG −, anti-C3d −','negative; a positive DAT alone does not mean AIHA','D&L p259–261'],
  ['elu','Eluate and serum antibody screen','no antibody found','no antibody','D&L p259'],
  ['cold','Cold agglutinin titre and thermal range','titre 8 at 4 °C, no reaction at 30 °C','titre 1–32 at 4 °C','D&L p266'],
  ['dl','Donath–Landsteiner test','negative (no biphasic lysis)','negative','D&L p266–268'],
  ['drug','Drug-dependent antibody (penicillin-coated cells)','negative','negative','D&L p269–270']]],
 ['Red cell membrane',[
  ['ema','EMA binding (flow cytometry)','MFI ratio 1.02','0.83–1.17; HS <0.8 (each laboratory sets its own)','D&L p233–234'],
  ['of','Osmotic fragility','within the normal range','median corpuscular fragility 4.0–4.45 g/L NaCl (fresh)','D&L p11, p229–233']]],
 ['Enzymes and haemoglobin',[
  ['g6s','G6PD fluorescent spot screen','fluorescence present (normal)','no fluorescence if activity <20%','D&L p238–239'],
  ['g6a','G6PD quantitative assay','8.6 eu/g Hb','8.83 ± 1.59 eu/g Hb at 30 °C','D&L p244–245'],
  ['g6c','G6PD cytochemical stain','all red cells stained','all stained; heterozygotes show a mosaic','D&L p241'],
  ['pk','Pyruvate kinase assay','10.5 eu/g Hb','10.3 ± 2 eu/g Hb at 30 °C','D&L p246–247'],
  ['heinz','Heinz body preparation','no Heinz bodies','none','D&L p270, p316'],
  ['stab','Haemoglobin stability (heat / isopropanol)','stable: no precipitate','stable','D&L p299–300']]],
 ['Clonal and microangiopathic',[
  ['pnh','PNH flow cytometry (CD59, FLAER)','normal expression: no PNH clone','no GPI-deficient population','D&L p274–278'],
  ['adamts','ADAMTS13 activity','not reduced','the book gives no cut-off','D&L p271'],
  ['coag','Coagulation screen with D-dimer','PT, APTT, fibrinogen and D-dimer normal','normal','D&L p271']]]];
const TEST={};TESTS.forEach(g=>g[1].forEach(t=>TEST[t[0]]=t));

/* ---------- diagnoses ---------- */
const DX={waiha:'Warm autoimmune haemolytic anaemia',cad:'Cold agglutinin disease',pch:'Paroxysmal cold haemoglobinuria',mixed:'Mixed-type autoimmune haemolytic anaemia',
  drug:'Penicillin-induced immune haemolysis',dhtr:'Delayed haemolytic transfusion reaction',hs:'Hereditary spherocytosis',g6pd:'G6PD deficiency',pkd:'Pyruvate kinase deficiency',
  pnh:'Paroxysmal nocturnal haemoglobinuria',ttp:'Thrombotic thrombocytopenic purpura',mech:'Mechanical (prosthetic valve) haemolysis',unst:'Unstable haemoglobin',
  oxid:'Oxidant drug haemolysis (G6PD normal)',datpos:'Positive DAT without haemolysis',liver:'Low haptoglobin of liver disease, no haemolysis'};
const DXG=[['Immune',['waiha','cad','pch','mixed','drug','dhtr']],['Inherited',['hs','g6pd','pkd','unst']],['Other acquired',['pnh','ttp','mech','oxid']],['No haemolysis',['datpos','liver']]];

/* ---------- cases (patient values ILLUSTRATIVE) ----------
   film: number of each special cell among about 90 red cells. s: screen results that differ from normal.
   t: test results that differ from normal. */
const hb=(h,m,c,r,w,p)=>({hb:h,mcv:m,mchc:c,ret:r,wbc:w,plt:p});
const CASES=[
 {id:'waiha',sex:'f',title:'Woman, 46 · tired and yellow',story:'A 46-year-old woman has had two weeks of fatigue, breathlessness and yellow eyes. The spleen tip is palpable. No transfusion and no new drugs.',
  cbc:hb(74,106,352,310,9.8,265),film:{sph:28,poly:12,nrbc:1},feat:['sph','poly','nrbc'],s:{bili:'52 µmol/L',ldh:'2.4 × ULN',hapt:'<0.1 g/L',phb:'55 mg/L'},site:'extra',
  t:{dat:'POSITIVE: anti-IgG 3+, anti-C3d +',elu:'panreactive warm IgG autoantibody',of:'tail of fragile cells'},key:['dat','elu'],dx:'waiha',near:['hs','mixed'],
  why:'Spherocytes with reticulocytosis and a positive DAT for IgG (with or without C3d) point to warm autoimmune haemolysis (D&L p256, p269). The spherocytes make osmotic fragility abnormal too, so that test cannot separate it from hereditary spherocytosis (D&L p232–233); the DAT does.'},
 {id:'cad',sex:'m',title:'Man, 68 · blue fingers in winter',story:'A 68-year-old man has painful blue fingertips in cold weather and passes dark urine on cold days. The counter gives strange red cell indices.',
  cbc:hb(91,118,382,170,7.6,240),film:{agg:9,sph:5,poly:7},feat:['agg','poly','sph'],s:{bili:'34 µmol/L',ldh:'2.1 × ULN',hapt:'<0.1 g/L',phb:'180 mg/L',uhs:'positive',malb:'present'},site:'intra',
  t:{dat:'POSITIVE: anti-C3d 3+, anti-IgG −',cold:'titre 2048 at 4 °C; still reacting at 30 °C'},key:['dat','cold'],dx:'cad',near:['pch','mixed'],
  why:'Agglutination on the film, a DAT positive with complement only and a high-titre cold agglutinin with a wide thermal range: cold haemagglutinin disease (D&L p266, p269). Cold agglutinin syndromes can cause marked haemoglobinaemia (D&L p217). The high MCV and MCHC are artefacts of clumping (illustrative; for Dr Abeer to confirm).'},
 {id:'pch',sex:'m',title:'Young man, 19 · dark urine after a cold',story:'A 19-year-old man had a viral illness last week. After walking in the cold he developed back pain, fever and very dark urine.',
  cbc:hb(72,99,335,160,13.2,280),film:{sph:9,poly:6,phago:3},feat:['phago','sph','poly'],s:{bili:'46 µmol/L',ldh:'4.5 × ULN',hapt:'<0.1 g/L',phb:'900 mg/L (pink plasma)',uhs:'positive',malb:'present'},site:'intra',
  t:{dat:'POSITIVE: anti-C3d 2+, anti-IgG −',dl:'POSITIVE: lysis only in the sample chilled then warmed'},key:['dat','dl'],dx:'pch',near:['cad','pnh'],
  why:'Sudden intravascular haemolysis after cold exposure, red cells eaten by neutrophils on the film, DAT positive with complement only and a positive Donath–Landsteiner (biphasic) test: paroxysmal cold haemoglobinuria (D&L p255, p266–269). The antibody is IgG and usually has anti-P specificity (p268).'},
 {id:'mixed',sex:'f',title:'Woman, 34 · lupus and severe anaemia',story:'A 34-year-old woman with systemic lupus erythematosus is admitted with severe anaemia and jaundice.',
  cbc:hb(52,112,362,260,11.4,190),film:{sph:18,agg:5,poly:12,nrbc:2},feat:['sph','agg','poly','nrbc'],s:{bili:'68 µmol/L',ldh:'3.6 × ULN',hapt:'<0.1 g/L',phb:'260 mg/L',uhs:'positive',malb:'present'},site:'both',
  t:{dat:'POSITIVE: anti-IgG 3+, anti-C3d 3+',elu:'warm IgG autoantibody',cold:'cold IgM, titre 128, reacting at 30 °C'},key:['dat','cold'],dx:'mixed',near:['waiha','cad'],
  why:'Both a warm IgG autoantibody and a cold IgM antibody of high thermal amplitude (reacting at or above 30 °C): mixed-type autoimmune haemolytic anaemia, often with SLE or lymphoma (D&L p256, p259).'},
 {id:'drug',sex:'m',title:'Man, 52 · long antibiotic course',story:'A 52-year-old man has had very high-dose intravenous penicillin for three weeks for endocarditis of a native valve. His haemoglobin is now falling.',
  cbc:hb(86,103,348,240,8.9,310),film:{sph:16,poly:9},feat:['sph','poly'],s:{bili:'33 µmol/L',ldh:'1.9 × ULN',hapt:'0.2 g/L'},site:'extra',
  t:{dat:'POSITIVE (strong): anti-IgG 4+, anti-C3d −',elu:'eluate does not react with normal red cells',drug:'POSITIVE: reacts only with penicillin-coated cells'},key:['dat','drug'],dx:'drug',near:['waiha','dhtr'],
  why:'High-dose penicillin for weeks, strongly positive DAT with anti-IgG, and an antibody that reacts only with penicillin-treated cells (D&L p268–269). It stops when the drug is withdrawn.'},
 {id:'dhtr',sex:'f',title:'Woman, 38 · falling Hb after transfusion',story:'A 38-year-old woman with two previous pregnancies was transfused nine days ago after surgery. Her haemoglobin has dropped again and she is jaundiced.',
  cbc:hb(79,98,340,205,10.6,260),film:{sph:14,poly:8},feat:['sph','poly'],s:{bili:'41 µmol/L',ldh:'2 × ULN',hapt:'0.1 g/L'},site:'extra',
  t:{dat:'POSITIVE (mixed field): anti-IgG 2+, anti-C3d +',elu:'alloantibody against a transfused antigen (illustrative: anti-Jk(a))'},key:['dat','elu'],dx:'dhtr',near:['waiha','drug'],
  why:'A recent transfusion changes the meaning of a positive DAT: it may be an alloantibody on the donor cells. The eluate identifies it; an eluate is needed if the patient was transfused in the last month (D&L p256, p259). The antibody specificity is illustrative.'},
 {id:'hs',sex:'m',title:'Boy, 16 · jaundice and gallstones',story:'A 16-year-old boy has gallstones, a palpable spleen and intermittent jaundice. His mother had her spleen removed.',
  cbc:hb(112,84,368,230,7.2,290),film:{sph:30,poly:9},feat:['sph','poly'],s:{bili:'38 µmol/L',ldh:'1.4 × ULN',hapt:'0.2 g/L'},site:'extra',
  t:{ema:'MFI ratio 0.66',of:'increased: tail of fragile cells'},key:['dat','ema'],dx:'hs',near:['waiha','unst'],
  why:'Spherocytes, a raised MCHC, a family history and a NEGATIVE DAT, with EMA binding below 0.8: hereditary spherocytosis (D&L p232–234). Haemolysis is mainly in the spleen, so plasma haemoglobin is normal or only slightly raised (p217).'},
 {id:'g6pd',sex:'m',title:'Boy, 8 · dark urine after a meal',story:'An 8-year-old boy turned pale two days after eating fresh fava beans and passes urine the colour of cola. (Adult reference ranges are shown.)',
  cbc:hb(66,92,350,120,14.5,330),film:{bite:14,icc:12,poly:4,sph:3},feat:['bite','icc','poly'],s:{bili:'58 µmol/L',ldh:'3.8 × ULN',hapt:'<0.1 g/L',phb:'700 mg/L (pink plasma)',uhs:'negative (too early)',malb:'present'},site:'intra',
  t:{g6s:'NO fluorescence (deficient)',g6a:'1.4 eu/g Hb',heinz:'Heinz bodies present'},key:['g6s','g6a'],dx:'g6pd',near:['oxid','unst'],
  why:'Acute haemolysis after fava beans with bite and irregularly contracted cells: the fluorescent screen shows no fluorescence and the assay is far below normal, so G6PD deficiency (D&L p238–245). The intravascular site and the age-adjusted ranges are for Dr Abeer to confirm.'},
 {id:'pkd',sex:'f',title:'Woman, 21 · anaemic since childhood',story:'A 21-year-old woman has been anaemic and mildly jaundiced since childhood. Her parents are cousins. Splenomegaly is present.',
  cbc:hb(84,104,328,340,7.9,330),film:{poly:14,icc:2,nrbc:1},feat:['poly','nrbc'],s:{bili:'44 µmol/L',ldh:'1.8 × ULN',hapt:'0.2 g/L'},site:'extra',
  t:{pk:'3.9 eu/g Hb',of:'normal when fresh'},key:['dat','pk'],dx:'pkd',near:['hs','g6pd'],
  why:'Lifelong non-spherocytic haemolysis, negative DAT and low pyruvate kinase activity (D&L p246–247). A PK activity that is only "normal" with marked reticulocytosis would still be suspicious, because young cells have more enzyme (p247).'},
 {id:'pnh',sex:'m',title:'Man, 29 · dark morning urine',story:'A 29-year-old man passes dark urine some mornings, has attacks of abdominal pain and had a deep vein thrombosis last year.',
  cbc:hb(82,101,330,175,2.9,96),film:{poly:9},feat:['poly'],s:{bili:'31 µmol/L',ldh:'7 × ULN',hapt:'<0.1 g/L',phb:'420 mg/L',uhs:'positive',malb:'present'},site:'intra',
  t:{pnh:'GPI-deficient clone: red cells (type III) and neutrophils lack CD59 and FLAER'},key:['dat','pnh'],dx:'pnh',near:['pch','mech'],
  why:'Intravascular haemolysis with haemosiderinuria, cytopenias and thrombosis, a negative DAT, and loss of GPI-linked proteins on flow: PNH. Flow cytometry is the gold standard (D&L p271, p274–278). Red cell clones are smaller than neutrophil clones because PNH cells are destroyed (p278).'},
 {id:'ttp',sex:'f',title:'Woman, 31 · confusion and bruises',story:'A 31-year-old woman is confused and feverish, with bruises and petechiae. Creatinine is mildly raised.',
  cbc:hb(76,94,338,225,11.2,14),film:{schi:18,poly:10,nrbc:2,sph:3},feat:['schi','poly','nrbc'],s:{bili:'39 µmol/L',ldh:'6 × ULN',hapt:'<0.1 g/L',phb:'300 mg/L',uhs:'positive'},site:'intra',
  t:{adamts:'severely reduced (illustrative: <10%)',coag:'PT, APTT, fibrinogen near normal; D-dimer slightly raised'},key:['coag','adamts'],dx:'ttp',near:['mech'],
  why:'Fragments with severe thrombocytopenia and a near-normal coagulation screen: thrombotic microangiopathy; ADAMTS13 is indicated for suspected TTP (D&L p255, p271). The ADAMTS13 value is illustrative: these chapters give no cut-off.'},
 {id:'mech',sex:'m',title:'Man, 61 · new valve, new anaemia',story:'A 61-year-old man had a mechanical aortic valve a year ago. He is now breathless; a new murmur suggests a leak around the valve.',
  cbc:hb(92,90,334,190,7.4,188),film:{schi:11,poly:7},feat:['schi','poly'],s:{bili:'27 µmol/L',ldh:'3.5 × ULN',hapt:'<0.1 g/L',phb:'190 mg/L',uhs:'positive'},site:'intra',
  t:{},key:['coag','dat'],dx:'mech',near:['ttp'],
  why:'Fragments in a patient with a prosthetic valve and a leak, haemosiderinuria and a normal coagulation screen: mechanical haemolysis (D&L p254, p271). The platelet count is not strongly reduced.'},
 {id:'unst',sex:'f',title:'Girl, 12 · jaundice with every fever',story:'A 12-year-old girl gets jaundiced and passes dark urine with every infection. Her G6PD was reported normal. (Adult reference ranges are shown.)',
  cbc:hb(94,88,310,210,6.8,270),film:{icc:12,bite:5,poly:8},feat:['icc','bite','poly'],s:{bili:'45 µmol/L',ldh:'1.9 × ULN',hapt:'<0.1 g/L',phb:'60 mg/L'},site:'extra',
  t:{heinz:'Heinz bodies present',stab:'UNSTABLE: early heavy precipitate (heat and isopropanol)'},key:['heinz','stab'],dx:'unst',near:['g6pd','oxid'],
  why:'Irregularly contracted cells and Heinz bodies with a normal G6PD: think of an unstable haemoglobin; the heat or isopropanol stability test shows early precipitation (D&L p255, p299–300). The mainly extravascular site is for Dr Abeer to confirm.'},
 {id:'oxid',sex:'m',title:'Man, 44 · new tablets, grey lips',story:'A 44-year-old man started dapsone for a skin disease a month ago. His lips look grey-blue and he is anaemic.',
  cbc:hb(98,104,344,230,8.1,285),film:{bite:13,icc:9,poly:8},feat:['bite','icc','poly'],s:{bili:'30 µmol/L',ldh:'2 × ULN',hapt:'0.1 g/L',phb:'90 mg/L'},site:'both',
  t:{heinz:'Heinz bodies present',g6a:'12.4 eu/g Hb (young cells)'},key:['heinz','g6a'],dx:'oxid',near:['g6pd','unst'],
  why:'An oxidant drug, irregularly contracted cells and Heinz bodies (with methaemoglobinaemia possible) with normal G6PD activity: oxidant-induced haemolysis (D&L p270–271). The "both" site is for Dr Abeer to confirm.'},
 {id:'g6trap',trap:1,sex:'m',title:'Man, 27 · "G6PD screen is normal"',story:'A 27-year-old man passed dark urine after an antimalarial tablet six days ago. The ward says G6PD deficiency is excluded because the screen was normal.',
  cbc:hb(96,108,340,320,11.8,340),film:{poly:15,bite:4,icc:3},feat:['poly','bite','icc'],s:{bili:'36 µmol/L',ldh:'2.2 × ULN',hapt:'0.1 g/L',uhs:'positive'},site:'intra',
  t:{g6s:'fluorescence present (reads as normal)',g6a:'6.9 eu/g Hb (low-normal despite marked reticulocytosis)',g6c:'many unstained red cells left',heinz:'few Heinz bodies'},key:['g6a','g6s'],dx:'g6pd',near:['oxid'],
  why:'Young red cells have more G6PD, so during recovery a deficient patient can screen as normal. A low-normal assay in the face of reticulocytosis should raise suspicion: repeat when the reticulocytes have settled (D&L p239, p245).'},
 {id:'het',trap:1,sex:'f',title:'Woman, 33 · normal screen, but…',story:'A 33-year-old woman had an episode of dark urine after fava beans last week. Her brother is known to be G6PD deficient. Her screen is normal.',
  cbc:hb(101,96,342,150,8.4,300),film:{bite:5,icc:4,poly:7},feat:['bite','icc','poly'],s:{bili:'29 µmol/L',ldh:'1.7 × ULN',hapt:'0.2 g/L',uhs:'positive'},site:'intra',
  t:{g6c:'mosaic: about 45% of red cells unstained',g6a:'5.8 eu/g Hb',heinz:'few Heinz bodies'},key:['g6c'],dx:'g6pd',near:['oxid'],
  why:'Screening tests miss most heterozygous women because of their two red cell populations; the cytochemical stain shows the mosaic (D&L p240–241, p245). The assay value is illustrative.'},
 {id:'datpos',trap:1,sex:'m',title:'Man, 72 · "DAT positive, start steroids?"',story:'A 72-year-old man in hospital with pneumonia and kidney disease has mild anaemia. Someone ordered a DAT and it is positive.',
  cbc:hb(112,89,330,55,13.6,390),film:{},feat:['none'],s:{bili:'8 µmol/L',hapt:'3.1 g/L'},site:'none',
  t:{dat:'weakly POSITIVE: anti-C3d +, anti-IgG −'},key:['dat','elu'],dx:'datpos',near:['waiha','cad'],
  why:'No reticulocytosis, normal bilirubin and a high haptoglobin: no haemolysis. Weak complement-only positive DATs are common in hospital patients (about 8%) and do not make a diagnosis of AIHA (D&L p260–261).'},
 {id:'liver',trap:1,sex:'f',title:'Woman, 50 · "no haptoglobin"',story:'A 50-year-old woman with cirrhosis has an undetectable haptoglobin and raised bilirubin. Is she haemolysing?',
  cbc:hb(108,103,328,62,4.6,104),film:{},feat:['none'],s:{bili:'38 µmol/L (much of it conjugated)',ldh:'1.1 × ULN',hapt:'<0.1 g/L'},site:'none',
  t:{},key:['dat'],dx:'liver',near:[],
  why:'Haptoglobin is made in the liver: a low level without other evidence of haemolysis may simply be liver disease (D&L p219). Reticulocytes and plasma haemoglobin are normal. Target cells are not drawn here.'}];

/* ---------- blood film (drawn) ---------- */
function rnd(seed){let s=2166136261;for(const ch of seed)s=Math.imul(s^ch.charCodeAt(0),16777619);return()=>{s=Math.imul(s^s>>>15,2246822507);s=Math.imul(s^s>>>13,3266489909);return((s^=s>>>16)>>>0)/4294967296}}
function disc(x,X,Y,r,fill,pale){x.beginPath();x.arc(X,Y,r,0,7);x.fillStyle=fill;x.fill();
  if(pale){const g=x.createRadialGradient(X,Y,0,X,Y,r*.6);g.addColorStop(0,'rgba(255,240,236,.95)');g.addColorStop(1,'rgba(255,240,236,0)');x.fillStyle=g;x.beginPath();x.arc(X,Y,r*.6,0,7);x.fill()}}
function cell(x,type,X,Y,r,R){const red='#d9808a';x.save();x.translate(X,Y);x.rotate(R()*6.3);
  if(type==='n')disc(x,0,0,r,red,1);
  else if(type==='sph')disc(x,0,0,r*.76,'#b64a63');
  else if(type==='poly'){disc(x,0,0,r*1.17,'#a98cb8',0);disc(x,0,0,r*.35,'rgba(255,255,255,.25)')}
  else if(type==='icc'){x.beginPath();for(let i=0;i<11;i++){const a=i/11*6.283,q=r*(.62+R()*.3);x[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}x.closePath();x.fillStyle='#b14a60';x.fill()}
  else if(type==='bite'){x.beginPath();x.arc(0,0,r,.5,5.8);x.quadraticCurveTo(r*.25,0,r*Math.cos(.5),r*Math.sin(.5));x.fillStyle=red;x.fill();if(R()<.4){x.beginPath();x.arc(r*.55,0,r*.34,0,7);x.strokeStyle=red;x.lineWidth=1.3;x.stroke()}}
  else if(type==='schi'){const k=Math.floor(R()*3);x.beginPath();
    if(k===0){x.arc(0,0,r*.9,0,Math.PI);x.lineTo(-r*.55,-r*.55);x.lineTo(-r*.2,-r*.05);x.lineTo(r*.25,-r*.05);x.lineTo(r*.6,-r*.6)}
    else if(k===1){x.moveTo(-r*.8,r*.4);x.lineTo(r*.75,r*.2);x.lineTo(-r*.05,-r*.7)}
    else{x.arc(0,0,r*.6,.2,2.9);x.lineTo(-r*.1,-r*.05)}
    x.closePath();x.fillStyle='#bd5568';x.fill()}
  else if(type==='nrbc'){disc(x,0,0,r*1.15,'#c791a4');disc(x,r*.15,0,r*.55,'#3c1d5e')}
  x.restore()}
function neut(x,X,Y,r,R,eaten){disc(x,X,Y,r*1.75,'#f1dce6');x.fillStyle='rgba(190,120,160,.35)';for(let i=0;i<40;i++){x.beginPath();x.arc(X+(R()-.5)*r*2.5,Y+(R()-.5)*r*2.5,1,0,7);x.fill()}
  const L=eaten?[[-.8,-.5],[-.4,-1],[.3,-1.1]]:[[-.7,-.3],[0,-.55],[.65,-.1],[.2,.55]];x.strokeStyle=x.fillStyle='#4b2a70';x.lineWidth=2.5;x.beginPath();L.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](X+a*r,Y+b*r));x.stroke();L.forEach(([a,b])=>disc(x,X+a*r,Y+b*r,r*.42,'#4b2a70'));
  if(eaten){disc(x,X+r*.4,Y+r*.4,r*.62,'#c25c6e');disc(x,X-r*.55,Y+r*.6,r*.45,'#c25c6e')}}
function film(x,W,H,c){const R=rnd(c.id),f=c.film||{};x.fillStyle='#f6eeee';x.fillRect(0,0,W,H);
  const r=Math.max(9,Math.min(16,W/44)),step=r*2.25,cols=Math.floor(W/step),rows=Math.floor(H/step),slots=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)slots.push([(i+.5)*W/cols+(R()-.5)*r*.6,(j+.5)*H/rows+(R()-.5)*r*.6]);
  for(let i=slots.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]]}
  const k=slots.length/90,types=[];['sph','poly','schi','bite','icc','nrbc'].forEach(t=>{for(let i=0;i<Math.max(f[t]?1:0,Math.round((f[t]||0)*k));i++)types.push(t)});
  let n=0;const take=()=>slots[n++];
  const special=[];if(f.phago)for(let i=0;i<Math.min(2,f.phago);i++)special.push(1);else if(R()<2)special.push(0);
  special.forEach(e=>{const s=slots.find((p,i)=>i>=n&&p[0]>r*3&&p[0]<W-r*3&&p[1]>r*3&&p[1]<H-r*3);if(s){slots.splice(slots.indexOf(s),1);neut(x,s[0],s[1],r,R,e);
    for(let i=slots.length-1;i>=n;i--)if(Math.hypot(slots[i][0]-s[0],slots[i][1]-s[1])<r*3)slots.splice(i,1)}});
  if(f.agg)for(let a=0;a<Math.min(f.agg,Math.round(f.agg*k)+2);a++){const s=take();if(!s)break;for(let i=0;i<6+R()*5;i++)disc(x,s[0]+(R()-.5)*r*3,s[1]+(R()-.5)*r*2.6,r*.95,'rgba(198,96,112,.92)',0),disc(x,s[0]+(R()-.5)*r*2,s[1]+(R()-.5)*r*2,r*.3,'rgba(255,235,232,.4)')}
  types.forEach(t=>{const s=take();if(s)cell(x,t,s[0],s[1],r,R)});
  while(n<slots.length){const s=take();cell(x,'n',s[0],s[1],r*(.95+R()*.1),R)}
  const pl=c.cbc.plt<30?1:c.cbc.plt<130?5:16;for(let i=0;i<pl;i++){const X=R()*W,Y=R()*H;disc(x,X,Y,r*.26,'#8a63a8');disc(x,X+2,Y+1,r*.16,'#5d3a85')}}

/* ---------- styles ---------- */
const CSS=`.cl{--b:#0b1220;--p:#111a2e;--q:#16223b;--l:#243453;--t:#e8eefc;--m:#9fb0d0;--g:#3ddc84;--r:#ff5d73;--y:#ffc24b;--a:#6fb3ff;
background:radial-gradient(1200px 500px at 20% -10%,#1b2b52 0%,transparent 60%),var(--b);color:var(--t);border-radius:14px;overflow:hidden;font:14px/1.45 var(--body,system-ui,sans-serif);position:relative;min-width:0}
.cl *{box-sizing:border-box}.cl button{font:inherit;color:inherit;cursor:pointer}
.cl.fs{position:fixed;inset:0;z-index:9999;border-radius:0;overflow:auto}
.cl-top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--l);flex-wrap:wrap}
.cl-top h2{margin:0;font:700 15px/1.2 var(--body,system-ui);flex:1 1 auto;min-width:150px}.cl-top h2 small{display:block;font-weight:400;color:var(--m);font-size:12px}
.cl-ib{background:var(--q);border:1px solid var(--l);border-radius:8px;padding:6px 10px;font-size:13px}.cl-ib:hover{border-color:var(--a)}.cl-ib[aria-pressed=true]{background:#20406e;border-color:var(--a)}
.cl-steps{display:flex;gap:4px;padding:8px 12px 0;overflow-x:auto;scrollbar-width:none}.cl-steps::-webkit-scrollbar{display:none}
.cl-st{flex:0 0 auto;background:transparent;border:1px solid var(--l);border-radius:99px;padding:5px 11px;font-size:12.5px;color:var(--m)}
.cl-st.on{background:var(--a);border-color:var(--a);color:#05101f;font-weight:700}.cl-st.ok{border-color:var(--g);color:var(--g)}.cl-st:disabled{opacity:.4;cursor:default}
.cl-task{margin:8px 12px 0;padding:8px 12px;border-radius:10px;background:linear-gradient(90deg,#173058,#132544);border:1px solid #2b4a7c;font-size:13.5px;display:flex;gap:8px;align-items:flex-start}
.cl-task b{color:var(--y);white-space:nowrap}
.cl-body{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:12px;padding:12px}
@media(max-width:860px){.cl-body{grid-template-columns:minmax(0,1fr)}}
.cl-stage{position:relative;background:#070d18;border:1px solid var(--l);border-radius:12px;overflow:hidden;min-height:200px}
.cl-stage canvas{display:block;width:100%;touch-action:manipulation}
.cl-side{display:flex;flex-direction:column;gap:10px;min-width:0}
.cl-card{background:var(--p);border:1px solid var(--l);border-radius:12px;padding:10px 12px}
.cl-card h3{margin:0 0 6px;font:700 14px/1.3 var(--body,system-ui)}.cl-card p{margin:.3em 0}
.cl-sub{color:var(--m);font-size:12.5px}.cl-src{color:#8fd1ff;font-size:11.5px;font-family:var(--mono,ui-monospace,monospace)}
.cl-flag{color:var(--y);font-size:11.5px}
.cl-btn{background:var(--a);color:#05101f!important;border:0;border-radius:9px;padding:9px 14px;font-weight:700}.cl-btn:disabled{opacity:.45;cursor:default}
.cl-btn.g{background:var(--g)}.cl-btn.ghost{background:transparent;color:var(--t)!important;border:1px solid var(--l)}
.cl-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.cl-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.cl-chip{background:var(--q);border:1px solid var(--l);border-radius:99px;padding:6px 11px;font-size:13px}
.cl-chip[aria-pressed=true]{background:#20406e;border-color:var(--a)}
.cl-chip.ok{border-color:var(--g);background:#0f3b27}.cl-chip.miss{border-color:var(--y);border-style:dashed}.cl-chip.bad{border-color:var(--r);background:#3d1420}
.cl-cases{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;padding:12px}
.cl-case{text-align:left;background:var(--p);border:1px solid var(--l);border-radius:12px;padding:10px 12px;position:relative}
.cl-case:hover{border-color:var(--a)}.cl-case b{display:block;font-size:13.5px}.cl-case span{display:block;color:var(--m);font-size:12px;margin-top:3px}
.cl-case.tr{padding-top:24px}.cl-case i{position:absolute;top:6px;right:10px;font-style:normal;font-size:11px;color:var(--y)}.cl-case em{position:absolute;bottom:8px;right:10px;font-style:normal;font-size:11px;color:var(--g)}
.cl-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.cl-tbl th,.cl-tbl td{padding:5px 6px;border-bottom:1px solid #1d2a42;text-align:left;vertical-align:top}
.cl-tbl th{color:var(--m);font-weight:600}.cl-tbl td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.cl-tip{position:absolute;z-index:3;max-width:min(300px,86%);background:rgba(10,18,34,.96);border:1px solid var(--a);border-radius:10px;padding:8px 10px;font-size:12.5px;box-shadow:0 8px 30px rgba(0,0,0,.5);pointer-events:none}
.cl-tip b{color:#fff}
.cl-cap{position:absolute;left:8px;right:8px;bottom:8px;z-index:4;background:rgba(5,10,20,.88);border:1px solid #2b4a7c;border-radius:10px;padding:8px 12px;font-size:14px;line-height:1.4;display:none}
.cl-hypo{margin:6px 12px 0;padding:5px 10px;border:1px dashed #b98a1f;border-radius:8px;background:rgba(255,194,75,.08);color:#ffd27a;font-size:12.5px}.cl-hypo b{color:#ffc24b}
.cl-cap.on{display:block;animation:clIn .3s ease}
.cl-cap[dir=rtl]{display:none!important} /* Arabic voice plays without written Arabic subtitles */
@keyframes clIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.cl-score{font:800 34px/1 var(--body,system-ui);color:var(--g)}.cl-big{font-size:15px}
.cl-dx{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px}
.cl-dx button{text-align:left;background:var(--q);border:1px solid var(--l);border-radius:9px;padding:8px 10px;font-size:13px}
.cl-dx button.ok{border-color:var(--g);background:#0f3b27}.cl-dx button.bad{border-color:var(--r);background:#3d1420}.cl-dx button.near{border-color:var(--y)}
.cl-foot{padding:4px 12px 12px;color:var(--m);font-size:11.5px}
.cl-ctrl{display:flex;gap:6px;flex-wrap:wrap;padding:8px;border-top:1px solid var(--l);background:#0a1222}
.cl details summary{cursor:pointer;color:var(--a)}
.cl-pulse{animation:clP 1.4s ease-in-out 4}@keyframes clP{50%{box-shadow:0 0 0 6px rgba(111,179,255,.25)}}
@media(prefers-reduced-motion:reduce){.cl-pulse,.cl-cap.on{animation:none}}
.cl-tubes{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.cl-tube{background:var(--q);border:1px solid var(--l);border-radius:10px;padding:8px 6px;text-align:center;font-size:12px}
.cl-tube svg{display:block;margin:0 auto 4px}.cl-tube.ok{border-color:var(--g)}.cl-tube.bad{border-color:var(--r)}
.cl-ans{display:flex;gap:4px;flex-wrap:wrap;margin:3px 0 8px}.cl-ans button{background:var(--q);border:1px solid var(--l);border-radius:99px;padding:4px 10px;font-size:12.5px}
.cl-ans button.ok{border-color:var(--g);background:#0f3b27}.cl-ans button.bad{border-color:var(--r);background:#3d1420}.cl-ans button.miss{border-color:var(--g);border-style:dashed}
.cl-tg{margin:6px 0 2px;font-size:12px;color:var(--m);font-weight:600}
.cl-tl{display:flex;flex-wrap:wrap;gap:5px}.cl-tl button{background:var(--q);border:1px solid var(--l);border-radius:8px;padding:5px 9px;font-size:12.5px;text-align:left}
.cl-tl button[aria-pressed=true]{border-color:var(--a);background:#20406e}
.cl-res td:first-child{font-weight:600}
@media(max-width:520px){.cl-tubes{grid-template-columns:repeat(3,minmax(0,1fr))}}`+`.cl-film{background:#f6eeee}.cl-cbc td b{font-variant-numeric:tabular-nums}`;

/* ---------- state ---------- */
let root=null,st=null;
const STEPS=[['cbc','1 · CBC'],['film','2 · Film'],['screen','3 · Haemolysis?'],['tests','4 · Specific tests'],['dx','5 · Diagnose']];
const fresh=c=>({c,step:'cbc',ans:{},feat:[],featDone:false,run:false,site:null,tests:[],last:null,dxPick:null});
function mount(host,opt){opt=opt||{};if(!$('#hmcss')){const s=document.createElement('style');s.id='hmcss';s.textContent=CSS;document.head.appendChild(s)}
  root=document.createElement('div');root.className='cl';host.innerHTML='';host.appendChild(root);
  const c=opt.caseId&&CASES.find(c=>c.id===opt.caseId);if(c)start(c);else picker()}
function fsOff(){if(root&&root.classList.contains('fs')){root.classList.remove('fs');const b=root.querySelector('[data-a=fs]');if(b)b.textContent='⛶ Full screen';setTimeout(draw,50)}}
addEventListener('popstate',fsOff);addEventListener('resize',()=>{if(root&&st&&root.isConnected)draw()});
function shell(){root.innerHTML=`<div class="cl-top"><h2>Virtual haemolysis lab<small>Is it haemolysis, where, and why? · ${st?esc(st.c.title):'choose a case'}</small></h2>
  <button class="cl-ib" data-a="cases">☰ Cases</button><button class="cl-ib" data-a="ref">📚 Book values</button><button class="cl-ib" data-a="fs">⛶ Full screen</button></div><div class="cl-hypo" role="note"><b>Hypothetical values</b> for teaching, not real patient data. Every laboratory sets its own reference ranges.</div>`;
  root.querySelector('.cl-top').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
    if(a==='cases')picker();else if(a==='ref')refCard();
    else if(a==='fs'){const on=root.classList.toggle('fs');b.textContent=on?'✕ Exit full screen':'⛶ Full screen';if(on)history.pushState({hm:1},'');setTimeout(draw,50)}})}
const footHTML=()=>`<p class="cl-foot">Films, tubes and plots are drawn by this app (schematic); no textbook figure or table is reproduced. Ranges and rules come from <b>D&amp;L</b> = Dacie and Lewis Practical Haematology, 12th ed. (2017), chapters 2 and 11–14, printed page numbers. Patient values are illustrative and await review by Ass. Prof. Abeer Mohammed. Teaching aid only.</p>`;
function picker(){st=null;shell();const best=JSON.parse(lsGet('hm_best','{}'));
  const card=c=>{const i=CASES.indexOf(c);return `<button class="cl-case${c.trap?' tr':''}" data-c="${c.id}"><b>Case ${i+1} · ${esc(c.title)}</b><span>${esc(c.story)}</span>${c.trap?'<i>advanced</i>':''}${best[c.id]!=null?`<em>best ${best[c.id]}/100</em>`:''}</button>`};
  const core=CASES.filter(c=>!c.trap),tr=CASES.filter(c=>c.trap);
  const el=document.createElement('div');el.innerHTML=`<div class="cl-task"><b>Your lab</b><span>Each case starts with the blood count. Read it, look at the film, decide whether the red cells are being destroyed and where, order only the tests you need, then make the diagnosis.</span></div>
   <div class="cl-row" style="padding:10px 12px 0"><button class="cl-btn" data-r="1">🎲 Mystery case</button><span class="cl-sub">${CASES.length} cases · ${core.length} core and ${tr.length} advanced</span></div>
   <h3 style="margin:14px 12px 0;font-size:13px;color:#9fb0d0">Core cases</h3><div class="cl-cases">${core.map(card).join('')}</div>
   <h3 style="margin:4px 12px 0;font-size:13px;color:#ffc24b">Advanced traps</h3><div class="cl-cases">${tr.map(card).join('')}</div>${footHTML()}`;
  root.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c)start(CASES.find(c=>c.id===b.dataset.c));else if(b.dataset.r)start(CASES[Math.floor(Math.random()*CASES.length)])})}
function start(c){st=fresh(c);shell();
  const w=document.createElement('div');w.innerHTML=`<div class="cl-steps" role="tablist"></div><div class="cl-task" id="hmTask"></div>
   <div class="cl-body"><div><div class="cl-stage" id="hmStage"><canvas id="hmCv" role="img"></canvas></div><div class="cl-ctrl" id="hmCtrl"></div></div><div class="cl-side" id="hmSide"></div></div>${footHTML()}`;
  root.appendChild(w);go('cbc')}
const cbcDone=()=>ASK.every(k=>st.ans[k]);
function stepsBar(){const done={cbc:cbcDone(),film:st.featDone,screen:!!st.site,tests:st.tests.length>0,dx:!!st.dxPick};
  const open={cbc:1,film:cbcDone(),screen:st.featDone,tests:!!st.site,dx:!!st.site&&st.tests.length>0};
  const bar=$('.cl-steps',root);bar.innerHTML=STEPS.map(([k,t])=>`<button class="cl-st${st.step===k?' on':''}${done[k]&&st.step!==k?' ok':''}" data-s="${k}" ${open[k]?'':'disabled'}>${done[k]?'✓ ':''}${t}</button>`).join('');
  bar.onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)go(b.dataset.s)}}
const task=t=>{$('#hmTask',root).innerHTML='<b>Now</b><span>'+t+'</span>'};
const side=h=>{$('#hmSide',root).innerHTML=h};
const ctrl=h=>{$('#hmCtrl',root).innerHTML=h};
const next=(to,label,show)=>{ctrl(show?`<button class="cl-btn g" id="hmNext">${label} →</button>`:`<span class="cl-sub" style="padding:6px">${label}</span>`);const n=$('#hmNext',root);if(n)n.onclick=()=>go(to)};
function go(s){st.step=s;({cbc:vCbc,film:vFilm,screen:vScreen,tests:vTests,dx:vDx})[s]();stepsBar();draw()}
const story=()=>`<div class="cl-card"><h3>The patient</h3><p>${esc(st.c.story)}</p></div>`;
const ansClass=(ans,right,a)=>ans?(a===right?(a===ans?'ok':'miss'):a===ans?'bad':''):'';

/* ---------- step 1: CBC ---------- */
function vCbc(){const c=st.c;task(cbcDone()?'Blood count read. Now look at the film.':'Classify the results against the reference ranges.');
  const row=k=>{const ans=st.ans[k],right=cls(c,k),R=CBC[k];return `<div class="cl-tg">${R.n} <span class="cl-src">ref ${rng(c,k)} ${R.u} · D&amp;L p11</span></div><div><b>${c.cbc[k]} ${R.u}</b></div><div class="cl-ans" data-k="${k}">${[['low','Low'],['n','Normal'],['high','High']].map(([a,t])=>`<button data-v="${a}" class="${ansClass(ans,right,a)}" ${ans?'disabled':''}>${t}</button>`).join('')}</div>`};
  side(story()+`<div class="cl-card"><h3>Blood count</h3>${ASK.map(row).join('')}<p class="cl-sub">White cells: ${c.cbc.wbc} ×10⁹/L (ref 4–10).</p></div>`);
  next('film',cbcDone()?'Next: blood film':'Answer all five.',cbcDone());
  $('#hmSide',root).querySelectorAll('.cl-ans').forEach(g=>g.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;st.ans[g.dataset.k]=b.dataset.v;vCbc();stepsBar();draw()})}

/* ---------- step 2: film ---------- */
function vFilm(){const c=st.c,D=st.featDone;task(D?'Film read. Next: is this haemolysis, and where?':'Tick everything you see on the film, then check.');
  side(`<div class="cl-card"><h3>What do you see?</h3><div class="cl-chips">${Object.entries(FEAT).map(([k,n])=>`<button class="cl-chip ${D?(c.feat.includes(k)?(st.feat.includes(k)?'ok':'miss'):st.feat.includes(k)?'bad':''):''}" data-f="${k}" aria-pressed="${st.feat.includes(k)}" ${D?'disabled':''}>${n}</button>`).join('')}</div>${D?`<p class="cl-sub">Green: you saw it. Dashed: on the film and missed. Red: not on this film.</p>`:''}<p class="cl-src">Film morphology and its meaning: D&amp;L Table 13-1 p255. The film is a drawing, not a photograph.</p></div>`);
  if(D)next('screen','Next: haemolysis screen',true);else{ctrl(`<button class="cl-btn" id="hmChk" ${st.feat.length?'':'disabled'}>Check my reading</button>`);$('#hmChk',root).onclick=()=>{st.featDone=true;vFilm();stepsBar()}}
  $('#hmSide',root).querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const k=b.dataset.f,i=st.feat.indexOf(k);if(i>=0)st.feat.splice(i,1);else{if(k==='none')st.feat.length=0;else{const n=st.feat.indexOf('none');if(n>=0)st.feat.splice(n,1)}st.feat.push(k)}vFilm()})}

/* ---------- step 3: haemolysis screen ---------- */
const sv=(c,k)=>c.s[k]||SCR[k].d;
function vScreen(){const c=st.c;task(!st.run?'Run the haemolysis screen.':st.site?'Now order the tests that find the cause.':'Is there haemolysis, and where is it happening?');
  side((st.run?`<div class="cl-card"><h3>Haemolysis screen</h3><table class="cl-tbl cl-res"><tr><td>Reticulocytes</td><td>${c.cbc.ret} ×10⁹/L<div class="cl-src">ref 50–100 · D&amp;L p11</div></td></tr>${Object.entries(SCR).map(([k,S])=>`<tr><td>${S.n}</td><td>${esc(sv(c,k))}<div class="cl-src">ref ${esc(S.ref)} · ${esc(S.src)}</div></td></tr>`).join('')}</table></div>
   <div class="cl-card"><h3>Your reading</h3><div class="cl-ans" id="hmSite" style="flex-direction:column;align-items:stretch">${SITE.map(([k,t])=>`<button data-v="${k}" style="text-align:left" class="${ansClass(st.site,c.site,k)}" ${st.site?'disabled':''}>${t}</button>`).join('')}</div>${st.site?`<p class="${st.site===c.site?'':'cl-flag'}">${st.site===c.site?'✓ Right.':'✗ The better reading is: '+SITE.find(x=>x[0]===c.site)[1]+'.'}</p><p class="cl-sub">Haptoglobin falls with haemolysis at either site; marked haemoglobinaemia and haemosiderin in urine point to intravascular destruction (D&amp;L p217–221).</p>`:''}</div>`:story()));
  if(!st.run){ctrl('<button class="cl-btn" id="hmRun">▶ Run the screen</button>');$('#hmRun',root).onclick=()=>{st.run=true;vScreen();draw()}}
  else next('tests',st.site?'Next: specific tests':'Give your reading.',!!st.site);
  const g=$('#hmSite',root);if(g)g.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;st.site=b.dataset.v;vScreen();stepsBar()}}

/* ---------- step 4: specific tests ---------- */
const res=(c,k)=>c.t[k]||TEST[k][2];
function vTests(){const c=st.c;task('Order only what the pattern needs. More than 4 tests costs points. Then diagnose.');
  side(`<div class="cl-card"><h3>Order tests</h3>${TESTS.map(([g,L])=>`<div class="cl-tg">${g}</div><div class="cl-tl">${L.map(([k,n])=>`<button data-t="${k}" aria-pressed="${st.tests.includes(k)}">${st.tests.includes(k)?'✓ ':''}${esc(n)}</button>`).join('')}</div>`).join('')}</div>
   ${st.tests.length?`<div class="cl-card"><h3>Results (${st.tests.length})</h3><table class="cl-tbl cl-res">${st.tests.map(k=>{const [,n,,ref,src]=TEST[k];return `<tr><td>${esc(n)}</td><td>${esc(res(c,k))}<div class="cl-src">ref ${esc(ref)} · ${esc(src)}</div></td></tr>`}).join('')}</table></div>`:''}`);
  next('dx',st.tests.length?'Next: diagnose':'Order at least one test.',st.tests.length>0);
  $('#hmSide',root).querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const k=b.dataset.t;if(!st.tests.includes(k))st.tests.push(k);st.last=k;vTests();stepsBar();draw()})}

/* ---------- step 5: diagnose and report ---------- */
function score(){const c=st.c,s={};
  s.cbc=ASK.reduce((a,k)=>a+(st.ans[k]===cls(c,k)?2:0),0);
  const hit=c.feat.filter(k=>st.feat.includes(k)).length,bad=st.feat.filter(k=>!c.feat.includes(k)).length;s.film=Math.max(0,Math.round(15*(hit-bad)/c.feat.length));
  s.site=st.site===c.site?15:0;
  const got=c.key.filter(k=>st.tests.includes(k)).length;s.tests=Math.max(0,Math.round(20*got/c.key.length)-3*Math.max(0,st.tests.length-4));
  s.dx=st.dxPick===c.dx?40:(c.near||[]).includes(st.dxPick)?12:0;
  s.t=s.cbc+s.film+s.site+s.tests+s.dx;return s}
function report(){const c=st.c,s=score(),ok=st.dxPick===c.dx,near=!ok&&(c.near||[]).includes(st.dxPick),miss=c.key.filter(k=>!st.tests.includes(k));
  return `<div class="cl-card"><h3>Your report</h3><div class="cl-score">${s.t}<span style="font-size:15px;color:var(--m)">/100</span></div>
   <p class="cl-big">${ok?'✓ Correct: ':near?'≈ Close, but not quite. The diagnosis is ':'✗ The diagnosis is '}<b>${esc(DX[c.dx])}</b>${ok?'':' (you chose '+esc(DX[st.dxPick])+')'}.</p>
   <table class="cl-tbl"><tr><td>Blood count</td><td class="n">${s.cbc}/10</td></tr><tr><td>Film</td><td class="n">${s.film}/15</td></tr><tr><td>Haemolysis and site</td><td class="n">${s.site}/15</td></tr><tr><td>Specific tests${miss.length?' (key test missed: '+miss.map(k=>esc(TEST[k][1])).join(', ')+')':''}${st.tests.length>4?' · '+st.tests.length+' ordered':''}</td><td class="n">${s.tests}/20</td></tr><tr><td>Diagnosis</td><td class="n">${s.dx}/40</td></tr></table></div>
   <div class="cl-card"><h3>Why</h3><p>${esc(c.why)}</p><p class="cl-flag">All patient values are illustrative teaching values chosen to fit the book pattern.</p></div>`}
function vDx(){const c=st.c;task(st.dxPick?'Read your report. Try another case from ☰ Cases.':'Choose the diagnosis that fits the whole pattern.');
  side(!st.dxPick?`<div class="cl-card"><h3>Diagnosis</h3>${DXG.map(([g,L])=>`<div class="cl-tg">${g}</div><div class="cl-dx">${L.map(k=>`<button data-d="${k}">${esc(DX[k])}</button>`).join('')}</div>`).join('')}</div>`:report());
  ctrl(!st.dxPick?'<span class="cl-sub" style="padding:6px">Pick one diagnosis.</span>':'<button class="cl-btn" id="hmAgain">↻ Try this case again</button><button class="cl-btn ghost" id="hmCases">☰ Another case</button>');
  $('#hmSide',root).querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{st.dxPick=b.dataset.d;const sc=score(),best=JSON.parse(lsGet('hm_best','{}'));if(best[c.id]==null||sc.t>best[c.id]){best[c.id]=sc.t;lsSet('hm_best',JSON.stringify(best))}vDx();stepsBar();draw()});
  const a=$('#hmAgain',root);if(a)a.onclick=()=>start(c);const p=$('#hmCases',root);if(p)p.onclick=picker}

/* ---------- book values card ---------- */
function refCard(){const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
  const rows=[['Haemoglobin','men 130–170, women 120–150 g/L','D&L p11'],['MCV · MCHC','83–101 fL · 315–345 g/L','D&L p11'],['Reticulocytes','50–100 ×10⁹/L','D&L p11']].concat(Object.values(SCR).map(S=>[S.n,S.ref,S.src]),TESTS.flatMap(g=>g[1].map(t=>[t[1],t[3],t[4]])));
  ov.innerHTML=`<div class="cl" style="max-width:900px;width:100%;max-height:90vh;overflow:auto;padding:14px"><div class="cl-row" style="justify-content:space-between"><h3 style="margin:0">Book values</h3><button class="cl-btn ghost" data-x="1">✕ Close</button></div>
   <table class="cl-tbl"><tr><th>Test</th><th>Reference or rule</th><th>Source</th></tr>${rows.map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td class="cl-src">${esc(r[2])}</td></tr>`).join('')}</table></div>`;
  document.body.appendChild(ov);ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-x]'))ov.remove()})}

/* ---------- drawing ---------- */
const T=(x,s,X,Y,col,font,al)=>{x.fillStyle=col;x.font=font||'13px system-ui';x.textAlign=al||'left';x.fillText(s,X,Y);x.textAlign='left'};
function tube(x,X,Y,w,h,col,label){x.fillStyle='rgba(230,240,255,.14)';x.strokeStyle='rgba(230,240,255,.5)';x.beginPath();x.roundRect(X,Y,w,h,[4,4,w/2,w/2]);x.fill();x.stroke();x.fillStyle=col;x.beginPath();x.roundRect(X+2,Y+h*.3,w-4,h*.7-2,[0,0,w/2,w/2]);x.fill();T(x,label,X+w/2,Y+h+18,'#9fb0d0','12px system-ui','center')}
function draw(){const cv=root&&$('#hmCv',root);if(!cv||!st)return;const c=st.c,W=cv.parentNode.clientWidth||600;
  const isFilm=st.step==='cbc'||st.step==='film'||st.step==='dx'||(st.step==='screen'&&!st.run)||(st.step==='tests'&&!['dat','ema','of','pnh'].includes(st.last));
  const H=Math.round(Math.max(250,Math.min(420,W*.66)));cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cv.style.height=H+'px';
  const x=cv.getContext('2d');x.setTransform(DPR,0,0,DPR,0,0);cv.setAttribute('aria-label',isFilm?'Drawn blood film for this case':'Drawn test result for this case');
  if(isFilm){film(x,W,H,c);return}
  x.fillStyle='#0a1222';x.fillRect(0,0,W,H);
  if(st.step==='screen'){const pink=parseFloat(sv(c,'phb'))>40,dark=parseFloat(sv(c,'phb'))>150,yel=parseFloat(sv(c,'bili'))>17,w=Math.min(56,W/8),h=H*.6;
    tube(x,W*.3-w/2,30,w,h,parseFloat(sv(c,'phb'))>600?'#c8404a':dark?'#d9776a':pink?'#e0a066':yel?'#e2b83c':'#d9cf8a','Plasma');
    tube(x,W*.7-w/2,30,w,h,c.site==='intra'||c.site==='both'?(dark?'#5a1c1c':'#9a5a2a'):yel?'#c99a2e':'#e8d870','Urine');
    T(x,'Schematic colours',W/2,H-12,'#9fb0d0','12px system-ui','center');return}
  const k=st.last,P=16;T(x,TEST[k][1],P,24,'#9fb0d0','600 13px system-ui');
  const axes=()=>{x.strokeStyle='#3a4f7a';x.beginPath();x.moveTo(P+24,40);x.lineTo(P+24,H-36);x.lineTo(W-P,H-36);x.stroke()};
  if(k==='dat'){const v=res(c,k),g=/anti-IgG [1-4]/.test(v),c3=/anti-C3d [1-4+]/.test(v),w=Math.min(60,W/7),h=H*.55,R=rnd(c.id+'dat');
    [['anti-IgG',g],['anti-C3d',c3],['Control',false]].forEach(([n,pos],i)=>{const X=W*(.22+.28*i)-w/2,Y=50;x.strokeStyle='rgba(230,240,255,.5)';x.beginPath();x.roundRect(X,Y,w,h,[4,4,w/2,w/2]);x.stroke();
      if(pos){x.fillStyle='#c4485c';for(let j=0;j<9;j++){const a=X+10+R()*(w-20),b=Y+h*.45+R()*h*.45;x.beginPath();x.arc(a,b,3+R()*5,0,7);x.fill()}}else{x.fillStyle='rgba(196,72,92,.6)';x.beginPath();x.roundRect(X+2,Y+h*.45,w-4,h*.55-2,[0,0,w/2,w/2]);x.fill()}
      T(x,n+(pos?' · agglutinates':' · smooth'),X+w/2,Y+h+20,pos?'#ffc24b':'#9fb0d0','12px system-ui','center')})}
  else if(k==='ema'){axes();const m=parseFloat(res(c,k).replace('MFI ratio ',''))||1;const curve=(mu,col,fill)=>{x.beginPath();for(let i=0;i<=100;i++){const X=P+24+(W-2*P-24)*i/100,v=Math.exp(-Math.pow((i-mu)/9,2));x[i?'lineTo':'moveTo'](X,H-36-v*(H-90))}x.strokeStyle=col;x.lineWidth=2;x.stroke();if(fill){x.fillStyle=fill;x.fill()}x.lineWidth=1};
    curve(64,'#6fb3ff');curve(64*m,'#ffc24b','rgba(255,194,75,.18)');T(x,'blue: normal controls · amber: patient · EMA fluorescence →',P+24,H-14,'#9fb0d0','12px system-ui')}
  else if(k==='of'){axes();const inc=/fragile/.test(res(c,k));const curve=(mu,col,tail)=>{x.beginPath();for(let i=0;i<=100;i++){const s=2+i/100*5,v=Math.min(1,1/(1+Math.exp((s-mu)*5))*(1-tail)+tail/(1+Math.exp((s-5.6)*4))),X=P+24+(W-2*P-24)*i/100;x[i?'lineTo':'moveTo'](X,H-36-v*(H-90))}x.strokeStyle=col;x.lineWidth=2;x.stroke();x.lineWidth=1};
    curve(4.2,'#6fb3ff',0);curve(4.2+(inc?.35:0),'#ffc24b',inc?.25:0);T(x,'lysis % against NaCl 2 → 7 g/L · blue: normal · amber: patient',P+24,H-14,'#9fb0d0','12px system-ui')}
  else if(k==='pnh'){axes();const pos=/clone:/.test(res(c,k)),R=rnd(c.id+'pnh');for(let i=0;i<700;i++){const bad=pos&&i<280,X=P+24+(W-2*P-24)*(bad?.18:.72)+(R()+R()+R()-1.5)*W*.07,Y=40+(H-76)*.45+(R()+R()+R()-1.5)*H*.13;x.fillStyle=bad?'#ffc24b':'#6fb3ff';x.fillRect(X,Y,2,2)}
    T(x,'CD59 →  (amber: GPI-deficient cells)',P+24,H-14,'#9fb0d0','12px system-ui')}}

/* ---------- cases for "CBC first" (same patients, same illustrative values) ---------- */
const QUIZ={waiha:['hs','cad','ttp'],cad:['waiha','pch','mech'],hs:['waiha','pkd','g6pd'],g6pd:['oxid','waiha','pnh'],ttp:['mech','waiha','pnh'],pnh:['pkd','mech','waiha']};
const QNAME={g6pd:'G6PD deficiency (acute haemolysis)'};
function quiz(){return Object.entries(QUIZ).map(([id,la])=>{const c=CASES.find(c=>c.id===id);
  return {id:'hl-'+id,lab:id,g:'Haemolytic anaemia',name:QNAME[id]||DX[id],la:la.map(a=>a),sum:'Haemolytic anaemia. Work the same patient up step by step in the virtual haemolysis lab.',
    cbc:CORD.map(k=>{const f=cls(c,k);return [CBC[k].n,c.cbc[k],CBC[k].u,rng(c,k),f==='low'?'L':f==='high'?'H':'']}),
    cbcn:'Hypothetical values. '+c.story,diff:[],pb:c.feat.map(f=>FEAT[f]),bm:[],cyto:[],gen:[],fpos:[],fneg:[],slides:[],atlas:[],
    oth:Object.keys(c.s).map(k=>SCR[k].n+': '+c.s[k]).concat(c.key.map(k=>TEST[k][1]+': '+res(c,k))),pit:[c.why]}})}
const names=()=>Object.assign({},DX);

window.HaemLab={mount,quiz,names,CASES};
})();
