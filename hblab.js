/* Virtual haemoglobin lab: alkaline and acid electrophoresis + cation-exchange HPLC.
   The learner picks a case, loads the sample with a pipette, runs a cellulose-acetate strip (pH 8.4-8.6),
   an acid agar gel (pH 6.0-6.2) and an HPLC run whose chromatogram is drawn live, reads each result,
   compares with controls and makes the diagnosis (100-point report). Worked examples play by themselves.
   SCIENCE RULE: every number comes from the project reference report (Dacie & Lewis 12e ch.14, cross-checked with
   Variant Haemoglobins 2010 and Williams Red Cell 2022). Values with no book figure are flagged on screen
   ("illustrative" or "assumed normal adult range") and listed for Dr Abeer's decision.
   COPYRIGHT RULE: every visual is drawn by this code; no book figure, gel or chromatogram is used. Plain JS, no libraries. */
(function(){'use strict';
if(window.HbLab)return;
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[].slice.call((r||document).querySelectorAll(s));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SLOW=Math.min(screen.width,screen.height)<700||(navigator.hardwareConcurrency||8)<=4;
const DPR=Math.min(window.devicePixelRatio||1,SLOW?1.5:2);
const f1=v=>(Math.round(v*10)/10).toFixed(1);
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

/* ---------- sources (abbreviations shown on screen) ---------- */
const SRC={'D&L':'Dacie and Lewis Practical Haematology, 12th ed. (2017), chapter 14','VH':'Bain, Wild, Stephens: Variant Haemoglobins, A Guide to Identification (2010)','WH':'Williams Hematology: The Red Cell and Its Diseases (2022)'};

/* ---------- haemoglobins ----------
   alk: schematic distance from the application point towards the anode (0..1), order from VH Table 2.3 p19 and D&L p292-293, p301.
   ag/ac: alkaline group / acid position (VH Table 2.4 p20, D&L p294). rt: retention time in minutes on one HPLC system. */
const HB={
  A:{n:'Hb A',col:'#d23a4a',alk:.72,ag:'A',ac:'A',rt:2.48,rs:'D&L Fig 14-7 p295 (example run 2.48); VH pp76–78 typical 2.37–2.53'},
  A2:{n:'Hb A2',col:'#8e5bd6',alk:.22,ag:'C',ac:'A',rt:3.61,rs:'D&L Fig 14-7 p295 (3.61); VH pp76–78 typical 3.57–3.66'},
  F:{n:'Hb F',col:'#f0a020',alk:.62,ag:'F',ac:'F',rt:1.12,rs:'D&L Fig 14-7 p295 (1.12); VH pp76–78 typical 1.07–1.21'},
  S:{n:'Hb S',col:'#2f8de0',alk:.43,ag:'S',ac:'S',rt:4.41,rs:'D&L Fig 14-7 p295 (4.41); VH pp76–78 typical 4.46–4.51'},
  gS:{n:'Glycated Hb S',col:'#7fb6ea',alk:.43,ag:'S',ac:'S',rt:2.3,rs:'sits in the A0 window (VH p33); exact time not given, drawn inside the window',hplcOnly:1},
  C:{n:'Hb C',col:'#1fa77a',alk:.205,ag:'C',ac:'C',rt:5.11,rs:'D&L Fig 14-7 p295 (5.11); VH pp76–78 typical 5.13–5.20'},
  E:{n:'Hb E',col:'#c77d2e',alk:.235,ag:'C',ac:'A',rt:3.65,rs:'VH pp76–78: 3.64–3.67 (co-elutes with A2, D&L p295)'},
  D:{n:'Hb D-Punjab',col:'#3fb3c4',alk:.455,ag:'S',ac:'A',rt:4.10,rs:'VH pp76–78: 4.05–4.16'},
  Lep:{n:'Hb Lepore',col:'#b0569a',alk:.455,ag:'S',ac:'A',rt:3.46,rs:'VH pp76–78: 3.46 (co-elutes with A2, D&L p295)'},
  H:{n:'Hb H',col:'#e2603a',alk:.94,ag:'fast',ac:'A',rt:[.15,.45],rs:'VH pp76–78: about 0.1–0.2 and 0.4–0.5 (two peaks)'},
  Bart:{n:"Hb Bart's",col:'#e8b04a',alk:.905,ag:'fast',ac:'F',rt:.13,rs:'VH pp76–78: about 0.10–0.15'}};
const AGS={fast:"H/Bart's",A:'A',F:'F',S:'S/D/G/Lep',C:'C/E/A2/O'};
const AG={fast:{t:"H · Bart's",x:.92,may:"H, Bart's (also I, N, J, K)",s:'VH Table 2.3 p19; D&L p301'},A:{t:'A',x:.72,may:'A',s:'VH Table 2.3 p19'},F:{t:'F',x:.62,may:'F (just behind A)',s:'VH Table 2.3 p19'},
  S:{t:'S · D · G · Lepore',x:.44,may:'S, D-Punjab, G-Philadelphia, Lepore, Korle-Bu, Hasharon',s:'VH Table 2.3 p19; D&L Table 14-6 p301'},
  C:{t:'C · E · A2 · O-Arab',x:.215,may:'C, E, A2, O-Arab (also C-Harlem)',s:'VH Table 2.3 p19; D&L p293'}};
const AGORD=['fast','A','F','S','C'];
const AC={F:{x:.16,may:"F, Bart's",s:'VH Table 2.4 p20'},A:{x:.40,may:'A, A2, E, D, G, Lepore, H (also I, J, N)',s:'VH Table 2.4 p20; D&L p294'},S:{x:.63,may:'S, Hasharon, C-Harlem (O-Arab lies between A and S)',s:'VH Table 2.4 p20, p51'},C:{x:.85,may:'C',s:'VH Table 2.4 p20'}};
const ACORD=['F','A','S','C'];
/* HPLC windows, Bio-Rad Variant II beta-thalassaemia short program (VH Table 2.2 p15). Instrument-specific. */
const WIN=[{k:'P1',a:.63,b:.85},{k:'F',a:.98,b:1.20},{k:'P2',a:1.24,b:1.40},{k:'P3',a:1.4,b:1.9},{k:'A0',a:1.9,b:3.1},{k:'A2',a:3.3,b:3.9},{k:'D',a:3.9,b:4.3},{k:'S',a:4.3,b:4.7},{k:'C',a:4.9,b:5.3}];
const winOf=rt=>{if(rt<.6)return 'early';const w=WIN.find(w=>rt>=w.a&&rt<=w.b);return w?w.k:'unknown'};
const WQ=['early','F','A0','A2','D','S','C'];
const WQT={early:'Very early (before 0.6 min)',F:'F window',A0:'A0 window',A2:'A2 window',D:'D window',S:'S window',C:'C window'};

/* ---------- cases ----------
   comp: [hb, simulated %, book range, source, flag]; flag 'asm' = the book gives no value for this condition, normal adult
   range assumed (D&L p283); 'ill' = illustrative amount, no book value (for Dr Abeer to decide); 'rest' = remainder. */
const NA='normal adult range assumed (D&L p283: A2 ~2–3.3%, F 0.2–1.0%); not stated for this condition';
const CASES=[
 {id:'normal',dx:'normal',title:'Adult · pre-marital screening',story:'Healthy adult sent for a haemoglobin study before marriage.',
  comp:[['A',96.6,'remainder','',''],['A2',2.8,'~2–3.3%','D&L p283',''],['F',0.6,'0.2–1.0%','D&L p283, p308','']]},
 {id:'newborn',dx:'newborn',title:'Newborn · first days of life',story:'Sample from a baby in the first days of life.',
  comp:[['F',85,'~80–90% at birth','WH p299',''],['A',15,'remainder','','rest']],note:'A2 at birth: no value in our sources, not drawn (for Dr Abeer to decide).'},
 {id:'as',dx:'as',title:'Adult · family screening',story:'Adult tested because a relative has a haemoglobin disorder.',
  comp:[['A',62,'62–65%','D&L Table 14-5 p293',''],['S',35,'35–38% (VH p32: ~35–40%; WH p357: 40–45%)','D&L Table 14-5 p293',''],['A2',2.5,'<3.5%','D&L Table 14-5 p293',''],['F',0.5,'<1%','D&L Table 14-5 p293','']]},
 {id:'ss',dx:'ss',title:'Child · referred to the haemoglobin clinic',story:'Child referred for a haemoglobin study.',
  comp:[['S',87,'88–93% (total S incl. glycated S)','D&L Table 14-5 p293',''],['gS',2,'1–4% glycated S, read as "A0" by the software','VH p33',''],['F',8,'5–10% (varies by haplotype, VH p33)','D&L Table 14-5 p293',''],['A2',3,'<3.5%','D&L Table 14-5 p293','']]},
 {id:'sb0',dx:'sb0',title:'Child · referred, MCV low',story:'Child referred for a haemoglobin study. Red cell MCV is low.',clue:'MCV low (D&L Table 14-5 p293).',
  comp:[['S',85,'88–93% (total S incl. glycated S)','D&L Table 14-5 p293',''],['gS',2,'glycated S in A0 window','VH p33',''],['F',8,'5–10%','D&L Table 14-5 p293',''],['A2',5,'>3.5% (HPLC: 4–5.6% vs 1.6–3.6% in SS, with overlap)','D&L Table 14-5; VH p37','']]},
 {id:'sbp',dx:'sbp',title:'Young adult · referred',story:'Young adult referred for a haemoglobin study.',
  comp:[['S',70,'50–93%; S more than A','D&L Table 14-5; VH p61',''],['A',18,'3–30%','D&L Table 14-5 p293',''],['F',7,'1–10%','D&L Table 14-5 p293',''],['A2',5,'>3.5%','D&L Table 14-5 p293','']]},
 {id:'ac',dx:'ac',title:'Adult · family screening',story:'Adult tested during family screening.',
  comp:[['A',56.6,'remainder','','rest'],['C',40,'about 40%','VH p39',''],['A2',2.8,NA,'D&L p283','asm'],['F',0.6,NA,'D&L p283','asm']]},
 {id:'ae',dx:'ae',title:'Adult · antenatal screening',story:'Adult tested during antenatal screening.',
  comp:[['A',68.6,'remainder','','rest'],['E',28,'about 30% (VH p42); 25–30% (WH p359)','VH p42',''],['A2',2.8,NA,'D&L p283','asm'],['F',0.6,NA,'D&L p283','asm']]},
 {id:'btt',dx:'btt',title:'Adult · mild microcytosis',story:'Adult referred because of small red cells. Iron studies are normal.',
  comp:[['A',94.2,'remainder','','rest'],['A2',5,'3.8–7.0%','D&L Table 14-7 p307',''],['F',0.8,'F 1–5% in about 30% of traits; otherwise normal','D&L Table 14-8 p308','']]},
 {id:'btm',dx:'btm',title:'Child · transfusion work-up (before any transfusion)',story:'Young child with anaemia, sampled before any transfusion.',
  comp:[['F',96,'>45%; in β0/β0 only F and A2','D&L Table 14-8 p308; VH p61',''],['A2',4,'present; no % given in our sources','—','ill']]},
 {id:'hbh',dx:'hbh',title:'Adult · haemolytic picture',story:'Adult referred with anaemia.',clue:'Brilliant cresyl blue stain: HbH inclusions in 10–30% of cells (D&L p309).',
  comp:[['A',82.9,'remainder','','rest'],['H',15,'5–40%','WH p322',''],['Bart',1,'"traces"; no % given','WH p322','ill'],['A2',1.5,'low; <2.0%','WH p322; D&L Table 14-7',''],['F',0.6,NA,'D&L p283','asm']]},
 {id:'hpfh',dx:'hpfh',title:'Adult · high Hb F found by chance',story:'Healthy adult. Red cell indices are normal.',clue:'Normal red cell indices; Hb F evenly spread in all cells (pancellular) (D&L p288, Table 14-8).',
  comp:[['A',69.6,'remainder','','rest'],['F',28,'15–45% (D&L p288), usually >20% (Table 14-8); 20–30% (WH)','D&L p288',''],['A2',2.4,NA,'D&L p283','asm']]},
 /* advanced traps */
 {id:'dp',dx:'dp',trap:1,title:'Adult · family screening',story:'Adult tested during family screening.',clue:'Sickle solubility test: negative (VH p45–46).',
  comp:[['A',57.8,'remainder','','rest'],['D',38.8,'"somewhat lower than Hb A"; no % given','VH p45–46','ill'],['A2',2.8,NA,'D&L p283','asm'],['F',0.6,NA,'D&L p283','asm']]},
 {id:'lep',dx:'lep',trap:1,title:'Adult · mild microcytosis',story:'Adult referred because of small red cells. Iron studies are normal.',
  comp:[['A',86.3,'remainder','','rest'],['Lep',10,'8–15% (VH p50); ~10% (WH p320)','VH p50',''],['A2',2.2,'reduced; no % given (HPLC A2+Lepore e.g. 12–13%, VH p50–51)','WH p320','ill'],['F',1.5,'slight rise; no % given','WH p320','ill']]},
 {id:'sa',dx:'sa',trap:1,title:'Adult · family screening',story:'Adult tested during family screening.',
  comp:[['A',72,'remainder','','rest'],['S',25,'20–30% (α0 or −α/−α); 28–35% with one α gene lost','D&L Table 14-5 p293',''],['A2',2.5,'<3.5% (as in AS)','D&L Table 14-5 p293',''],['F',0.5,'<1% (as in AS)','D&L Table 14-5 p293','']]},
 {id:'ida',dx:'ida',trap:1,title:'Adult · microcytosis',story:'Adult with small red cells. Iron studies confirm iron deficiency. A sibling has β thalassaemia trait.',
  comp:[['A',96.1,'remainder','','rest'],['A2',3.3,'may fall to 3.0–3.5% in iron deficiency','D&L p308',''],['F',0.6,NA,'D&L p283','asm']]}];
const DX={normal:'Normal adult pattern',newborn:'Normal newborn pattern',as:'Sickle cell trait (AS)',ss:'Sickle cell anaemia (SS)',sb0:'Sickle cell / β0 thalassaemia',sbp:'Sickle cell / β+ thalassaemia',
  ac:'Hb C trait (AC)',ae:'Hb E trait (AE)',btt:'β thalassaemia trait',btm:'β thalassaemia major',hbh:'Hb H disease',hpfh:'HPFH, heterozygous',dp:'Hb D-Punjab trait',lep:'Hb Lepore trait',
  sa:'Sickle cell trait with α thalassaemia',ida:'β thalassaemia trait masked by iron deficiency'};
const NEAR={ss:['sb0'],sb0:['ss'],sbp:['sb0','as'],as:['sa','dp'],sa:['as'],dp:['as'],ae:['lep','btt'],lep:['ae','btt'],btt:['ida','lep'],ida:['btt','normal'],hpfh:['newborn','btm'],btm:['hpfh','newborn'],newborn:['btm','hpfh'],ac:['as'],hbh:['normal'],normal:['ida']};
/* teaching summary after the diagnosis (own words; facts from the reference report) */
const WHY={
 normal:'One main A band. On the alkaline strip the faint band at the C position is A2. HPLC: A2 window within the adult range (about 2–3.3%, D&L p283) and F under 1%.',
 newborn:'Hb F dominates at birth (about 80–90%, WH p299) with a smaller A band. This is normal for age: do not call it HPFH or thalassaemia in a newborn.',
 as:'Two main bands: A and a band at the S position. Acid gel puts it at S (not D or G), and HPLC places it in the S window. S is less than A (35–38%, D&L Table 14-5).',
 ss:'No A at all. S dominates with some F. Trap: glycated S sits in the A0 window and the software calls it "A0" (VH p33). A2 below 3.5% fits SS (D&L Table 14-5).',
 sb0:'Looks like SS (no A, S with some F) but A2 is above 3.5% and the MCV is low (D&L Table 14-5). By HPLC the A2 ranges of SS and S/β0 overlap (VH p37): family studies or DNA settle it.',
 sbp:'S and A both present, but S is MORE than A (in sickle trait S is less than A), with A2 above 3.5% (D&L Table 14-5; VH p61).',
 ac:'A plus a band at the C position that is far stronger than A2 alone. Acid gel confirms C (it stays at the C position, unlike E or O-Arab), and HPLC shows it in the C window. C about 40% (VH p39).',
 ae:'On alkaline electrophoresis E runs with C and A2; on acid gel it runs with A. On HPLC E co-elutes with A2, so the "A2" reads about 30%: far above any β thalassaemia trait (D&L p295; VH p43).',
 btt:'A normal-looking pattern except a raised A2, here within 3.8–7.0% (D&L Table 14-7). F is raised in about 30% of traits (D&L Table 14-8).',
 btm:'Almost all Hb F with A2 and no A: the β0/β0 pattern (VH p61). F above 45% (D&L Table 14-8). Always test before transfusion.',
 hbh:'A very fast band ahead of A on the alkaline strip and very early HPLC peaks that may not be integrated (VH p75). Low A2 (WH p322) and HbH inclusions (D&L p309) support it.',
 hpfh:'High F with normal indices and an even (pancellular) distribution: heterozygous HPFH, F 15–45% (D&L p288). δβ thalassaemia gives lower F (5–20%) with small red cells (D&L Table 14-8).',
 dp:'Trap: on alkaline electrophoresis it sits at the S position, but the sickle solubility test is negative, the acid gel puts it with A, and HPLC places it in the D window (VH p45–46).',
 lep:'Trap: an A2-window value of about 12% is far above β thalassaemia trait. Lepore runs at S on alkaline, with A on acid, and co-elutes with A2 on HPLC (D&L p295; VH p50–51). A2 >7%: "exclude a structural variant" (D&L Table 14-7).',
 sa:'Like sickle trait, but S is lower than the usual 35–38%: 20–30% points to co-inherited α thalassaemia (D&L Table 14-5).',
 ida:'Trap: A2 here is within the normal range, but iron deficiency can pull the A2 of a β trait down to 3.0–3.5% (D&L p308). Treat the iron deficiency and repeat the A2.'};

/* ---------- styles ---------- */
const CSS=`.hl{--b:#0b1220;--p:#111a2e;--q:#16223b;--l:#243453;--t:#e8eefc;--m:#9fb0d0;--g:#3ddc84;--r:#ff5d73;--y:#ffc24b;--a:#6fb3ff;
background:radial-gradient(1200px 500px at 20% -10%,#1b2b52 0%,transparent 60%),var(--b);color:var(--t);border-radius:14px;overflow:hidden;font:14px/1.45 var(--body,system-ui,sans-serif);position:relative;min-width:0}
.hl *{box-sizing:border-box}.hl button{font:inherit;color:inherit;cursor:pointer}
.hl.fs{position:fixed;inset:0;z-index:9999;border-radius:0;overflow:auto}
.hl-top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--l);flex-wrap:wrap}
.hl-top h2{margin:0;font:700 15px/1.2 var(--body,system-ui);flex:1 1 auto;min-width:150px}.hl-top h2 small{display:block;font-weight:400;color:var(--m);font-size:12px}
.hl-ib{background:var(--q);border:1px solid var(--l);border-radius:8px;padding:6px 10px;font-size:13px}.hl-ib:hover{border-color:var(--a)}.hl-ib[aria-pressed=true]{background:#20406e;border-color:var(--a)}
.hl-steps{display:flex;gap:4px;padding:8px 12px 0;overflow-x:auto;scrollbar-width:none}.hl-steps::-webkit-scrollbar{display:none}
.hl-st{flex:0 0 auto;background:transparent;border:1px solid var(--l);border-radius:99px;padding:5px 11px;font-size:12.5px;color:var(--m)}
.hl-st.on{background:var(--a);border-color:var(--a);color:#05101f;font-weight:700}.hl-st.ok{border-color:var(--g);color:var(--g)}.hl-st:disabled{opacity:.4;cursor:default}
.hl-task{margin:8px 12px 0;padding:8px 12px;border-radius:10px;background:linear-gradient(90deg,#173058,#132544);border:1px solid #2b4a7c;font-size:13.5px;display:flex;gap:8px;align-items:flex-start}
.hl-task b{color:var(--y);white-space:nowrap}
.hl-body{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:12px;padding:12px}
@media(max-width:860px){.hl-body{grid-template-columns:minmax(0,1fr)}}
.hl-stage{position:relative;background:#070d18;border:1px solid var(--l);border-radius:12px;overflow:hidden;min-height:200px}
.hl-stage canvas{display:block;width:100%;touch-action:manipulation}
.hl-side{display:flex;flex-direction:column;gap:10px;min-width:0}
.hl-card{background:var(--p);border:1px solid var(--l);border-radius:12px;padding:10px 12px}
.hl-card h3{margin:0 0 6px;font:700 14px/1.3 var(--body,system-ui)}.hl-card p{margin:.3em 0}
.hl-sub{color:var(--m);font-size:12.5px}.hl-src{color:#8fd1ff;font-size:11.5px;font-family:var(--mono,ui-monospace,monospace)}
.hl-flag{color:var(--y);font-size:11.5px}
.hl-btn{background:var(--a);color:#05101f!important;border:0;border-radius:9px;padding:9px 14px;font-weight:700}.hl-btn:disabled{opacity:.45;cursor:default}
.hl-btn.g{background:var(--g)}.hl-btn.ghost{background:transparent;color:var(--t)!important;border:1px solid var(--l)}
.hl-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.hl-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.hl-chip{background:var(--q);border:1px solid var(--l);border-radius:99px;padding:6px 11px;font-size:13px}
.hl-chip[aria-pressed=true]{background:#20406e;border-color:var(--a)}
.hl-chip.ok{border-color:var(--g);background:#0f3b27}.hl-chip.miss{border-color:var(--y);border-style:dashed}.hl-chip.bad{border-color:var(--r);background:#3d1420}
.hl-cases{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;padding:12px}
.hl-case{text-align:left;background:var(--p);border:1px solid var(--l);border-radius:12px;padding:10px 12px;position:relative}
.hl-case:hover{border-color:var(--a)}.hl-case b{display:block;font-size:13.5px}.hl-case span{display:block;color:var(--m);font-size:12px;margin-top:3px}
.hl-case.tr{padding-top:24px}.hl-case i{position:absolute;top:6px;right:10px;font-style:normal;font-size:11px;color:var(--y)}.hl-case em{position:absolute;bottom:8px;right:10px;font-style:normal;font-size:11px;color:var(--g)}
.hl-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.hl-tbl th,.hl-tbl td{padding:5px 6px;border-bottom:1px solid #1d2a42;text-align:left;vertical-align:top}
.hl-tbl th{color:var(--m);font-weight:600}.hl-tbl td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.hl-tip{position:absolute;z-index:3;max-width:min(300px,86%);background:rgba(10,18,34,.96);border:1px solid var(--a);border-radius:10px;padding:8px 10px;font-size:12.5px;box-shadow:0 8px 30px rgba(0,0,0,.5);pointer-events:none}
.hl-tip b{color:#fff}
.hl-cap{position:absolute;left:8px;right:8px;bottom:8px;z-index:4;background:rgba(5,10,20,.88);border:1px solid #2b4a7c;border-radius:10px;padding:8px 12px;font-size:14px;line-height:1.4;display:none}
.hl-hypo{margin:6px 12px 0;padding:5px 10px;border:1px dashed #b98a1f;border-radius:8px;background:rgba(255,194,75,.08);color:#ffd27a;font-size:12.5px}.hl-hypo b{color:#ffc24b}
.hl-cap.on{display:block;animation:hlIn .3s ease}
.hl-cap[dir=rtl]{display:none!important} /* Arabic voice plays without written Arabic subtitles */
@keyframes hlIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.hl-score{font:800 34px/1 var(--body,system-ui);color:var(--g)}.hl-big{font-size:15px}
.hl-dx{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px}
.hl-dx button{text-align:left;background:var(--q);border:1px solid var(--l);border-radius:9px;padding:8px 10px;font-size:13px}
.hl-dx button.ok{border-color:var(--g);background:#0f3b27}.hl-dx button.bad{border-color:var(--r);background:#3d1420}.hl-dx button.near{border-color:var(--y)}
.hl-foot{padding:4px 12px 12px;color:var(--m);font-size:11.5px}
.hl-ctrl{display:flex;gap:6px;flex-wrap:wrap;padding:8px;border-top:1px solid var(--l);background:#0a1222}
.hl details summary{cursor:pointer;color:var(--a)}
.hl-pulse{animation:hlP 1.4s ease-in-out 4}@keyframes hlP{50%{box-shadow:0 0 0 6px rgba(111,179,255,.25)}}
@media(prefers-reduced-motion:reduce){.hl-pulse,.hl-cap.on{animation:none}}`;

/* ---------- state ---------- */
let root=null,st=null,anim=null,demo=null,voice=lsGet('hl_voice','1')==='1',vlang=lsGet('hl_vlang','en')==='ar'?'ar':'en';
const STEPS=[['case','1 · Sample'],['alk','2 · Alkaline'],['acid','3 · Acid'],['hplc','4 · HPLC'],['cmp','5 · Compare'],['dx','6 · Diagnose']];
function fresh(c){return {c,step:'case',load:null,loadTry:0,alk:{t:0,done:0,stain:0},acid:{t:0,done:0},hplc:{t:0,done:0,zoom:0,ov:0},cmpSeen:0,
  q:{alk:null,acid:null,win:null,a2:null},dxPick:null,score:null,hit:[]}}
/* composition helpers */
const compOf=c=>c.comp.map(r=>({h:r[0],v:r[1],ref:r[2],src:r[3],flag:r[4]}));
function elecComp(c){const m={};compOf(c).forEach(x=>{const k=x.h==='gS'?'S':x.h;m[k]=(m[k]||0)+x.v});return m}
const CTRL={A:45,F:20,S:20,C:15}; /* AFSC control lane: composition is illustrative (no book value) */
const NORMAL=CASES[0];
function alkGroups(c){const m=elecComp(c),g={};Object.keys(m).forEach(h=>{if(m[h]>=1)g[HB[h].ag]=1});return AGORD.filter(k=>g[k])}
function acidGroups(c){const m=elecComp(c),g={};Object.keys(m).forEach(h=>{if(m[h]>=1)g[HB[h].ac]=1});return ACORD.filter(k=>g[k])}
function peaks(c){const P=[];compOf(c).forEach(x=>{const r=HB[x.h].rt;if(Array.isArray(r)){P.push({h:x.h,rt:r[0],v:x.v/2,split:1});P.push({h:x.h,rt:r[1],v:x.v/2,split:1})}else P.push({h:x.h,rt:r,v:x.v})});return P}
function wgroups(c){const g={};peaks(c).forEach(p=>{if(p.v<.3)return;const w=winOf(p.rt);(g[w]=g[w]||{w,v:0,m:[]});g[w].v+=p.v;g[w].m.push(p)});return Object.values(g).map(o=>{o.top=o.m.slice().sort((a,b)=>b.v-a.v)[0];o.rt=o.top.rt;return o}).sort((a,b)=>a.rt-b.rt)}
function winGroups(c){const g={};peaks(c).forEach(p=>{if(p.v>=1){g[winOf(p.rt)]=1}});return WQ.filter(k=>g[k])}
function a2Win(c){return peaks(c).filter(p=>winOf(p.rt)==='A2').reduce((s,p)=>s+p.v,0)}
const A2CAT=[['low','Below 3.4% (normal or low)'],['border','3.4–3.7% (borderline: repeat)'],['raised','3.8–7.0% (raised, β trait range)'],['vhigh','Above 7% (exclude a variant in the A2 window)']];
const a2Cat=v=>v<3.4?'low':v<=3.7?'border':v<=7?'raised':'vhigh';

/* ---------- voice: recorded narration (Kokoro af_heart) for worked examples; device speech only as fallback ---------- */
function say(t){if(!voice||!('speechSynthesis' in window))return Promise.resolve();return new Promise(ok=>{try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/\(.*?\)/g,''));u.lang='en-GB';u.rate=1.02;
  const v=speechSynthesis.getVoices().find(v=>/^en(-|_)GB/i.test(v.lang))||speechSynthesis.getVoices().find(v=>/^en/i.test(v.lang));if(v)u.voice=v;u.onend=u.onerror=()=>ok();speechSynthesis.speak(u);setTimeout(ok,Math.max(4000,t.length*95))}catch(e){ok()}})}
