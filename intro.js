/* Cinematic intro (code-made, offline): real-time WebGL (three.js) bloodstream fly-through with bloom, title sweep, drums and trailer-style braams.
   Two versions: English (default) and Arabic, each with its own narration mp3 in intro/. Falls back to a 2D canvas if WebGL or three.js is unavailable.
   Plays once on first open; replay: window.playIntro('en'|'ar') or the buttons in Credits. Stylised cells only, no teaching claims. */
(function(){
var KEY='introSeen',LK='introLang';
function seen(){try{return localStorage.getItem(KEY)}catch(e){return null}}
function mark(){try{localStorage.setItem(KEY,'1')}catch(e){}}
function getLang(){try{return localStorage.getItem(LK)||'en'}catch(e){return 'en'}}
var LOGO='<img src="img/logo.png" alt="" width="84" height="84">';
var NAMES='<div class="iv-names"><div class="iv-l"><b>Prof. Abeer Mohammed</b><span>Professor of Clinical Pathology<br>Al-Azhar University</span><em>Scientific content</em></div><i class="iv-div"></i><div class="iv-r"><b>Ass. Prof. Islam Fathy Elnakeeb</b><span>Assistant Professor of Clinical Pathology<br>Aswan University</span><em>Concept &amp; design</em></div></div>';
var VS=.3;
function A(t){return '<span class="ar" dir="rtl" lang="ar">'+t+'</span>'}
var CFG={
ar:{T:63.4,nar:'intro/narration.mp3',ph:[28,40],hb:[14.2,21.9],pulseEnd:60.8,finale:61.2,
cues:[
[0.4,4.0,'<small>Imagine the whole haematology book</small>'+A('تخيّل أن كتاب أمراض الدم كلّه بين يديك'),'c1'],
[4.3,1.6,'<b>Interactive</b>'+A('وتفاعلي'),'c2'],
[5.7,2.1,'<b>43 chapters</b><small>plus 7 foundation chapters</small>'+A('ثلاثة وأربعون فصلاً'),'c3'],
[7.9,1.7,'<b>Atlas</b><small>A complete blood film atlas</small>'+A('وأطلس متكامل'),'c3'],
[9.7,1.4,'<b>Hundreds</b><small>of practice questions</small>'+A('ومئات الأسئلة'),'c3'],
[11.3,2.9,LOGO+'<h1>Interactive<br>Haematology Diagnosis</h1><p>From the slide to the final diagnosis</p>'+A('من الشريحة حتى التشخيص النهائي'),'ct'],
[14.2,2.1,'<b>Rotate</b><small>a haemoglobin molecule</small>'+A('أدِر جزيء الهيموغلوبين بيدك'),'c3'],
[16.5,2.6,'<b>3D animation</b><small>follow it step by step</small>'+A('وتابعه بأنيميشن ثلاثي الأبعاد'),'c3'],
[19.3,2.4,'<b>Narrated</b><small>explanation of every step</small>'+A('مع شرح صوتي لكل خطوة'),'c3'],
[21.9,2.7,'<b>The Atlas</b><small>Browse the images and test your eye</small>'+A('تصفّح صور الأطلس واختبر عينك'),'c3'],
[24.8,2.3,'<b>Identify</b><small>Can you recognise the cell?</small>'+A('هل تستطيع التعرف على الخلية؟'),'c3'],
[27.3,4.5,'<b>Flow cytometry lab</b><small>A complete simulator inside the book</small>'+A('وداخل الكتاب معمل متكامل لقياس التدفق الخلوي'),'c3'],
[32.0,1.9,'<b>Draw the gates</b><small>yourself</small>'+A('ارسم البوابات بنفسك'),'c3'],
[34.0,2.2,'<b>Read the case</b><small>like a professional</small>'+A('واقرأ الحالة كالمحترفين'),'c3'],
[36.4,2.7,'<b>Flashcards</b><small>and clinical cases</small>'+A('بطاقات مراجعة وحالات سريرية'),'c3'],
[39.3,2.1,'<b>Mock exam</b><small>a full practice test</small>'+A('واختبار تجريبي شامل'),'c3'],
[41.6,2.0,'<b>Study</b><small>and test yourself</small>'+A('ذاكر واختبر نفسك'),'c3'],
[43.8,2.2,'<b>Offline</b><small>works without internet</small>'+A('ويعمل دون اتصال بالإنترنت'),'c3'],
[46.2,1.4,'<b>Install</b><small>on your phone</small>'+A('ثبّته على هاتفك'),'c3'],
[47.7,1.9,'<b>Anywhere</b><small>take it with you</small>'+A('واصطحبه أينما كنت'),'c3'],
[49.8,8.5,NAMES,'cn'],
[58.4,2.4,'<b>Free</b><small>for the public good</small>'+A('مجانًا للنفع العام'),'c3'],
[61.0,2.4,LOGO+'<h2>Begin</h2>'+A('هيّا نبدأ'),'c4']],
shake:[[11.0,1.2],[14.2,.4],[21.9,.4],[27.3,.4],[36.4,.4],[49.8,.4],[58.4,.6]],
spd:[[0,.4],[2,.8],[5,3.5],[9,6],[11,17],[11.5,2],[20,2.6],[30,4],[45,5],[58,3],[63.4,1]],
whoosh:[4.3,11.0,14.2,21.9,27.3,36.4,49.8,58.4]},
en:{T:52,nar:'intro/narration-en.mp3',voices:[{id:'auto',name:'Auto voice',file:'intro/narration-en.mp3'},{id:'human',name:'Human voice',file:'intro/narration-en-human.mp3',opt:true}],ph:[26,38],hb:[21.3,25.8],pulseEnd:51.2,finale:51.4,
cues:[
[0.8,2.3,'<small>Every drop of blood</small>','c1'],
[2.9,1.7,'<b>Tells a story</b>','c2'],
[4.5,2.4,'<b>Cells. Clots. Clues.</b>','c2'],
[7.2,2.6,'<b>Learn to read them</b>','c2'],
[11.3,3.6,LOGO+'<h1>Interactive<br>Haematology Diagnosis</h1><p>A free interactive teaching book</p>','ct'],
[15.1,1.7,'<b>50 chapters</b><small>videos, diagrams and work-up charts</small>','c3'],
[16.8,1.7,'<b>Blood film atlas</b><small>browse, then identify the cell</small>','c3'],
[18.5,2.2,'<b>Hundreds</b><small>of practice questions</small>','c3'],
[21.3,2.4,'<b>3D molecules</b><small>rotate them in three dimensions</small>','c3'],
[23.8,2.6,'<b>Clotting</b><small>watch it unfold, step by step</small>','c3'],
[27.0,2.7,'<b>Flow cytometry lab</b><small>draw your own gates</small>','c3'],
[29.8,3.0,'<b>Real cases</b><small>read them like a professional</small>','c3'],
[33.4,1.0,'<b>Offline</b>','c3'],
[34.4,1.0,'<b>On your phone</b>','c3'],
[35.4,1.3,'<b>Anywhere</b>','c3'],
[36.8,8.4,NAMES,'cn'],
[46.4,2.4,'<b>Free</b><small>for the public good</small>','c3'],
[48.9,2.8,LOGO+'<h2>Let&rsquo;s begin</h2>','c4']],
shake:[[2.9,.5],[4.5,.5],[7.2,.4],[11.0,1.2],[15.1,.4],[21.3,.5],[27.0,.5],[36.8,.3],[46.4,.6]],
spd:[[0,.4],[2,.8],[5,3.5],[9,6],[11,17],[11.5,2],[20,2.8],[30,4],[42,5],[50,3],[52,1]],
whoosh:[2.9,4.5,7.2,11.0,15.1,21.3,27.0,33.4,36.8,46.4]}};
function css(){if(document.getElementById('ivcss'))return;var s=document.createElement('style');s.id='ivcss';s.textContent=
'#iv{position:fixed;inset:0;z-index:9999;background:#05020a;color:#fff;font-family:var(--body,system-ui,sans-serif);overflow:hidden}'+
'#iv canvas{position:absolute;inset:0;width:100%;height:100%}'+
'#iv .iv-vg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 50%,#0009 100%);pointer-events:none}'+
'#iv .iv-fl{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}'+
'#iv .iv-lb{position:absolute;left:0;right:0;height:0;background:#000;transition:height 1.6s cubic-bezier(.2,.8,.2,1);pointer-events:none}#iv .iv-lb.t{top:0}#iv .iv-lb.b{bottom:0}#iv.lb .iv-lb{height:7vh}'+
'#iv .cu{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:1.2rem;pointer-events:none;opacity:0;transition:opacity .6s,transform 1.1s cubic-bezier(.2,.8,.2,1),filter .9s}'+
'#iv .cu.in{opacity:1;transform:none;filter:none}#iv .cu.out{opacity:0;transform:scale(.96);filter:blur(10px);transition-duration:.6s}'+
'#iv .c1{transform:scale(1.2);filter:blur(10px)}#iv .c1 small{font-size:clamp(.9rem,3.4vw,1.5rem);letter-spacing:.4em;text-transform:uppercase;text-shadow:0 0 20px #ff2d5f}'+
'#iv .c2{transform:scale(1.8);filter:blur(16px)}#iv .c2 b,#iv .c3 b{font-family:var(--display,Georgia,serif);font-weight:400;font-size:clamp(2.1rem,9.5vw,5.6rem);text-transform:uppercase;letter-spacing:.04em;line-height:1.05;text-shadow:0 0 34px #ff2d5f,0 4px 30px #000}'+
'#iv .c3{transform:translateY(40px) scale(1.15);filter:blur(10px)}#iv .c3 b{font-size:clamp(1.9rem,8.5vw,4.6rem)}#iv .c3 small{margin-top:.6rem;font-size:clamp(.95rem,3vw,1.35rem);opacity:.9;text-shadow:0 2px 14px #000}'+
'#iv .ct{transform:translateY(30px);filter:blur(12px)}#iv .ct img,#iv .c4 img{filter:drop-shadow(0 0 24px #ff3d6e)}'+
'#iv h1{font-family:var(--display,Georgia,serif);font-weight:400;font-size:clamp(1.7rem,6.6vw,3.8rem);margin:.8rem 0 .5rem;line-height:1.12;color:transparent;background:linear-gradient(100deg,#fff 38%,#ffc2d1 47%,#fff 56%,#fff) 160% 0/250% 100%;-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 18px #ff3d6e88)}'+
'#iv .ct.in h1{animation:ivsw 2.6s .5s ease-in-out forwards}@keyframes ivsw{to{background-position:-60% 0}}'+
'#iv .ct p{letter-spacing:.3em;text-transform:uppercase;font-size:clamp(.75rem,2.4vw,1rem);opacity:.85;margin:.3rem 0}'+
'#iv h2{font-family:var(--display,Georgia,serif);font-weight:400;font-size:clamp(1.8rem,6vw,3rem);margin:.6rem 0;letter-spacing:.12em;text-transform:uppercase;text-shadow:0 0 26px #ff2d5f}'+
'#iv .cn{transform:scale(1.06);filter:blur(8px)}#iv .iv-names{display:flex;justify-content:space-between;gap:1rem;width:min(46rem,94vw);align-items:stretch}'+
'#iv .iv-names>div{flex:1;display:flex;flex-direction:column;gap:.4rem;transition:transform 1.4s cubic-bezier(.2,.8,.2,1)}#iv .iv-l{text-align:left;transform:translateX(-70px)}#iv .iv-r{text-align:right;transform:translateX(70px)}#iv .in .iv-l,#iv .in .iv-r{transform:none}'+
'#iv .iv-names b{font-size:clamp(1.05rem,3.8vw,1.7rem);text-shadow:0 0 18px #ff3d6e88}#iv .iv-names span{opacity:.85;font-size:clamp(.8rem,2.4vw,1rem)}#iv .iv-names em{color:#ffb3c4;font-style:normal;font-size:.8rem;letter-spacing:.1em;text-transform:uppercase}'+
'#iv .iv-names>.iv-r{opacity:0;transition:transform 1.4s cubic-bezier(.2,.8,.2,1),opacity 1.2s}#iv .in .iv-names>.iv-r{opacity:1;transition-delay:4.2s}'+
'#iv .iv-div{width:2px;background:linear-gradient(transparent,#ff5c85,transparent);transform:scaleY(0);transition:transform 1.4s .2s}#iv .in .iv-div{transform:none}'+
'#iv .iv-ctl{position:absolute;right:1rem;top:max(1rem,env(safe-area-inset-top));z-index:3;display:flex;gap:.5rem}'+
'#iv .iv-ctl button{font:600 .9rem system-ui;color:#fff;background:#ffffff1f;border:1px solid #fff6;border-radius:99px;padding:.5rem 1rem;cursor:pointer}#iv .iv-ctl button:hover,#iv .iv-ctl button:focus{background:#ffffff3a}'+
'#iv .ar{display:block;font-family:"Noto Naskh Arabic","Segoe UI",Tahoma,"Geeza Pro",system-ui,sans-serif;letter-spacing:0;text-transform:none;font-weight:600;font-size:clamp(1.15rem,4.2vw,2rem);margin-top:.7rem;color:#ffd6e0;text-shadow:0 0 18px #ff2d5f,0 2px 12px #000;line-height:1.5}'+
'#iv .iv-bar{position:absolute;left:0;bottom:0;height:3px;background:#ff5c85;width:0;z-index:3}'+
'@media(prefers-reduced-motion:reduce){#iv .cu,#iv .iv-names>div{transition:opacity .4s}#iv .c1,#iv .c2,#iv .c3,#iv .ct,#iv .cn{transform:none;filter:none}}';
document.head.appendChild(s)}
function R(a,b){return a+Math.random()*(b-a)}
function lerpP(P,t){for(var i=1;i<P.length;i++)if(t<=P[i][0]){var a=P[i-1],b=P[i],u=(t-a[0])/(b[0]-a[0]);u=u*u*(3-2*u);return a[1]+(b[1]-a[1])*u}return P[P.length-1][1]}
function mk(w,h,f){var c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function glowTex(){return mk(64,64,function(g){var r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,150,170,.5)');r.addColorStop(1,'rgba(255,60,110,0)');g.fillStyle=r;g.fillRect(0,0,64,64)})}
/* ---------- 2D sprites (fallback renderer) ---------- */
function sprites(){
var S={};
S.rbc=mk(128,128,function(g,w){var r=g.createRadialGradient(64,64,6,64,64,62);r.addColorStop(0,'rgb(140,14,40)');r.addColorStop(.34,'rgb(196,30,60)');r.addColorStop(.72,'rgb(232,66,88)');r.addColorStop(.92,'rgb(255,128,140)');r.addColorStop(1,'rgba(255,140,150,0)');g.fillStyle=r;g.beginPath();g.arc(64,64,62,0,6.283);g.fill();var h=g.createRadialGradient(46,42,0,46,42,34);h.addColorStop(0,'rgba(255,230,235,.55)');h.addColorStop(1,'rgba(255,230,235,0)');g.fillStyle=h;g.fillRect(0,0,w,w)});
S.plt=mk(48,48,function(g){var r=g.createRadialGradient(24,24,2,24,24,22);r.addColorStop(0,'rgb(236,190,236)');r.addColorStop(.7,'rgb(190,120,200)');r.addColorStop(1,'rgba(160,90,190,0)');g.fillStyle=r;g.beginPath();g.ellipse(24,24,22,15,.5,0,6.283);g.fill();g.fillStyle='rgba(120,40,140,.7)';for(var i=0;i<7;i++){g.beginPath();g.arc(R(12,36),R(16,32),1.6,0,6.283);g.fill()}});
S.glow=glowTex();
S.wbc=mk(256,256,function(g){var r=g.createRadialGradient(118,112,10,128,128,124);r.addColorStop(0,'rgb(236,226,248)');r.addColorStop(.7,'rgb(196,180,226)');r.addColorStop(.94,'rgb(168,146,210)');r.addColorStop(1,'rgba(168,146,210,0)');g.fillStyle=r;g.beginPath();g.arc(128,128,124,0,6.283);g.fill();
g.fillStyle='rgba(226,150,170,.65)';for(var i=0;i<70;i++){var a=R(0,6.283),d=Math.sqrt(Math.random())*100;g.beginPath();g.arc(128+Math.cos(a)*d,128+Math.sin(a)*d,R(2,4),0,6.283);g.fill()}
var L=[[86,104,34],[126,92,36],[162,120,34],[132,158,30]];g.fillStyle='rgb(92,52,146)';g.strokeStyle='rgb(92,52,146)';g.lineWidth=16;g.beginPath();L.forEach(function(p,i){i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.stroke();L.forEach(function(p){g.beginPath();g.arc(p[0],p[1],p[2]*.62,0,6.283);g.fill()})});
return S}
/* ---------- WebGL scene ---------- */
function loadThree(cb){if(window.THREE)return cb(true);var s=document.createElement('script');s.src='vendor/three.min.js';s.onload=function(){cb(!!window.THREE)};s.onerror=function(){cb(false)};document.head.appendChild(s)}
function initGL(canvas,W,H,cfg){
var T=window.THREE;if(!T)return null;var rd;
try{rd=new T.WebGLRenderer({canvas:canvas,antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){return null}
if(!rd||!rd.getContext())return null;
var sc=new T.Scene(),FOG=new T.Color(0x16030c),FOG2=new T.Color(0x090820);sc.background=FOG.clone();sc.fog=new T.FogExp2(0x16030c,.05);
var cam=new T.PerspectiveCamera(60,W/H,.1,160),ctr=new T.Object3D();sc.add(cam);cam.add(ctr);
var hemi=new T.HemisphereLight(0xff8aa5,0x1a0830,.75);sc.add(hemi);
var head=new T.PointLight(0xffc0cc,3.4,24,1.5);cam.add(head);
var rim=new T.DirectionalLight(0x8a6bff,1.6);rim.position.set(.3,.7,-1);cam.add(rim);rim.target=ctr;
function cl(z){return {x:Math.sin(z*.045)*1.3+Math.sin(z*.013)*2,y:Math.cos(z*.036)*.9}}
function RV(z){return 4.4+Math.sin(z*.09)*.5+Math.sin(z*.31)*.12}
/* vessel wall */
var rings=170,segs=26,zs=-8,dz=2.5,pos=[],uv=[],idx=[];
for(var i=0;i<=rings;i++){var z=zs+i*dz,c=cl(z),r=RV(z);for(var j=0;j<=segs;j++){var a=j/segs*6.283;pos.push(c.x+Math.cos(a)*r,c.y+Math.sin(a)*r*.86,z);uv.push(j/segs,z*.12)}}
for(i=0;i<rings;i++)for(j=0;j<segs;j++){var q=i*(segs+1)+j;idx.push(q,q+1,q+segs+1,q+1,q+segs+2,q+segs+1)}
var wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(pos,3));wg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));wg.setIndex(idx);wg.computeVertexNormals();
var wu={uT:{value:0},uC1:{value:new T.Color(0x240510)},uC2:{value:new T.Color(0xff3a66)},uK:{value:0}};
var wm=new T.ShaderMaterial({uniforms:wu,side:T.BackSide,
vertexShader:'varying vec2 vUv;varying float vD;varying vec3 vN;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*mv;}',
fragmentShader:'uniform float uT,uK;uniform vec3 uC1,uC2;varying vec2 vUv;varying float vD;varying vec3 vN;'+
'float cell(vec2 p){vec2 i=floor(p),f=fract(p);float m=2.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*43758.5453);o=.5+.5*sin(uT*.6+6.283*o);m=min(m,length(g+o-f));}return m;}'+
'void main(){float c=cell(vec2(vUv.x*30.,vUv.y*2.6));float ridge=1.-smoothstep(.0,.16,abs(c-.42));float body=smoothstep(.1,.7,c);'+
'vec3 col=uC1*(.45+body*.55)+uC2*ridge*.2;float fr=pow(1.-abs(dot(normalize(vN),vec3(0.,0.,1.))),2.);col+=uC2*fr*.22;'+
'float fog=exp(-vD*vD*.0012);gl_FragColor=vec4(col*fog*(.85+uK*.9),1.);}'});
sc.add(new T.Mesh(wg,wm));
/* red cells: biconcave lathe */
var prof=[],n=22,k;function yb(r){return .5*Math.sqrt(Math.max(0,1-r*r))*(.2072+2.0026*r*r-1.1228*r*r*r*r)}
for(k=0;k<=n;k++){var r0=k/n;prof.push(new T.Vector2(Math.max(.0001,r0),-yb(r0)))}for(k=n;k>=0;k--){var r1=k/n;prof.push(new T.Vector2(Math.max(.0001,r1),yb(r1)))}
var rg=new T.LatheGeometry(prof,22);
var NR=380,rbc=new T.InstancedMesh(rg,new T.MeshStandardMaterial({color:0xd0203e,roughness:.36,metalness:.05,emissive:0x45060f}),NR);rbc.frustumCulled=false;sc.add(rbc);
var NP=130,plt=new T.InstancedMesh(new T.SphereGeometry(.17,10,8),new T.MeshStandardMaterial({color:0xe6a8ea,roughness:.4,emissive:0x602870}),NP);plt.frustumCulled=false;sc.add(plt);
var SPAN=96,cells=[],pl=[],dm=new T.Object3D();
function place(o,z0,big){var a=Math.random()*6.283,rr=Math.sqrt(Math.random())*(RV(z0)-.9);o.a=a;o.r=rr;o.z=z0;o.rx=Math.random()*6.283;o.ry=Math.random()*6.283;o.sx=R(.3,1.4)*(Math.random()<.5?-1:1);o.sy=R(.3,1.4);o.s=big?R(.34,.56):R(.7,1.3);return o}
for(k=0;k<NR;k++)cells.push(place({},R(-4,SPAN),true));for(k=0;k<NP;k++)pl.push(place({},R(-4,SPAN),false));
/* glow dust + speed streaks + sparks */
var gt=new T.CanvasTexture(glowTex());
var ND=520,dp=new Float32Array(ND*3),dpar=[],dg=new T.BufferGeometry();for(k=0;k<ND;k++)dpar.push(place({},R(-4,SPAN),false));dg.setAttribute('position',new T.BufferAttribute(dp,3));
var dust=new T.Points(dg,new T.PointsMaterial({size:.2,map:gt,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xff9fb4,opacity:.8}));dust.frustumCulled=false;sc.add(dust);
var NS=90,sp=new Float32Array(NS*6),spar=[],sg=new T.BufferGeometry();for(k=0;k<NS;k++)spar.push(place({},R(-4,SPAN),false));sg.setAttribute('position',new T.BufferAttribute(sp,3));
var smat=new T.LineBasicMaterial({color:0xff7090,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),streaks=new T.LineSegments(sg,smat);streaks.frustumCulled=false;sc.add(streaks);
var NK=170,kpos=new Float32Array(NK*3),kcol=new Float32Array(NK*3),kg=new T.BufferGeometry();kg.setAttribute('position',new T.BufferAttribute(kpos,3));kg.setAttribute('color',new T.BufferAttribute(kcol,3));
var sparks=new T.Points(kg,new T.PointsMaterial({size:.3,map:gt,vertexColors:true,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,fog:false}));sparks.frustumCulled=false;sc.add(sparks);
/* white cells (stylised) */
function mkWbc(){var g=new T.Group(),ic=new T.IcosahedronGeometry(1,3),p=ic.attributes.position,v=new T.Vector3();for(var i=0;i<p.count;i++){v.fromBufferAttribute(p,i);var d=1+(Math.sin(v.x*9)+Math.sin(v.y*8)+Math.sin(v.z*10))*.025;p.setXYZ(i,v.x*d,v.y*d,v.z*d)}ic.computeVertexNormals();
g.add(new T.Mesh(ic,new T.MeshStandardMaterial({color:0xcfc4ea,roughness:.55,transparent:true,opacity:.6,depthWrite:false,emissive:0x2a2048})));
var lm=new T.MeshStandardMaterial({color:0x6a34a8,roughness:.5,emissive:0x240c44});[[.35,.1,.1],[-.1,.35,-.05],[-.3,-.2,.15],[.1,-.35,-.1]].forEach(function(q){var s=new T.Mesh(new T.SphereGeometry(.3,14,10),lm);s.position.set(q[0],q[1],q[2]);g.add(s)});g.visible=false;sc.add(g);g.scale.setScalar(1.15);return g}
var wb=[mkWbc(),mkWbc()],wst=[null,null];
/* haemoglobin hero (stylised tetramer) */
var hb=new T.Group(),sm=[new T.MeshStandardMaterial({color:0x9a6bff,roughness:.3,metalness:.1,emissive:0x2a1060}),new T.MeshStandardMaterial({color:0xff6b93,roughness:.3,metalness:.1,emissive:0x601030})];
[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]].forEach(function(q,i){var x=q[0]*.46,y=q[1]*.46,z=q[2]*.46,s=new T.Mesh(new T.SphereGeometry(.52,28,20),sm[i%2]);s.position.set(x,y,z);hb.add(s);
var h=new T.Mesh(new T.CylinderGeometry(.2,.2,.06,22),new T.MeshStandardMaterial({color:0xff2040,emissive:0xff1030,emissiveIntensity:1.4}));h.position.set(x*1.7,y*1.7,z*1.7);h.lookAt(0,0,0);h.rotateX(1.5708);hb.add(h)});
hb.visible=false;cam.add(hb);
/* post-processing */
var scale=1,rtS,rtA,rtB,rtC,qs;
function mkRT(w,h,d){return new T.WebGLRenderTarget(Math.max(4,w),Math.max(4,h),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:!!d})}
var oc=new T.OrthographicCamera(-1,1,1,-1,0,1),qg=new T.PlaneGeometry(2,2),qsc=new T.Scene(),qm=new T.Mesh(qg,null);qsc.add(qm);
var VX='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
var mBright=new T.ShaderMaterial({uniforms:{t:{value:null},th:{value:.62}},vertexShader:VX,fragmentShader:'uniform sampler2D t;uniform float th;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(max(c.r,c.g),c.b);float k=smoothstep(th,th+.45,l);gl_FragColor=vec4(c*k,1.);}'});
var mBlur=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2(1,0)}},vertexShader:VX,fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 s=texture2D(t,vUv).rgb*.227;s+=(texture2D(t,vUv+d*1.38).rgb+texture2D(t,vUv-d*1.38).rgb)*.316;s+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.07;gl_FragColor=vec4(s,1.);}'});
var mComp=new T.ShaderMaterial({uniforms:{tS:{value:null},tB:{value:null},tC:{value:null},uBloom:{value:.9},uStreak:{value:0},uCA:{value:.012},uFade:{value:0},uTime:{value:0}},vertexShader:VX,
fragmentShader:'uniform sampler2D tS,tB,tC;uniform float uBloom,uStreak,uCA,uFade,uTime;varying vec2 vUv;void main(){vec2 d=vUv-.5;float r=dot(d,d);vec3 c;c.r=texture2D(tS,vUv+d*uCA*r*6.).r;c.g=texture2D(tS,vUv).g;c.b=texture2D(tS,vUv-d*uCA*r*6.).b;'+
'c+=texture2D(tB,vUv).rgb*uBloom+texture2D(tC,vUv).rgb*uStreak*vec3(1.,.8,.9);c*=1.-smoothstep(.12,.55,r)*.65;c+=(fract(sin(dot(vUv*(uTime+1.),vec2(12.9898,78.233)))*43758.5453)-.5)*.022;c=1.-exp(-c*1.5);c=pow(c,vec3(.4545));c*=1.-uFade;gl_FragColor=vec4(c,1.);}'});
function sizeAll(w,h){var pw=Math.round(w*scale),ph=Math.round(h*scale);rd.setSize(pw,ph,false);if(rtS)[rtS,rtA,rtB,rtC].forEach(function(t){t.dispose()});rtS=mkRT(pw,ph,true);rtA=mkRT(pw>>2,ph>>2);rtB=mkRT(pw>>2,ph>>2);rtC=mkRT(pw>>2,ph>>2);qs=[1/(pw>>2),1/(ph>>2)];cam.aspect=w/h;cam.updateProjectionMatrix()}
sizeAll(W,H);
function pass(m,src,dst){m.uniforms.t&&(m.uniforms.t.value=src);qm.material=m;rd.setRenderTarget(dst);rd.render(qsc,oc)}
var lite=false,cz=0,tS=0,vC=new T.Vector3();
var API={
resize:function(w,h){sizeAll(w,h)},
setLite:function(){if(lite)return;lite=true;scale=.62;sizeAll(innerWidth*Math.min(window.devicePixelRatio||1,1.25),innerHeight*Math.min(window.devicePixelRatio||1,1.25));rbc.count=230;plt.count=70},
heroWbc:function(side){for(var i=0;i<2;i++)if(!wb[i].visible){var z=cz+34,c=cl(z);wb[i].position.set(c.x+side*R(1.7,2.2),c.y+R(-.6,.6),z);wb[i].visible=true;wst[i]={side:side};return}},
render:function(o){/* o: tl,dt,cz,v,kp,shake(sx,sy),roll,flash,fade,rm,pts */
var t=o.tl,dt=o.dt;cz=o.cz;tS+=dt;
var c0=cl(cz),c1=cl(cz+9),swx=Math.sin(t*.5)*.3,swy=Math.cos(t*.37)*.2;
cam.position.set(c0.x+swx+o.sx,c0.y+swy+o.sy,cz);cam.up.set(0,1,0);cam.lookAt(c1.x,c1.y,cz+9);cam.rotateZ(o.roll);
var zoom=(t>8.2&&t<11)?(t-8.2)/2.8:0;cam.fov=58+o.kp*3.5+zoom*30;cam.updateProjectionMatrix();
var ph=Math.min(1,Math.max(0,(t-cfg.ph[0])/(cfg.ph[1]-cfg.ph[0])));sc.background.copy(FOG).lerp(FOG2,ph);sc.fog.color.copy(sc.background);hemi.color.setHex(ph>.5?0xa890ff:0xff8aa5);wu.uC1.value.setHex(ph>.5?0x0e0a30:0x240510);wu.uC2.value.setHex(ph>.5?0x6a6aff:0xff3a66);wu.uT.value=tS;wu.uK.value=o.kp*.4;
var i,c,m,x,y,z,flow=1.4;
for(i=0;i<rbc.count;i++){c=cells[i];c.z+=flow*dt;if(c.z<cz-4)place(c,c.z+SPAN,true);z=c.z;m=cl(z);x=m.x+Math.cos(c.a)*c.r;y=m.y+Math.sin(c.a)*c.r*.86;dm.position.set(x,y,z);dm.rotation.set(c.rx+t*c.sx*.6,c.ry+t*c.sy*.5,0);dm.scale.setScalar(c.s);dm.updateMatrix();rbc.setMatrixAt(i,dm.matrix)}rbc.instanceMatrix.needsUpdate=true;
for(i=0;i<plt.count;i++){c=pl[i];c.z+=flow*dt;if(c.z<cz-4)place(c,c.z+SPAN,false);z=c.z;m=cl(z);dm.position.set(m.x+Math.cos(c.a)*c.r,m.y+Math.sin(c.a)*c.r*.86,z);dm.rotation.set(c.rx+t*c.sx,c.ry+t*c.sy,0);dm.scale.set(c.s,c.s*.55,c.s);dm.updateMatrix();plt.setMatrixAt(i,dm.matrix)}plt.instanceMatrix.needsUpdate=true;
for(i=0;i<ND;i++){c=dpar[i];c.z+=flow*.6*dt;if(c.z<cz-4)place(c,c.z+SPAN,false);m=cl(c.z);dp[i*3]=m.x+Math.cos(c.a+t*.05)*c.r*1.05;dp[i*3+1]=m.y+Math.sin(c.a+t*.05)*c.r*.9;dp[i*3+2]=c.z}dg.attributes.position.needsUpdate=true;
var vs=o.v;smat.opacity=Math.max(0,Math.min(1,(vs-1.6)/8))*.9;
if(smat.opacity>.01){var L=Math.min(3.5,vs*.18);for(i=0;i<NS;i++){c=spar[i];if(c.z<cz-1){place(c,cz+SPAN*.5+R(0,20),false)}m=cl(c.z);x=m.x+Math.cos(c.a)*(c.r+.5);y=m.y+Math.sin(c.a)*(c.r+.5)*.86;sp[i*6]=x;sp[i*6+1]=y;sp[i*6+2]=c.z;sp[i*6+3]=x;sp[i*6+4]=y;sp[i*6+5]=c.z+L}sg.attributes.position.needsUpdate=true}
/* white cells */
for(i=0;i<2;i++)if(wb[i].visible){wb[i].rotation.y+=dt*.4;wb[i].rotation.x+=dt*.2;if(wb[i].position.z<cz-3)wb[i].visible=false}
/* haemoglobin hero */
var ha=cfg.hb,hv=t>=ha[0]&&t<=ha[1];hb.visible=hv;if(hv){var u=Math.min(1,(t-ha[0])/.9),w=Math.min(1,(ha[1]-t)/.6),sc2=Math.max(0,Math.min(u,w));sc2=sc2*sc2*(3-2*sc2);hb.scale.setScalar(.85*sc2+.001);hb.position.set(1.9*Math.min(1,cam.aspect/1.3)+.0,-.1,-4.4);hb.rotation.set(t*.5,t*.9,0)}
/* sparks from burst particles (screen units) */
var P=o.pts,n2=Math.min(NK,P.length);for(i=0;i<n2;i++){var p=P[i];vC.set(p.x*2.7,-p.y*2.7,-5);vC.applyMatrix4(cam.matrixWorld);kpos[i*3]=vC.x;kpos[i*3+1]=vC.y;kpos[i*3+2]=vC.z;var pa=1-p.l/p.L;pa=pa*pa;kcol[i*3]=pa;kcol[i*3+1]=pa*.8;kcol[i*3+2]=pa*.85}
for(i=n2;i<NK;i++){kcol[i*3]=kcol[i*3+1]=kcol[i*3+2]=0}kg.attributes.position.needsUpdate=true;kg.attributes.color.needsUpdate=true;
/* render */
cam.updateMatrixWorld();rd.setRenderTarget(rtS);rd.render(sc,cam);
var bl=!lite;
if(bl){mBlur.uniforms.d.value.set(qs[0],0);pass(mBright,rtS.texture,rtA);
mBlur.uniforms.d.value.set(qs[0]*5,0);pass(mBlur,rtA.texture,rtC);
mBlur.uniforms.d.value.set(qs[0]*1.6,0);pass(mBlur,rtA.texture,rtB);mBlur.uniforms.d.value.set(0,qs[1]*1.6);pass(mBlur,rtB.texture,rtA);
mBlur.uniforms.d.value.set(qs[0]*3,0);pass(mBlur,rtA.texture,rtB);mBlur.uniforms.d.value.set(0,qs[1]*3);pass(mBlur,rtB.texture,rtA)}
var U=mComp.uniforms;U.tS.value=rtS.texture;U.tB.value=rtA.texture;U.tC.value=rtC.texture;U.uBloom.value=bl?.8+o.flash*.8+o.kp*.15:0;U.uStreak.value=bl?o.flash*1.2:0;U.uCA.value=.01+o.kp*.012+o.flash*.02;U.uFade.value=o.fade;U.uTime.value=tS%7;
qm.material=mComp;rd.setRenderTarget(null);rd.render(qsc,oc)},
dispose:function(){try{rd.dispose();var ext=rd.getContext().getExtension('WEBGL_lose_context');ext&&ext.loseContext()}catch(e){}}};
return API}
var cur=null;
function play(lang){
if(cur)return;lang=(lang==='ar'||lang==='en')?lang:getLang();try{localStorage.setItem(LK,lang)}catch(e){}
var cfg=CFG[lang],CUES=cfg.cues,T=cfg.T,SPD=cfg.spd,SHAKE=cfg.shake;
css();mark();
var el=document.createElement('div');el.id='iv';el.setAttribute('role','dialog');el.setAttribute('aria-label','Introduction video');
el.innerHTML='<canvas class="g2"></canvas><canvas class="g3" style="display:none"></canvas><div class="iv-vg"></div><div class="iv-lb t"></div><div class="iv-lb b"></div><div class="iv-fl"></div><div class="iv-ctl"><button type="button" class="iv-vc" hidden>Voice</button><button type="button" class="iv-snd">Sound on</button><button type="button" class="iv-skip">Skip &rsaquo;</button></div><div class="iv-bar"></div>';
document.body.appendChild(el);
var cv=el.querySelector('.g2'),cv3=el.querySelector('.g3'),bar=el.querySelector('.iv-bar'),fl=el.querySelector('.iv-fl'),sk=el.querySelector('.iv-skip'),sb=el.querySelector('.iv-snd'),vcb=el.querySelector('.iv-vc');
sk.focus();
var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var ctx=cv.getContext('2d'),W=0,H=0,cx=0,cy=0,F=1,dpr=Math.min(window.devicePixelRatio||1,1.5),gl=null;
var bl=document.createElement('canvas'),bc=bl.getContext('2d');
function sz(){W=cv.width=Math.round(innerWidth*dpr);H=cv.height=Math.round(innerHeight*dpr);cx=W/2;cy=H/2;F=Math.max(W,H)*.55;bl.width=Math.max(8,W>>3);bl.height=Math.max(8,H>>3);if(gl)gl.resize(innerWidth*Math.min(dpr,1.25),innerHeight*Math.min(dpr,1.25))}
sz();addEventListener('resize',sz);
var S=null,ents=[],hero=[],streaks=[],cam=0,tl=0,last=performance.now(),dead=0,raf=0,ema=.016,lite=false,N=80,FAR=40,shake=0,ei=0,flash=0,timers=[],i,kp=0,pts=[],started=false,glq=[];
function burst(n,sp){for(var q=0;q<n&&pts.length<170;q++){var a=Math.random()*6.283,v=R(.25,1)*sp;pts.push({x:0,y:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:0,L:R(.6,1.5),s:R(.012,.034)})}}
function stepPts(dt){for(var q=pts.length-1;q>=0;q--){var p=pts[q];p.l+=dt;if(p.l>p.L){pts.splice(q,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy*=.985}}
function spawn(e,z){var th=Math.random()*6.283,r=Math.sqrt(Math.random())*3.4,p=Math.random();e.x=Math.cos(th)*r;e.y=Math.sin(th)*r*.8;e.z=z;e.rot=Math.random()*6.283;e.ph=Math.random()*6.283;e.sp=R(.4,1.6);
if(p<.68){e.t=0;e.r=R(.2,.34);e.fl=1}else if(p<.82){e.t=1;e.r=R(.07,.12);e.fl=1}else{e.t=2;e.r=R(.03,.08);e.fl=.6}return e}
function addHero(side){if(gl){gl.heroWbc(side);return}hero.push({x:side*R(1.3,1.8),y:R(-.5,.5),z:cam+28,r:1.15,rot:0,sp:.2*side,fl:0,ph:0})}
/* ---- sound: narration (HTMLAudio) + synthesized drums, whooshes and braams (WebAudio) ---- */
var ac=null,mg=null,dg=null,nb=null,snd=true,blocked=false;
function lab(){sb.textContent=!snd?'Sound off':(blocked?'Tap for sound':'Sound on')}
function aInit(){if(ac)return;try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();mg=ac.createGain();mg.gain.value=.7;var cp=ac.createDynamicsCompressor();mg.connect(cp);cp.connect(ac.destination);dg=ac.createGain();dg.connect(mg);var n=ac.sampleRate*2,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(var k=0;k<n;k++)d[k]=Math.random()*2-1;nb=b;if(ac.resume)ac.resume()}catch(e){ac=null}}
var nar=null,av=[],vi=0;
function mkNar(f,k){try{var a=new Audio((window.IVA&&IVA[k])||f);a.preload='auto';return a}catch(e){return null}}
function vlab(){if(av.length>1){vcb.hidden=false;vcb.textContent='Voice: '+av[vi].name}}
(cfg.voices||[{id:lang,name:'Voice',file:cfg.nar}]).forEach(function(v){var k=v.id==='auto'?'en':v.id==='ar'?'ar':v.id;if(!v.opt||(window.IVA&&IVA[k])){av.push({id:v.id,name:v.name,file:v.file,key:k})}else{try{fetch(v.file,{method:'HEAD'}).then(function(r){if(r.ok){av.push({id:v.id,name:v.name,file:v.file,key:k});vlab();var p2=null;try{p2=localStorage.getItem('introVoice')}catch(e){}if(p2===v.id||(!p2&&v.id==='human'))setVoice(av.length-1)}}).catch(function(){})}catch(e){}}});
var pv=null;try{pv=localStorage.getItem('introVoice')}catch(e){}var i0=-1;av.forEach(function(v,q){if(v.id===pv)i0=q});if(i0<0)av.forEach(function(v,q){if(v.id==='human')i0=q});if(i0<0)i0=0;vi=i0;nar=mkNar(av[vi].file,av[vi].key);
function setVoice(n){if(n===vi&&nar)return;vi=n;try{nar&&nar.pause()}catch(e){}nar=mkNar(av[vi].file,av[vi].key);try{localStorage.setItem('introVoice',av[vi].id)}catch(e){}vlab();startVoice()}
vcb.addEventListener('click',function(){setVoice((vi+1)%av.length)});vlab();
function duck(d){if(!ac||!dg)return;try{dg.gain.cancelScheduledValues(ac.currentTime);dg.gain.setTargetAtTime(.5,ac.currentTime,.05);setTimeout(function(){if(ac&&!dead)dg.gain.setTargetAtTime(1,ac.currentTime,.25)},d*1000+150)}catch(e){}}
function startVoice(){if(!snd||!nar||dead)return;try{var o=Math.max(0,tl-VS);if(nar.duration&&o>nar.duration-.3)return;nar.currentTime=o;duck(Math.max(1,T-tl));var p=nar.play();if(p&&p.then)p.then(function(){if(blocked){blocked=false;lab()}},function(){blocked=true;lab()})}catch(e){}}
function run(){return snd&&ac&&ac.state==='running'}
function env(g,t,a,pk,dec){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec)}
function thump(fr,v){if(!run())return;var t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(fr,t);o.frequency.exponentialRampToValueAtTime(fr*.45,t+.25);env(g,t,.01,v,.3);o.connect(g);g.connect(dg);o.start(t);o.stop(t+.6)}
function nz(f0,f1,dur,v,type,a){if(!run())return;var t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=type||'bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);env(g,t,a||dur*.5,v,dur*(a?1:.5));s.connect(f);f.connect(g);g.connect(dg);s.start(t);s.stop(t+dur*1.6+.2)}
function taiko(v){thump(115,v);nz(900,120,.12,v*.5,'lowpass',.004)}
function fdrum(v){thump(210,v*.7);nz(1800,700,.1,v*.4,'bandpass',.004)}
function tamb(v){nz(9000,6500,.1,v,'highpass',.003);nz(7000,9000,.14,v*.5,'bandpass',.003)}
function snr(v){nz(3500,1800,.09,v,'bandpass',.003)}
function boom(){thump(90,1);nz(2000,60,1.6,.7,'lowpass',.02)}
function braam(dur,v){if(!run())return;var t=ac.currentTime,f=ac.createBiquadFilter(),ws=ac.createWaveShaper(),g=ac.createGain(),c=new Float32Array(256);for(var k=0;k<256;k++)c[k]=Math.tanh((k/128-1)*3);ws.curve=c;f.type='lowpass';f.Q.value=3;f.frequency.setValueAtTime(250,t);f.frequency.exponentialRampToValueAtTime(2200,t+dur*.35);f.frequency.exponentialRampToValueAtTime(300,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.06);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
[[55,'sawtooth',.5],[55.7,'sawtooth',.5],[82.4,'sawtooth',.4],[110.3,'square',.25],[27.5,'sine',1.4]].forEach(function(a){var o=ac.createOscillator(),og=ac.createGain();o.type=a[1];o.frequency.value=a[0];og.gain.value=a[2];o.connect(og);og.connect(ws);o.start(t);o.stop(t+dur+.1)});ws.connect(f);f.connect(g);g.connect(dg)}
/* ---- events ---- */
var ev=[];
function cue(c){if(c[3]==='c3'||c[3]==='c2'){burst(24,.85);kp=Math.max(kp,.8)}var d=document.createElement('div');d.className='cu '+c[3];d.innerHTML=c[2];el.appendChild(d);requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.add('in')})});timers.push(setTimeout(function(){d.classList.add('out')},c[1]*1000),setTimeout(function(){d.remove()},c[1]*1000+700))}
CUES.forEach(function(c){ev.push([c[0],function(){cue(c)}])});
ev.push([VS,startVoice]);
SHAKE.forEach(function(s){ev.push([s[0],function(){shake=rm?0:s[1]}])});
var BEATS=[];for(i=0;i<6;i++)(function(k){var t=.8+k*1.15;BEATS.push(t);ev.push([t,function(){thump(70,.5)}]);ev.push([t+.28,function(){thump(60,.3)}])})(i);
ev.push([.1,function(){el.classList.add('lb')}]);
ev.push([.9,function(){braam(2.6,.22)}]);
cfg.whoosh.forEach(function(t){ev.push([t,function(){nz(300,3200,.9,.35)}])});
ev.push([8.4,function(){nz(200,7000,2.6,.3,'highpass',2.3)}]);
ev.push([11.0,function(){boom();braam(3.6,.5);flash=rm?.3:1;burst(120,1.6);kp=1.6}]);
ev.push([5.2,function(){addHero(-1)}],[9.4,function(){addHero(1)}]);
/* percussion score: slow taiko build, snare roll, boom at the flash, then a driving taiko + frame drum + tambourine pulse */
(function(){var t,b,iv;
for(t=1.5;t<7.6;t+=1.2)(function(tt){ev.push([tt,function(){taiko(.5+tt*.04)}])})(t);
t=8.4;iv=.3;while(t<10.9){(function(tt,vv){ev.push([tt,function(){snr(vv)}])})(t,.1+(t-8.4)*.12);t+=iv;iv=Math.max(.06,iv*.88)}
[9.2,9.7,10.15,10.5,10.75].forEach(function(tt,j){ev.push([tt,function(){taiko(.7+j*.06)}])});
ev.push([11.0,function(){taiko(1);fdrum(.9)}]);
for(b=0;11.5+b*.5<cfg.pulseEnd;b++)(function(bb){var tt=11.5+bb*.5,st=bb%4===0;
ev.push([tt,function(){taiko(st?.8:.55);kp=Math.max(kp,st?1:.55);if(st&&!rm){shake=Math.max(shake,.12);if(bb%8===0)burst(14,.7)}}]);
if(bb>=4)ev.push([tt+.25,function(){fdrum(.4)}]);
if(bb>=2){ev.push([tt,function(){tamb(.2)}]);ev.push([tt+.25,function(){tamb(.15)}])}
if(tt>=30&&bb%2)ev.push([tt+.125,function(){taiko(.3)}]);
if(tt>=T*.72){ev.push([tt+.125,function(){tamb(.1)}]);ev.push([tt+.375,function(){tamb(.1)}])}})(b);
ev.push([cfg.finale,function(){boom();braam(3.2,.45);fdrum(1);tamb(.5)}]);
})();
ev.sort(function(a,b){return a[0]-b[0]});
el.addEventListener('pointerdown',function(e){if(e.target.closest&&e.target.closest('.iv-ctl'))return;aInit();if(blocked)startVoice()});
sb.addEventListener('click',function(){snd=!snd;if(snd){blocked=false;aInit();if(ac&&ac.resume)ac.resume();startVoice()}else{try{nar.pause()}catch(e){}}lab()});
aInit();
/* ---- render ---- */
var CAMX=0,CAMY=0;
function proj(e,d){var s=F/d;return [cx+(e.x-CAMX)*s,cy+(e.y-CAMY)*s,s]}
function draw2d(dt,v){
var f0=F,roll=rm?0:Math.sin(tl*.31)*.13;CAMX=Math.sin(tl*.5)*.45;CAMY=Math.cos(tl*.37)*.3;
var zoom=1+kp*.04+(tl>8.2&&tl<11?(tl-8.2)/2.8*.55:0);F=f0*zoom;
var sx=(Math.random()-.5)*shake*14*dpr,sy=(Math.random()-.5)*shake*14*dpr;
var ph=Math.min(1,Math.max(0,(tl-cfg.ph[0])/(cfg.ph[1]-cfg.ph[0]))),R0=Math.round(62-40*ph),G0=Math.round(6+6*ph),B0=Math.round(22+50*ph);
ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
var bg=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*.75);bg.addColorStop(0,'rgb('+R0+','+G0+','+B0+')');bg.addColorStop(.5,'rgb('+(R0>>2)+','+(G0>>1)+','+(B0>>2)+')');bg.addColorStop(1,'#030106');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
ctx.translate(cx+sx,cy+sy);ctx.rotate(roll);ctx.translate(-cx,-cy);
var g=0;for(var k=0;k<BEATS.length;k++){var x=tl-BEATS[k];if(x>0&&x<1)g=Math.max(g,Math.exp(-x*5))}
if(g>.02&&tl<8){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=g*.45;var gs=Math.min(W,H)*1.1;ctx.drawImage(S.glow,cx-gs/2,cy-gs/2,gs,gs);ctx.globalAlpha=1}
if(kp>.02&&tl>8){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(.3,kp*.22);var gk=Math.min(W,H)*1.3;ctx.drawImage(S.glow,cx-gk/2,cy-gk/2,gk,gk);ctx.globalAlpha=1}
ctx.globalCompositeOperation='lighter';
if(v>1.4){ctx.lineCap='round';for(i=0;i<streaks.length;i++){var s0=streaks[i],d0=s0.z-cam;if(d0<.3){s0.z=cam+FAR;d0=FAR}
var L=Math.min(3,v*.14),p0=proj(s0,d0),p1=proj(s0,Math.max(.2,d0+L)),a0=Math.min(1,1-d0/FAR)*Math.min(1,(v-1.4)/8)*.8;if(a0<.03)continue;ctx.strokeStyle='rgba(255,120,150,'+a0+')';ctx.lineWidth=Math.max(1,dpr*(1+a0*2));ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.stroke()}}
ctx.globalCompositeOperation='source-over';
var list=ents.concat(hero);list.sort(function(a,b){return b.z-a.z});
for(i=0;i<list.length;i++){var e=list[i];e.z+=(e.fl||0)*dt;var d=e.z-cam;
if(d<.25){if(e.t===undefined)hero.splice(hero.indexOf(e),1);else if(ents.length>N)ents.splice(ents.indexOf(e),1);else spawn(e,cam+FAR+R(0,8));continue}
var pr=proj(e,d),r=e.r*pr[2];if(pr[0]<-r*2||pr[0]>W+r*2||pr[1]<-r*2||pr[1]>H+r*2)continue;
var a=Math.max(0,1-d/FAR);a=Math.min(1,a*a*1.5+.04);if(d<1.1)a*=d/1.1;if(a<.02)continue;
e.ph+=e.sp*dt;e.rot+=dt*.15*e.sp;
if(e.t===0){var sq=.3+.7*Math.abs(Math.cos(e.ph));ctx.save();ctx.translate(pr[0],pr[1]);ctx.rotate(e.rot);ctx.scale(1,sq);ctx.globalAlpha=a;ctx.drawImage(S.rbc,-r,-r,r*2,r*2);ctx.restore()}
else if(e.t===1){ctx.save();ctx.translate(pr[0],pr[1]);ctx.rotate(e.rot);ctx.globalAlpha=a;ctx.drawImage(S.plt,-r,-r*.8,r*2,r*1.6);ctx.restore()}
else if(e.t===2){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*.8;ctx.drawImage(S.glow,pr[0]-r*3,pr[1]-r*3,r*6,r*6);ctx.globalCompositeOperation='source-over'}
else{ctx.save();ctx.translate(pr[0],pr[1]);ctx.rotate(e.rot*2);ctx.globalAlpha=Math.min(.6,a*1.2);ctx.drawImage(S.wbc,-r,-r,r*2,r*2);ctx.restore()}}
ctx.globalAlpha=1;F=f0;ctx.setTransform(1,0,0,1,0,0);
if(!lite){bc.clearRect(0,0,bl.width,bl.height);bc.drawImage(cv,0,0,bl.width,bl.height);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55;ctx.drawImage(bl,0,0,W,H);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
if(pts.length){var M=Math.min(W,H);ctx.globalCompositeOperation='lighter';for(var q=pts.length-1;q>=0;q--){var p=pts[q];p.l+=dt;if(p.l>p.L){pts.splice(q,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy*=.985;var pa=1-p.l/p.L;ctx.globalAlpha=pa*pa;var ps=p.s*M*(1+pa);ctx.drawImage(S.glow,cx+p.x*M-ps,cy+p.y*M-ps,ps*2,ps*2)}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
if(flash>.02){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,flash);ctx.drawImage(S.glow,cx-W*.7,cy-H*.035,W*1.4,H*.07);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
var fo=Math.max(1-tl/1.2,tl>T-1.2?(tl-(T-1.2))/1.2:0);if(fo>0){ctx.fillStyle='rgba(0,0,0,'+Math.min(1,fo)+')';ctx.fillRect(0,0,W,H)}}
function frame(now){if(dead)return;var dt=Math.min((now-last)/1000,.1);last=now;tl+=dt;
if(tl>1.5){ema=ema*.97+dt*.03;if(!lite&&ema>.034){lite=true;N=44;if(gl)gl.setLite()}}
if(nar&&snd&&!nar.paused&&!nar.ended){var tv=nar.currentTime+VS;if(Math.abs(tv-tl)>.12)tl=tv}
while(ei<ev.length&&ev[ei][0]<=tl){ev[ei][1]();ei++}
var v=lerpP(SPD,tl)*(rm?.5:1);cam+=v*dt;
kp=Math.max(0,kp-dt*3.2);shake*=Math.pow(.02,dt);
var fo=Math.max(1-tl/1.2,tl>T-1.2?(tl-(T-1.2))/1.2:0);
if(gl){stepPts(dt);gl.render({tl:tl,dt:dt,cz:cam,v:v,kp:kp,sx:(Math.random()-.5)*shake*.35,sy:(Math.random()-.5)*shake*.35,roll:rm?0:Math.sin(tl*.31)*.05,flash:flash,fade:Math.min(1,Math.max(0,fo)),pts:pts})}
else draw2d(dt,v);
if(flash>0){fl.style.opacity=gl?flash*.7:flash;flash=Math.max(0,flash-dt*.75)}else if(fl.style.opacity!=='0')fl.style.opacity=0;
bar.style.width=Math.min(100,tl/T*100)+'%';
if(tl>=T){end();return}
raf=requestAnimationFrame(frame)}
function begin(useGL){if(started||dead)return;started=true;
if(useGL){gl=initGL(cv3,innerWidth*Math.min(dpr,1.25),innerHeight*Math.min(dpr,1.25),cfg);if(gl){cv.style.display='none';cv3.style.display='block';if((navigator.hardwareConcurrency||8)<=3){lite=true;gl.setLite()}}}
if(!gl){S=sprites();for(i=0;i<130;i++)ents.push(spawn({},R(1,FAR)));for(i=0;i<70;i++){var th=Math.random()*6.283,rr=R(2.6,4.2);streaks.push({x:Math.cos(th)*rr,y:Math.sin(th)*rr*.8,z:R(1,FAR)})}}
last=performance.now();raf=requestAnimationFrame(frame)}
var gt=setTimeout(function(){begin(false)},3500);timers.push(gt);
loadThree(function(ok){clearTimeout(gt);begin(ok)});
function end(){if(dead)return;dead=1;cancelAnimationFrame(raf);timers.forEach(clearTimeout);removeEventListener('resize',sz);document.removeEventListener('keydown',kd);
try{nar.pause()}catch(e){}
if(gl)try{gl.dispose()}catch(e){}
if(ac){var a=ac;try{mg.gain.setTargetAtTime(0,ac.currentTime,.12)}catch(e){}setTimeout(function(){try{a.close()}catch(e){}},700)}
el.style.transition='opacity .5s';el.style.opacity=0;setTimeout(function(){el.remove();cur=null},520)}
function kd(e){if(e.key==='Escape'||e.key==='Enter')end()}
document.addEventListener('keydown',kd);sk.addEventListener('click',end);
cur=end}
window.playIntro=play;
function auto(){if(!seen())play()}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',auto,{once:true});else setTimeout(auto,0);
})();
