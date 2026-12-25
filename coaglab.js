/* Virtual haemostasis lab: the right tube, the first-line screen (PT, APTT, TT, Clauss fibrinogen, platelet count),
   the 1:1 mixing study at 0 h and 2 h, specific tests (factor assays, VWF panel and multimers, Bethesda, DRVVT,
   TT with protamine, anti-Xa, D-dimer, platelet aggregation) and the diagnosis (100-point report).
   SCIENCE RULE: reference ranges, patterns and rules come from Dacie and Lewis Practical Haematology 12e (2017)
   ch. 2, 18, 19, 20 and Laboratory Hematology Practice (2012) ch. 32-41, with book and page on screen (project report
   haemostasis-lab-textbook-report-2026-12-23.md). Every PATIENT number is an illustrative teaching value chosen to fit
   the book pattern; none is a real patient result. Items that need Ass. Prof. Abeer Mohammed's review are flagged.
   COPYRIGHT RULE: every visual (tubes, clot curves, mixing bars, multimer lanes, aggregation traces) is drawn by this
   code; no book figure or table image is reproduced. Plain JS, no libraries. */
(function(){'use strict';
if(window.CoagLab)return;
const $=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SLOW=Math.min(screen.width,screen.height)<700||(navigator.hardwareConcurrency||8)<=4;
const DPR=Math.min(window.devicePixelRatio||1,SLOW?1.5:2);
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

/* ---------- sources ---------- */
const SRC={'D&L':'Dacie and Lewis Practical Haematology, 12th ed. (Bain, Bates, Laffan, eds., Elsevier 2017), chapters 2, 18, 19 and 20',
  'LHP':'Laboratory Hematology Practice (Kottke-Marchant and Davis, eds., Wiley-Blackwell 2012), chapters 32–41'};

/* ---------- reference ranges (book values; every laboratory sets its own: D&L p381–382, LHP p429) ---------- */
const SCR={
  pt:{n:'PT',full:'Prothrombin time',u:'s',lo:11,hi:16,ref:'11–16 s',src:'D&L p380–381 (rabbit thromboplastin; recombinant human 10–12 s)',kind:'clot'},
  aptt:{n:'APTT',full:'Activated partial thromboplastin time',u:'s',lo:26,hi:40,ref:'26–40 s',src:'D&L p381–382 ("typically 26 to 40 s")',kind:'clot'},
  tt:{n:'TT',full:'Thrombin time',u:'s',lo:15,hi:19,ref:'15–19 s',src:'D&L p382 (within 2 s of control; ≥20 s definitely abnormal)',kind:'clot'},
  fib:{n:'Fibrinogen',full:'Fibrinogen (Clauss)',u:'g/l',lo:1.8,hi:3.6,ref:'1.8–3.6 g/l',src:'D&L p383 (LHP p426: 170–410 mg/dl)',kind:'lvl'},
  plt:{n:'Platelets',full:'Platelet count',u:'×10⁹/l',lo:150,hi:410,ref:'150–410 ×10⁹/l',src:'D&L Table 2-1 p11 (280 ± 130 ×10⁹/l)',kind:'lvl'}};
const SORD=['pt','aptt','tt','fib','plt'];
const NORM={pt:13,aptt:32,tt:17,fib:2.8,plt:250};
/* INR shown with an illustrative reagent: GMNPT 13 s, ISI 1.0. Formula D&L p428. */
const GMNPT=13,ISI=1.0;
const FAC={II:[.7,1.3],V:[.7,1.3],VII:[.7,1.3],X:[.7,1.3],VIII:[.5,1.5],IX:[.7,1.2],XI:[.7,1.2],XII:[.7,1.5]};
const FSRC='LHP Table 33.3 p440 (FVIII in D&L p388: 0.45–1.58 iu/ml)';

/* ---------- specific tests ---------- */
const TESTS=[
 ['Factor assays',[['f8','Factor VIII:C'],['f9','Factor IX'],['f11','Factor XI'],['f7','Factor VII'],['f5','Factor V'],['f10','Factor X'],['f2','Factor II (prothrombin)']]],
 ['Von Willebrand factor',[['vwfag','VWF antigen'],['vwfrco','VWF ristocetin cofactor (with RCo:Ag ratio)'],['mult','VWF multimers']]],
 ['Inhibitors and lupus anticoagulant',[['beth','Bethesda assay (anti-FVIII)'],['drvvt','DRVVT screen and confirm']]],
 ['Anticoagulants and fibrinolysis',[['ttprot','TT repeated with protamine'],['antixa','Anti-Xa assay'],['dd','D-dimer']]],
 ['Platelets',[['film','Blood film: platelet size'],['agg','Platelet aggregation (LTA)']]]];
const TNAME={};TESTS.forEach(g=>g[1].forEach(([k,n])=>TNAME[k]=n));
const FK={f8:'VIII',f9:'IX',f11:'XI',f7:'VII',f5:'V',f10:'X',f2:'II'};
const AGN=[['adp','ADP'],['col','Collagen'],['ri','Ristocetin 1.2 mg/ml'],['aa','Arachidonic acid'],['lri','Low-dose ristocetin 0.5 mg/ml']];
const AGT={N:'normal',1:'primary wave only',R:'reduced',0:'absent',E:'enhanced (abnormal)',X:'no response (normal)'};

/* ---------- diagnoses ---------- */
const DX={haemA:'Haemophilia A',haemB:'Haemophilia B',vwd1:'VWD type 1',vwd2a:'VWD type 2A',vwd2b:'VWD type 2B',vwd2n:'VWD type 2N',vwd3:'VWD type 3',
  f7:'Factor VII deficiency',vitk:'Vitamin K deficiency',liver:'Liver disease',dic:'DIC',vka:'Warfarin (vitamin K antagonist)',ufh:'Heparin (UFH) in the sample',
  xa:'Anti-Xa DOAC (rivaroxaban/apixaban)',dabi:'Dabigatran (direct thrombin inhibitor)',la:'Lupus anticoagulant',acqA:'Acquired haemophilia A (anti-FVIII)',
  gt:'Glanzmann thrombasthenia',bss:'Bernard–Soulier syndrome',asp:'Aspirin effect'};
const DXG=[['Factor deficiency',['haemA','haemB','f7']],['Von Willebrand disease',['vwd1','vwd2a','vwd2b','vwd2n','vwd3']],['Acquired',['vitk','liver','dic','acqA','la']],['Anticoagulant drugs',['vka','ufh','xa','dabi']],['Platelet function',['gt','bss','asp']]];
const NEAR={haemA:['vwd2n','haemB'],haemB:['haemA'],vwd2n:['haemA'],vwd1:['vwd2a','vwd3'],vwd2a:['vwd2b','vwd1'],vwd2b:['vwd2a'],vwd3:['haemA','vwd1'],
  vitk:['vka','liver'],vka:['vitk','liver'],liver:['vitk','dic'],dic:['liver'],xa:['dabi','vka'],dabi:['ufh','xa'],ufh:['dabi'],la:['acqA'],acqA:['la','haemA'],
  gt:['bss','asp'],bss:['gt','vwd2b'],asp:['gt'],f7:['vitk','vka']};

/* ---------- cases ----------
   s: screen values (missing = normal NORM). mix: 'corr' | 'inh' | 'tdi' | null (screen normal). m0/m2: APTT or PT of the 1:1 mix.
   f: factor levels iu/ml (missing = 1.0). All patient values are ILLUSTRATIVE (chosen to fit the book pattern). */
const CASES=[
 {id:'haemA',title:'Boy, 6 · swollen knee',story:'A 6-year-old boy has a hot, swollen knee after a minor fall. His maternal uncle "bled a lot" after a tooth extraction.',
  s:{aptt:64},mix:'corr',m0:35,m2:36,f:{VIII:.03},vw:[1.0,.95,'n'],key:['f8','vwfag'],
  why:'Isolated long APTT that corrects on mixing at 0 h and 2 h means a factor deficiency (D&L Table 18-5 p390). FVIII 0.03 iu/ml with normal VWF = haemophilia A (D&L p388); 0.01–0.05 iu/ml is moderate (LHP p439). VWF must be normal to exclude VWD type 2N and type 3.'},
 {id:'haemB',title:'Boy, 9 · thigh muscle bleed',story:'A 9-year-old boy has a deep bleed in his thigh muscle. His older brother has a "blood disorder".',
  s:{aptt:58},mix:'corr',m0:34,m2:35,f:{IX:.04},vw:[1.1,1.0,'n'],key:['f9'],
  why:'Isolated long APTT, corrected by mixing: a deficiency of an intrinsic factor (D&L Table 18-3 p384). FVIII is normal and FIX is 0.04 iu/ml: haemophilia B, moderate (LHP p439). Clinically it cannot be told from haemophilia A; only the factor assays separate them.'},
 {id:'vwd1',title:'Woman, 24 · heavy periods',story:'A 24-year-old woman has had heavy menstrual bleeding since her first period, and frequent nosebleeds. Her mother bleeds the same way.',
  s:{aptt:39},mix:null,f:{VIII:.42},vw:[.24,.20,'low'],ag:{ri:'R'},key:['vwfag','vwfrco'],
  why:'Mucosal bleeding with a normal or near-normal screen: "a prolonged APTT ... is normal in many patients with VWD and specific assays must be performed" (D&L p393). VWF:Ag and VWF:RCo both low with a function:antigen ratio above 0.6 = type 1, partial quantitative deficiency (D&L Table 18-7 p394).'},
 {id:'vwd2a',title:'Man, 30 · bleeding after a tooth extraction',story:'A 30-year-old man bled for two days after a dental extraction and has recurrent nosebleeds.',
  s:{aptt:41},mix:'corr',m0:33,m2:34,f:{VIII:.48},vw:[.40,.12,'hmw'],ag:{ri:'R'},key:['vwfrco','mult'],
  why:'VWF:RCo is far lower than VWF:Ag (ratio below 0.6) and the high-molecular-weight multimers are missing: type 2A (D&L Table 18-7 p394; D&L p395: function below 60% of antigen calls for multimer analysis).'},
 {id:'vwd2b',title:'Woman, 28 · bleeding and low platelets',story:'A 28-year-old woman has gum bleeding and nosebleeds. Several blood counts showed a mildly low platelet count.',trap:1,
  s:{aptt:40,plt:105},mix:null,f:{VIII:.45},vw:[.38,.14,'hmw'],ag:{ri:'R',lri:'E'},key:['agg','mult'],
  why:'Low RCo:Ag ratio with loss of large multimers, like 2A, but the platelets agglutinate with LOW-dose ristocetin: "abnormal ... type 2B" (D&L p403). The platelet count may be low (LHP Table 34.1 p455). Platelet-type pseudo-VWD must be excluded (D&L Table 18-7 p394).'},
 {id:'vwd2n',title:'Woman, 22 · "haemophilia carrier"?',story:'A 22-year-old woman bled after a tonsillectomy. A low FVIII was found years ago and she was told she is a carrier of haemophilia.',trap:1,
  s:{aptt:47},mix:'corr',m0:34,m2:34,f:{VIII:.12},vw:[1.0,.95,'n'],key:['f8','vwfag'],
  why:'Low FVIII with NORMAL VWF:Ag and VWF:RCo looks like mild haemophilia A. In a woman, think of VWD type 2N: VWF cannot bind and protect FVIII. "Should be distinguished from mild haemophilia A" with a VWF:FVIII binding assay (D&L Table 18-7 p394).'},
 {id:'vwd3',title:'Girl, 4 · severe nosebleeds',story:'A 4-year-old girl has severe nosebleeds and one joint bleed. Her parents are first cousins.',
  s:{aptt:72},mix:'corr',m0:36,m2:37,f:{VIII:.03},vw:[.01,.01,'abs'],ag:{ri:'0'},key:['vwfag'],
  why:'Long APTT with very low FVIII and virtually absent VWF (below 0.03 iu/ml): type 3, recessive, the most severe form (D&L Table 18-7 p394). Joint bleeds like haemophilia plus mucosal bleeding.'},
 {id:'f7',title:'Man, 35 · pre-operative screen',story:'A 35-year-old man has a routine screen before a hernia repair. He has occasional nosebleeds.',
  s:{pt:27},mix:'corr',mt:'pt',m0:14,m2:14,f:{VII:.05},key:['f7'],
  why:'Isolated long PT with a normal APTT points to factor VII (D&L Table 18-3 p384, row 2); the mix corrects, so it is a deficiency. FVII 0.05 iu/ml; the minimum for haemostasis is "probably 0.2 iu/ml or lower" (D&L p387).'},
 {id:'vitk',title:'Man, 60 · ICU on antibiotics',story:'A 60-year-old man has been in intensive care for two weeks on broad-spectrum antibiotics and is not eating. His line sites ooze.',
  s:{pt:32,aptt:47},mix:'corr',mt:'pt',m0:14,m2:15,f:{II:.25,VII:.12,IX:.30,X:.22},key:['f5','f7'],flagV:1,
  why:'Long PT more than APTT, corrected by mixing. The vitamin K-dependent factors II, VII, IX and X are low (D&L p371) while FV, which does not need vitamin K, is normal. That normal FV separates vitamin K deficiency from liver disease.'},
 {id:'liver',title:'Man, 55 · cirrhosis with ascites',story:'A 55-year-old man with cirrhosis and ascites is screened before a drainage procedure.',
  s:{pt:22,aptt:46,tt:21,fib:1.5,plt:90},mix:'corr',mt:'pt',m0:14,m2:15,f:{II:.45,V:.40,VII:.35,IX:.50,X:.45,XI:.50,VIII:1.7},vw:[2.6,2.3,'n'],dd:450,key:['f5','f8'],
  why:'Long PT and APTT with many factors low INCLUDING FV, but FVIII and VWF are not reduced (LHP p473). A dysfibrinogen can prolong the TT and give a transparent, bulky clot (D&L p383). Low platelets from the large spleen.'},
 {id:'dic',title:'Woman, 30 · septic shock after delivery',story:'A 30-year-old woman is in septic shock after a delivery. She oozes from cannula sites and has new petechiae.',
  s:{pt:21,aptt:52,tt:25,fib:.6,plt:38},mix:'corr',m0:36,m2:37,f:{V:.35,VIII:.35,II:.5,X:.5},dd:8500,key:['dd'],
  why:'Everything is abnormal: long PT, APTT and TT, fibrinogen "markedly reduced", low platelets, a very high D-dimer and a LOW FVIII, which is consumed in DIC (D&L p388, p405–406). Low FVIII helps separate DIC from liver disease.'},
 {id:'vka',title:'Man, 68 · atrial fibrillation, nosebleed',story:'A 68-year-old man with atrial fibrillation takes a long-standing tablet anticoagulant that needs regular INR checks. He has a nosebleed.',
  s:{pt:34,aptt:42},mix:'corr',mt:'pt',m0:14,m2:15,f:{II:.30,VII:.20,IX:.35,X:.25},key:[],
  why:'Long PT (the INR is reported) and a moderately long APTT (D&L p382) with normal TT and fibrinogen: a vitamin K antagonist. The usual target INR is 2.5, range 2.0–3.0 (D&L p428). The pattern is the same as vitamin K deficiency: the history separates them.'},
 {id:'ufh',title:'ICU sample from a central line',story:'A sample was taken through a central venous line in intensive care. The patient is not bleeding.',trap:1,
  s:{pt:15,aptt:98,tt:'>120'},mix:'inh',m0:88,m2:90,ttp:18,ax:'0.9 iu/ml (UFH-calibrated)',key:['ttprot'],
  why:'Very long TT and APTT with a near-normal PT is heparin (D&L p382). The TT corrects with protamine (or toluidine blue) (D&L Table 18-4 p385). Blood "through a line that has been in contact with heparin" is a classic technical error (D&L p376): ask for a fresh venepuncture sample.'},
 {id:'xa',title:'Woman, 72 · needs urgent surgery',story:'A 72-year-old woman with atrial fibrillation takes a once-daily tablet anticoagulant that needs no blood tests. She took it 3 hours ago and needs urgent surgery.',trap:1,
  s:{pt:21,aptt:41},mix:'inh',mt:'pt',m0:18,m2:18,ax:'210 ng/ml (rivaroxaban-calibrated)',key:['antixa'],flagMix:1,
  why:'PT long, APTT normal or slightly long, and a NORMAL TT: an anti-Xa DOAC (LHP p516). The PT effect depends on the reagent. Only an anti-Xa assay calibrated for that drug gives the level, in ng/ml (D&L p435). Lupus anticoagulant tests should not be done on a DOAC (D&L p413).'},
 {id:'dabi',title:'Man, 75 · emergency surgery',story:'A 75-year-old man with atrial fibrillation takes a twice-daily tablet anticoagulant. He needs emergency surgery. The thrombin time is striking.',trap:1,
  s:{pt:18,aptt:66,tt:'>120'},mix:'inh',m0:58,m2:59,ttp:'>120',ax:'no anti-Xa activity',key:['ttprot','antixa'],flagMix:1,
  why:'Very long TT like heparin, but the TT is NOT corrected by protamine and there is no anti-Xa activity: a direct thrombin inhibitor such as dabigatran (LHP p516; D&L p436). A dilute thrombin time (Hemoclot) or ecarin time gives the drug level.'},
 {id:'la',title:'Woman, 31 · two miscarriages',story:'A 31-year-old woman has had two miscarriages. She has never bled abnormally. Her APTT was long on a screen before a new pregnancy.',trap:1,
  s:{aptt:52},mix:'inh',m0:48,m2:49,dr:[1.62,1.10],key:['drvvt'],
  why:'Long APTT, no bleeding, and the 1:1 mix does NOT correct at once: an immediate inhibitor (D&L Table 18-5 p390). The DRVVT is prolonged and corrects with excess phospholipid: normalised correction above 10% = lupus anticoagulant (D&L p413). Use two tests, then repeat after 12 weeks to show persistence (D&L Table 19-1 p412, p414).'},
 {id:'acqA',title:'Man, 78 · sudden large bruises',story:'A 78-year-old man has had large bruises on his arms and a muscle bleed for two weeks. He never bled before.',trap:1,
  s:{aptt:68},mix:'tdi',m0:37,m2:60,f:{VIII:.02},beth:14,key:['f8','beth'],
  why:'Long APTT that corrects at 0 h but prolongs again after 2 h at 37 °C: a time-dependent inhibitor, "typically anti-FVIII" (D&L Table 18-5 p390). FVIII is very low and the Bethesda assay measures the inhibitor (1 Bu neutralises 50% of FVIII in 2 h, D&L p390–391). New bleeding in an elderly man = acquired haemophilia A.'},
 {id:'gt',title:'Girl, 7 · lifelong mucosal bleeding',story:'A 7-year-old girl has had nosebleeds and gum bleeding all her life. Her parents are related. Her platelet count is normal.',
  s:{},mix:null,ag:{adp:'0',col:'0',ri:'1',aa:'0'},sz:'normal',key:['agg'],
  why:'Normal screen and normal platelet count, but no aggregation with ADP, collagen or arachidonic acid; ristocetin still works (primary wave): thrombasthenia (Glanzmann) (D&L Table 18-10 p403). Confirm the missing GPIIb/IIIa by flow cytometry (D&L p403).'},
 {id:'bss',title:'Boy, 10 · large platelets',story:'A 10-year-old boy has nosebleeds. He was told he has "low platelets"; his parents say the platelets "look big".',trap:1,
  s:{plt:70},mix:null,ag:{ri:'0'},sz:'large',key:['agg','film'],
  why:'Low count of LARGE platelets with normal aggregation to ADP, collagen and arachidonic acid but absent ristocetin response: Bernard–Soulier syndrome; confirm low GPIb by flow cytometry (D&L Table 18-10 p403). Autoantibodies in immune thrombocytopenia can mimic it (D&L Fig 18-12 legend, p399).'},
 {id:'asp',title:'Man, 45 · easy bruising',story:'A 45-year-old man bruises easily. He takes tablets for headaches most days.',
  s:{},mix:null,ag:{adp:'1',col:'R',aa:'0'},sz:'normal',key:['agg'],
  why:'Normal screen; ADP gives a primary wave only, collagen is reduced and arachidonic acid fails: aspirin effect (D&L Table 18-10 p403). Stop aspirin and NSAIDs for at least 7 days and repeat the test (D&L p398).'}];

/* ---------- derived values ---------- */
const sv=(c,k)=>c.s[k]!=null?c.s[k]:NORM[k];
const num=v=>typeof v==='string'?parseFloat(v.replace(/[^\d.]/g,''))||999:v;
function sClass(k,v){const R=SCR[k],x=num(v);if(R.kind==='clot')return x>R.hi?'long':x<R.lo?'short':'n';return x<R.lo?'low':x>R.hi?'high':'n'}
const fv=(c,F)=>c.f&&c.f[F]!=null?c.f[F]:1.0;
const inr=pt=>Math.pow(pt/GMNPT,ISI);
const mixT=c=>c.mt||'aptt';
const rosner=c=>{const t=mixT(c),n=NORM[t],p=num(sv(c,t));return (c.m0-n)/p*100};
function result(c,k){ /* -> [value text, reference, source, flag text] */
  if(FK[k]){const F=FK[k],v=fv(c,F),r=FAC[F];let fl='';if(c.flagV&&F==='V')fl='Normal FV in vitamin K deficiency: inferred from D&L p371 (FV is not vitamin K dependent), not printed as a pattern. For Dr Abeer to confirm.';
    return [v.toFixed(2)+' iu/ml'+(v<r[0]?' ↓':v>r[1]?' ↑':''),r[0].toFixed(2)+'–'+r[1].toFixed(2)+' iu/ml',FSRC+(v<.4&&v>=.01?'; severity: <0.01 severe, 0.01–0.05 moderate, 0.05–0.40 mild (LHP p439)':''),fl]}
  const vw=c.vw||[1.0,.95,'n'];
  if(k==='vwfag')return [(vw[0]<.03?'<0.03':vw[0].toFixed(2))+' iu/ml'+(vw[0]<.5?' ↓':vw[0]>2?' ↑':''),'0.50–2.00 iu/ml','D&L p393; levels down to 0.30 often give no significant bleeding (D&L p395)',''];
  if(k==='vwfrco'){const r=vw[0]<.03?null:vw[1]/vw[0];return [(vw[1]<.03?'<0.03':vw[1].toFixed(2))+' iu/ml · RCo:Ag '+(r==null?'not calculable':r.toFixed(2)),'0.50–2.00 iu/ml · ratio >0.6','D&L Table 18-7 p394; function <60% of antigen → multimers (D&L p395)','']}
  if(k==='mult')return [{n:'all sizes present',low:'all sizes present, less of each',hmw:'large (high-molecular-weight) multimers missing',abs:'none detected'}[vw[2]],'all sizes present','D&L Table 18-7 p394 (type 2A loses HMW multimers)','Multimer lanes are drawn by the app, schematic.'];
  if(k==='beth')return [c.beth?c.beth+' Bu/ml':'no inhibitor detected','none detected','D&L p390–391 (1 Bu neutralises 50% of 1 unit FVIII in 2 h at 37 °C; use the dilution leaving 30–60% FVIII)',c.beth?'Titre illustrative.':''];
  if(k==='drvvt'){const d=c.dr||[1.0,1.0],cr=(d[0]-d[1])/d[0]*100;return ['screen ratio '+d[0].toFixed(2)+' · confirm ratio '+d[1].toFixed(2)+' · normalised correction '+Math.max(0,cr).toFixed(0)+'%'+(cr>10&&d[0]>1.1?' → positive':''),'correction >10% = positive; screen cut-off = 99th centile','D&L p412–413 (normalised ratio: ((PD/ND − PC/NC)/(PD/ND)) × 100)','Ratios illustrative. Do not test on a DOAC or with INR >3.0 (D&L p413).']}
  if(k==='ttprot'){const t=sv(c,'tt');if(c.ttp==null)return ['TT '+t+' s → '+t+' s (no change)','15–19 s','D&L Table 18-4 p385',''];return ['TT '+t+' s → '+c.ttp+' s'+(num(c.ttp)<20?' (corrected)':' (NOT corrected)'),'protamine corrects heparin (and FDP); toluidine blue corrects heparin only','D&L Table 18-4 p385','']}
  if(k==='antixa')return [c.ax||'no anti-Xa activity','UFH therapeutic 0.3–0.7 iu/ml; DOAC: drug-calibrated ng/ml','D&L p431, p435; LHP p516',c.ax?'Level illustrative.':''];
  if(k==='dd'){const v=c.dd||220;return [v+' ng/ml FEU'+(v>=500?' ↑':''),'kit-specific; example cut-off 500 ng/ml FEU','LHP p462, p473 (D&L p406 prints "<200 mg/l", which looks like a unit misprint)','D-dimer unit and cut-off: for Dr Abeer to choose for local use.'+(c.id==='liver'?' It may also be raised in liver disease; drawn below the cut-off here to keep the contrast with DIC simple.':'')]}
  if(k==='film')return [c.sz==='large'?'many LARGE (giant) platelets':'platelets of normal size','normal size','D&L Table 18-10 p403',''];
  if(k==='agg'){const a=Object.assign({adp:'N',col:'N',ri:'N',aa:'N',lri:'X'},c.ag||{});return [AGN.map(([g,n])=>n+': '+AGT[a[g]]).join(' · '),'ADP 2.5–10 µmol/l, collagen 1–4 µg/ml, ristocetin 1.2 mg/ml: full aggregation; low-dose ristocetin: no response','D&L p401–403, Table 18-10 p403','Aggregation traces are drawn by the app, schematic.']}
  return ['—','','',''];}
const aggOf=c=>Object.assign({adp:'N',col:'N',ri:'N',aa:'N',lri:'X'},c.ag||{});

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
@media(max-width:520px){.cl-tubes{grid-template-columns:repeat(3,minmax(0,1fr))}}`;

/* ---------- state ---------- */
let root=null,st=null,anim=null;
const STEPS=[['tube','1 · Tube'],['screen','2 · Screen'],['mix','3 · Mixing'],['tests','4 · Specific tests'],['dx','5 · Diagnose']];
function fresh(c){return {c,step:'tube',tube:null,tubeTry:0,scr:{run:0,t:0,ans:{}},mix:{run:0,t:0,ans:null},tests:[],last:null,dxPick:null}}

/* ---------- mount ---------- */
function mount(host,opt){opt=opt||{};if(!$('#clcss')){const s=document.createElement('style');s.id='clcss';s.textContent=CSS;document.head.appendChild(s)}
  root=document.createElement('div');root.className='cl';host.innerHTML='';host.appendChild(root);
  const c=opt.caseId&&CASES.find(c=>c.id===opt.caseId);if(c)start(c);else picker()}
function shell(){root.innerHTML=`<div class="cl-top"><h2>Virtual haemostasis lab<small>Bleeding or clotting? · ${st?esc(st.c.title):'choose a case'}</small></h2>
  <button class="cl-ib" data-a="cases">☰ Cases</button><button class="cl-ib" data-a="ref">📚 Book values</button><button class="cl-ib" data-a="fs">⛶ Full screen</button></div><div class="cl-hypo" role="note"><b>Hypothetical values</b> for teaching, not real patient data. Every laboratory sets its own reference ranges.</div>`;
  root.querySelector('.cl-top').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
    if(a==='cases')picker();else if(a==='ref')refCard();
    else if(a==='fs'){root.classList.toggle('fs');b.textContent=root.classList.contains('fs')?'✕ Exit full screen':'⛶ Full screen';if(root.classList.contains('fs'))history.pushState({cl:1},'');setTimeout(()=>{sizeCv();draw()},50)}})}
addEventListener('popstate',()=>{if(root&&root.classList.contains('fs')){root.classList.remove('fs');const b=root.querySelector('[data-a=fs]');if(b)b.textContent='⛶ Full screen';setTimeout(()=>{sizeCv();draw()},50)}});

function picker(){st=null;stopAnim();shell();const best=JSON.parse(lsGet('cl_best','{}'));
  const card=c=>{const i=CASES.indexOf(c);return `<button class="cl-case${c.trap?' tr':''}" data-c="${c.id}"><b>Case ${i+1} · ${esc(c.title)}</b><span>${esc(c.story)}</span>${c.trap?'<i>advanced</i>':''}${best[c.id]!=null?`<em>best ${best[c.id]}/100</em>`:''}</button>`};
  const el=document.createElement('div');el.innerHTML=`<div class="cl-task"><b>Your lab</b><span>Each case is a patient with a question about bleeding or clotting. Choose the right tube, run the screen, decide whether to mix, order only the specific tests you need, then make the diagnosis. Diagnoses stay hidden until you answer.</span></div>
   <div class="cl-row" style="padding:10px 12px 0"><button class="cl-btn" data-r="1">🎲 Mystery case</button><span class="cl-sub">${CASES.length} cases · ${CASES.filter(c=>!c.trap).length} core and ${CASES.filter(c=>c.trap).length} advanced</span></div>
   <h3 style="margin:14px 12px 0;font-size:13px;color:#9fb0d0">Core cases</h3><div class="cl-cases">${CASES.filter(c=>!c.trap).map(card).join('')}</div>
   <h3 style="margin:4px 12px 0;font-size:13px;color:#ffc24b">Advanced traps</h3><div class="cl-cases">${CASES.filter(c=>c.trap).map(card).join('')}</div>${footHTML()}`;
  root.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c)start(CASES.find(c=>c.id===b.dataset.c));else if(b.dataset.r)start(CASES[Math.floor(Math.random()*CASES.length)])})}
const footHTML=()=>`<p class="cl-foot">All tubes, clot curves, bars, multimer lanes and aggregation traces are drawn by this app; no textbook figure or table is reproduced. Ranges and rules come from ${Object.keys(SRC).map(k=>`<b>${k}</b> = ${esc(SRC[k])}`).join('; ')}. Patient values are illustrative and await review by Ass. Prof. Abeer Mohammed. Teaching aid only.</p>`;

function start(c){stopAnim();st=fresh(c);shell();
  const w=document.createElement('div');w.innerHTML=`<div class="cl-steps" role="tablist"></div><div class="cl-task" id="clTask"></div>
   <div class="cl-body"><div><div class="cl-stage" id="clStage"><canvas id="clCv"></canvas></div><div class="cl-ctrl" id="clCtrl"></div></div><div class="cl-side" id="clSide"></div></div>${footHTML()}`;
  root.appendChild(w);go('tube')}
const scrDone=()=>SORD.every(k=>st.scr.ans[k]);
function stepsBar(){const done={tube:st.tube==='cit',screen:scrDone(),mix:st.mix.ans!=null,tests:st.tests.length>0,dx:st.dxPick!=null};
  const open={tube:1,screen:st.tube==='cit',mix:scrDone(),tests:st.mix.ans!=null,dx:st.mix.ans!=null};
  $('.cl-steps',root).innerHTML=STEPS.map(([k,t])=>`<button class="cl-st${st.step===k?' on':''}${done[k]&&st.step!==k?' ok':''}" data-s="${k}" ${open[k]?'':'disabled'}>${done[k]?'✓ ':''}${t}</button>`).join('');
  $('.cl-steps',root).onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)go(b.dataset.s)}}
const task=t=>{$('#clTask',root).innerHTML='<b>Now</b><span>'+t+'</span>'};
const side=h=>{$('#clSide',root).innerHTML=h};
const ctrl=h=>{$('#clCtrl',root).innerHTML=h};
function go(s){st.step=s;stepsBar();stopAnim();({tube:vTube,screen:vScreen,mix:vMix,tests:vTests,dx:vDx})[s]();sizeCv();draw()}
function sizeCv(){const cv=root&&$('#clCv',root);if(!cv||!st)return;const w=cv.parentNode.clientWidth||600;
  const h=st.step==='tests'&&st.last==='agg'?Math.max(300,Math.min(460,w*.72)):st.step==='screen'?Math.max(280,Math.min(420,w*.62)):Math.max(230,Math.min(360,w*.55));
  cv.width=Math.round(w*DPR);cv.height=Math.round(h*DPR);cv.style.height=h+'px';cv._w=w;cv._h=h}
addEventListener('resize',()=>{if(root&&st&&root.isConnected){sizeCv();draw()}});

/* ---------- step 1: tube ---------- */
const TUBES=[['cit','Sodium citrate 3.2%, filled to the line','#3a7bd5',1],['under','Sodium citrate 3.2%, half filled','#3a7bd5',.5],['edta','EDTA','#9b59b6',1],['hep','Lithium heparin','#27ae60',1],['serum','Plain (clotted, serum)','#d23a4a',1]];
const TMSG={cit:'Correct. Trisodium citrate 32 g/l (0.109 M), 9 volumes of blood to 1 volume of anticoagulant (D&L p375).',
  under:'Under-filling leaves too much citrate for the plasma and gives a falsely long clotting time (D&L p376, technical error 2). Fill to the line.',
  edta:'EDTA is unacceptable: it directly inhibits coagulation and interferes with end-point detection (D&L p375).',
  hep:'Heparin is unacceptable: it directly inhibits coagulation (D&L p375).',
  serum:'A clotted sample has no fibrinogen or factors left to test: plasma from an anticoagulated sample is needed (D&L p375).'};
function tubeSVG(col,fill){return `<svg viewBox="0 0 40 92" width="34" height="78" aria-hidden="true"><rect x="9" y="2" width="22" height="13" rx="3" fill="${col}"/><rect x="11" y="15" width="18" height="72" rx="8" fill="rgba(230,240,255,.18)" stroke="rgba(230,240,255,.5)"/><rect x="12" y="${86-66*fill}" width="16" height="${66*fill}" rx="7" fill="#8d1b2f"/><line x1="8" y1="${86-66}" x2="32" y2="${86-66}" stroke="#ffc24b" stroke-dasharray="2 2"/></svg>`}
function vTube(){const c=st.c;
  task(st.tube==='cit'?'Good sample. Go to step 2 and run the coagulation screen.':'Read the case, then choose the tube you would send for PT, APTT, TT and fibrinogen.');
  side(`<div class="cl-card"><h3>The patient</h3><p>${esc(c.story)}</p></div><div class="cl-card"><h3>Which tube?</h3><div class="cl-tubes">${TUBES.map(([k,n,col,f])=>`<button class="cl-tube${st.tube===k?(k==='cit'?' ok':' bad'):''}" data-t="${k}">${tubeSVG(col,f)}${esc(n)}</button>`).join('')}</div><div id="clTubeMsg">${st.tube?`<p class="${st.tube==='cit'?'':'cl-flag'}" style="margin-top:8px">${esc(TMSG[st.tube])}</p>`:''}</div><p class="cl-src">The dashed line is the fill mark.</p></div>`);
  ctrl(st.tube==='cit'?`<button class="cl-btn g" id="clNext">Next: run the screen →</button>`:'<span class="cl-sub" style="padding:6px">Pick a tube on the right.</span>');
  $('#clSide',root).querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{if(st.tube==='cit')return;st.tubeTry++;st.tube=b.dataset.t;vTube();stepsBar();draw()});
  const n=$('#clNext',root);if(n)n.onclick=()=>go('screen')}

/* ---------- step 2: screen ---------- */
function vScreen(){const c=st.c,S=st.scr;
  task(!S.run?'Press "Run the screen". Watch each clot curve: the time is when the optical signal drops as fibrin forms.':scrDone()?'Screen read. Go to step 3: is a mixing study needed?':'Classify each result against the reference range on the right.');
  const opt=k=>SCR[k].kind==='clot'?[['short','Short'],['n','Normal'],['long','Prolonged']]:[['low','Low'],['n','Normal'],['high','High']];
  const row=k=>{const v=sv(c,k),R=SCR[k],ans=S.ans[k],right=sClass(k,v);
    return `<div class="cl-tg">${R.full} <span class="cl-src">ref ${R.ref} · ${esc(R.src)}</span></div>${S.run&&S.t>=1?`<div><b>${v}${R.u==='s'?' s':' '+R.u}</b>${k==='pt'?` <span class="cl-sub">INR ${inr(num(v)).toFixed(1)} (illustrative reagent: GMNPT ${GMNPT} s, ISI ${ISI.toFixed(1)}; D&L p428)</span>`:''}</div><div class="cl-ans" data-k="${k}">${opt(k).map(([a,t])=>`<button data-v="${a}" class="${ans?(a===right?(a===ans?'ok':'miss'):a===ans?'bad':''):''}" ${ans?'disabled':''}>${t}</button>`).join('')}</div>`:'<div class="cl-sub">not run yet</div>'}`};
  side(`<div class="cl-card"><h3>Coagulation screen</h3>${SORD.map(row).join('')}</div>`);
  ctrl(!S.run?`<button class="cl-btn" id="clRun">▶ Run the screen</button>`:scrDone()?`<button class="cl-btn g" id="clNext">Next: mixing study →</button>`:'<span class="cl-sub" style="padding:6px">Answer all five.</span>');
  const r=$('#clRun',root);if(r)r.onclick=()=>{S.run=1;ctrl('<span class="cl-sub" style="padding:6px">Running…</span>');animate(RM?1:3200,t=>{S.t=t;draw()},()=>{S.t=1;vScreen();stepsBar()})};
  const n=$('#clNext',root);if(n)n.onclick=()=>go('mix');
  $('#clSide',root).querySelectorAll('.cl-ans').forEach(g=>g.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;S.ans[g.dataset.k]=b.dataset.v;vScreen();stepsBar()})}

/* ---------- step 3: mixing ---------- */
const MIXO=[['none','Not needed: PT and APTT are normal'],['corr','Corrects at 0 h and 2 h: factor deficiency'],['inh','Does not correct at 0 h: immediate inhibitor'],['tdi','Corrects at 0 h, prolongs at 2 h: time-dependent inhibitor']];
function vMix(){const c=st.c,M=st.mix,right=c.mix||'none',t=mixT(c);
  task(M.ans?'Go to step 4 and order the specific tests you need.':c.mix?'Run the 1:1 mix with pooled normal plasma, then read it at 0 h and after 2 h at 37 °C.':'Decide whether a mixing study is needed.');
  side(`<div class="cl-card"><h3>1:1 mixing study</h3><p class="cl-sub">Patient plasma + pooled normal plasma 50:50, tested at once and after 2 h at 37 °C. Correction to within a few seconds of normal = deficiency; a 30–40% factor level is enough for a normal time (D&L p385; LHP p429). Rosner index >15 suggests an inhibitor (LHP p514).</p>
   ${M.run&&M.t>=1&&c.mix?`<table class="cl-tbl"><tr><th>${SCR[t].n}</th><th class="n">0 h</th><th class="n">2 h</th></tr><tr><td>Normal plasma</td><td class="n">${NORM[t]} s</td><td class="n">${NORM[t]+1} s</td></tr><tr><td>Patient</td><td class="n">${sv(c,t)} s</td><td class="n">${num(sv(c,t))>120?'>120':num(sv(c,t))+2} s</td></tr><tr><td><b>1:1 mix</b></td><td class="n"><b>${c.m0} s</b></td><td class="n"><b>${c.m2} s</b></td></tr></table><p class="cl-src">Rosner index at 0 h ≈ ${rosner(c).toFixed(0)} · ${t==='pt'?'PT mixed because it is the longer test':'APTT mixed'} · D&L Table 18-5 p390</p>${c.flagMix?'<p class="cl-flag">Mixing results with a DOAC are illustrative (D&L p413 advises against inhibitor testing on a DOAC). For Dr Abeer to confirm.</p>':''}`:''}
   <div class="cl-tg">Your reading</div><div class="cl-ans" id="clMixA" style="flex-direction:column;align-items:stretch">${MIXO.map(([k,tx])=>`<button data-v="${k}" style="text-align:left" class="${M.ans?(k===right?(k===M.ans?'ok':'miss'):k===M.ans?'bad':''):''}" ${M.ans||(c.mix&&!(M.run&&M.t>=1))?'disabled':''}>${tx}</button>`).join('')}</div>
   ${M.ans?`<p class="${M.ans===right?'':'cl-flag'}">${M.ans===right?'✓ Right.':'✗ The right reading is: '+MIXO.find(x=>x[0]===right)[1]+'.'}</p>`:''}</div>`);
  ctrl((c.mix&&!M.run?`<button class="cl-btn" id="clRun">▶ Run the 1:1 mix</button>`:'')+(!c.mix&&!M.ans?'<span class="cl-sub" style="padding:6px">The screen shows which tests are long.</span>':'')+(M.ans?`<button class="cl-btn g" id="clNext">Next: specific tests →</button>`:''));
  const r=$('#clRun',root);if(r)r.onclick=()=>{M.run=1;ctrl('<span class="cl-sub" style="padding:6px">Running…</span>');animate(RM?1:2600,x=>{M.t=x;draw()},()=>{M.t=1;vMix()})};
  const n=$('#clNext',root);if(n)n.onclick=()=>go('tests');
  $('#clMixA',root).onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;M.ans=b.dataset.v;vMix();stepsBar()}}

/* ---------- step 4: specific tests ---------- */
function vTests(){const c=st.c;
  task('Order only what the pattern needs. Each test you add costs time; more than 6 costs points. Then go to step 5.');
  side(`<div class="cl-card"><h3>Order tests</h3>${TESTS.map(([g,L])=>`<div class="cl-tg">${g}</div><div class="cl-tl">${L.map(([k,n])=>`<button data-t="${k}" aria-pressed="${st.tests.includes(k)}">${st.tests.includes(k)?'✓ ':''}${esc(n)}</button>`).join('')}</div>`).join('')}</div>
   ${st.tests.length?`<div class="cl-card"><h3>Results (${st.tests.length})</h3><table class="cl-tbl cl-res">${st.tests.map(k=>{const [v,r,s,f]=result(c,k);return `<tr><td>${esc(TNAME[k])}</td><td>${esc(v)}<div class="cl-src">ref ${esc(r)} · ${esc(s)}</div>${f?`<div class="cl-flag">${esc(f)}</div>`:''}</td></tr>`}).join('')}</table></div>`:''}`);
  ctrl(`<button class="cl-btn g" id="clNext" ${st.tests.length?'':'disabled'}>Next: diagnose →</button>${st.tests.length?'':'<span class="cl-sub" style="padding:6px">Order at least one test.</span>'}`);
  $('#clSide',root).querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const k=b.dataset.t;if(!st.tests.includes(k)){st.tests.push(k);st.last=k}else st.last=k;vTests();stepsBar();sizeCv();draw()});
  $('#clNext',root).onclick=()=>go('dx')}

/* ---------- step 5: diagnose and report ---------- */
function vDx(){const c=st.c;task(st.dxPick==null?'Choose the diagnosis that fits the whole pattern.':'Read your report. Try another case from ☰ Cases.');
  side(st.dxPick==null?`<div class="cl-card"><h3>Diagnosis</h3>${DXG.map(([g,L])=>`<div class="cl-tg">${g}</div><div class="cl-dx">${L.map(k=>`<button data-d="${k}">${esc(DX[k])}</button>`).join('')}</div>`).join('')}</div>`:report());
  ctrl(st.dxPick==null?'<span class="cl-sub" style="padding:6px">Pick one diagnosis.</span>':`<button class="cl-btn" id="clAgain">↻ Try this case again</button><button class="cl-btn ghost" id="clCases">☰ Another case</button>`);
  $('#clSide',root).querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{st.dxPick=b.dataset.d;const sc=score();const best=JSON.parse(lsGet('cl_best','{}'));if(best[c.id]==null||sc.t>best[c.id]){best[c.id]=sc.t;lsSet('cl_best',JSON.stringify(best))}vDx();stepsBar();draw()});
  const a=$('#clAgain',root);if(a)a.onclick=()=>start(c);const p=$('#clCases',root);if(p)p.onclick=picker}
function score(){const c=st.c,s={};
  s.tube=st.tubeTry<=1?10:st.tubeTry===2?5:0;
  s.scr=SORD.reduce((a,k)=>a+(st.scr.ans[k]===sClass(k,sv(c,k))?4:0),0);
  s.mix=st.mix.ans===(c.mix||'none')?15:0;
  const got=c.key.filter(k=>st.tests.includes(k)).length;s.tests=Math.max(0,Math.round(c.key.length?15*got/c.key.length:15)-2*Math.max(0,st.tests.length-6));
  s.dx=st.dxPick===c.id?40:(NEAR[c.id]||[]).includes(st.dxPick)?12:0;
  s.t=s.tube+s.scr+s.mix+s.tests+s.dx;return s}
function report(){const c=st.c,s=score(),ok=st.dxPick===c.id,near=!ok&&(NEAR[c.id]||[]).includes(st.dxPick);
  const miss=c.key.filter(k=>!st.tests.includes(k));
  return `<div class="cl-card"><h3>Your report</h3><div class="cl-score">${s.t}<span style="font-size:15px;color:var(--m)">/100</span></div>
   <p class="cl-big">${ok?'✓ Correct: ':near?'≈ Close, but not quite. The diagnosis is ':'✗ The diagnosis is '}<b>${esc(DX[c.id])}</b>${ok?'':' (you chose '+esc(DX[st.dxPick])+')'}.</p>
   <table class="cl-tbl"><tr><td>Tube</td><td class="n">${s.tube}/10</td></tr><tr><td>Screen reading</td><td class="n">${s.scr}/20</td></tr><tr><td>Mixing study</td><td class="n">${s.mix}/15</td></tr><tr><td>Specific tests${miss.length?' (key test missed: '+miss.map(k=>esc(TNAME[k])).join(', ')+')':''}${st.tests.length>6?' · '+st.tests.length+' tests ordered':''}</td><td class="n">${s.tests}/15</td></tr><tr><td>Diagnosis</td><td class="n">${s.dx}/40</td></tr></table></div>
   <div class="cl-card"><h3>Why</h3><p>${esc(c.why)}</p></div>
   <div class="cl-card"><h3>This patient's values</h3><table class="cl-tbl">${SORD.map(k=>`<tr><td>${SCR[k].full}</td><td class="n">${sv(c,k)} ${SCR[k].u}</td><td class="cl-sub">${SCR[k].ref}</td></tr>`).join('')}</table><p class="cl-flag">All patient values are illustrative teaching values chosen to fit the book pattern.</p></div>`}

/* ---------- book values card ---------- */
function refCard(){const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
  const P=[['Haemophilia A or B','N','Long','N','N','N','mix corrects; FVIII or FIX low','D&L Table 18-3 p384'],['VWD type 1','N','N or long','N','N','N','VWF:Ag and RCo low, ratio >0.6','D&L Table 18-7 p394'],['VWD 2A / 2B','N','N or long','N','N','N (2B may be low)','RCo:Ag <0.6, large multimers lost; 2B low-dose ristocetin','D&L p394, p403; LHP T34.1'],['VWD 2N','N','Long','N','N','N','FVIII low, VWF normal','D&L Table 18-7'],['FVII deficiency','Long','N','N','N','N','isolated long PT','D&L Table 18-3'],['Vitamin K deficiency / warfarin','Long','N or long','N','N','N','II, VII, IX, X low','D&L p371, p382'],['Liver disease','Long','Long','may be long','N or low','N or low','all factors low except VIII and VWF','LHP p473'],['DIC','Long','Long','Long','markedly low','Low','D-dimer high, FVIII low','D&L p388, p405'],['Heparin (UFH)','N or slightly long','Long','very long','N','N','TT corrects with protamine','D&L p382, p385'],['Anti-Xa DOAC','long (reagent)','long or N','N','N','N','drug-calibrated anti-Xa','D&L p435; LHP p516'],['Dabigatran','long','long','long','N','N','TT not corrected; no anti-Xa','LHP p516; D&L p436'],['Lupus anticoagulant','N or long','Long','N','N','may be low','mix does not correct; DRVVT confirm','D&L p411–413'],['Platelet function defects','N','N','N','N','N (BSS low)','aggregation pattern','D&L Table 18-10 p403']];
  ov.innerHTML=`<div class="cl" style="max-width:980px;width:100%;max-height:90vh;overflow:auto;padding:14px"><div class="cl-row" style="justify-content:space-between"><h3 style="margin:0">Book values and patterns</h3><button class="cl-btn ghost" data-x="1">✕ Close</button></div>
   <h4 style="margin:10px 0 4px">Reference ranges</h4><table class="cl-tbl"><tr><th>Test</th><th>Range</th><th>Source</th></tr>${SORD.map(k=>`<tr><td>${SCR[k].full}</td><td>${SCR[k].ref}</td><td class="cl-src">${esc(SCR[k].src)}</td></tr>`).join('')}<tr><td>Factors II, V, VII, X · VIII · IX, XI · XII</td><td>0.70–1.30 · 0.50–1.50 · 0.70–1.20 · 0.70–1.50 iu/ml</td><td class="cl-src">${FSRC}</td></tr><tr><td>VWF:Ag, VWF:RCo</td><td>0.50–2.00 iu/ml; RCo:Ag >0.6</td><td class="cl-src">D&L p393, Table 18-7 p394</td></tr><tr><td>INR</td><td>(PT / GMNPT)^ISI; warfarin target 2.5 (2.0–3.0)</td><td class="cl-src">D&L p428</td></tr><tr><td>UFH by anti-Xa</td><td>0.3–0.7 iu/ml</td><td class="cl-src">D&L p431</td></tr></table>
   <h4 style="margin:12px 0 4px">Typical patterns</h4><table class="cl-tbl"><tr><th>Condition</th><th>PT</th><th>APTT</th><th>TT</th><th>Fibrinogen</th><th>Platelets</th><th>Key next test</th><th>Source</th></tr>${P.map(r=>`<tr>${r.slice(0,7).map(x=>`<td>${esc(x)}</td>`).join('')}<td class="cl-src">${esc(r[7])}</td></tr>`).join('')}</table>
   <p class="cl-sub" style="margin-top:8px">Not found in our books: PFA-100 closure-time values and an ISTH DIC score table, so the lab does not use them. Wintrobe 15e in the project folder could not be read (font-encoded text).</p></div>`;
  document.body.appendChild(ov);ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-x]'))ov.remove()})}

/* ---------- drawing ---------- */
function animate(ms,step,done){stopAnim();const t0=performance.now();const tick=now=>{const t=Math.min(1,(now-t0)/ms);step(t);if(t<1)anim=requestAnimationFrame(tick);else{anim=null;done&&done()}};anim=requestAnimationFrame(tick)}
function stopAnim(){if(anim)cancelAnimationFrame(anim);anim=null}
function rr(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()}
function bench(x,W,H){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0c1628');g.addColorStop(1,'#060b14');x.fillStyle=g;x.fillRect(0,0,W,H)}
const T=(x,s,X,Y,col,f,al)=>{x.fillStyle=col||'#e8eefc';x.font=f||'12px system-ui,sans-serif';x.textAlign=al||'left';x.fillText(s,X,Y)};
function draw(){const cv=root&&$('#clCv',root);if(!cv||!st)return;const x=cv.getContext('2d');x.setTransform(DPR,0,0,DPR,0,0);const W=cv._w,H=cv._h;x.clearRect(0,0,W,H);bench(x,W,H);
  ({tube:dTube,screen:dScreen,mix:dMix,tests:dTests,dx:dDx})[st.step](x,W,H)}
/* centrifuged citrate tube: plasma over cells (or the wrong tube) */
function dTube(x,W,H){const ok=st.tube==='cit',tb=TUBES.find(t=>t[0]===st.tube);T(x,'Sample',14,22,'#9fb0d0','600 13px system-ui');
  const cx=W/2,th=H*.72,tw=Math.min(70,W*.16),ty=(H-th)/2+10;
  x.fillStyle=tb?tb[2]:'#3a7bd5';rr(x,cx-tw/2-4,ty-20,tw+8,24,5);x.fill();
  rr(x,cx-tw/2,ty,tw,th,tw/2);x.fillStyle='rgba(230,240,255,.12)';x.fill();x.strokeStyle='rgba(230,240,255,.5)';x.lineWidth=1.5;x.stroke();
  x.save();rr(x,cx-tw/2,ty,tw,th,tw/2);x.clip();const f=tb?tb[3]:1,top=ty+th*(1-.92*f);
  if(st.tube==='serum'){x.fillStyle='#f3d27a';x.fillRect(cx-tw/2,top,tw,th);x.fillStyle='#7a1022';x.beginPath();x.ellipse(cx,ty+th*.72,tw*.36,th*.2,0,0,7);x.fill()}
  else{const split=top+(ty+th-top)*.55;x.fillStyle='#f6d98b';x.fillRect(cx-tw/2,top,tw,split-top);x.fillStyle='#f2f2f2';x.fillRect(cx-tw/2,split,tw,3);x.fillStyle='#8d1b2f';x.fillRect(cx-tw/2,split+3,tw,ty+th-split)}
  x.restore();x.strokeStyle='#ffc24b';x.setLineDash([4,3]);x.beginPath();x.moveTo(cx-tw/2-10,ty+th*.08);x.lineTo(cx+tw/2+10,ty+th*.08);x.stroke();x.setLineDash([]);
  T(x,'fill line',cx+tw/2+14,ty+th*.08+4,'#ffc24b','11px system-ui');
  if(st.tube&&st.tube!=='serum'){T(x,'platelet-poor plasma',cx+tw/2+14,ty+th*.3,'#f6d98b','11px system-ui');T(x,'red cells',cx+tw/2+14,ty+th*.85,'#e58a9a','11px system-ui')}
  T(x,!st.tube?'Choose a tube →':ok?'✓ 9 : 1 blood to citrate':'✗ '+tb[1],cx,H-12,!st.tube?'#9fb0d0':ok?'#3ddc84':'#ff5d73','600 13px system-ui','center')}
/* optical clot curves for PT, APTT, TT + level gauges for fibrinogen and platelets */
function dScreen(x,W,H){const c=st.c,S=st.scr,tt=S.run?S.t:0,P=12,top=30,ch=(H-top-P-70)/3,tmax=120,simT=tt*tmax*1.05;
  T(x,'Coagulometer · optical detection',P,20,'#9fb0d0','600 13px system-ui');
  ['pt','aptt','tt'].forEach((k,i)=>{const y=top+i*ch,R=SCR[k],v=num(sv(c,k)),X0=P+70,Wc=W-X0-P-60;
    x.fillStyle='rgba(255,255,255,.03)';rr(x,P,y+3,W-2*P,ch-8,8);x.fill();T(x,R.n,P+8,y+ch/2+4,'#e8eefc','700 13px system-ui');
    const sx=t=>X0+Wc*Math.min(1,t/tmax);x.fillStyle='rgba(61,220,132,.12)';x.fillRect(sx(R.lo),y+6,sx(R.hi)-sx(R.lo),ch-14);
    x.strokeStyle='#2a3b5c';x.beginPath();x.moveTo(X0,y+ch-8);x.lineTo(X0+Wc,y+ch-8);x.stroke();
    x.strokeStyle=v>R.hi?'#ffc24b':'#6fb3ff';x.lineWidth=2;x.beginPath();const yh=y+12,yl=y+ch-14;
    for(let t=0;t<=Math.min(simT,tmax);t+=.5){const d=1/(1+Math.exp(-(t-v)/1.2)),yy=yh+(yl-yh)*d;t?x.lineTo(sx(t),yy):x.moveTo(sx(t),yy)}x.stroke();x.lineWidth=1;
    const shown=S.run?(simT>=v?(v>=tmax?'>120':String(sv(c,k))):Math.floor(Math.min(simT,tmax))):'—';
    T(x,shown+(shown==='—'?'':' s'),W-P-8,y+ch/2+5,simT>=v&&S.run?(v>R.hi?'#ffc24b':'#3ddc84'):'#e8eefc','700 15px ui-monospace,monospace','right')});
  T(x,'0 s',P+70,top+3*ch+4,'#6f81a3','10px system-ui');T(x,'120 s',W-P-60,top+3*ch+4,'#6f81a3','10px system-ui','right');
  ['fib','plt'].forEach((k,i)=>{const R=SCR[k],v=sv(c,k),y=H-58+i*26,X0=P+70,Wc=W-X0-P-60,mx=k==='fib'?5:500,sx=q=>X0+Wc*Math.min(1,q/mx);
    T(x,R.n,P,y+12,'#e8eefc','700 12px system-ui');x.fillStyle='#16223b';rr(x,X0,y+2,Wc,14,7);x.fill();x.fillStyle='rgba(61,220,132,.25)';x.fillRect(sx(R.lo),y+2,sx(R.hi)-sx(R.lo),14);
    const fv_=S.run?v*Math.min(1,tt*1.3):0;x.fillStyle=v<R.lo?'#ffc24b':'#6fb3ff';rr(x,X0,y+5,Math.max(4,sx(fv_)-X0),8,4);x.fill();
    T(x,S.run&&tt>=.77?v+' '+R.u:'—',W-P-8,y+13,'#e8eefc','700 12px ui-monospace,monospace','right')});
  if(!S.run)T(x,'Press ▶ Run the screen',W/2,top+1.5*ch,'#9fb0d0','600 14px system-ui','center')}
/* mixing: bars at 0 h and 2 h */
function dMix(x,W,H){const c=st.c,M=st.mix,P=14,t=mixT(c);T(x,'1:1 mix with pooled normal plasma · '+SCR[t].n,P,22,'#9fb0d0','600 13px system-ui');
  if(!c.mix){T(x,'PT and APTT are within range.',W/2,H/2-6,'#e8eefc','600 14px system-ui','center');T(x,'Is a mixing study needed?',W/2,H/2+16,'#9fb0d0','13px system-ui','center');return}
  const n=NORM[t],p=num(sv(c,t)),rows=[['Normal plasma',n,n+1,'#3ddc84'],['Patient',p,p>120?130:p+2,'#ff5d73'],['1:1 mix',c.m0,c.m2,'#6fb3ff']],mx=Math.max(80,Math.min(130,p+15)),X0=P+110,Wc=W-X0-P-46,sx=v=>X0+Wc*Math.min(1,v/mx);
  const R=SCR[t];['0 h (at once)','2 h at 37 °C'].forEach((lab,j)=>{const y0=40+j*(H-50)/2;T(x,lab,P,y0+10,'#ffc24b','700 12px system-ui');
    x.fillStyle='rgba(61,220,132,.12)';x.fillRect(sx(R.lo),y0+16,sx(R.hi)-sx(R.lo),3*26);
    const prog=M.run?Math.max(0,Math.min(1,(M.t-j*.5)*2)):0;
    rows.forEach(([nm,a,b,col],i)=>{const v=j?b:a,y=y0+18+i*26;T(x,nm,P,y+13,'#e8eefc','12px system-ui');x.fillStyle='#16223b';rr(x,X0,y+2,Wc,16,6);x.fill();
      x.fillStyle=col;rr(x,X0,y+4,Math.max(3,(sx(v)-X0)*prog),12,5);x.fill();if(prog>=1)T(x,(v>120?'>120':v)+' s',W-P,y+14,'#e8eefc','700 12px ui-monospace,monospace','right')})});
  if(!M.run)T(x,'Press ▶ Run the 1:1 mix',W/2,H-10,'#9fb0d0','600 13px system-ui','center')}
/* tests: factor bars / VWF multimers / aggregation traces, depending on the last test ordered */
function dTests(x,W,H){const c=st.c,k=st.last,P=14;
  if(!k){T(x,'Order a test on the right; its result is drawn here.',W/2,H/2,'#9fb0d0','600 13px system-ui','center');return}
  if(k==='mult')return dMult(x,W,H);if(k==='agg')return dAgg(x,W,H);
  const fs=st.tests.filter(t=>FK[t]||t==='vwfag'||t==='vwfrco');
  if(!fs.length){const [v]=result(c,k);T(x,TNAME[k],W/2,H/2-12,'#9fb0d0','600 13px system-ui','center');wrapT(x,v,W/2,H/2+12,W-40,'#e8eefc');return}
  T(x,'Factor and VWF levels (iu/ml) · green band = reference range',P,22,'#9fb0d0','600 13px system-ui');
  const mx=2,X0=P+90,Wc=W-X0-P-50,rh=Math.min(30,(H-50)/fs.length),sx=v=>X0+Wc*Math.min(1,v/mx);
  fs.forEach((t,i)=>{const y=38+i*rh;let v,r,nm;if(FK[t]){v=fv(c,FK[t]);r=FAC[FK[t]];nm='F'+FK[t]}else{const vw=c.vw||[1,.95];v=t==='vwfag'?vw[0]:vw[1];r=[.5,2];nm=t==='vwfag'?'VWF:Ag':'VWF:RCo'}
    T(x,nm,P,y+rh/2+4,'#e8eefc','700 12px system-ui');x.fillStyle='#16223b';rr(x,X0,y+3,Wc,rh-8,6);x.fill();x.fillStyle='rgba(61,220,132,.22)';x.fillRect(sx(r[0]),y+3,sx(r[1])-sx(r[0]),rh-8);
    x.fillStyle=v<r[0]?'#ffc24b':'#6fb3ff';rr(x,X0,y+6,Math.max(3,sx(v)-X0),rh-14,4);x.fill();T(x,(v<.03?'<0.03':v.toFixed(2)),W-P,y+rh/2+4,'#e8eefc','700 12px ui-monospace,monospace','right')})}
function wrapT(x,s,cx,y,w,col){x.font='13px system-ui';const words=String(s).split(' ');let line='',ly=y;words.forEach(wd=>{const t=line?line+' '+wd:wd;if(x.measureText(t).width>w&&line){T(x,line,cx,ly,col,'13px system-ui','center');line=wd;ly+=18}else line=t});if(line)T(x,line,cx,ly,col,'13px system-ui','center')}
function dMult(x,W,H){const c=st.c,ty=(c.vw||[1,1,'n'])[2],P=14;T(x,'VWF multimers (schematic, drawn by the app)',P,22,'#9fb0d0','600 13px system-ui');
  const lanes=[['Normal plasma','n'],['Patient',ty]],lw=Math.min(90,W*.18),gap=(W-2*lw)/3,top=44,bot=H-30,n=14;
  lanes.forEach(([nm,t],i)=>{const lx=gap+i*(lw+gap);x.fillStyle='#e9eef5';rr(x,lx,top,lw,bot-top,6);x.fill();T(x,nm,lx+lw/2,bot+18,'#e8eefc','600 12px system-ui','center');
    for(let b=0;b<n;b++){const y=bot-12-(b/(n-1))*(bot-top-24),big=b>=n*.55;let a=.85-b*.035;if(t==='low')a*=.45;if(t==='abs')a=0;if(t==='hmw'&&big)a=0;
      x.fillStyle=`rgba(40,40,70,${Math.max(0,a)})`;rr(x,lx+8,y-3,lw-16,5,2);x.fill()}});
  T(x,'large ↑',W-P,top+12,'#9fb0d0','11px system-ui','right');T(x,'small ↓',W-P,bot-6,'#9fb0d0','11px system-ui','right')}
function dAgg(x,W,H){const a=aggOf(st.c),P=14,cols=W<520?2:3,cw=(W-2*P)/cols,rh=(H-40)/Math.ceil(AGN.length/cols);
  T(x,'Light transmission aggregometry (schematic traces, drawn by the app)',P,22,'#9fb0d0','600 13px system-ui');
  AGN.forEach(([g,nm],i)=>{const X=P+(i%cols)*cw,Y=34+Math.floor(i/cols)*rh,w=cw-10,h=rh-34,r=a[g];
    x.fillStyle='rgba(255,255,255,.03)';rr(x,X,Y,w,rh-8,8);x.fill();T(x,nm,X+8,Y+16,'#e8eefc','600 11.5px system-ui');
    const y0=Y+22,y1=Y+22+h;x.strokeStyle='#2a3b5c';x.strokeRect(X+8,y0,w-16,h);x.strokeStyle=r==='N'||r==='E'?'#3ddc84':r==='X'?'#6fb3ff':'#ffc24b';x.lineWidth=2;x.beginPath();
    for(let s=0;s<=60;s++){const t=s/60;let v=0;if(r==='N'||r==='E')v=.85/(1+Math.exp(-(t-.25)*14));else if(r==='R')v=.4/(1+Math.exp(-(t-.3)*12));else if(r==='1')v=.34*Math.exp(-Math.pow((t-.32)/.16,2));
      const px=X+8+(w-16)*t,py=y0+4+(h-8)*v;s?x.lineTo(px,py):x.moveTo(px,py)}x.stroke();x.lineWidth=1;
    T(x,AGT[r],X+w-12,Y+rh-14,r==='N'||r==='X'?'#9fb0d0':'#ffc24b','600 11px system-ui','right')});
  T(x,'Down = more light passing = aggregation',W-P,H-6,'#6f81a3','10.5px system-ui','right')}
function dDx(x,W,H){const c=st.c;if(st.dxPick==null){T(x,'Put it all together.',W/2,H/2-8,'#e8eefc','700 16px system-ui','center');T(x,'Screen · mix · specific tests',W/2,H/2+16,'#9fb0d0','13px system-ui','center');return}
  const s=score();T(x,s.t+' / 100',W/2,H/2-6,s.t>=70?'#3ddc84':'#ffc24b','800 40px system-ui','center');T(x,DX[c.id],W/2,H/2+28,'#e8eefc','700 15px system-ui','center')}

window.CoagLab={mount,CASES,DX};
})();