let aud=null;
function stopAud(){arQ=[];arBusy=0;if(aud){try{aud.onended=aud.onerror=null;aud.pause()}catch(e){}aud=null}if(window.speechSynthesis)speechSynthesis.cancel()}
/* plays audio/hblab/hblab-<case>_s<N>_en.mp3; if the file is missing or cannot play, falls back to device speech */
function sayStep(id,n,t,L){if(!voice)return Promise.resolve();stopAud();L=L||'en';const srcs=(L==='ar'?['ar','en']:['en']).map(l=>'audio/hblab/hblab-'+id+(id==='hypo'?'_':'_s'+n+'_')+l+'.mp3');
  return new Promise(ok=>{let done=0;const fin=()=>{if(!done){done=1;ok()}};
  const tryNext=()=>{if(done)return;const u=srcs.shift();if(!u){if(L==='en')say(t).then(fin);else fin();return}
    try{const a=aud=new Audio(u);a.preload='auto';let bad=0;const fb=()=>{if(bad)return;bad=1;if(aud===a)aud=null;tryNext()};a.onended=()=>{if(aud===a)aud=null;fin()};a.onerror=fb;
      const p=a.play();if(p&&p.catch)p.catch(fb)}catch(e){tryNext()}};tryNext()})}

/* Egyptian Arabic clips recorded by Dr Islam (narration-scripts/hb-lab-ar-part2.txt): audio/hblab/hblab-<key>_ar.mp3.
   Coach lines and diagnosis feedback interrupt; case story and "Now" guidance queue behind them. English mode is unchanged. */
let arQ=[],arBusy=0,lastTk='';
function arPlay(k,intr,kind){if(!voice)return;if(intr){stopAud()}if(kind==='t')arQ=arQ.filter(x=>x.kind!=='t');arQ.push({k,kind});if(!arBusy)arNext()}
function arNext(){const it=arQ.shift();if(!it){arBusy=0;return}arBusy=1;
  try{const a=aud=new Audio('audio/hblab/hblab-'+it.k+'_ar.mp3');a.preload='auto';let d=0;const nx=()=>{if(d)return;d=1;if(aud===a)aud=null;arNext()};a.onended=nx;a.onerror=nx;const p=a.play();if(p&&p.catch)p.catch(nx)}catch(e){arBusy=0;arNext()}}
function sayK(k,t){if(vlang==='ar'){if(!demo)arPlay(k,1);return Promise.resolve()}return say(t)}
/* "Now" bar guidance: English text -> Arabic clip key (spoken in Arabic mode only, once per change) */
const TK={'Tap the pipette button, then tap the spot on the strip where the sample should go. Hint: at pH 8.4–8.6 haemoglobins carry a negative charge.':'t-load',
 'Now tap one of the two glowing spots on the strip: near the cathode (−) or near the anode (+).':'t-pip','Sample loaded. Go to step 2 and run the alkaline strip.':'t-loaded',
 'Switch on the power supply and watch the bands travel towards the anode.':'t-alk-run','Tap any band to see which haemoglobins can sit there. Then tick every position where the patient (lane 3) has a band.':'t-alk-tick',
 'Done. Go to step 3: the acid gel separates haemoglobins that share a position here.':'t-alk-done','Run the acid gel (citrate agar, pH 6.0–6.2).':'t-acid-run',
 'Tap the bands, then tick every reference position where the patient has a band.':'t-acid-tick','Done. Go to step 4: HPLC measures each fraction.':'t-acid-done',
 'Inject the sample and watch the chromatogram being drawn.':'t-hplc-run','Tap a peak for details. Then tick every window with a peak of 1% or more.':'t-hplc-tick',
 'Now read the A2 window value and choose its category.':'t-hplc-a2','Done. Step 5 compares your patient with controls.':'t-hplc-done',
 'Compare your patient with the controls on all three methods, then go to step 6 and make the diagnosis.':'t-cmp','Choose the diagnosis that fits all three methods.':'c-pick',
 'Read your report. Try another case from ☰ Cases.':'t-report','Worked example finished. Read the report, then try a case yourself from ☰ Cases.':'t-demo-end'};
function tkSay(t){const k=TK[t];if(!k||k===lastTk)return;lastTk=k;const fromDemo=k==='t-demo-end';setTimeout(()=>{if(vlang==='ar'&&root&&root.isConnected&&(fromDemo||!demo))arPlay(k,0,'t')},0)}

/* ---------- mount ---------- */
function mount(host,opt){opt=opt||{};if(!$('#hlcss')){const s=document.createElement('style');s.id='hlcss';s.textContent=CSS;document.head.appendChild(s)}
  root=document.createElement('div');root.className='hl';host.innerHTML='';host.appendChild(root);
  if(opt.caseId&&CASES.find(c=>c.id===opt.caseId))start(CASES.find(c=>c.id===opt.caseId));else picker()}
function shell(){root.innerHTML=`<div class="hl-top"><h2>Virtual haemoglobin lab<small>Electrophoresis and HPLC · ${st?esc(st.c.title):'choose a case'}</small></h2>
  <button class="hl-ib" data-a="cases">☰ Cases</button><button class="hl-ib" data-a="ref">📚 Book values</button><button class="hl-ib" data-a="voice" aria-pressed="${voice}">🔊 Voice</button><button class="hl-ib" data-a="vlang" title="Voice language / لغة الصوت">${vlang==='ar'?'عربي':'EN'}</button><button class="hl-ib" data-a="fs">⛶ Full screen</button></div><div class="hl-hypo" role="note"><b>Hypothetical values</b> for teaching, not real patient data.</div>`;
  root.querySelector('.hl-top').addEventListener('click',topClick)}
function topClick(e){const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(a==='cases'){stopDemo();picker()}else if(a==='ref')refCard();else if(a==='vlang'){vlang=vlang==='ar'?'en':'ar';lsSet('hl_vlang',vlang);b.textContent=vlang==='ar'?'عربي':'EN';stopAud()}else if(a==='voice'){voice=!voice;lsSet('hl_voice',voice?'1':'0');b.setAttribute('aria-pressed',voice);if(!voice)stopAud()}
  else if(a==='fs'){root.classList.toggle('fs');b.textContent=root.classList.contains('fs')?'✕ Exit full screen':'⛶ Full screen';if(root.classList.contains('fs'))history.pushState({hl:1},'');setTimeout(draw,50)}}
addEventListener('popstate',()=>{if(root&&root.classList.contains('fs')){root.classList.remove('fs');const b=root.querySelector('[data-a=fs]');if(b)b.textContent='⛶ Full screen';setTimeout(draw,50)}});

/* ---------- case picker ---------- */
function picker(){st=null;stopAnim();stopAud();lastTk='';shell();const best=JSON.parse(lsGet('hl_best','{}'));
  const card=(c,i)=>`<button class="hl-case${c.trap?' tr':''}" data-c="${c.id}"><b>Case ${i+1} · ${esc(c.title)}</b><span>${esc(c.story)}</span>${c.trap?'<i>advanced</i>':''}${best[c.id]!=null?`<em>best ${best[c.id]}/100</em>`:''}</button>`;
  const el=document.createElement('div');el.innerHTML=`<div class="hl-task"><b>Your lab</b><span>Each case is an unknown blood sample. Run it on an alkaline strip, an acid gel and HPLC, read each result, compare with controls and make the diagnosis. Diagnoses stay hidden until you answer.</span></div>
   <div class="hl-row" style="padding:10px 12px 0"><button class="hl-btn" data-r="1">🎲 Mystery case</button><span class="hl-sub">or watch a worked example:</span>
   <button class="hl-btn ghost" data-d="ss">▶ Sickle cell anaemia</button><button class="hl-btn ghost" data-d="ae">▶ Hb E hiding in A2</button><button class="hl-btn ghost" data-d="btt">▶ β thalassaemia trait</button></div>
   <h3 style="margin:14px 12px 0;font-size:13px;color:#9fb0d0">Core cases</h3><div class="hl-cases">${CASES.filter(c=>!c.trap).map(card).join('')}</div>
   <h3 style="margin:4px 12px 0;font-size:13px;color:#ffc24b">Advanced traps</h3><div class="hl-cases">${CASES.map((c,i)=>c.trap?card(c,i):'').join('')}</div>${footHTML()}`;
  root.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c)start(CASES.find(c=>c.id===b.dataset.c));else if(b.dataset.r)start(CASES[Math.floor(Math.random()*CASES.length)]);else if(b.dataset.d)runDemo(b.dataset.d)})}
const footHTML=()=>`<p class="hl-foot">All graphics are simulated by this app from published values; no textbook figure, gel or chromatogram is reproduced. Values come from ${Object.keys(SRC).map(k=>`<b>${k}</b> = ${esc(SRC[k])}`).join('; ')}. HPLC retention windows are for one instrument (Bio-Rad Variant II, VH Table 2.2 p15): approximate and instrument-dependent. Teaching aid only.</p>`;

/* ---------- workspace ---------- */
function start(c){stopAnim();st=fresh(c);shell();
  const w=document.createElement('div');w.innerHTML=`<div class="hl-steps" role="tablist"></div><div class="hl-task" id="hlTask"></div>
   <div class="hl-body"><div><div class="hl-stage" id="hlStage"><canvas id="hlCv"></canvas><div class="hl-cap" id="hlCap"></div></div><div class="hl-ctrl" id="hlCtrl"></div></div><div class="hl-side" id="hlSide"></div></div>${footHTML()}`;
  root.appendChild(w);
  const cv=$('#hlCv',root);cv.addEventListener('click',tap);cv.addEventListener('mousemove',hover);cv.addEventListener('mouseleave',()=>tip(null));
  lastTk='';setTimeout(()=>{if(vlang==='ar'&&!demo&&st&&st.c===c&&root.isConnected)arPlay('case-'+c.id,0,'s')},0);go('case')}
function stepsBar(){const done={case:!!st.load,alk:st.q.alk!=null,acid:st.q.acid!=null,hplc:st.q.a2!=null,cmp:st.cmpSeen,dx:st.dxPick!=null};
  const open={case:1,alk:!!st.load,acid:st.alk.done,hplc:st.acid.done,cmp:st.hplc.done,dx:st.hplc.done};
  $('.hl-steps',root).innerHTML=STEPS.map(([k,t])=>`<button class="hl-st${st.step===k?' on':''}${done[k]&&st.step!==k?' ok':''}" data-s="${k}" ${open[k]?'':'disabled'}>${done[k]?'✓ ':''}${t}</button>`).join('');
  $('.hl-steps',root).onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled&&!demo)go(b.dataset.s)}}
let demoSB=null;
function task(t){if(!demo||String(t).startsWith('Worked example finished'))tkSay(t);const el=$('#hlTask',root);el.innerHTML='<b>Now</b><span>'+(demo?'Worked example playing.':t)+'</span>';if(demo&&demoSB)el.appendChild(demoSB)}
function side(h){$('#hlSide',root).innerHTML=h}
function ctrl(h){$('#hlCtrl',root).innerHTML=h}
function go(s){st.step=s;tip(null);stepsBar();stopAnim();
  ({case:vCase,alk:vAlk,acid:vAcid,hplc:vHplc,cmp:vCmp,dx:vDx})[s]();sizeCv();draw()}
function sizeCv(){const cv=$('#hlCv',root);if(!cv)return;const w=cv.parentNode.clientWidth||600;const h=st.step==='hplc'?Math.max(230,Math.min(380,w*.56)):st.step==='cmp'?Math.max(300,Math.min(520,w*.8)):Math.max(220,Math.min(360,w*.55));
  cv.width=Math.round(w*DPR);cv.height=Math.round(h*DPR);cv.style.height=h+'px';cv._w=w;cv._h=h}
addEventListener('resize',()=>{if(root&&st&&root.isConnected){sizeCv();draw()}});

/* ---------- step views ---------- */
function vCase(){const c=st.c;
  task(st.load?'Sample loaded. Go to step 2 and run the alkaline strip.':'Tap the pipette button, then tap the spot on the strip where the sample should go. Hint: at pH 8.4–8.6 haemoglobins carry a negative charge.');
  side(`<div class="hl-card"><h3>The sample</h3><p>${esc(c.story)}</p>${c.clue?`<p class="hl-sub">Clue: ${esc(c.clue)}</p>`:''}<p class="hl-sub">EDTA blood, washed red cells lysed to a haemolysate. Lane 1 holds a control with A, F, S and C; lane 2 a normal adult; lane 3 your patient.</p></div>
   <div class="hl-card"><h3>Where does the sample go?</h3><p class="hl-sub">The strip lies between the cathode (−, black) and the anode (+, red). Load at the end the haemoglobins will move <i>away</i> from.</p><div id="hlLoadMsg"></div></div>`);
  ctrl(`<button class="hl-btn" id="hlPip">💧 Pick up sample with the pipette</button>`+(st.load?`<button class="hl-btn g" id="hlNext">Next: run the strip →</button>`:''));
  $('#hlPip',root).onclick=()=>{st.pip=1;task('Now tap one of the two glowing spots on the strip: near the cathode (−) or near the anode (+).');draw()};
  const n=$('#hlNext',root);if(n)n.onclick=()=>go('alk')}
function loadAt(side_){st.loadTry++;st.pip=0;
  if(side_==='cat'){st.load='cat';animate(1200,t=>{st.pipT=t;draw()},()=>{st.pipT=0;vCase();$('#hlLoadMsg',root).innerHTML='<p style="color:#3ddc84">✓ Correct. At alkaline pH haemoglobin is negatively charged, so it moves from the cathode end towards the anode.</p>';sayK('c-load-ok','Correct. At alkaline pH, haemoglobin is negatively charged, so it travels from the cathode end towards the anode.');stepsBar();draw()})}
  else{stopAnim();$('#hlLoadMsg',root).innerHTML='<p style="color:#ff5d73">✗ Not there. Negatively charged haemoglobin would run straight off the anode end of the strip. Pick up the sample again and try the other end.</p>';sayK('c-load-no','Not there. The haemoglobin would run straight off the strip. Try the other end.');draw()}}
function vAlk(){const a=st.alk;
  task(!a.done?'Switch on the power supply and watch the bands travel towards the anode.':st.q.alk==null?'Tap any band to see which haemoglobins can sit there. Then tick every position where the patient (lane 3) has a band.':'Done. Go to step 3: the acid gel separates haemoglobins that share a position here.');
  side(qCard('alk','Patient lane: which positions have a band?',AGORD.map(k=>[k,AG[k].t]))+`<div class="hl-card"><h3>Order from the anode</h3><p class="hl-sub">H and Bart's (fastest) · A · F · S, D, G, Lepore · C, E, A2, O-Arab (slowest). Positions are drawn schematically.</p><p class="hl-src">VH Table 2.3 p19; D&L p292–293, Table 14-6 p301</p><p class="hl-sub">Lepore and D-Punjab run slightly faster than S, and C slightly slower than E, but the gap is too small to rely on: a second method is always needed (D&L p293).</p></div>`);
  ctrl(`<button class="hl-btn${a.done?' ghost':''}" id="hlRun" ${anim&&!a.done?'disabled':''}>${a.done?'↺ Run again':'⚡ Power on: run'}</button>${a.done?`<button class="hl-btn ghost" id="hlStain" aria-pressed="${!!a.stain}">${a.stain?'Unstained view':'🧪 Stain the strip'}</button>`:''}${st.q.alk!=null?'<button class="hl-btn g" id="hlNext">Next: acid gel →</button>':''}`);
  $('#hlRun',root).onclick=e=>{a.t=0;a.done=0;a.stain=0;sayK('c-alk-run','Power on. The haemoglobins move towards the anode at different speeds.');
    animate(RM?10:6500,t=>{a.t=t;draw()},()=>{a.t=1;a.done=1;a.stain=1;vAlk();stepsBar();draw();sayK('c-alk-done','Run finished, and the strip is stained. Tap a band to see what could sit there.')});vAlk()};
  const s=$('#hlStain',root);if(s)s.onclick=()=>{a.stain=!a.stain;vAlk();draw()};
  const n=$('#hlNext',root);if(n)n.onclick=()=>go('acid');bindQ('alk',alkGroups(st.c),15)}
function vAcid(){const a=st.acid;
  task(!a.done?'Run the acid gel (citrate agar, pH 6.0–6.2).':st.q.acid==null?'Tap the bands, then tick every reference position where the patient has a band.':'Done. Go to step 4: HPLC measures each fraction.');
  side(qCard('acid','Patient lane: which reference positions have a band?',ACORD.map(k=>[k,k+' position']))+`<div class="hl-card"><h3>Four reference positions</h3><p class="hl-sub"><b>F</b>: F, Bart's · <b>A</b>: A, A2, E, D, G, Lepore, H · <b>S</b>: S · <b>C</b>: C. This separates S from D, G and Lepore, and C from E and O-Arab.</p><p class="hl-src">VH Table 2.4 p20; D&L p294</p><p class="hl-flag">Drawn as four positions in the order F, A, S, C, with bands resolving in place. Where each band lies relative to the application point is not shown (not taken from our sources: for Dr Abeer to decide).</p></div>`);
  ctrl(`<button class="hl-btn${a.done?' ghost':''}" id="hlRun" ${anim&&!a.done?'disabled':''}>${a.done?'↺ Run again':'⚡ Run the acid gel'}</button>${st.q.acid!=null?'<button class="hl-btn g" id="hlNext">Next: HPLC →</button>':''}`);
  $('#hlRun',root).onclick=e=>{a.t=0;a.done=0;sayK('c-acid-run','The acid gel is running. Watch the bands separate into the four reference positions.');animate(RM?10:4800,t=>{a.t=t;draw()},()=>{a.t=1;a.done=1;vAcid();stepsBar();draw()});vAcid()};
  const n=$('#hlNext',root);if(n)n.onclick=()=>go('hplc');bindQ('acid',acidGroups(st.c),15)}
function vHplc(){const h=st.hplc;
  task(!h.done?'Inject the sample and watch the chromatogram being drawn.':st.q.win==null?'Tap a peak for details. Then tick every window with a peak of 1% or more.':st.q.a2==null?'Now read the A2 window value and choose its category.':'Done. Step 5 compares your patient with controls.');
  const P=wgroups(st.c);
  const tbl=h.done?`<div class="hl-card"><h3>Result printout</h3><table class="hl-tbl"><thead><tr><th>Software label</th><th>RT min</th><th class="n">Area %</th></tr></thead><tbody>${P.map(p=>{const w=p.w;return `<tr><td>${w==='early'?'<span class="hl-flag">early peaks, may not be integrated</span>':w==='unknown'?'Unknown':w}${st.dxPick!=null?`<br><span class="hl-sub">truly: ${p.m.map(m=>HB[m.h].n+(p.m.length>1?' '+f1(m.split?m.v*2:m.v)+'%':'')).filter((v,i,a)=>a.indexOf(v)===i).join(' + ')}</span>`:''}</td><td class="n">${p.rt.toFixed(2)}</td><td class="n">${f1(p.v)}</td></tr>`}).join('')}</tbody></table>
   <p class="hl-sub">The software names a peak by the window it falls in, not by what it really is.</p><p class="hl-flag">Retention times and windows: approximate, instrument-dependent (Bio-Rad Variant II, VH Table 2.2 p15). Times shift with buffer batch, column age and room temperature (D&L p295).</p>
   <p class="hl-flag">Small minor peaks of a real run (acetylated F, glycated A, P3) are not drawn: our sources give no amounts.</p></div>`:'';
  side(tbl+qCard('win','Which windows contain a peak of 1% or more?',WQ.map(k=>[k,WQT[k]]))+(st.q.win!=null?qCard('a2','The A2 window reads '+f1(a2Win(st.c))+'%. Which category?',A2CAT,1):'')+`<div class="hl-card"><details><summary>Why two methods? (caveats)</summary><ul class="hl-sub" style="padding-left:18px;margin:6px 0">
   <li>Hb E and Hb Lepore co-elute with A2 (D&L p295).</li><li>With Hb S present, A2 by HPLC reads falsely high (D&L p295; VH p33).</li><li>In SS, glycated S sits in the A0 window and is labelled A0 (VH p33).</li><li>Bart's, H and acetylated F elute very early and may not be integrated (VH p75).</li><li>HPLC can never identify a haemoglobin for certain on its own: confirm with a second method (D&L p295).</li></ul></details></div>`);
  ctrl(`<button class="hl-btn${h.done?' ghost':''}" id="hlRun" ${anim&&!h.done?'disabled':''}>${h.done?'↺ Inject again':'💉 Inject and run'}</button>${h.done?`<button class="hl-btn ghost" id="hlZoom" aria-pressed="${!!h.zoom}">${h.zoom?'Full scale':'🔍 Zoom ×8 (small peaks)'}</button><button class="hl-btn ghost" id="hlOv" aria-pressed="${!!h.ov}">${h.ov?'Hide normal overlay':'Overlay a normal adult'}</button>`:''}${st.q.a2!=null?'<button class="hl-btn g" id="hlNext">Next: compare →</button>':''}`);
  $('#hlRun',root).onclick=e=>{h.t=0;h.done=0;sayK('c-hplc-run','Sample injected. Each haemoglobin leaves the column at its own time, and the detector draws a peak.');animate(RM?10:7500,t=>{h.t=t;draw()},()=>{h.t=1;h.done=1;vHplc();stepsBar();draw()});vHplc()};
  const z=$('#hlZoom',root);if(z)z.onclick=()=>{h.zoom=!h.zoom;vHplc();draw()};const o=$('#hlOv',root);if(o)o.onclick=()=>{h.ov=!h.ov;vHplc();draw()};
  const n=$('#hlNext',root);if(n)n.onclick=()=>go('cmp');bindQ('win',winGroups(st.c),10,()=>{vHplc();draw()});bindQ('a2',[a2Cat(a2Win(st.c))],10,()=>{vHplc();stepsBar()},1)}
function vCmp(){st.cmpSeen=1;stepsBar();task('Compare your patient with the controls on all three methods, then go to step 6 and make the diagnosis.');
  side(`<div class="hl-card"><h3>Side by side</h3><p class="hl-sub">Top: alkaline strip. Middle: acid gel. Bottom: HPLC, your patient (solid) over a normal adult (dashed). Tap any band or peak.</p><p class="hl-sub">Control lane (A, F, S, C): the amounts in the control are drawn for illustration only.</p></div>
   <div class="hl-card"><h3>Ask yourself</h3><ul class="hl-sub" style="padding-left:18px;margin:4px 0"><li>Is Hb A present at all?</li><li>Is the abnormal band more or less than A?</li><li>Does the band change partner between alkaline and acid?</li><li>Is the A2 window value plausible for A2 alone?</li></ul></div>`);
  ctrl('<button class="hl-btn g" id="hlNext">Next: diagnose →</button>');$('#hlNext',root).onclick=()=>go('dx')}
function vDx(){const c=st.c;task(st.dxPick==null?'Choose the diagnosis that fits all three methods.':'Read your report. Try another case from ☰ Cases.');
  const opts=Object.keys(DX);
  side(`<div class="hl-card"><h3>Diagnosis</h3><div class="hl-dx">${opts.map(k=>`<button data-x="${k}" class="${st.dxPick==null?'':k===c.dx?'ok':k===st.dxPick?(NEAR[c.dx]||[]).includes(k)?'near':'bad':''}">${esc(DX[k])}</button>`).join('')}</div></div><div id="hlRep"></div>`);
  ctrl('<button class="hl-btn ghost" id="hlAgain">↺ Same case again</button><button class="hl-btn" id="hlOther">☰ Another case</button>');
  $('#hlAgain',root).onclick=()=>start(c);$('#hlOther',root).onclick=()=>picker();
  if(st.dxPick==null)$('.hl-dx',root).onclick=e=>{const b=e.target.closest('button');if(!b)return;st.dxPick=b.dataset.x;const ok=st.dxPick===c.dx;if(vlang==='ar'){if(!(demoSB&&demoSB.isConnected)){arPlay(ok?'ok':'no-'+c.dx,1);arPlay('why-'+c.dx)}}else say(ok?'Correct. '+WHY[c.dx]:'Not quite. The answer is '+DX[c.dx]+'. '+WHY[c.dx]);vDx();stepsBar()};
  if(st.dxPick!=null)report()}
function report(){const c=st.c,s=st.q,dOk=st.dxPick===c.dx,dNear=(NEAR[c.dx]||[]).includes(st.dxPick);
  const rows=[['Sample loaded at the right end',st.loadTry===1?10:st.loadTry===2?5:0,10],['Alkaline strip read',s.alk||0,15],['Acid gel read',s.acid||0,15],['HPLC windows read',s.win||0,10],['A2 window category',s.a2||0,10],['Compared with controls',st.cmpSeen?10:0,10],['Diagnosis',dOk?30:dNear?12:0,30]];
  const tot=rows.reduce((a,r)=>a+r[1],0);const best=JSON.parse(lsGet('hl_best','{}'));if(best[c.id]==null||tot>best[c.id]){best[c.id]=tot;lsSet('hl_best',JSON.stringify(best))}
  $('#hlRep',root).innerHTML=`<div class="hl-card"><h3>Your lab report</h3><div class="hl-row"><span class="hl-score">${tot}</span><span class="hl-sub">/ 100</span></div><table class="hl-tbl">${rows.map(r=>`<tr><td>${r[0]}</td><td class="n">${Math.round(r[1])} / ${r[2]}</td></tr>`).join('')}</table>
   <p class="hl-big" style="margin-top:8px"><b>${dOk?'✓':'✗'} ${esc(DX[c.dx])}</b>${!dOk&&dNear?' <span class="hl-flag">(you chose a close look-alike: half marks)</span>':''}</p><p>${esc(WHY[c.dx])}</p></div>`+bookTable(c)}
function bookTable(c){return `<div class="hl-card"><h3>Book values for this case</h3><table class="hl-tbl"><thead><tr><th>Hb</th><th class="n">Drawn %</th><th>Book value</th></tr></thead><tbody>${compOf(c).map(x=>`<tr><td>${HB[x.h].n}</td><td class="n">${f1(x.v)}</td><td>${esc(x.ref)}${x.src?`<br><span class="hl-src">${esc(x.src)}</span>`:''}${x.flag==='ill'?'<br><span class="hl-flag">Drawn amount is illustrative: no book value (for Dr Abeer to decide)</span>':x.flag==='asm'?'<br><span class="hl-flag">Assumed, not stated for this condition</span>':''}</td></tr>`).join('')}</tbody></table>${c.note?`<p class="hl-flag">${esc(c.note)}</p>`:''}<p class="hl-sub">Drawn values are one example run chosen inside the book ranges.</p></div>`}

/* ---------- read-the-result questions ---------- */
function qCard(k,title,opts,single){const done=st.q[k]!=null;const ready=k==='alk'?st.alk.done:k==='acid'?st.acid.done:st.hplc.done;if(!ready)return '';
  return `<div class="hl-card" id="hlQ_${k}"><h3>${esc(title)}</h3><div class="hl-chips">${opts.map(o=>`<button class="hl-chip" data-o="${o[0]}" aria-pressed="false" ${done?'disabled':''}>${esc(o[1])}</button>`).join('')}</div>${done?'':`<button class="hl-btn" data-chk="1">Check</button>`}<div class="hl-fb"></div></div>`}
function bindQ(k,ans,pts,after,single){const el=$('#hlQ_'+k,root);if(!el)return;
  const mark=(picked)=>{$$('.hl-chip',el).forEach(b=>{const o=b.dataset.o,p=picked.includes(o),a=ans.includes(o);b.classList.toggle('ok',p&&a);b.classList.toggle('bad',p&&!a);b.classList.toggle('miss',!p&&a);b.setAttribute('aria-pressed',p)})};
  if(st.q[k]!=null){mark(st.hit[k]||[]);el.querySelector('.hl-fb').innerHTML=fbText(k,st.q[k],pts);return}
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.o){if(single)$$('.hl-chip',el).forEach(x=>x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')}
    else if(b.dataset.chk){const picked=$$('.hl-chip[aria-pressed=true]',el).map(x=>x.dataset.o);if(!picked.length)return;
      const right=picked.filter(o=>ans.includes(o)).length,wrong=picked.length-right;const sc=Math.max(0,(right-wrong)/ans.length)*pts;st.q[k]=Math.round(sc*10)/10;st.hit[k]=picked;
      $$('.hl-chip',el).forEach(x=>x.disabled=true);b.remove();mark(picked);el.querySelector('.hl-fb').innerHTML=fbText(k,st.q[k],pts);
      sayK(sc>=pts-.01?'c-good':'c-marks',sc>=pts-.01?'Well read.':'Look at the marked positions: green is right, dashed was missed, red was not there.');
      if(after)after();else{({alk:vAlk,acid:vAcid})[k]();draw()}stepsBar()}})}
function fbText(k,sc,pts){return `<p class="hl-sub" style="margin-top:6px">${sc>=pts-.01?'✓ All correct.':'Green = right, dashed = missed, red = not present.'} <b>${f1(sc)} / ${pts}</b></p>`}

/* ---------- reference card ---------- */
function refCard(){const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px';
  ov.innerHTML=`<div class="hl" style="max-width:760px;width:100%"><div class="hl-top"><h2>Book values<small>Every number in this lab, with its source page</small></h2><button class="hl-ib" data-x="1">✕ Close</button></div><div style="padding:12px;display:flex;flex-direction:column;gap:10px">
   <div class="hl-card"><h3>Normal adult</h3><table class="hl-tbl"><tr><td>Hb A2</td><td>about 2–3.3% (VH p27: 2.2–3.4%); method and laboratory specific</td><td class="hl-src">D&L p283, p306</td></tr><tr><td>Hb F</td><td>0.2–1.0%</td><td class="hl-src">D&L p283, p308</td></tr><tr><td>Borderline A2</td><td>3.4–3.7%: repeat</td><td class="hl-src">D&L p301, p306</td></tr><tr><td>Newborn</td><td>Hb F about 80–90% at birth</td><td class="hl-src">WH p299</td></tr></table></div>
   <div class="hl-card"><h3>Alkaline electrophoresis (cellulose acetate, pH 8.4–8.6)</h3><table class="hl-tbl">${AGORD.map(k=>`<tr><td><b>${AG[k].t}</b></td><td>${esc(AG[k].may)}</td><td class="hl-src">${AG[k].s}</td></tr>`).join('')}</table><p class="hl-sub">Listed from the anode (fastest) to the slowest.</p></div>
   <div class="hl-card"><h3>Acid electrophoresis (citrate agar, pH 6.0–6.2)</h3><table class="hl-tbl">${ACORD.map(k=>`<tr><td><b>${k} position</b></td><td>${esc(AC[k].may)}</td><td class="hl-src">${AC[k].s}</td></tr>`).join('')}</table></div>
   <div class="hl-card"><h3>HPLC windows <span class="hl-flag">(approximate, instrument-dependent)</span></h3><table class="hl-tbl"><tr><th>Window</th><th>Minutes</th></tr>${WIN.map(w=>`<tr><td>${w.k}</td><td>${w.a}–${w.b}</td></tr>`).join('')}</table><p class="hl-src">Bio-Rad Variant II β-thalassaemia short program, VH Table 2.2 p15</p>
    <table class="hl-tbl" style="margin-top:8px"><tr><th>Haemoglobin</th><th>Retention time used here (min)</th></tr>${Object.keys(HB).map(k=>`<tr><td>${HB[k].n}</td><td>${Array.isArray(HB[k].rt)?HB[k].rt.join(' and '):HB[k].rt}<br><span class="hl-src">${esc(HB[k].rs)}</span></td></tr>`).join('')}</table></div>
   <div class="hl-card"><h3>A2 values</h3><table class="hl-tbl"><tr><td>β thalassaemia trait</td><td>3.8–7.0%</td><td class="hl-src">D&L Table 14-7 p307</td></tr><tr><td>A2 above 7%</td><td>rare: exclude a structural variant (E, Lepore)</td><td class="hl-src">D&L Table 14-7</td></tr><tr><td>Iron deficiency with β trait</td><td>A2 may fall to 3.0–3.5%</td><td class="hl-src">D&L p308</td></tr><tr><td>α thalassaemia trait</td><td>A2 usually below 2.5%</td><td class="hl-src">D&L p301</td></tr></table></div>
   <div class="hl-card"><h3>Cases</h3>${CASES.map(c=>`<details><summary>${esc(DX[c.dx])}</summary>${bookTable(c)}</details>`).join('')}<p class="hl-flag">Opening a case here shows its answer.</p></div>
   <div class="hl-card"><h3>Sources</h3><ul class="hl-sub" style="padding-left:18px;margin:0">${Object.keys(SRC).map(k=>`<li><b>${k}</b>: ${esc(SRC[k])}</li>`).join('')}</ul><p class="hl-sub">Numbers and facts only; all text is written for this app and all graphics are simulated.</p></div></div></div>`;
  document.body.appendChild(ov);const close=()=>ov.remove();ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-x]'))close()})}

/* ---------- animation loop (runs only while something moves) ---------- */
function animate(ms,step,done){stopAnim();const t0=performance.now();const tick=now=>{const t=Math.min(1,(now-t0)/ms);step(t);if(t<1)anim=requestAnimationFrame(tick);else{anim=null;done&&done()}};anim=requestAnimationFrame(tick)}
function stopAnim(){if(anim)cancelAnimationFrame(anim);anim=null}

/* ---------- drawing ---------- */
let HIT=[];
function draw(){const cv=root&&$('#hlCv',root);if(!cv||!st)return;const x=cv.getContext('2d');x.setTransform(DPR,0,0,DPR,0,0);const W=cv._w,H=cv._h;x.clearRect(0,0,W,H);HIT=[];
  bench(x,W,H);
  if(st.step==='case'||st.step==='alk')drawAlk(x,{x:0,y:0,w:W,h:H},st.step==='case');
  else if(st.step==='acid')drawAcid(x,{x:0,y:0,w:W,h:H});
  else if(st.step==='hplc')drawHplc(x,{x:0,y:0,w:W,h:H},st.hplc.t,true);
  else if(st.step==='cmp'){const h1=H*.3;drawAlk(x,{x:0,y:0,w:W,h:h1},0,1);drawAcid(x,{x:0,y:h1,w:W,h:h1},1);drawHplc(x,{x:0,y:h1*2,w:W,h:H-h1*2},1,false,1)}
  else if(st.step==='dx'){drawHplc(x,{x:0,y:0,w:W,h:H},1,false,1)}}
function bench(x,W,H){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0c1628');g.addColorStop(1,'#060b14');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.strokeStyle='rgba(111,179,255,.05)';x.lineWidth=1;for(let i=0;i<W;i+=24){x.beginPath();x.moveTo(i,0);x.lineTo(i,H);x.stroke()}}
function rr(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()}
/* realistic stained-gel look: procedural textures and band sprites drawn by this code (no photo used) */
const GT={},GS={};
function hv(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return ((h>>>0)%10000)/10000}
function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296}}
const GTX={caw:[232,238,244,2,5],cas:[244,237,224,3,6],ag:[221,229,229,1,4]};
function gelTex(kind,w,h){const W=Math.max(2,Math.round(w*DPR)),Hh=Math.max(2,Math.round(h*DPR)),k=kind+W+'x'+Hh;if(GT[k])return GT[k];
  if(Object.keys(GT).length>9)Object.keys(GT).forEach(q=>delete GT[q]);
  const c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d'),im=g.createImageData(W,Hh),d=im.data,r=rng(kind.length*7919+W),[R0,G0,B0,streak,grain]=GTX[kind];
  const cw=Math.max(8,Math.round(26*DPR)),nx=Math.ceil(W/cw)+2,ny=Math.ceil(Hh/cw)+2,cl=[];for(let i=0;i<nx*ny;i++)cl.push(r()-.5);
  const rows=[];for(let y=0;y<Hh;y++)rows.push(y&&r()>.08?rows[y-1]*.85+(r()-.5)*.6:(r()-.5));
  for(let y=0;y<Hh;y++){const gy=y/cw,iy=gy|0,fy=gy-iy;for(let x=0;x<W;x++){const gx=x/cw,ix=gx|0,fx=gx-ix,a=cl[iy*nx+ix],b=cl[iy*nx+ix+1],c2=cl[(iy+1)*nx+ix],e=cl[(iy+1)*nx+ix+1];
    const cloud=(a+(b-a)*fx)*(1-fy)+(c2+(e-c2)*fx)*fy;let n=cloud*(kind==='ag'?8:6)+rows[y]*streak+(r()-.5)*grain*2;
    if(kind!=='ag'&&r()<.004)n-=14;if(kind==='ag'&&r()<.0006)n+=18;
    const edge=Math.min(x,W-1-x,y,Hh-1-y)/DPR,sh=edge<3?(3-edge)*(kind==='ag'?5:3):0,o=(y*W+x)*4;
    d[o]=R0+n-sh;d[o+1]=G0+n-sh;d[o+2]=B0+n*(kind==='ag'?.8:.6)-sh;d[o+3]=255}}
  g.putImageData(im,0,0);return GT[k]=c}
function gelSprite(key,rgb,asym){if(GS[key])return GS[key];const W=128,H=64,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data,r=rng(key.length*104729+7);
  const eL=[],eR=[],dens=[];for(let y=0;y<H;y++){eL.push(.8+(r()-.5)*.1);eR.push(.8+(r()-.5)*.1);dens.push(.95+r()*.05)}
  for(let y=1;y<H;y++){eL[y]=eL[y]*.5+eL[y-1]*.5;dens[y]=dens[y]*.4+dens[y-1]*.6}
  for(let y=0;y<H;y++){const v=(y+.5)/H*2-1,ey=v<0?eL[y]:eR[y],tr=key.endsWith('t'),fy=1/(1+Math.exp((Math.abs(v)-(tr?.55:ey))/(tr?.2:.055)));
    for(let x=0;x<W;x++){const u=(x+.5)/W*2-1,s=key.endsWith('t')?5:u<0?(asym?.5:.4):(asym?.3:.4),fx=Math.exp(-Math.pow(Math.abs(u)/s,2.4)),o=(y*W+x)*4;
      d[o]=rgb[0];d[o+1]=rgb[1];d[o+2]=rgb[2];d[o+3]=Math.round(255*fx*fy*dens[y]*(1-.06*r()))}}
  g.putImageData(im,0,0);return GS[key]=c}
const STAIN={pon:[178,22,62],amb:[44,36,112],nat:[150,62,44]};
/* one band: intensity and width follow the amount (v, %) */
function gelBand(x,cx,cy,bw,bh,v,st_,blur,alpha,lane){const od=1-Math.exp(-v/28),lv=.93+.1*hv(lane+st_+Math.round(cx/8)),a=Math.min(1,(.2+.9*od)*lv)*alpha*(st_==='nat'?.62:1);if(a<.02)return;
  const w=bw*(.5+1.1*Math.sqrt(od))*(1+blur*1.6),h=bh*(.96+.08*hv(lane+'h'));x.globalAlpha=a;x.drawImage(gelSprite(st_,STAIN[st_],st_!=='amb'),cx-w,cy-h/2,w*2,h);x.globalAlpha=1}
/* faint trailing smear from the origin to a heavy band, and the application streak */
function gelTrail(x,o,cx,cy,bh,v,st_){if(v<8||cx-o<6)return;x.globalAlpha=Math.min(.05,.01+v/2500);x.drawImage(gelSprite(st_+'t',STAIN[st_],0),16,0,96,64,o,cy-bh*.42,cx-o,bh*.84);x.globalAlpha=1}
function gelOrigin(x,o,cy,bh,st_,a){x.globalAlpha=a;x.drawImage(gelSprite(st_+'o',STAIN[st_],0),o-3,cy-bh/2,6,bh);x.globalAlpha=1}
/* sum haemoglobins that share one position into one band (like a real strip) */
function atPos(m,posOf){const g={};Object.keys(m).forEach(h=>{const v=m[h];if(v<.3)return;const p=posOf(h);(g[p]=g[p]||{p,v:0,hs:[]});g[p].v+=v;g[p].hs.push([h,v])});return Object.values(g)}
/* alkaline strip in a tank */
function drawAlk(x,R,loading,mini){const a=st.alk,P=8,tx=R.x+P,ty=R.y+(mini?18:40),tw=R.w-2*P,th=R.h-(mini?24:58);
  /* tank and buffer */
  const tg=x.createLinearGradient(0,ty,0,ty+th);tg.addColorStop(0,'#13355c');tg.addColorStop(1,'#0b1f38');x.fillStyle=tg;rr(x,tx,ty,tw,th,10);x.fill();x.strokeStyle='#2b4a7c';x.lineWidth=1.5;x.stroke();
  const ew=Math.max(22,tw*.06);/* electrodes */
  x.fillStyle='#1b1b22';rr(x,tx+4,ty+4,ew,th-8,6);x.fill();x.fillStyle='#5a1420';rr(x,tx+tw-ew-4,ty+4,ew,th-8,6);x.fill();
  x.font='700 '+(mini?13:18)+'px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#cfd6e6';x.fillText('−',tx+4+ew/2,ty+th/2);x.fillStyle='#ff7b8a';x.fillText('+',tx+tw-ew/2-4,ty+th/2);
  const running=a.t>0&&a.t<1&&!mini;
  if(running){const now=performance.now()/1000;x.fillStyle='rgba(200,230,255,.55)';for(let i=0;i<14;i++){const s=(i*0.37+now*0.6)%1,bx=(i%2?tx+4+ew*.3+(i*7)%(ew*.5):tx+tw-ew-4+ew*.25+(i*5)%(ew*.5)),by=ty+th-8-s*(th-16);x.beginPath();x.arc(bx,by,1.2+(i%3)*.6,0,6.3);x.fill()}
    x.fillStyle='#3ddc84';x.font='700 11px ui-monospace,monospace';x.textAlign='right';x.fillText('● RUNNING',tx+tw-ew-10,ty-8)}
  /* strip */
  const sx=tx+ew+12,sw=tw-2*ew-24,sy=ty+8,sh=th-16,stained=(a.stain||mini)&&!loading;x.fillStyle='rgba(0,0,0,.35)';x.fillRect(sx+2,sy+3,sw,sh);x.globalAlpha=stained?1:.93;x.drawImage(gelTex(stained?'cas':'caw',sw,sh),sx,sy,sw,sh);x.globalAlpha=1;
  if(!mini){x.fillStyle='#8a94a8';x.font='11px system-ui';x.textAlign='left';x.fillText(R.w<520?'Cellulose acetate, pH 8.4–8.6':loading?'Cellulose acetate strip, alkaline buffer pH 8.4–8.6':'Alkaline (cellulose acetate) · origin near the cathode',R.x+P,R.y+12)}
  else{x.fillStyle='#8a94a8';x.font='11px system-ui';x.textAlign='left';x.fillText('Alkaline strip',R.x+P,R.y+9)}
  const lanes=[['Control A F S C',CTRL],['Normal adult',elecComp(NORMAL)],['Patient',elecComp(st.c)]];const lh=sh/3;
  const o=sx+sw*.06,L=sw*.9;
  if(running){const k=(performance.now()/900)%1;x.strokeStyle='rgba(111,179,255,.22)';x.lineWidth=2;for(let i=0;i<9;i++){const cx=sx+((i+k)/9)*sw;for(let j=0;j<3;j++){const cy=sy+lh*(j+.5);x.beginPath();x.moveTo(cx-5,cy-lh*.42);x.lineTo(cx,cy-lh*.36);x.lineTo(cx-5,cy-lh*.3);x.stroke()}}x.lineWidth=1;
    x.fillStyle='rgba(111,179,255,.8)';x.font='700 11px system-ui';x.textAlign='center';x.fillText('electric field → anode',sx+sw/2,ty-8)}/* origin and travel length */
  lanes.forEach((ln,i)=>{const cy=sy+lh*(i+.5);x.fillStyle=stained?'#6b5f52':'#56657e';x.font=(mini?10:11)+'px system-ui';x.textAlign='left';x.fillText(ln[0],sx+4,sy+lh*i+(mini?8:11));
    if(i<2||st.load){x.strokeStyle='rgba(60,70,90,.35)';x.setLineDash([3,3]);x.beginPath();x.moveTo(o,cy-lh*.3);x.lineTo(o,cy+lh*.3);x.stroke();x.setLineDash([])}
    const t=loading?0:(mini?1:a.t);if(i===2&&!st.load)return;
    const sk=stained?'pon':'nat',bw=Math.max(9,sw*.028);if(t>0){gelOrigin(x,o,cy,lh*.6,sk,stained?.3:.22);atPos(ln[1],h=>HB[h].alk).forEach(b=>gelTrail(x,o,o+L*b.p*Math.min(1,t*1.02),cy,lh*.62,b.v,sk))}
    atPos(ln[1],h=>HB[h].alk).forEach(b=>{const cx=o+L*b.p*Math.min(1,t*1.02);gelBand(x,cx,cy,bw,lh*.62,b.v,sk,(1-t)*.6,1,'a'+i);
      if(t>=1&&!loading)b.hs.forEach(([h,v])=>HIT.push({x:cx-10,y:cy-lh*.3,w:20,h:lh*.6,kind:'alk',lane:i,hb:h,v}))});
    if(t===0&&!loading&&i===2&&st.load){x.fillStyle='#b8452f';x.globalAlpha=.8;rr(x,o-3,cy-lh*.25,6,lh*.5,2);x.fill();x.globalAlpha=1}});
  /* position labels after the run */
  if(!loading&&(a.done||mini)){x.textAlign='center';x.font=(mini?9.5:10.5)+'px system-ui';AGORD.forEach(k=>{const cx=o+L*AG[k].x;x.fillStyle='rgba(159,176,208,.9)';x.fillText(AGS[k],cx,sy+sh+(mini?7:12));x.strokeStyle='rgba(111,179,255,.18)';x.beginPath();x.moveTo(cx,sy);x.lineTo(cx,sy+sh);x.stroke()})}
  /* loading: targets + pipette */
  if(loading){const cy=sy+lh*2.5;const pulse=.5+.5*Math.sin(performance.now()/300);
    if(st.pip&&!st.load){[['cat',o],['an',sx+sw*.94]].forEach(([k,px])=>{x.strokeStyle='rgba(255,194,75,'+(.5+pulse*.5)+')';x.lineWidth=2;x.beginPath();x.arc(px,cy,12+pulse*3,0,6.3);x.stroke();HIT.push({x:px-22,y:cy-22,w:44,h:44,kind:'load',k})});x.lineWidth=1;
      if(!anim)animate(1e9,()=>draw())}
    drawTubes(x,tx+tw*.5-40,R.y+2);
    if(st.pip||st.pipT){const k=st.pipT||0;const px0=tx+tw*.5-26,py0=R.y+6,px=st.load?o:px0,py=st.load?cy-34:py0+30;const X=px0+(px-px0)*Math.min(1,k*1.6),Y=py0+30+(py-py0-30)*Math.min(1,k*1.6);pipette(x,X,Y);
      if(k>.6){x.fillStyle='#b8452f';x.globalAlpha=Math.min(1,(k-.6)*3);x.beginPath();x.arc(o,cy-34+(k-.6)*80,3,0,6.3);x.fill();x.globalAlpha=1}}}}
function drawTubes(x,X,Y){for(let i=0;i<3;i++){const cx=X+i*20;x.fillStyle='rgba(230,240,255,.25)';rr(x,cx,Y,12,22,5);x.fill();x.fillStyle=i===0?'#9b1d3a':'#7a2a3a';rr(x,cx+1.5,Y+9,9,12,4);x.fill()}}
function pipette(x,X,Y){x.save();x.translate(X,Y);x.fillStyle='#dfe7f5';rr(x,-5,-30,10,22,3);x.fill();x.fillStyle='#6fb3ff';rr(x,-7,-36,14,7,3);x.fill();x.fillStyle='rgba(230,240,255,.85)';x.beginPath();x.moveTo(-3,-8);x.lineTo(3,-8);x.lineTo(.6,14);x.lineTo(-.6,14);x.closePath();x.fill();x.fillStyle='#b8452f';x.fillRect(-1,6,2,7);x.restore()}
/* acid gel */
function drawAcid(x,R,mini){const a=st.acid,P=8,tx=R.x+P,ty=R.y+(mini?18:40),tw=R.w-2*P,th=R.h-(mini?24:58);
  const g=x.createLinearGradient(0,ty,0,ty+th);g.addColorStop(0,'#1d3a40');g.addColorStop(1,'#0f2328');x.fillStyle=g;rr(x,tx,ty,tw,th,10);x.fill();x.strokeStyle='#2f6068';x.stroke();
  x.fillStyle='#8a94a8';x.font='11px system-ui';x.textAlign='left';x.fillText(mini?'Acid gel':R.w<520?'Citrate agar, pH 6.0–6.2':'Acid gel (citrate agar, pH 6.0–6.2): four reference positions',R.x+P,R.y+(mini?9:12));
  const sx=tx+10,sw=tw-20,sy=ty+8,sh=th-16;x.fillStyle='rgba(0,0,0,.35)';x.fillRect(sx+2,sy+3,sw,sh);x.drawImage(gelTex('ag',sw,sh),sx,sy,sw,sh);
  const t=mini?1:a.t;const lanes=[['Control F A S C',CTRL],['Normal adult',elecComp(NORMAL)],['Patient',elecComp(st.c)]];const lh=sh/3;
  if(a.t>0&&a.t<1&&!mini){x.fillStyle='#3ddc84';x.font='700 11px ui-monospace,monospace';x.textAlign='right';x.fillText('● RUNNING',tx+tw-6,ty-8)}
  lanes.forEach((ln,i)=>{const cy=sy+lh*(i+.5);x.fillStyle='#4d6265';x.font=(mini?10:11)+'px system-ui';x.textAlign='left';x.fillText(ln[0],sx+4,sy+lh*i+(mini?8:11));
    if(t<=0)return;atPos(ln[1],h=>AC[HB[h].ac].x).forEach(b=>{const cx=sx+sw*b.p;gelBand(x,cx,cy,Math.max(9,sw*.028),lh*.62,b.v,t<1?'nat':'amb',(1-t)*1.4,Math.min(1,t*1.4),'c'+i);
      if(t>=1)b.hs.forEach(([h,v])=>HIT.push({x:cx-10,y:cy-lh*.3,w:20,h:lh*.6,kind:'acid',lane:i,hb:h,v}))})});
  if(t>=1){x.textAlign='center';x.font=(mini?9.5:10.5)+'px system-ui';ACORD.forEach(k=>{const cx=sx+sw*AC[k].x;x.fillStyle='rgba(180,210,210,.9)';x.fillText(k+' position',cx,sy+sh+(mini?7:12));x.strokeStyle='rgba(120,200,200,.18)';x.beginPath();x.moveTo(cx,sy);x.lineTo(cx,sy+sh);x.stroke()})}}
/* HPLC chromatogram */
function gauss(t,rt,s){const d=(t-rt)/s;return Math.exp(-.5*d*d)}
function trace(c,t){let y=0;peaks(c).forEach(p=>{const s=p.rt<.6?.035:p.h==='F'?.045:.055;y+=p.v/(s*2.5066)*gauss(t,p.rt,s)});return y}
function drawHplc(x,R,prog,live,mini){const h=st.hplc,T=6.5;const instr=live&&R.w>520?Math.min(120,R.w*.16):0;
  const L=R.x+instr+40,Rr=R.x+R.w-12,Tp=R.y+38,B=R.y+R.h-26,pw=Rr-L,ph=B-Tp;const X=t=>L+pw*t/T;
  if(instr)drawColumn(x,R.x+10,R.y+30,instr-20,R.h-60,prog);
  x.fillStyle='#8a94a8';x.font='11px system-ui';x.textAlign='left';x.fillText(mini?'HPLC: patient (solid) vs normal adult (dashed)':R.w<520?'HPLC · windows approximate, instrument-dependent':'Cation-exchange HPLC · windows approximate, instrument-dependent',R.x+(instr?instr:8),R.y+12);
  /* windows */
  WIN.forEach((w,i)=>{x.fillStyle=i%2?'rgba(111,179,255,.06)':'rgba(111,179,255,.11)';x.fillRect(X(w.a),Tp,X(w.b)-X(w.a),ph);x.fillStyle='rgba(159,176,208,.7)';x.font='10px system-ui';x.textAlign='center';if(!/P/.test(w.k))x.fillText(w.k,(X(w.a)+X(w.b))/2,Tp-5)});
  /* axes */
  x.strokeStyle='#3a4a6a';x.lineWidth=1;x.beginPath();x.moveTo(L,Tp);x.lineTo(L,B);x.lineTo(Rr,B);x.stroke();x.fillStyle='#8a94a8';x.font='10px system-ui';x.textAlign='center';
  for(let m=0;m<=6;m++){x.fillText(m,X(m),B+12);x.beginPath();x.moveTo(X(m),B);x.lineTo(X(m),B+3);x.stroke()}x.fillText('Retention time (min)',L+pw/2,B+23);
  x.save();x.translate(R.x+instr+12,Tp+ph/2);x.rotate(-Math.PI/2);x.fillText('Absorbance',0,0);x.restore();
  /* scale */
  const N=400;let mx=0;const ys=[],yn=[];for(let i=0;i<=N;i++){const t=T*i/N;ys.push(trace(st.c,t));yn.push(trace(NORMAL,t));mx=Math.max(mx,ys[i])}
  if(h.ov||mini)yn.forEach(v=>mx=Math.max(mx,v));const zoom=h.zoom&&!mini?8:1;const Y=v=>B-Math.min(ph*1.02,(v/mx)*ph*.92*zoom);
  if(h.ov||mini){x.setLineDash([5,4]);x.strokeStyle='rgba(200,210,230,.55)';x.lineWidth=1.3;x.beginPath();yn.forEach((v,i)=>{const px=L+pw*i/N;i?x.lineTo(px,Y(v)):x.moveTo(px,Y(v))});x.stroke();x.setLineDash([])}
  const lim=Math.floor(N*prog);if(lim<=0)return;
  const g=x.createLinearGradient(0,Tp,0,B);g.addColorStop(0,'rgba(61,220,132,.35)');g.addColorStop(1,'rgba(61,220,132,0)');
  x.beginPath();x.moveTo(L,B);for(let i=0;i<=lim;i++)x.lineTo(L+pw*i/N,Y(ys[i]));x.lineTo(L+pw*lim/N,B);x.closePath();x.fillStyle=g;x.fill();
  x.beginPath();for(let i=0;i<=lim;i++){const px=L+pw*i/N;i?x.lineTo(px,Y(ys[i])):x.moveTo(px,Y(ys[i]))}x.strokeStyle='#3ddc84';x.lineWidth=2;x.shadowColor='#3ddc84';x.shadowBlur=SLOW?0:8;x.stroke();x.shadowBlur=0;
  if(prog<1){const px=L+pw*lim/N,py=Y(ys[lim]);x.fillStyle='#eafff3';x.beginPath();x.arc(px,py,3.5,0,6.3);x.fill();x.fillStyle='#3ddc84';x.font='700 11px ui-monospace,monospace';x.textAlign='right';x.fillText((T*prog).toFixed(2)+' min',Rr-4,Tp+14)}
  /* peak labels */
  const tnow=T*prog;wgroups(st.c).forEach(g=>{const last=Math.max.apply(null,g.m.map(m=>m.rt));if(last>tnow)return;const px=X(g.rt),py=Y(trace(st.c,g.rt));
    if(!SLOW&&prog<1){const k=Math.min(1,(tnow-last)/.25);x.fillStyle='rgba(61,220,132,'+(.5*(1-k))+')';x.beginPath();x.arc(px,py,6+k*14,0,6.3);x.fill()}
    x.fillStyle='#e8eefc';x.font='700 10.5px system-ui';x.textAlign=px>Rr-30?'right':'center';x.fillText((g.w==='early'?'early':g.w)+' '+f1(g.v)+'%',px,Math.max(Tp+12,py-8));
    HIT.push({x:px-14,y:Math.max(Tp,py-22),w:28,h:B-Math.max(Tp,py-22),kind:'hplc',g})})}
function drawColumn(x,X,Y,w,h,prog){x.fillStyle='#0f1a2e';rr(x,X,Y,w,h,10);x.fill();x.strokeStyle='#2b4a7c';x.stroke();
  const cx=X+w/2,cw=Math.min(22,w*.3);x.fillStyle='#1a2a48';rr(x,cx-cw/2,Y+20,cw,h-60,6);x.fill();
  const g=x.createLinearGradient(0,Y+20,0,Y+h-40);g.addColorStop(0,'#6fb3ff');g.addColorStop(1,'#20406e');x.fillStyle=g;x.globalAlpha=.25+.5*(prog>0&&prog<1?1:0);rr(x,cx-cw/2+3,Y+23,cw-6,h-66,4);x.fill();x.globalAlpha=1;
  if(prog>0&&prog<1){const k=(performance.now()/600)%1;x.fillStyle='#ffc24b';for(let i=0;i<4;i++){const yy=Y+24+((k+i/4)%1)*(h-70);x.globalAlpha=.8;x.beginPath();x.arc(cx,yy,2.4,0,6.3);x.fill()}x.globalAlpha=1}
  x.fillStyle='#9fb0d0';x.font='10px system-ui';x.textAlign='center';x.fillText('Column',cx,Y+12);x.fillText('Detector',cx,Y+h-12);
  x.fillStyle=prog>0&&prog<1?'#3ddc84':'#25334f';x.beginPath();x.arc(cx,Y+h-28,5,0,6.3);x.fill()}

/* ---------- tap / hover ---------- */
function hitAt(e){const cv=$('#hlCv',root),r=cv.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;return {h:HIT.find(o=>px>=o.x&&px<=o.x+o.w&&py>=o.y&&py<=o.y+o.h),px,py}}
function tap(e){if(demo)return;const {h,px,py}=hitAt(e);if(!h){tip(null);return}if(h.kind==='load'){loadAt(h.k);return}tip(h,px,py,1)}
function hover(e){if(matchMedia('(hover: none)').matches||demo)return;const {h,px,py}=hitAt(e);if(h&&h.kind!=='load')tip(h,px,py);else tip(null)}
function tip(h,px,py){let el=root&&$('.hl-tip',root);if(!h){if(el)el.remove();return}const stg=$('#hlStage',root);if(!el){el=document.createElement('div');el.className='hl-tip';stg.appendChild(el)}
  const ln=['Control','Normal adult','Patient'][h.lane];let html='';
  if(h.kind==='alk'){const g=AG[HB[h.hb].ag];html=`<b>${g.t} position</b> · ${ln}<br>Could be: ${esc(g.may)}<br><span class="hl-src">${g.s}</span>`}
  else if(h.kind==='acid'){const g=AC[HB[h.hb].ac];html=`<b>${HB[h.hb].ac} position</b> · ${ln}<br>Could be: ${esc(g.may)}<br><span class="hl-src">${g.s}</span>`}
  else{const g=h.g,w=g.w,wn=WIN.find(o=>o.k===w);html=`<b>${w==='early'?'Very early peaks':w+' window'}</b>${wn?` (${wn.a}–${wn.b} min)`:''}<br>RT ${g.rt.toFixed(2)} min · area ${f1(g.v)}%${st.dxPick!=null?`<br>Truly: <b>${g.m.map(m=>HB[m.h].n).filter((v,i,a)=>a.indexOf(v)===i).join(' + ')}</b><br><span class="hl-src">${esc(HB[g.top.h].rs)}</span>`:''}<br><span class="hl-src">Windows: VH Table 2.2 p15</span>${w==='early'?'<br><span class="hl-flag">Elutes very early: may not be integrated (VH p75)</span>':''}<br><span class="hl-flag">Approximate, instrument-dependent</span>`}
  el.innerHTML=html;const W=stg.clientWidth;el.style.left=Math.max(6,Math.min(W-Math.min(300,W*.86)-6,px-80))+'px';el.style.top=Math.max(6,py-(py>stg.clientHeight/2?110:-18))+'px'}

/* ---------- worked examples (auto-play with captions; recorded voice, device speech fallback) ---------- */
const DEMOS={
 ss:{c:'ss',lines:[
  ['case','A child is referred for a haemoglobin study. We load the sample at the cathode end, because at alkaline pH haemoglobin is negatively charged.'],
  ['alk','On the alkaline strip there is no band at the A position. The main band sits at the S position, with a smaller band at F.'],
  ['alkq',null],
  ['acid','The acid gel keeps the main band at S. So it is not D or G, which would move to the A position here.'],
  ['hplc','HPLC: a big peak in the S window and F of about 8 percent. Notice the small peak labelled A0: in sickle cell anaemia this is glycated S, not Hb A.'],
  ['ov','Against a normal adult, the A0 peak has almost gone and the S window dominates.'],
  ['dx','No A, mainly S, F of 5 to 10 percent and A2 below 3.5 percent: sickle cell anaemia. If A2 were above 3.5 with a low MCV, think of sickle beta zero thalassaemia.']]},
 ae:{c:'ae',lines:[
  ['case','An adult has antenatal screening. We load the sample near the cathode.'],
  ['alk','On the alkaline strip, besides A, there is a strong band at the C position. A2 alone is never this strong, so something runs with it: C, E or O-Arab.'],
  ['alkq',null],
  ['acid','On the acid gel the strong band moves with A, not to the C position. That rules out Hb C.'],
  ['hplc','HPLC shows the "A2" window at about 30 percent. Hb E elutes together with A2, so the software calls it A2.'],
  ['ov','A β thalassaemia trait never reaches 30 percent A2. A value above 7 percent means: look for a variant hiding in the A2 window.'],
  ['dx','Strong band at C on alkaline, with A on acid, about 30 percent in the A2 window: Hb E trait.']]},
 btt:{c:'btt',lines:[
  ['case','An adult with small red cells and normal iron studies. We load at the cathode end.'],
  ['alk','The alkaline strip looks normal: a main A band and the faint A2 band at the C position. Electrophoresis alone cannot measure A2 well.'],
  ['alkq',null],
  ['acid','The acid gel is normal too. No variant haemoglobin is present.'],
  ['hplc','HPLC measures the A2 window: 5 percent, above the normal range of about 2 to 3.3 percent.'],
  ['ov','In the overlay the A2 peak of our patient stands higher than the normal one. Hb F is normal here; it is raised in about a third of traits.'],
  ['dx','A2 between 3.8 and 7 percent, no variant, iron replete: β thalassaemia trait. If the patient were iron deficient, treat that first and repeat the A2.']]}};
/* Egyptian Arabic captions (same steps; recorded by Dr Islam, narration-scripts/hb-lab-ar.txt) */
const DEMO_AR={"ss": ["طفل محوّل لنا علشان نعمل له دراسة للهيموجلوبين. هنحط العينة عند طرف الـ cathode، لأن في الـ pH القلوي الهيموجلوبين بيبقى شحنته سالبة.", "على الـ alkaline strip مفيش band عند مكان الـ A. الـ band الأساسي واقف عند مكان الـ S، ومعاه band أصغر عند الـ F.", "الـ acid gel بيسيب الـ band الأساسي عند الـ S. يبقى ده مش D ولا G، لأنهم هنا كانوا هيتحركوا لمكان الـ A.", "الـ HPLC: peak كبيرة في الـ S window، والـ F حوالي 8 في المية. خد بالك من الـ peak الصغيرة اللي مكتوب عليها A0: في الـ sickle cell anaemia دي glycated S، مش Hb A.", "لو قارنّاها بالـ normal adult، الـ A0 peak تقريبا اختفت، والـ S window هي اللي مسيطرة.", "مفيش A، أغلبه S، والـ F من 5 لـ 10 في المية، والـ A2 أقل من 3.5 في المية: يبقى sickle cell anaemia. لو الـ A2 كانت أعلى من 3.5 ومعاها MCV واطي، فكّر في sickle beta zero thalassaemia."], "ae": ["واحد بالغ بيعمل antenatal screening. هنحط العينة قريب من الـ cathode.", "على الـ alkaline strip، جنب الـ A، فيه band قوي عند مكان الـ C. الـ A2 لوحدها عمرها ما تبقى قوية كده، يبقى فيه حاجة ماشية معاها: C أو E أو O-Arab.", "على الـ acid gel الـ band القوي بيتحرك مع الـ A، مش لمكان الـ C. ده بيستبعد الـ Hb C.", "الـ HPLC بيوري الـ \"A2\" window حوالي 30 في المية. الـ Hb E بتطلع مع الـ A2 في نفس الوقت، فالـ software بيسميها A2.", "الـ beta thalassaemia trait عمرها ما توصل الـ A2 فيها لـ 30 في المية. أي قيمة فوق 7 في المية معناها: دوّر على variant مستخبي في الـ A2 window.", "band قوي عند الـ C على الـ alkaline، ومع الـ A على الـ acid، وحوالي 30 في المية في الـ A2 window: يبقى Hb E trait."], "btt": ["واحد بالغ عنده كرات حمرا صغيرة، والـ iron studies طبيعية. هنحط العينة عند طرف الـ cathode.", "الـ alkaline strip شكله طبيعي: band أساسي للـ A، والـ A2 band الباهت عند مكان الـ C. الـ electrophoresis لوحده مايقدرش يقيس الـ A2 كويس.", "الـ acid gel طبيعي برضه. مفيش أي variant haemoglobin.", "الـ HPLC بيقيس الـ A2 window: 5 في المية، يعني أعلى من الطبيعي اللي هو حوالي من 2 لـ 3.3 في المية.", "في الـ overlay، الـ A2 peak بتاعة المريض بتاعنا أعلى من الطبيعية. الـ Hb F هنا طبيعية، وهي بتبقى عالية في حوالي تلت حالات الـ trait.", "الـ A2 بين 3.8 و 7 في المية، مفيش variant، والحديد كويس: يبقى beta thalassaemia trait. لو المريض عنده نقص حديد، عالج ده الأول وبعدين أعد الـ A2."]};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function cap(t,ar){const el=$('#hlCap',root);if(!el)return;if(!t){el.classList.remove('on');return}el.textContent=t;el.dir=ar?'rtl':'ltr';el.classList.remove('on');void el.offsetWidth;el.classList.add('on')}
function untilIdle(){return new Promise(r=>{const c=()=>anim?setTimeout(c,120):r();c()})}
async function runDemo(id){const D=DEMOS[id];start(CASES.find(c=>c.id===D.c));const tok=demo={};const alive=()=>demo===tok&&root.isConnected;
  const sb=demoSB=document.createElement('button');sb.className='hl-ib';sb.textContent='■ Stop example';sb.style.marginLeft='auto';sb.onclick=()=>{stopDemo();start(st.c)};task('');ctrl('');
  let n=0;const VL=vlang,AR=DEMO_AR[id];
  {const hy=VL==='ar'?'قيم افتراضية للتعليم فقط، وليست بيانات مريض حقيقي.':'These values are hypothetical, for teaching only. They are not real patient data.';cap(hy,VL==='ar');await Promise.all([sayStep('hypo',0,'These values are hypothetical, for teaching only. They are not real patient data.',VL),wait(voice?800:3600)]);if(demo!==tok||!root.isConnected)return}
const speak=async t=>{const ar=VL==='ar'&&AR&&AR[n-1];cap(ar||t,!!ar);const ms=Math.max(3600,t.length*62);await Promise.all([sayStep(id,n,t,ar?'ar':'en'),wait(voice?800:ms)])};
  for(const [act,t] of D.lines){if(!alive())return;if(t!=null)n++;
    if(act==='case'){st.pip=1;draw();const p=speak(t);await wait(1200);if(!alive())return;loadAt('cat');await untilIdle();await p}
    else if(act==='alk'){go('alk');$('#hlRun',root).click();await untilIdle();if(!alive())return;await speak(t)}
    else if(act==='alkq'){autoQ('alk',alkGroups(st.c));await wait(1500)}
    else if(act==='acid'){$('#hlNext',root)?$('#hlNext',root).click():go('acid');$('#hlRun',root).click();await untilIdle();if(!alive())return;autoQ('acid',acidGroups(st.c));await speak(t)}
    else if(act==='hplc'){go('hplc');$('#hlRun',root).click();await untilIdle();if(!alive())return;autoQ('win',winGroups(st.c));await wait(300);autoQ('a2',[a2Cat(a2Win(st.c))]);await speak(t)}
    else if(act==='ov'){st.hplc.ov=1;vHplc();draw();await speak(t)}
    else if(act==='dx'){go('cmp');await wait(1800);if(!alive())return;go('dx');const b=$('[data-x="'+st.c.dx+'"]',root);demo=null;b&&b.click();demo=tok;await speak(t)}}
  if(demo===tok){demo=null;cap(null);task('Worked example finished. Read the report, then try a case yourself from ☰ Cases.')}
}
function autoQ(k,ans){const el=$('#hlQ_'+k,root);if(!el)return;$$('.hl-chip',el).forEach(b=>{if(ans.includes(b.dataset.o))b.setAttribute('aria-pressed','true')});const c=el.querySelector('[data-chk]');c&&c.click()}
function stopDemo(){demo=null;stopAud();cap(null)}

window.HbLab={mount,cases:CASES.map(c=>c.id),demo:runDemo,_hit:()=>HIT};
})();
