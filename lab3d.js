/* 3D lab: interactive WebGL models (platelet activation, red cell shapes). Needs vendor/three.min.js (global THREE). */
(function(){
'use strict';
const T=THREE, V3=T.Vector3, UP=new V3(0,1,0);
const clamp=(x,a,b)=>x<a?a:x>b?b:x, c01=x=>clamp(x,0,1), seg=(t,a,b)=>c01((t-a)/(b-a));
const ease=x=>x*x*(3-2*x), lerp=(a,b,u)=>a+(b-a)*u;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fib(n,i,off){const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.399963+(off||0);return new V3(Math.cos(a)*r,y,Math.sin(a)*r)}
function fixSeams(g,W,H){const n=g.attributes.normal,row=W+1,v=new V3();
  for(let iy=0;iy<=H;iy++){const a=iy*row,b=a+W;v.set(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
  for(const iy of [0,H]){v.set(0,0,0);for(let ix=0;ix<=W;ix++){const k=iy*row+ix;v.x+=n.getX(k);v.y+=n.getY(k);v.z+=n.getZ(k)}v.normalize();for(let ix=0;ix<=W;ix++)n.setXYZ(iy*row+ix,v.x,v.y,v.z)}
  n.needsUpdate=true}
function stretch(m,a,b){m.position.copy(a).add(b).multiplyScalar(.5);const d=new V3().subVectors(b,a),l=d.length();if(l<1e-5){m.visible=false;return}m.visible=true;m.quaternion.setFromUnitVectors(UP,d.divideScalar(l));m.scale.set(1,l,1)}
function dot(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

/* ---------------- orbit camera ---------------- */
function Orbit(cam,el,o){
  const st={tx:o.target.clone(),r:o.r,th:o.th,ph:o.ph};let fly=null,engaged=false,pinch0=0,r0=0,idle=0;const P=new Map();
  const self={st,auto:!!o.auto,busy:false};
  el.addEventListener('pointerdown',e=>{engaged=true;fly=null;idle=0;self.busy=true;try{el.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(P.size===2){const[a,b]=[...P.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);r0=st.r}});
  el.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;
    if(P.size===1){st.th-=(e.clientX-p.x)*.0085;st.ph=clamp(st.ph-(e.clientY-p.y)*.0085,o.phMin,o.phMax)}
    p.x=e.clientX;p.y=e.clientY;
    if(P.size===2&&pinch0){const[a,b]=[...P.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>0)st.r=clamp(r0*pinch0/d,o.rMin,o.rMax)}});
  const up=e=>{P.delete(e.pointerId);if(P.size<2)pinch0=0;if(!P.size)self.busy=false};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);
  el.addEventListener('wheel',e=>{if(!engaged)return;e.preventDefault();fly=null;st.r=clamp(st.r*Math.exp(e.deltaY*.0012),o.rMin,o.rMax)},{passive:false});
  const outside=e=>{if(!el.contains(e.target))engaged=false};document.addEventListener('pointerdown',outside);
  self.dispose=()=>document.removeEventListener('pointerdown',outside);
  self.zoom=f=>{fly=null;st.r=clamp(st.r*f,o.rMin,o.rMax)};
  self.flyTo=(to,d,arc)=>{let dth=(to.th===undefined?st.th:to.th)-st.th;dth=Math.atan2(Math.sin(dth),Math.cos(dth));
    fly={a:{tx:st.tx.clone(),r:st.r,th:st.th,ph:st.ph},b:{tx:(to.tx||st.tx).clone(),r:to.r===undefined?st.r:to.r,th:st.th+dth,ph:to.ph===undefined?st.ph:to.ph},t:0,d:d||.9,arc:arc||0}};
  self.reset=()=>self.flyTo({tx:o.target,r:o.r,th:o.th,ph:o.ph});
  self.update=dt=>{
    if(fly){fly.t+=dt/fly.d;const u=ease(c01(fly.t));st.tx.lerpVectors(fly.a.tx,fly.b.tx,u);st.r=lerp(fly.a.r,fly.b.r,u)+fly.arc*Math.sin(Math.PI*u);st.th=lerp(fly.a.th,fly.b.th,u);st.ph=lerp(fly.a.ph,fly.b.ph,u);if(fly.t>=1)fly=null}
    else if(self.auto&&!self.busy){idle+=dt;if(idle>1.2)st.th+=dt*.22}
    const s=Math.sin(st.ph);cam.position.set(st.tx.x+st.r*s*Math.sin(st.th),st.tx.y+st.r*Math.cos(st.ph),st.tx.z+st.r*s*Math.cos(st.th));cam.lookAt(st.tx)};
  return self}

/* ---------------- cinematic post-processing: depth of field, bloom, vignette, grain ---------------- */
function Post(ren){
  const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const quad=new T.Mesh(new T.PlaneGeometry(2,2)),oc=new T.OrthographicCamera(-1,1,1,-1,0,1),qs=new T.Scene();qs.add(quad);quad.frustumCulled=false;
  const HF=T.HalfFloatType,mk=(s)=>new T.WebGLRenderTarget(1,1,Object.assign({type:HF,depthBuffer:false},s||{}));
  const main=new T.WebGLRenderTarget(1,1,{type:HF,samples:4});main.depthTexture=new T.DepthTexture(1,1);main.depthTexture.type=T.UnsignedIntType;
  const h1=mk(),h2=mk(),q1=mk(),q2=mk(),b1=mk(),b2=mk();
  const blur=new T.ShaderMaterial({uniforms:{t:{value:null},dir:{value:new T.Vector2()},th:{value:0}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:'uniform sampler2D t;uniform vec2 dir;uniform float th;varying vec2 vUv;vec3 f(vec2 o){vec3 c=texture2D(t,vUv+o).rgb;c=(any(isnan(c))||any(isinf(c)))?vec3(0.):min(c,vec3(64.));if(th>0.){float l=dot(c,vec3(.2126,.7152,.0722));c*=smoothstep(th,th+.6,l);}return c;}void main(){vec3 c=f(vec2(0))*.227027;c+=(f(dir*1.3846)+f(-dir*1.3846))*.3162162;c+=(f(dir*3.2308)+f(-dir*3.2308))*.0702703;gl_FragColor=vec4(c,1.);}'});
  const comp=new T.ShaderMaterial({uniforms:{tC:{value:null},tD:{value:null},tH:{value:null},tQ:{value:null},tB:{value:null},near:{value:.1},far:{value:200},focus:{value:8},range:{value:.35},bloom:{value:.9},time:{value:0},res:{value:new T.Vector2()},vig:{value:.55}},
    vertexShader:VS,depthTest:false,depthWrite:false,toneMapped:true,
    fragmentShader:`#include <packing>
uniform sampler2D tC,tD,tH,tQ,tB;uniform float near,far,focus,range,bloom,time,vig;uniform vec2 res;varying vec2 vUv;
vec3 sn(vec3 c){return (any(isnan(c))||any(isinf(c)))?vec3(0.):min(c,vec3(64.));}
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
void main(){float d=texture2D(tD,vUv).x;float z=-perspectiveDepthToViewZ(d,near,far);
 float coc=clamp(abs(z-focus)/(focus*range),0.,1.);
 vec3 c=texture2D(tC,vUv).rgb,h=texture2D(tH,vUv).rgb,q=texture2D(tQ,vUv).rgb;
 c=sn(c);h=sn(h);q=sn(q);
 c=mix(c,h,smoothstep(.12,.5,coc));c=mix(c,q,smoothstep(.45,1.,coc));
 c+=texture2D(tB,vUv).rgb*bloom;
 vec2 v=vUv-.5;c*=mix(1.,smoothstep(.85,.2,length(v*vec2(res.x/res.y,1.))*.95),vig);
 c+= (rnd(vUv*res)-.5)*.025;
 gl_FragColor=vec4(max(c,0.),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
  let W=1,H=1;
  const self={on:true,focus:8,range:.35,bloom:.9};
  self.size=(w,h)=>{W=w;H=h;main.setSize(w,h);const hw=Math.max(1,w>>1),hh=Math.max(1,h>>1),qw=Math.max(1,w>>2),qh=Math.max(1,h>>2);h1.setSize(hw,hh);h2.setSize(hw,hh);q1.setSize(qw,qh);q2.setSize(qw,qh);b1.setSize(qw,qh);b2.setSize(qw,qh);comp.uniforms.res.value.set(w,h)};
  const pass=(m,out)=>{quad.material=m;ren.setRenderTarget(out);ren.render(qs,oc)};
  const bl=(src,out,dx,dy,th)=>{blur.uniforms.t.value=src.texture||src;blur.uniforms.dir.value.set(dx,dy);blur.uniforms.th.value=th||0;pass(blur,out)};
  self.render=(scene,cam,t)=>{
    ren.setRenderTarget(main);ren.render(scene,cam);
    const pw=ren.getPixelRatio(),hw=1/(W/2),hh=1/(H/2),qw=1/(W/4),qh=1/(H/4);
    bl(main,h1,hw,0);bl(h1,h2,0,hh);
    bl(h2,q1,qw*1.6,0);bl(q1,q2,0,qh*1.6);
    bl(h2,b1,qw*1.4,0,1.15);bl(b1,b2,0,qh*1.4);bl(b2,b1,qw*2.6,0);bl(b1,b2,0,qh*2.6);
    const u=comp.uniforms;u.tC.value=main.texture;u.tD.value=main.depthTexture;u.tH.value=h2.texture;u.tQ.value=q2.texture;u.tB.value=b2.texture;
    u.near.value=cam.near;u.far.value=cam.far;u.focus.value=self.focus;u.range.value=self.range;u.bloom.value=self.bloom;u.time.value=(t||0)%10;
    pass(comp,null)};
  self.target=main;
  self.compile=()=>{if(!ren.compileAsync)return Promise.resolve();const ps=[];[blur,comp].forEach(m=>{quad.material=m;ps.push(ren.compileAsync(qs,oc))});return Promise.all(ps)};
  self.dispose=()=>{[main,h1,h2,q1,q2,b1,b2].forEach(r=>r.dispose());blur.dispose();comp.dispose();quad.geometry.dispose()};
  return self}

/* ---------------- shared shell ---------------- */
/* ---------- narration: pre-recorded English voice for every caption ---------- */
const NARR={on:false,keys:null,au:null,owner:null,
  hash(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return(h>>>0).toString(16).padStart(8,'0')},
  load(){if(this.keys)return this.keys;this.keys=fetch('audio/narr.json').then(r=>r.ok?r.json():{}).then(o=>{this.map=o;return new Set(Object.keys(o))}).catch(()=>new Set());return this.keys},
  pack(n){this.pk=this.pk||{};return this.pk[n]||(this.pk[n]=fetch('audio/pk'+n+'.json').then(r=>r.json()).catch(e=>{delete this.pk[n];throw e}))},
  blob(k){return this.pack(this.map[k]).then(P=>{const b=atob(P[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Blob([u],{type:'audio/mpeg'})})},
  say(api,text){const k=this.hash(text);this.ar=false;if(this.on){if(this.au)this.au.pause();this.owner=api;this.want=k;this.pend=true}this.load().then(set=>{if(!this.on||!set.has(k)){if(this.want===k){this.pend=false;this.want=null}return}if(!this.au)this.au=new Audio();const a=this.au;a.pause();this.owner=api;this.want=k;this.pend=true;const done=()=>{if(this.want===k)this.pend=false};this.blob(k).then(b=>{if(this.want!==k||!this.on)return;if(this.url)URL.revokeObjectURL(this.url);this.url=URL.createObjectURL(b);a.src=this.url;a.play().then(done,done)}).catch(done)})},
  // pre-recorded Egyptian Arabic clip (one per stage) for scenes that have one
  clip(api,url){if(!this.au)this.au=new Audio();const a=this.au;a.pause();this.owner=api;this.want=url;this.ar=true;this.pend=true;const done=()=>{if(this.want===url)this.pend=false};a.src=url;a.play().then(done,done)},
  stop(){this.pend=false;this.want=null;this.ar=false;if(this.au)this.au.pause()},
  busy(api){const a=this.au;return!!((this.on||this.ar)&&a&&this.owner===api&&(this.pend||(!a.paused&&!a.ended&&a.src)))}};
window.__narr=NARR;try{NARR.on=localStorage.getItem('l3snd')==='1'}catch(_){}
const narrText=el=>el.textContent.replace(/\s+/g,' ').trim();
// voice-led pacing: while a narration clip plays, the stage's animation runs in step with it (start of clip = start of stage,
// end of clip = end of stage), so the picture never runs ahead of the voice and there is no silent wait after a clip ends.
// Stages without a clip keep their normal speed.
const holdT=(api,t0,t,stages)=>{if(NARR.owner!==api||!NARR.want||!(NARR.on||NARR.ar))return t;
  const s=stages.find(s=>t0<s[2])||stages[stages.length-1],a=NARR.au;
  if(NARR.pend)return Math.min(t,Math.max(t0,s[1]));
  if(!a)return t;
  if(a.ended)return Math.max(t,Math.min(s[2],1));
  if(!a.paused&&a.duration>0&&isFinite(a.duration)){const f=Math.min(1,(a.currentTime+.25)/a.duration);return Math.max(t0,Math.min(s[2]-1e-4,s[1]+(s[2]-s[1])*f))}
  return t};
/* ---------- Egyptian Arabic voice ---------- */
const AR3D={'iron':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4'],'id':['normal_s1','ida_s2','normal_s3','ida_s4'],'acd':['normal_s1','acd_s2','acd_s3','acd_s4'],'hh':['normal_s1','normal_s2','hh_s3','hh_s4']},'hb':{'hba':['hba_s1','hba_s2','hba_s3','hba_s4'],'hbf':['hbf_s1','hbf_s2','hbf_s3','hbf_s4'],'hbs':['hbs_s1','hbs_s2','hbs_s3','hbs_s4']},'rbc':{'shapes':['shapes_s1','shapes_s2','shapes_s3','shapes_s4','shapes_s5','shapes_s6','shapes_s7','shapes_s8','shapes_s9']},'membrane':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4'],'hs':['hs_s1','hs_s2','hs_s3','hs_s4'],'he':['he_s1','he_s2','he_s3','he_s4']},'pnh':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4'],'pnh':['pnh_s1','pnh_s2','pnh_s3','pnh_s4'],'ecu':['pnh_s1','ecu_s2','ecu_s3','ecu_s4'],'prox':['pnh_s1','prox_s2','prox_s3','prox_s4']},'spleen':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4','normal_s5'],'hs':['normal_s1','hs_s2','hs_s3','hs_s4','hs_s5'],'sickle':['normal_s1','scd_s2','scd_s3','scd_s4','scd_s5'],'aiha':['aiha_s1','aiha_s2','aiha_s3','aiha_s4','normal_s5']},'flowcyt':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4','normal_s5'],'blasts':['normal_s1','normal_s2','leuk_s3','leuk_s4','leuk_s5'],'high':['flow_s1','flow_s2','normal_s3','normal_s4','flow_s5']},'endo':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4','normal_s5','normal_s6']},'endovwf':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4'],'ttp':['normal_s1','normal_s2','normal_s3','ttp_s4']},'endoac':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4'],'fvl':['normal_s1','normal_s2','normal_s3','fvl_s4'],'pcd':['normal_s1','normal_s2','pcd_s3','pcd_s4']},'platelet':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4','normal_s5'],'bss':['bss_s1','bss_s2','bss_s3','bss_s4','bss_s5'],'vwd':['vwd_s1','vwd_s2','vwd_s3','vwd_s4','vwd_s5'],'gt':['normal_s1','normal_s2','normal_s3','normal_s4','gt_s5'],'spd':['normal_s1','normal_s2','normal_s3','spd_s4','spd_s5'],'gps':['normal_s1','normal_s2','normal_s3','gps_s4','normal_s5']},'coag':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4'],'ha':['normal_s1','ha_s2','ha_s3','ha_s4'],'hb':['hb_s1','normal_s2','hb_s3','hb_s4'],'hep':['normal_s1','normal_s2','hep_s3','hep_s4']},'fib':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4'],'txa':['normal_s1','txa_s2','txa_s3','normal_s4'],'tpa':['normal_s1','tpa_s2','tpa_s3','tpa_s4'],'pai':['normal_s1','pai_s2','pai_s3','normal_s4']},'haemo':{'normal':['normal_s1','normal_s2','normal_s3','normal_s4','normal_s5','normal_s6']},'sickle':{'ss':['ss_s1','ss_s2','ss_s3','ss_s4','ss_s5'],'hu':['ss_s1','ss_s2','hu_s1','hu_s4','hu_s5']},'thal':{'maj':['maj_s1','maj_s2','maj_s3','maj_s4','maj_s5'],'trait':['trait_s1','trait_s2','trait_s3','trait_s4','trait_s5'],'hbh':['hbh_s1','hbh_s2','hbh_s3','hbh_s4','hbh_s5'],'norm':['norm_s1','norm_s2','norm_s3','norm_s4','norm_s5']},'cml':{'ima':['ima_s1','ima_s2','ima_s3','ima_s4','ima_s5'],'res':['ima_s1','ima_s2','ima_s3','ima_s4','res_s5']},'ttp':{'ttp':['ttp_s1','ttp_s2','ttp_s3','ttp_s4','ttp_s5'],'normal':['ttp_s1','normal_s2','normal_s3','normal_s4','normal_s5']}};
/* Egyptian Arabic voice clips (his Google TTS recordings): scene -> case -> one clip per stage; null = no Arabic clip for that stage */
const arDef=n=>{const m=AR3D[n];if(!m)return null;const o={};for(const k in m)o[k]=m[k].map(x=>x&&'audio/3d/'+n+'-'+x+'_ar.mp3');return o};
function mount(host,name){
  const def=SCENES[name];if(!def)return;if(def.ar===undefined)def.ar=arDef(name);
  host.innerHTML='<div class="l3"><div class="l3-stage"><canvas aria-label="'+esc(def.aria)+'"></canvas><svg class="l3-lines" aria-hidden="true"></svg><div class="l3-lbs"></div>'+
    '<div class="l3-tools"><button data-a="in" title="Zoom in" aria-label="Zoom in">+</button><button data-a="out" title="Zoom out" aria-label="Zoom out">−</button>'+
    '<button data-a="reset" title="Reset view" aria-label="Reset view">⟲</button><button data-a="lbl" aria-pressed="true" title="Show or hide labels">Aa</button>'+
    '<button data-a="snd" aria-pressed="false" title="English voice narration" aria-label="Voice narration">🔈</button><button data-a="fx" aria-pressed="true" title="Cinematic effects (turn off on slow devices)">✦</button><button data-a="max" title="Full screen" aria-label="Full screen">⤢</button></div>'+
    '<div class="l3-hint">Drag to rotate · pinch or + / − to zoom'+(def.labels?' · tap a label':'')+'</div></div>'+
    '<div class="l3-cap" aria-live="polite"></div><div class="l3-ctrl"></div><aside class="l3-info" hidden aria-live="polite"></aside></div>';
  const box=host.querySelector('.l3'),stage=box.querySelector('.l3-stage'),cv=stage.querySelector('canvas'),lbs=stage.querySelector('.l3-lbs'),svg=stage.querySelector('.l3-lines'),SVGNS='http://www.w3.org/2000/svg';
  let ren;
  try{ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})}
  catch(e){stage.innerHTML='<p class="l3-err">3D needs WebGL, which this browser or device has turned off. Try another browser, or turn on hardware acceleration.</p>';return}
  const slow=Math.min(screen.width,screen.height)<700||(navigator.hardwareConcurrency||8)<=4;ren.setPixelRatio(Math.min(devicePixelRatio||1,slow?1.5:2));ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.05;ren.localClippingEnabled=true;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,200);
  const orbit=Orbit(cam,cv,def.cam);let post=null;try{post=Post(ren)}catch(e){post=null}
  {let fx=null;try{fx=localStorage.getItem('l3fx')}catch(_){}if(post&&fx==='0')post.on=false;}
  const api={box,stage,scene,cam,ren,orbit,post,low:slow,cap:box.querySelector('.l3-cap'),ctrl:box.querySelector('.l3-ctrl'),info:box.querySelector('.l3-info'),labels:[],showLabels:true};
  api.showInfo=(title,html,kicker)=>{const a=api.info;a.hidden=false;a.innerHTML='<div class="l3-ih"><span>'+esc(kicker||'Structure')+'</span><button aria-label="Close">✕</button></div><h4>'+esc(title)+'</h4>'+html;
    a.querySelector('button').onclick=()=>{a.hidden=true;lbs.querySelectorAll('.on').forEach(b=>b.classList.remove('on'))}};
  const S=def.build(api);
  // labels
  const LB=(api.labels||[]).map(L=>{const b=document.createElement('button');b.className='l3-lb';b.type='button';b.innerHTML='<span>'+esc(L.title)+'</span>';lbs.appendChild(b);
    const ln=document.createElementNS(SVGNS,'polyline'),dt=document.createElementNS(SVGNS,'circle');dt.setAttribute('r','3.2');svg.append(ln,dt);L.ln=ln;L.dt=dt;
    b.onclick=e=>{e.stopPropagation();lbs.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');const p=L.pos();if(p)orbit.flyTo({tx:p,r:L.r||5.5,ph:Math.min(orbit.st.ph,1.15)});api.showInfo(L.title,'<p>'+L.text+'</p>',L.kicker)};return{L,b}});
  if(!LB.length)stage.querySelector('[data-a="lbl"]').hidden=true;
  {const sb=stage.querySelector('[data-a="snd"]');sb.setAttribute('aria-pressed',NARR.on);sb.textContent=NARR.on?'🔊':'🔈';
   if(def.flowedu){sb.hidden=true;stage.querySelector('[data-a="max"]').hidden=true}else new MutationObserver(()=>speak()).observe(api.cap,{childList:true,characterData:true,subtree:true})}
  // Egyptian Arabic voice (def.ar = {case:[clip per stage]}): when chosen, each stage plays its clip and the animation follows it.
  // A stage without a clip stays silent while Arabic is chosen; cases without Arabic clips fall back to the English voice.
  const arList=()=>{const A=def.ar,st=api.story;if(!A||!st||!api.arOn)return null;return A[st.mode]||null};
  const paused=()=>api.story&&api.story.playing===false;
  function speak(){if(def.flowedu)return;
    // timeline paused (slider moved, or Pause pressed): do not start a voice the picture is not playing; start it on Play
    if(paused()){api.needSpeak=true;if(NARR.owner===api)NARR.stop();return}api.needSpeak=false;
    const L=arList();if(L){const u=L[api.story.stage()];if(u)NARR.clip(api,u);else NARR.stop()}else if(NARR.on)NARR.say(api,narrText(api.cap));else if(NARR.owner===api)NARR.stop()}
  // Play / Pause / Replay drive the voice together with the animation
  api.onPlay=on=>{if(def.flowedu)return;const a=NARR.au;
    if(!on){if(NARR.owner===api&&a&&!a.paused)a.pause();return}
    if(api.needSpeak||NARR.owner!==api||!NARR.want){speak();return}
    if(a&&a.paused&&!a.ended)a.play().catch(()=>{})};
  // one clear language switch: Voice off | English | عربي
  const LANGS=[['off','🔇 Off'],['en','English'],['ar','<span lang="ar" dir="rtl">عربي</span>']];
  const lang=()=>api.arOn&&def.ar?'ar':NARR.on?'en':'off';
  let vsw=null;
  const paintLang=()=>{const L=lang();if(vsw)vsw.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.l===L));
    const sb=stage.querySelector('[data-a="snd"]');sb.setAttribute('aria-pressed',L!=='off');sb.textContent=L!=='off'?'🔊':'🔈'};
  const setLang=L=>{api.arOn=L==='ar';NARR.on=L!=='off';try{localStorage.setItem('l3ar',api.arOn?'1':'0');localStorage.setItem('l3snd',NARR.on?'1':'0')}catch(_){}
    paintLang();document.dispatchEvent(new CustomEvent('l3lang'));if(NARR.owner===api)NARR.stop();
    if(L==='off')return;if(api.story&&api.story.restart&&api.story.playing!==undefined)api.story.restart();else speak()};
  try{api.arOn=localStorage.getItem('l3ar')==='1'}catch(_){}
  const row=!def.flowedu&&api.ctrl.querySelector('.l3-row');
  if(row){vsw=document.createElement('div');vsw.className='l3-lang';vsw.setAttribute('role','group');vsw.setAttribute('aria-label','Voice language');
    vsw.innerHTML='<span class="l3-lang-k">Voice</span>'+LANGS.filter(x=>x[0]!=='ar'||def.ar).map(x=>'<button type="button" data-l="'+x[0]+'" title="'+(x[0]==='off'?'No voice':x[0]==='en'?'English voice':'Egyptian Arabic voice (voice only, no written subtitles)')+'">'+x[1]+'</button>').join('');
    row.appendChild(vsw);vsw.addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b)setLang(b.dataset.l)});
    stage.querySelector('[data-a="snd"]').hidden=true}
  const onLang=()=>paintLang();document.addEventListener('l3lang',onLang);paintLang();
  {const fb=stage.querySelector('[data-a="fx"]');if(!post)fb.hidden=true;else fb.setAttribute('aria-pressed',post.on)}
  stage.querySelector('.l3-tools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
    if(a==='in')orbit.zoom(.8);else if(a==='out')orbit.zoom(1.25);else if(a==='reset'){orbit.reset();api.info.hidden=true;lbs.querySelectorAll('.on').forEach(x=>x.classList.remove('on'))}
    else if(a==='lbl'){api.showLabels=!api.showLabels;b.setAttribute('aria-pressed',api.showLabels);lbs.hidden=!api.showLabels;svg.style.display=api.showLabels?'':'none'}
    else if(a==='snd')setLang(lang()==='off'?'en':'off')
    else if(a==='fx'&&post){post.on=!post.on;b.setAttribute('aria-pressed',post.on);try{localStorage.setItem('l3fx',post.on?'1':'0')}catch(_){}resize()}
    else if(a==='max'){const on=!box.classList.contains('max');box.classList.toggle('max',on);document.documentElement.classList.toggle('l3-lock',on);b.textContent=on?'✕':'⤢';b.setAttribute('aria-label',on?'Exit full screen':'Full screen');resize()}});
  const keyEsc=e=>{if(e.key==='Escape'&&box.classList.contains('max'))stage.querySelector('[data-a="max"]').click()};document.addEventListener('keydown',keyEsc);
  let W=0,H=0;
  function resize(){const r=stage.getBoundingClientRect();W=Math.max(1,r.width|0);H=Math.max(1,r.height|0);ren.setSize(W,H,false);if(post){const pr=ren.getPixelRatio();post.size(Math.round(W*pr),Math.round(H*pr))}svg.setAttribute('viewBox','0 0 '+W+' '+H);cam.aspect=W/H;cam.updateProjectionMatrix()}
  const ro=new ResizeObserver(resize);ro.observe(stage);resize();
  const pv=new V3();
  function place(){if(!api.showLabels)return;const vis=[];for(const it of LB){const{L,b}=it;const p=L.pos();let ok=!!p;if(ok){pv.copy(p).project(cam);ok=pv.z<1&&Math.abs(pv.x)<1.02&&Math.abs(pv.y)<1.02}
    if(!ok){if(!b.hidden){b.hidden=true;L.ln.style.display=L.dt.style.display='none'}continue}if(b.hidden){b.hidden=false;L.ln.style.display=L.dt.style.display='';b.classList.remove('l3-pop');void b.offsetWidth;b.classList.add('l3-pop')}
    if(!it.w){it.w=b.offsetWidth;it.h=b.offsetHeight}it.ax=(pv.x+1)/2*W;it.ay=(1-pv.y)/2*H;const right=it.ax<W*.58;it.side=right?1:-1;
    it.x=right?it.ax+34:it.ax-34-it.w;it.y=it.ay-38-it.h;if(it.y<4)it.y=it.ay+22;if(it.x<4)it.x=4;if(it.x+it.w>W-4)it.x=W-4-it.w;vis.push(it)}
    vis.sort((a,b)=>a.y-b.y);for(let i=0;i<vis.length;i++){const A=vis[i];for(let j=0;j<i;j++){const B=vis[j];if(A.x<B.x+B.w+6&&B.x<A.x+A.w+6&&A.y<B.y+B.h+3&&B.y<A.y+A.h+3)A.y=B.y+B.h+3}
      A.b.style.transform='translate('+A.x.toFixed(1)+'px,'+A.y.toFixed(1)+'px)';
      const ey=A.y+A.h,ex=A.side>0?A.x:A.x+A.w,fx=A.side>0?A.x+A.w:A.x;
      A.L.ln.setAttribute('points',A.ax.toFixed(1)+','+A.ay.toFixed(1)+' '+ex.toFixed(1)+','+ey.toFixed(1)+' '+fx.toFixed(1)+','+ey.toFixed(1));A.L.dt.setAttribute('cx',A.ax.toFixed(1));A.L.dt.setAttribute('cy',A.ay.toFixed(1));
      const on=A.b.classList.contains('on');A.L.ln.classList.toggle('on',on);A.L.dt.classList.toggle('on',on)}}
  let raf=0,vis=true,last=performance.now(),dead=false;
  function frame(now){raf=0;if(!host.isConnected){dispose();return}const fake=window.__l3t;if(slow&&fake===undefined&&now-last<30){if(vis&&!document.hidden)raf=requestAnimationFrame(frame);return}let dt=Math.min(.05,(now-last)/1000);last=now;if(fake!==undefined){now=fake*1000;dt=window.__l3dt||1/24}S.tick(dt,now/1000);orbit.update(dt);if(post&&post.on){post.focus=S.focus?S.focus():orbit.st.r;if(S.fx)S.fx(post);post.render(scene,cam,now/1000)}else{ren.setRenderTarget(null);ren.render(scene,cam)}place();if(vis&&!document.hidden)raf=requestAnimationFrame(frame)}
  let held=!!(def.precompile&&ren.compileAsync);
  function go(){if(!raf&&!dead&&!held){last=performance.now();raf=requestAnimationFrame(frame)}}
  const io=new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis)go()});io.observe(stage);
  const onVis=()=>{if(!document.hidden&&vis)go()};document.addEventListener('visibilitychange',onVis);
  function dispose(){if(dead)return;dead=true;if(NARR.owner===api)NARR.stop();io.disconnect();ro.disconnect();orbit.dispose();document.removeEventListener('visibilitychange',onVis);document.removeEventListener('keydown',keyEsc);document.removeEventListener('l3lang',onLang);document.documentElement.classList.remove('l3-lock');
    scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)[].concat(o.material).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})});if(post)post.dispose();ren.dispose();try{ren.forceContextLoss()}catch(_){}}
  // optional: compile every shader in the background before the first frame, so the page never freezes and later steps do not stutter
  api.ready=held?new Promise(res=>{if(S.prep)S.prep();const t=performance.now();Promise.all([(post&&post.on&&post.target?ren.setRenderTarget(post.target):0,ren.compileAsync(scene,cam)),(ren.setRenderTarget(null),post&&post.on?post.compile():0)]).catch(()=>{}).then(()=>{api.compileMs=Math.round(performance.now()-t);held=false;go();res()})}):Promise.resolve();
  host._l3=api;go();return api}

/* ================= PLATELET ================= */
const DISC={xz:1.45,ys:.42,ruf:0,egg:0,flat:0,bump:0},SPH={xz:1.02,ys:1,ruf:0,egg:0,flat:.12,bump:.05},SPREAD={xz:2.45,ys:.2,ruf:.09,egg:.45,flat:.7,bump:0};
const mixS=(a,b,u)=>{const o={};for(const k in a)o[k]=a[k]+(b[k]-a[k])*u;return o};
function surf(d,S,out){const rho=Math.hypot(d.x,d.z),phi=Math.atan2(d.z,d.x);
  const r=S.xz*(1+S.ruf*(.7*Math.sin(6*phi)+.3*Math.sin(11*phi+1.3))*rho*rho*rho*rho);
  const b=1+S.bump*Math.sin(5.1*d.x+1)*Math.sin(4.7*d.y+2)*Math.sin(5.3*d.z);
  let y=d.y*S.ys;if(d.y>0)y+=S.egg*d.y*d.y*d.y;else y*=1-S.flat*.85;
  return out.set(d.x*r*b,y*b,d.z*r*b)}
function snorm(d,S,out){return out.set(d.x/(S.xz*S.xz),d.y/(S.ys*S.ys)*(d.y>0?1:1),d.z/(S.xz*S.xz)).normalize()}
const DIS={
  normal:{name:'Normal',lab:''},
  bss:{name:'Bernard–Soulier',lab:'<b>Lab clues:</b> low count with giant platelets (high MPV). No aggregation with ristocetin, <i>not</i> corrected by normal plasma; other agonists normal. Flow: reduced CD42b. Autosomal recessive (<i>GP1BA</i>, <i>GP1BB</i>, <i>GP9</i>).'},
  vwd:{name:'Von Willebrand disease',lab:'<b>Lab clues:</b> low VWF:Ag and VWF activity (types 1 and 3) or activity:antigen ratio below 0.7 (type 2). Ristocetin response reduced and corrected by normal plasma. FVIII may be low. Platelet count normal, except type 2B.'},
  gt:{name:'Glanzmann',lab:'<b>Lab clues:</b> normal count and size. No aggregation with ADP, collagen, adrenaline or arachidonic acid; ristocetin normal. Flow: absent CD41/CD61. Autosomal recessive (<i>ITGA2B</i>, <i>ITGB3</i>).'},
  spd:{name:'Storage pool (δ)',lab:'<b>Lab clues:</b> normal count. Primary wave without a secondary wave with ADP and adrenaline; weak collagen response; low ATP release on lumi-aggregometry; few dense granules on whole-mount EM. Look for albinism (Hermansky–Pudlak) or giant granules (Chediak–Higashi).'},
  gps:{name:'Grey platelet',lab:'<b>Lab clues:</b> mild thrombocytopenia with large pale grey platelets on the film; EM shows no α granules; <i>NBEAL2</i>. Aggregation is near normal or mildly reduced. Marrow fibrosis may develop.'}};
const STAGES=[['Resting',0,.12],['Adhesion',.12,.3],['Shape change',.3,.5],['Secretion',.5,.7],['Aggregation',.7,1]];
const CAP={
  normal:['Resting platelets are smooth discs, held in shape by a marginal band of microtubules. Healthy endothelium (prostacyclin, nitric oxide) keeps them from sticking.',
    'The injury exposes collagen. vWF bound to collagen uncoils under shear and catches GP Ib-IX-V, so the platelet tethers, rolls and stops. GPVI binds collagen directly and starts activation.',
    'Signals raise cytosolic calcium. The microtubule band contracts, the disc becomes a sphere and filopodia shoot out to grip the surface.',
    'Granules move to the centre and empty their contents. Dense granules release ADP and serotonin; α granules release fibrinogen, vWF and factor V. Thromboxane A2 is made from arachidonic acid by COX-1.',
    'Inside-out signalling switches αIIbβ3 to its high-affinity form. Dimeric fibrinogen bridges neighbouring platelets and the first platelet spreads flat. Thrombin made on the activated surface turns fibrinogen into fibrin strands that hold the plug together.'],
  bss:['Bernard–Soulier syndrome: GP Ib-IX-V is missing and the platelets are giant.','vWF uncoils on the collagen, but without GPIb there is nothing for it to catch. The giant platelet sweeps past the injury.','No adhesion, so activation never starts here.','No adhesion, so no secretion.','No platelet plug forms: mucosal bleeding from early childhood.'],
  vwd:['Von Willebrand disease: the platelets are normal, but there is little or no vWF.','With almost no vWF on the collagen, the platelet cannot tether under high shear and is swept on.','No adhesion, so activation never starts here.','No adhesion, so no secretion.','No plug forms. vWF also carries factor VIII, so FVIII may be low too.'],
  gt:null,spd:null,gps:null};
CAP.gt=CAP.normal.slice(0,4).concat(['Glanzmann thrombasthenia: adhesion, shape change and secretion are normal, but there is no αIIbβ3. Fibrinogen cannot bridge platelets, so the next platelet bounces off.']);
CAP.spd=CAP.normal.slice(0,3).concat(['Dense granules are missing, so very little ADP or serotonin is released. α granules still empty.','The first platelet catches one partner, but without ADP recruitment stalls: the aggregation curve shows a primary wave without a secondary wave.']);
CAP.gps=CAP.normal.slice(0,3).concat(['Grey platelet syndrome: α granules are missing, so the platelets look large and pale grey on the film. Dense granules still release ADP.',CAP.normal[4]]);

function noiseTex(n,seed,dots){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),R=rng(seed);x.fillStyle='#808080';x.fillRect(0,0,n,n);
  for(let i=0;i<dots;i++){const r=1+R()*n/40,px=R()*n,py=R()*n,g=x.createRadialGradient(px,py,0,px,py,r);const v=R()<.5?0:255;g.addColorStop(0,'rgba('+v+','+v+','+v+','+(.25+R()*.35)+')');g.addColorStop(1,'rgba(128,128,128,0)');x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,7);x.fill()}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
function mergeGeos(list){let nv=0,ni=0;list.forEach(g=>{nv+=g.attributes.position.count;ni+=g.index.count});
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),I=new Uint32Array(ni);let o=0,oi=0;
  list.forEach(g=>{const p=g.attributes.position,n=g.attributes.normal,c=g.userData.col;P.set(p.array,o*3);N.set(n.array,o*3);for(let i=0;i<p.count;i++)C.set(c,(o+i)*3);const ix=g.index.array;for(let i=0;i<ix.length;i++)I[oi+i]=ix[i]+o;o+=p.count;oi+=ix.length;g.dispose()});
  const m=new T.BufferGeometry();m.setAttribute('position',new T.BufferAttribute(P,3));m.setAttribute('normal',new T.BufferAttribute(N,3));m.setAttribute('color',new T.BufferAttribute(C,3));m.setIndex(new T.BufferAttribute(I,1));return m}
function envMap(ren){const s=new T.Scene();const box=new T.Mesh(new T.SphereGeometry(20,32,16),new T.MeshBasicMaterial({color:0x1a0a0e,side:T.BackSide}));s.add(box);
  const L=(c,i,p,sc)=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(...p);m.scale.set(...sc);m.lookAt(0,0,0);s.add(m)};
  L(0xfff1e6,6,[4,12,6],[14,8,1]);L(0x9fc4ff,3,[-12,4,-8],[10,10,1]);L(0xff7a5a,2,[0,-10,4],[20,6,1]);L(0xffffff,2.5,[10,2,-10],[6,10,1]);
  const pm=new T.PMREMGenerator(ren),rt=pm.fromScene(s,.04);pm.dispose();s.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});return rt.texture}
const C_REST=new T.Color(0x8299b3),C_GLOW=new T.Color(0xffb54d),C_PALE=new T.Color(0x93a3c4),C_GREY=new T.Color(0xb8b6bd),E_GLOW=new T.Color(0xff8a1e);
function rimify(mat,hex,k,pw){const c=new T.Color(hex);mat.onBeforeCompile=sh=>{sh.uniforms.uRimC={value:c};sh.uniforms.uRimK={value:k};
  sh.fragmentShader='uniform vec3 uRimC;uniform float uRimK;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=uRimC*uRimK*pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),'+(pw||3).toFixed(1)+');')};mat.customProgramCacheKey=()=>'rim'+hex+k+(pw||3);return mat}
function Platelet(scene,M,seed,lite){
  const g=new T.Group();scene.add(g);const W=72,H=48;
  const geo=new T.SphereGeometry(1,W,H),base=geo.attributes.position.array.slice();
  const bodyM=rimify(M.body.clone(),0xcfe0ff,.55,2.6),body=new T.Mesh(geo,bodyM);body.renderOrder=2;g.add(body);
  const R=rng(seed),tmp=new V3(),tmp2=new V3();
  const gran=[];for(let i=0;i<40;i++){const dense=i>=33;let p;do{p=new V3(R()*2-1,R()*2-1,R()*2-1)}while(p.length()>1);p.multiplyScalar(.8);
    const m=new T.Mesh(M.sph,dense?M.dense:M.alpha);m.userData={p,dense,s:dense?.075:.06+R()*.06};g.add(m);gran.push(m)}
  const band=new T.Mesh(M.torus,M.band.clone());g.add(band);
  const fil=[];for(let i=0;i<14;i++){const a=i*2.399963+seed,y=-.6+(i%6)*.22,r=Math.sqrt(1-y*y);const d=new V3(Math.cos(a)*r,y,Math.sin(a)*r);const m=new T.Mesh(M.filo,bodyM);m.userData.d=d;m.userData.k=.75+R()*.6;m.userData.spin=R()*6.283;g.add(m);fil.push(m)}
  const itgM=M.itg.clone();
  const mk=(n,off,kind)=>{const L=[];for(let i=0;i<n;i++){const d=fib(n,i,off),q=new T.Group();
    if(kind==='gp'){const s=new T.Mesh(M.stalk,M.gp);s.position.y=.13;s.scale.set(1.5,1,1.5);const h=new T.Mesh(M.head,M.gp);h.position.y=.29;h.scale.set(1.35,1.15,1.35);q.add(s,h)}
    else{for(const x of[-.035,.035]){const s=new T.Mesh(M.stalk,itgM);s.position.set(x,.12,0);s.scale.y=.92;q.add(s)}const h=new T.Mesh(M.head,itgM);h.position.y=.27;h.scale.set(1.35,.85,1.1);q.add(h)}
    q.userData.d=d;g.add(q);L.push(q)}return L};
  const gp=mk(lite?13:20,0,'gp'),itg=mk(lite?15:24,1.2,'itg');
  let key='';const self={g,body,gran,gp,itg,fil,band,S:DISC};
  self.local=(d,out)=>surf(d,self.S,out);
  self.world=(d,out)=>g.localToWorld(surf(d,self.S,out));
  self.head=(q,out)=>{out.set(0,.29*q.scale.y,0).applyQuaternion(q.quaternion).add(q.position);return g.localToWorld(out)};
  self.update=s=>{
    g.visible=s.vis!==false;if(!g.visible)return;
    g.position.copy(s.pos);g.rotation.set(s.rx||0,0,s.rz||0);g.scale.setScalar(s.scale||1);
    const S=self.S=s.S;const k=[S.xz,S.ys,S.ruf,S.egg,S.flat,S.bump].map(x=>x.toFixed(3)).join();
    if(k!==key){key=k;const p=geo.attributes.position;for(let i=0;i<p.count;i++){tmp.set(base[i*3],base[i*3+1],base[i*3+2]);surf(tmp,S,tmp2);p.setXYZ(i,tmp2.x,tmp2.y,tmp2.z)}
      p.needsUpdate=true;geo.computeVertexNormals();fixSeams(geo,W,H);geo.computeBoundingSphere()}
    const gl=s.glow||0,pa=s.pale||0,pulse=.8+.2*Math.sin((s.now||0)*5);
    bodyM.color.copy(s.grey?C_GREY:C_REST).lerp(C_GLOW,gl).lerp(C_PALE,pa);
    bodyM.emissive.copy(E_GLOW).multiplyScalar(gl*.28*pulse);
    bodyM.opacity=lerp(lerp(.97,.42,Math.max(gl,s.open||0)),.8,pa);bodyM.depthWrite=true;bodyM.sheen=lerp(.6,.2,gl);
    const c=s.central||0,rel=s.rel||0;
    for(const m of gran){const u=m.userData;const show=u.dense?!s.noDense:!s.noAlpha;const sc=u.s*(1-ease(rel)*.85);m.visible=show&&sc>.005;if(!m.visible)continue;
      m.position.set(u.p.x*S.xz*.62*(1-.55*c),u.p.y*S.ys*.55*(1-.4*c)+S.egg*.45,u.p.z*S.xz*.62*(1-.55*c));m.scale.setScalar(sc)}
    const bk=lerp(.9,.42,s.bandC||0);band.scale.set(bk*S.xz,1,bk*S.xz);band.position.y=S.egg*.3;band.material.opacity=.85*(s.bandO===undefined?1:s.bandO)*Math.max(gl,s.open||0,.0);band.visible=band.material.opacity>.02;
    for(const m of fil){const L=(s.fil||0)*m.userData.k;m.visible=L>.03;if(!m.visible)continue;const d=m.userData.d;self.local(d,m.position);tmp.set(d.x,d.y*(1-(s.flat||0)*.9),d.z).normalize();m.quaternion.setFromUnitVectors(UP,tmp);m.rotateY(m.userData.spin+.25*Math.sin((s.now||0)*1.3+m.userData.spin));m.scale.set(1,L,1)}
    const place=(q,ys)=>{self.local(q.userData.d,q.position);snorm(q.userData.d,S,tmp);q.quaternion.setFromUnitVectors(UP,tmp);q.scale.set(1,ys,1)};
    for(const q of gp){q.visible=!s.noGP;if(q.visible)place(q,1)}
    const a=s.act||0;itgM.color.setRGB(lerp(.56,.2,a),lerp(.59,.89,a),lerp(.64,.63,a));itgM.emissive.setRGB(0,.35*a,.2*a);
    for(const q of itg){q.visible=!s.noItg;if(q.visible)place(q,lerp(.5,1.05,a))}
  };
  return self}

function buildPlatelet(api){
  const{scene,ren}=api;const BG=0x0b0507;ren.setClearColor(BG);scene.fog=new T.Fog(BG,7.5,21);
  scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xffeee6,0x3a1016,.45));ren.toneMappingExposure=.9;
  const key=new T.DirectionalLight(0xfff0e0,2.4);key.position.set(4,10,6);scene.add(key);
  const rim=new T.DirectionalLight(0x8fb4ff,2.3);rim.position.set(-6,4,-8);scene.add(rim);
  const spot=new T.SpotLight(0xffd9b0,20,18,.5,.7,1.4);spot.position.set(1.5,7.5,2.5);spot.target.position.set(0,0,0);scene.add(spot,spot.target);
  const bump=noiseTex(256,3,900);bump.repeat.set(3,2);
  const M={sph:new T.SphereGeometry(1,16,12),
    body:new T.MeshPhysicalMaterial({color:C_REST,transparent:true,opacity:.97,roughness:.55,sheen:.6,sheenRoughness:.5,sheenColor:new T.Color(0xdbe8ff),clearcoat:.25,clearcoatRoughness:.5,bumpMap:bump,bumpScale:1.2,envMapIntensity:.8}),
    alpha:new T.MeshStandardMaterial({color:0xc77d3a,roughness:.5,emissive:0x5a2a06}),
    dense:new T.MeshStandardMaterial({color:0x2a1b22,roughness:.3,metalness:.2}),
    torus:new T.TorusGeometry(1,.03,8,96).rotateX(Math.PI/2),
    band:new T.MeshStandardMaterial({color:0xfff2dd,emissive:0x664422,transparent:true,opacity:.85}),
    filo:(()=>{const g=new T.CylinderGeometry(.014,.075,1,8,14).translate(0,.5,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=1+.9*Math.exp(-(((y-1)/.06)**2));p.setX(i,p.getX(i)*k+.16*y*y);p.setZ(i,p.getZ(i)*k+.05*Math.sin(y*5))}g.computeVertexNormals();return g})(),
    stalk:new T.CylinderGeometry(.018,.018,.26,6),head:new T.SphereGeometry(.062,14,10),
    gp:new T.MeshStandardMaterial({color:0x4f86d9,emissive:0x0a1f44,roughness:.45}),
    itg:new T.MeshStandardMaterial({color:0x8f96a3,roughness:.35})};
  const R=rng(7),dum=new T.Object3D(),col=new T.Color(),tq=new V3();
  // vessel: curved wall lined with endothelial cells
  const RV=10,CY=RV-.15;
  const wall=new T.Mesh(new T.CylinderGeometry(RV+.25,RV+.25,60,96,1,true,1.5*Math.PI-.82,1.64).rotateZ(Math.PI/2),new T.MeshStandardMaterial({color:0x5a2226,roughness:.85,side:T.DoubleSide}));wall.position.y=CY;scene.add(wall);
  const inj=(x,s)=>(x/3.1)**2+(s/2.6)**2<1;
  const cells=[];for(let x=api.low?-12:-18;x<=(api.low?12:18);x+=1.45)for(let s=-8,r=0;s<=8;s+=.9,r++){const xx=x+(r%2)*.7;if(!inj(xx,s))cells.push([xx+(R()-.5)*.25,s+(R()-.5)*.15])}
  const eg=new T.SphereGeometry(1,api.low?14:22,api.low?8:12);
  const endo=new T.InstancedMesh(eg,new T.MeshStandardMaterial({color:0xffffff,roughness:.62,bumpMap:noiseTex(128,9,300),bumpScale:.6,envMapIntensity:.35}),cells.length),nuc=new T.InstancedMesh(eg,new T.MeshStandardMaterial({color:0xffffff,roughness:.45}),cells.length);
  const onWall=(x,s,lift)=>{const a=s/RV;dum.position.set(x,CY-(RV-lift)*Math.cos(a),(RV-lift)*Math.sin(a));tq.set(0,Math.cos(a),-Math.sin(a));dum.quaternion.setFromUnitVectors(UP,tq)};
  cells.forEach(([x,s],i)=>{onWall(x,s,.05);dum.rotateY((R()-.5)*.35);dum.scale.set(1.0,.15,.53);dum.updateMatrix();endo.setMatrixAt(i,dum.matrix);
    col.setHSL(.008+R()*.022,.44,.34+R()*.06);endo.setColorAt(i,col);onWall(x+(R()-.5)*.2,s,.1);dum.scale.set(.36,.13,.22);dum.updateMatrix();nuc.setMatrixAt(i,dum.matrix);col.setHSL(.96,.34,.3);nuc.setColorAt(i,col)});
  scene.add(endo,nuc);rimify(endo.material,0xffb9a8,.22,3);
  const sub=new T.Mesh(new T.CircleGeometry(1,64).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x9a7656,roughness:.9}));sub.scale.set(3.4,1,2.9);sub.position.y=-.3;scene.add(sub);
  // collagen meshwork: many fine wavy fibres
  const fibs=[];for(let i=0;i<(api.low?150:240);i++){let x=(R()*2-1)*3.2,z=(R()*2-1)*2.7;if(!inj(x*.95,z*.95)&&R()<.7){i--;continue}const a=R()*Math.PI,L=1.2+R()*2.6,y=-.27+R()*.24,pts=[];
    for(let k=0;k<6;k++){const u=k/5-.5;pts.push(new V3(x+Math.cos(a)*u*L+(R()-.5)*.25,y+(R()-.5)*.08,z+Math.sin(a)*u*L+(R()-.5)*.25))}
    const tg=new T.TubeGeometry(new T.CatmullRomCurve3(pts),22,.018+R()*.03,5);const sh=.8+R()*.25;tg.userData.col=[.93*sh,.82*sh,.64*sh];fibs.push(tg)}
  const colM=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,envMapIntensity:.6});
  const colMesh=new T.Mesh(mergeGeos(fibs),colM);scene.add(colMesh);
  // vWF strands (lavender bead chains, recomputed each frame)
  const AN=[[-1.4,-.6],[-.5,.35],[.4,-.35],[-.1,.95],[1.5,.6],[-2,.9],[1.9,-.7],[.6,1.6],[-1,-1.6],[1.1,-1.5],[-2.4,-.3],[2.3,1.2]].map(([x,z])=>new V3(x,-.08,z));
  const NB=30,beads=new T.InstancedMesh(new T.SphereGeometry(.042,8,6),new T.MeshStandardMaterial({color:0xa799e0,emissive:0x2a2050,roughness:.4}),AN.length*NB);scene.add(beads);
  const P1=Platelet(scene,M,1,api.low),P2=Platelet(scene,M,2,api.low),P3=Platelet(scene,M,3,api.low),P4=api.low?null:Platelet(scene,M,4,true),P5=api.low?null:Platelet(scene,M,5,true);
  // fibrinogen bridges
  const fibM=new T.MeshStandardMaterial({color:0xffb347,emissive:0x6a3400,roughness:.35}),rodG=new T.CylinderGeometry(.02,.02,1,6),nodG=new T.SphereGeometry(.055,10,8);
  const mkB=(n,sd)=>{const r=rng(sd),L=[];for(let i=0;i<n;i++){const o=new T.Group(),rod=new T.Mesh(rodG,fibM),a=new T.Mesh(nodG,fibM),m=new T.Mesh(nodG,fibM),b=new T.Mesh(nodG,fibM);m.scale.setScalar(1.25);o.add(rod,a,m,b);scene.add(o);
    L.push({o,rod,a,m,b,off:new V3(r()-.5,r()-.5,r()-.5).multiplyScalar(.9),off2:new V3(r()-.5,r()-.5,r()-.5).multiplyScalar(.9)})}return L};
  const B12=mkB(7,11),B13=mkB(6,12),B24=P4?mkB(4,13):[],B35=P5?mkB(4,14):[],B45=P5?mkB(3,15):[];
  // fibrin mesh (thrombin) that grows over the plug
  const fR=rng(21),FIB=[];const fibrinM=new T.MeshStandardMaterial({color:0xffe2a8,emissive:0x8a5210,roughness:.4});
  for(let i=0;i<(api.low?24:44);i++){const pts=[];let p=new V3((fR()*2-1)*3.4,.15+fR()*2.6,(fR()*2-1)*2.6);for(let k=0;k<5;k++){pts.push(p.clone());p=p.clone().add(new V3((fR()*2-1)*1.8,(fR()*2-1)*.9,(fR()*2-1)*1.6));p.y=clamp(p.y,.1,4.2)}
    const tg=new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,.018+fR()*.016,5);const m=new T.Mesh(tg,fibrinM);m.userData.n=tg.index.count;m.userData.d=fR()*.4;tg.setDrawRange(0,0);m.frustumCulled=false;scene.add(m);FIB.push(m)}
  // secretion particles: ADP (cyan) and TXA2 (amber), glowing
  const NP=900,pg=new T.BufferGeometry(),pp=new Float32Array(NP*3),pc=new Float32Array(NP*3),PD=[];const pr=rng(5);
  for(let i=0;i<NP;i++){const dense=i%5<2;const c=new T.Color(dense?0x63f0ff:0xffa53a).multiplyScalar(1.6);pc.set([c.r,c.g,c.b],i*3);
    const d=new V3(pr()*2-1,pr()*1.6-.2,pr()*2-1).normalize();d.x+=.4;PD.push({dense,g:dense?33+(i%7):i%33,d,sp:1.4+pr()*3.2,dl:pr()*.08})}
  pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('color',new T.BufferAttribute(pc,3));
  const pts=new T.Points(pg,new T.PointsMaterial({size:.12,map:dot(),vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));pts.frustumCulled=false;scene.add(pts);
  // plasma dust drifting with the flow
  const ND=500,dg=new T.BufferGeometry(),dp=new Float32Array(ND*3),DD=[];const dr=rng(17);
  for(let i=0;i<ND;i++){const a=dr()*6.28,r=Math.sqrt(dr())*(RV-1.2);DD.push({x:dr()*44-22,y:CY+r*Math.cos(a),z:r*Math.sin(a),sp:.5+dr()})}
  dg.setAttribute('position',new T.BufferAttribute(dp,3));
  const dust=new T.Points(dg,new T.PointsMaterial({size:.06,map:dot(),color:0xffd8c8,transparent:true,opacity:.55,depthWrite:false}));dust.frustumCulled=false;scene.add(dust);
  // red cells flowing in the lumen (margination)
  const rbcG=rbcGeo(40,28,'disc'),rbcM=new T.MeshPhysicalMaterial({color:0xa80f1b,roughness:.38,clearcoat:.4,clearcoatRoughness:.35,sheen:.8,sheenColor:new T.Color(0xff6a6a),envMapIntensity:.9});rimify(rbcM,0xff8a7a,.35,2.4);
  const NR=api.low?50:90,rbcI=new T.InstancedMesh(rbcG,rbcM,NR);rbcI.frustumCulled=false;scene.add(rbcI);const RB=[];const rr=rng(23);
  for(let i=0;i<NR;i++){let a,r,y,z;do{a=rr()*6.28;r=2+rr()*(RV-1.5);y=CY+r*Math.cos(a);z=r*Math.sin(a)}while((z>-2.5&&y<9.5)||y<3);RB.push({x:rr()*44-22,y,z,r,sp:2.2*(1-(r/RV)**2)+.5,ph:rr()*6.28,s:.5+rr()*.12})}
  RB.forEach(b=>b.m={position:new V3()});
  // ---- state ----
  let t=0,playing=false,playTo=1,dis='normal',NOW=0;
  const tmp=new V3(),tmpB=new V3(),tmpC=new V3();
  const dTarget=new V3(.25,-.95,.2).normalize();
  const bindGP=P1.gp.map((q,i)=>[i,q.userData.d.dot(dTarget)]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]);
  function bottom(S){return S.ys*(1-S.flat*.85)}
  function p1(t){const s={pos:new V3(),S:DISC,noGP:dis==='bss',noItg:dis==='gt',noDense:dis==='spd',noAlpha:dis==='gps',grey:dis==='gps'};
    if(dis==='bss'||dis==='vwd'){const u=seg(t,0,.55),sc=dis==='bss'?1.6:1;s.scale=sc;s.vis=t<.55;s.pos.set(lerp(-10,11,u),2.2+.35*Math.sin(u*7),.15);s.rz=-u*9;s.rx=.25*Math.sin(u*5);return s}
    const u1=ease(seg(t,.3,.46)),u2=ease(seg(t,.72,.9));const S=s.S=mixS(mixS(DISC,SPH,u1),SPREAD,u2);
    const gap=lerp(lerp(.5,.42,u1),.07,u2),rest=bottom(S)+gap;
    if(t<.12){const u=t/.12;s.pos.set(lerp(-9,-2.8,u),lerp(2.7,1.7,u),.1);s.rz=.35*Math.sin(u*6);s.rx=.2*Math.cos(u*4)}
    else{let u=1-(1-seg(t,.12,.28))**2;u=c01(u+.045*Math.sin(u*18.85)*(1-u));s.pos.set(lerp(-2.8,0,u),lerp(1.7,rest,ease(seg(t,.12,.22))),lerp(.1,0,u));s.rz=u<1?-Math.PI*u:0;s.rx=0}
    s.fil=ease(seg(t,.33,.47))*1.7*(1-.45*u2);s.glow=ease(seg(t,.5,.58))*(1-ease(seg(t,.72,.86)));s.pale=ease(seg(t,.74,.9));s.open=ease(seg(t,.3,.46))*.4;s.now=NOW;s.flat=u2;s.bandC=u1;s.bandO=1-u2;s.central=ease(seg(t,.5,.58));s.rel=ease(seg(t,.58,.7));s.act=dis==='gt'?0:ease(seg(t,.6,.74));return s}
  const F2=new V3(1.25,0,.55),F3=new V3(-1.35,0,-.6),F4=new V3(.75,1.05,-.75),F5=new V3(-.55,1.15,.6);
  const PT0={2:.7,3:.79,4:.85,5:.9},PT1={2:.84,3:.92,4:.96,5:.995},PF={2:F2,3:F3,4:F4,5:F5};
  function pN(t,which){const s={pos:new V3(),S:DISC,noGP:false,noItg:dis==='gt',noDense:dis==='spd',noAlpha:dis==='gps',grey:dis==='gps',vis:false};
    if(dis==='bss'||dis==='vwd')return s;
    if(which>3&&dis!=='normal'&&dis!=='gps')return s;
    const t0=PT0[which],t1=PT1[which],F=PF[which];if(t<t0)return s;s.vis=true;
    const a=ease(seg(t,t0+.03,t1));s.S=mixS(DISC,SPH,a);s.fil=a*1.5;s.pale=a;s.glow=a*(1-a)*1.2;s.now=NOW;s.act=dis==='gt'?0:a;s.bandC=a;s.bandO=1;s.rel=dis==='spd'?0:a*.6;s.central=a;
    const top=bottom(SPREAD)+.07+SPREAD.ys+SPREAD.egg,fy=top+.3+s.S.ys*(1-s.S.flat*.85);
    const u=1-(1-seg(t,t0,t1))**2;s.pos.set(lerp(-9,F.x,u),lerp(3.6+F.y,fy+F.y,u),lerp(F.z+.8,F.z,u));s.rz=(1-u)*1.5;
    const away=dis==='gt'||(dis==='spd'&&which===3);
    if(away){const v=ease(seg(t,t1-.02,1));s.pos.x+=v*9;s.pos.y+=v*2.2;s.rz-=v*4;s.act=0}
    return s}
  function bridges(L,A,Bp,u){const dir=tmpC.subVectors(Bp.g.position,A.g.position).normalize();
    L.forEach((b,i)=>{const v=c01(u*L.length-i*.6);b.o.visible=v>0;if(!v)return;
      const da=tmp.copy(dir).add(b.off).normalize();A.g.worldToLocal(da.add(A.g.position));da.normalize();const pa=A.world(da,new V3());
      const db=tmpB.copy(dir).negate().add(b.off2).normalize();Bp.g.worldToLocal(db.add(Bp.g.position));db.normalize();const pb=Bp.world(db,new V3());
      const end=new V3().lerpVectors(pa,pb,ease(v));stretch(b.rod,pa,end);b.a.position.copy(pa);b.b.position.copy(end);b.m.position.lerpVectors(pa,end,.5);b.b.visible=v>.95})}
  const curve=new T.QuadraticBezierCurve3(new V3(),new V3(),new V3());
  function vwf(t){const n=dis==='vwd'?2:AN.length,len=dis==='vwd'?.45:1,un=ease(seg(t,.03,.15)),bind=(dis==='bss'||dis==='vwd')?0:ease(seg(t,.17,.27));
    let k=0;for(let c=0;c<AN.length;c++){const A=AN[c];for(let i=0;i<NB;i++,k++){if(c>=n||(dis==='vwd'&&i>=6)){dum.position.set(0,-50,0);dum.scale.setScalar(0);dum.updateMatrix();beads.setMatrixAt(k,dum.matrix);continue}
      const s=i/(NB-1),f=fib(NB,i,c);const coil=tmp.set(A.x+f.x*.24,A.y+.2+f.y*.16,A.z+f.z*.24);
      const ex=tmpB.set(A.x+s*2.3*len,A.y+.1+s*(.8+.25*(c%3))*len+.1*Math.sin(s*7+c)+.05*Math.sin(s*31+c),A.z+.18*Math.sin(s*5+c)+.05*Math.cos(s*27+c));
      const p=new V3().lerpVectors(coil,ex,un);
      const bi=bindGP.indexOf(c);
      if(bi>=0&&bind>0&&P1.g.visible){const tip=P1.head(P1.gp[bindGP[bi]],new V3());curve.v0.copy(A);curve.v1.set((A.x+tip.x)/2-.35,Math.max(A.y,tip.y)+.15,(A.z+tip.z)/2);curve.v2.copy(tip);p.lerp(curve.getPoint(s),bind)}
      dum.position.copy(p);dum.scale.setScalar(1);dum.updateMatrix();beads.setMatrixAt(k,dum.matrix)}}beads.instanceMatrix.needsUpdate=true}
  function particles(t){const pa=pg.attributes.position;const show=dis!=='bss'&&dis!=='vwd';
    for(let i=0;i<NP;i++){const D=PD[i],tau=(t-.585-D.dl)/.13;let ok=show&&tau>0&&tau<1&&!(D.dense&&dis==='spd')&&!(!D.dense&&dis==='gps');
      if(ok){const gm=P1.gran[D.g];P1.g.localToWorld(tmp.copy(gm.userData.p).multiplyScalar(.25).setY(P1.S.egg*.45+.1));pa.setXYZ(i,tmp.x+D.d.x*D.sp*tau+tau*1.4,tmp.y+D.d.y*D.sp*tau,tmp.z+D.d.z*D.sp*tau)}
      else pa.setXYZ(i,0,-60,0)}pa.needsUpdate=true}
  // ---- UI ----
  api.ctrl.innerHTML='<div class="l3-row"><button class="l3-play" type="button">▶ Play</button><button class="l3-replay" type="button" title="Start again from the beginning, with the voice">↺ Replay</button><input type="range" min="0" max="1000" value="0" aria-label="Timeline"><span class="l3-pct">0%</span></div>'+
    '<div class="l3-chips" data-k="stage" role="group" aria-label="Stage">'+STAGES.map((s,i)=>'<button type="button" data-i="'+i+'"><b>'+(i+1)+'</b> '+s[0]+'</button>').join('')+'</div>'+
    '<div class="l3-chips l3-dis" data-k="dis" role="group" aria-label="Compare with a disorder"><span>Compare:</span>'+Object.keys(DIS).map(k=>'<button type="button" data-d="'+k+'" aria-pressed="'+(k==='normal')+'">'+DIS[k].name+'</button>').join('')+'</div>';
  const playB=api.ctrl.querySelector('.l3-play'),rg=api.ctrl.querySelector('input'),pct=api.ctrl.querySelector('.l3-pct'),stB=[...api.ctrl.querySelectorAll('[data-k="stage"] button')];
  const setPlay=on=>{const ch=playing!==on;playing=on;playB.textContent=on?'❚❚ Pause':'▶ Play';if(ch&&api.onPlay)api.onPlay(on)};
  playB.onclick=()=>{if(playing){setPlay(false);return}if(t>=.999)t=0;playTo=1;setPlay(true)};
  rg.oninput=()=>{t=rg.value/1000;setPlay(false)};
  stB.forEach(b=>b.onclick=()=>{const s=STAGES[+b.dataset.i];t=s[1];playTo=s[2];setPlay(true)});
  api.ctrl.querySelector('[data-k="dis"]').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;dis=b.dataset.d;
    api.ctrl.querySelectorAll('[data-d]').forEach(x=>x.setAttribute('aria-pressed',x===b));
    if(dis!=='normal')api.showInfo(DIS[dis].name==='Glanzmann'?'Glanzmann thrombasthenia':DIS[dis].name==='Storage pool (δ)'?'δ-storage pool disease':DIS[dis].name+(dis==='bss'||dis==='gps'?' syndrome':''),'<p>'+DIS[dis].lab+'</p>','Disorder');else api.info.hidden=true;
    api.orbit.reset();api.stage.querySelectorAll('.l3-lb.on').forEach(x=>x.classList.remove('on'));t=0;playTo=1;setPlay(true)});
  let lastStage=-1,lastDis='';
  api.story={get mode(){return dis},get playing(){return playing},stage:()=>Math.max(0,lastStage),restart:()=>{const i=Math.max(0,lastStage);t=STAGES[i][1];playTo=1;lastStage=-1;setPlay(true)}};
  api.ctrl.querySelector('.l3-replay').onclick=()=>{t=0;playTo=1;lastStage=-1;if(playing&&api.onPlay)api.onPlay(true);setPlay(true)};
  function caption(){let i=STAGES.findIndex(s=>t<s[2]);if(i<0)i=4;if(i===lastStage&&dis===lastDis)return;lastStage=i;lastDis=dis;
    api.cap.innerHTML='<b>'+(i+1)+' · '+STAGES[i][0]+'.</b> '+CAP[dis][i];stB.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))}
  // ---- labels ----
  const lv=(a,b)=>t>=a&&t<=b;
  const pick=(L,d)=>{const v=new V3(...d).normalize();let bi=0,bd=-2;L.forEach((q,i)=>{const x=q.userData.d.dot(v);if(x>bd){bd=x;bi=i}});return L[bi]};
  const gpL=pick(P1.gp,[.4,-.1,.9]),itL=pick(P1.itg,[.5,.45,.75]);
  api.labels=[
    {title:'Endothelium',r:7,pos:()=>lv(0,.35)?new V3(-5.2,.3,2.2):null,text:'Intact endothelial cells keep blood fluid: they release prostacyclin (PGI<sub>2</sub>) and nitric oxide, and carry thrombomodulin and heparan sulfate. Platelets do not stick to healthy endothelium.'},
    {title:'Exposed collagen',r:6,pos:()=>lv(0,1)?new V3(2.2,-.05,-1.5):null,text:'Injury strips the endothelium and exposes subendothelial collagen. Platelets bind it directly through GPVI (which triggers activation) and integrin α2β1, and indirectly through vWF.'},
    {title:'von Willebrand factor',pos:()=>{if(!lv(.02,.6))return null;const c=4;const k=c*NB+NB-1;if(dis==='vwd')return null;beads.getMatrixAt(k,dum.matrix);return new V3().setFromMatrixPosition(dum.matrix)},text:'Very large multimers made by endothelial cells and megakaryocytes. Under high shear, collagen-bound vWF uncoils and its A1 domain grabs GPIb. Low or abnormal vWF causes von Willebrand disease.'},
    {title:'GP Ib-IX-V',r:4.5,pos:()=>P1.g.visible&&!P1.gp[0].visible?null:(lv(.08,.6)&&P1.g.visible?P1.head(gpL,new V3()):null),text:'The vWF receptor. Its fast on-and-off binding lets the platelet tether and roll under high shear, then stop. Missing in Bernard–Soulier syndrome (giant platelets, low count). Target of ristocetin-induced binding in the lab.'},
    {title:'Microtubule band',r:4.5,pos:()=>lv(0,.44)&&P1.g.visible&&P1.band.visible?P1.g.localToWorld(new V3(-P1.band.scale.x,P1.band.position.y,0)):null,text:'A coil of microtubules under the membrane keeps the resting platelet discoid. On activation it contracts, the cell rounds up and the granules are pushed to the centre.'},
    {title:'α granules',r:4.5,pos:()=>{const g=P1.gran[2];return lv(0,.6)&&P1.g.visible&&g.visible?g.getWorldPosition(new V3()):null},text:'The commonest granules (50–80 per platelet). They hold fibrinogen, vWF, factor V, PF4, PDGF, thrombospondin and P-selectin. Missing in grey platelet syndrome.'},
    {title:'Dense granules',r:4.5,pos:()=>{const g=P1.gran[35];return lv(0,.6)&&P1.g.visible&&g.visible?g.getWorldPosition(new V3()):null},text:'Few (3–8 per platelet) and electron-dense. They hold ADP, ATP, serotonin, calcium and polyphosphate. Released ADP recruits more platelets through P2Y<sub>1</sub> and P2Y<sub>12</sub> (the clopidogrel target). Reduced in storage pool disease and Hermansky–Pudlak syndrome.'},
    {title:'Filopodia',r:4.5,pos:()=>{const m=P1.fil[2];return lv(.37,.86)&&m.visible?m.localToWorld(new V3(0,1,0)):null},text:'Spiky projections that appear within seconds of activation, driven by actin polymerisation. They reach out to grip the surface and neighbouring platelets.'},
    {title:'ADP and TXA₂ released',r:6,pos:()=>lv(.6,.74)&&dis!=='bss'&&dis!=='vwd'?P1.g.position.clone().add(new V3(1.4,1.9,0)):null,text:'Released ADP and thromboxane A<sub>2</sub> (made by COX-1, blocked by aspirin) activate passing platelets and pull them into the growing plug.'},
    {title:'αIIbβ3 (GPIIb/IIIa)',r:4.5,pos:()=>lv(.6,1)&&P1.g.visible&&dis!=='gt'?P1.head(itL,new V3()):null,text:'The most plentiful platelet receptor (about 80,000 copies). Inside-out signalling switches it from bent and low-affinity to extended and high-affinity, so it binds fibrinogen and vWF. Missing in Glanzmann thrombasthenia; blocked by abciximab, eptifibatide and tirofiban.'},
    {title:'Fibrinogen bridge',r:4,pos:()=>{const b=B12[0];return lv(.84,1)&&b.o.visible?b.m.getWorldPosition(new V3()):null},text:'Fibrinogen is dimeric, so one molecule can link αIIbβ3 on two neighbouring platelets. These bridges build the primary plug, which thrombin and fibrin later stabilise.'},
    {title:'Fibrin',r:5,pos:()=>{const m=FIB[3];return m.visible&&lv(.93,1)?m.localToWorld(m.geometry.parameters.path.getPoint(.4)):null},text:'Thrombin generated on the activated platelet surface cleaves fibrinogen into fibrin. Fibrin strands, cross-linked by factor XIIIa, weave through the platelet plug and turn it into a stable clot.'},
    {title:'Red cell',r:9,pos:()=>{let best=null,bd=1e9;for(const b of RB){const p=b.m.position;const d=Math.abs(p.x-3)+Math.abs(p.y-4)*2+Math.abs(p.z+2);if(d<bd&&Math.abs(p.x)<6){bd=d;best=p}}return best?best.clone():null},text:'Red cells travel in the centre of the stream and push platelets towards the wall (margination), which helps platelets reach an injury. A higher haematocrit improves primary haemostasis.'}];
  api.labels.forEach(L=>L.kicker='Structure');
  // cinematic camera: one view per beat of the story
  const v3=(x,y,z)=>new V3(x,y,z);
  const VIEWS=[[0,{tx:v3(-1.2,1.5,0),r:12.5,ph:1.1,th:.8}],[.04,{tx:v3(.2,.15,.1),r:6.6,ph:.98,th:.45}],[.13,{tx:v3(-.9,1.0,0),r:6.4,ph:1.22,th:.3}],[.22,{tx:v3(0,.6,0),r:5.2,ph:1.25,th:.55}],
    [.3,{tx:v3(0,.95,0),r:5.4,ph:1.12,th:.85}],[.5,{tx:v3(.3,1.1,0),r:6.6,ph:1.05,th:.25}],[.7,{tx:v3(0,1.3,0),r:8.4,ph:1.12,th:.6}],[.86,{tx:v3(0,1.7,0),r:9,ph:1.05,th:.8}],[.95,{tx:v3(0,1.7,0),r:9.8,ph:1.0,th:1.0}]];
  let lastView=-1;
  function camera(){if(dis==='bss'||dis==='vwd'){lastView=-1;return}let si=0;for(let i=0;i<VIEWS.length;i++)if(t>=VIEWS[i][0]-1e-6)si=i;
    if(si!==lastView){if(lastView>=0||si>0)api.orbit.flyTo(VIEWS[si][1],si>lastView&&lastView>=0?2.2:1.2);lastView=si}}
  let first=true;
  return{focus:()=>{const o=api.orbit.st;if(P1.g.visible&&o.tx.distanceTo(P1.g.position)<2.5)return api.cam.position.distanceTo(P1.g.position);return o.r},fx:p=>{p.range=.55;p.bloom=.6},tick(dt,now){
    if(playing){t=holdT(api,t,Math.min(playTo,t+dt/22),STAGES);if(t>=playTo-1e-6)setPlay(false)}
    if(first){first=false;setPlay(true)}
    rg.value=Math.round(t*1000);pct.textContent=Math.round(t*100)+'%';caption();
    P1.update(p1(t));P2.update(pN(t,2));P3.update(pN(t,3));if(P4){P4.update(pN(t,4));P5.update(pN(t,5))}vwf(t);particles(t);camera();
    const okB=dis==='normal'||dis==='gps'||dis==='spd';
    if(okB&&P2.g.visible)bridges(dis==='spd'?B12.slice(0,3):B12,P1,P2,seg(t,.8,.92));B12.forEach((b,i)=>{if(!(okB&&P2.g.visible&&t>=.8)||(dis==='spd'&&i>=3))b.o.visible=false});
    if(okB&&dis!=='spd'&&P3.g.visible)bridges(B13,P1,P3,seg(t,.88,.99));B13.forEach(b=>{if(!(okB&&dis!=='spd'&&P3.g.visible&&t>=.88))b.o.visible=false});
    if(P4){const ok4=(dis==='normal'||dis==='gps');[[B24,P2,P4,.92,.975],[B35,P3,P5,.95,.995],[B45,P4,P5,.965,1]].forEach(([L,A,B,a,b])=>{const on=ok4&&A.g.visible&&B.g.visible&&t>=a;if(on)bridges(L,A,B,seg(t,a,b));else L.forEach(x=>x.o.visible=false)})}
    NOW=now;
    for(let i=0;i<RB.length;i++){const b=RB[i];const x=((b.x+now*b.sp)%44+44)%44-22;b.m.position.set(x,b.y+.25*Math.sin(now*.6+b.ph),b.z);dum.position.copy(b.m.position);dum.rotation.set(.6+now*.35+b.ph,b.ph,.5*Math.sin(now*.4+b.ph));const cd=b.m.position.distanceTo(api.cam.position);dum.scale.setScalar(b.s*c01((cd-5.5)/3));dum.updateMatrix();rbcI.setMatrixAt(i,dum.matrix)}rbcI.instanceMatrix.needsUpdate=true;
    {const a=dg.attributes.position;for(let i=0;i<ND;i++){const d=DD[i];a.setXYZ(i,((d.x+now*d.sp*1.6)%44+44)%44-22,d.y,d.z)}a.needsUpdate=true}
    {const ok=dis==='normal'||dis==='gps'||dis==='spd';for(const m of FIB){const u=ok?ease(seg(t,.88+m.userData.d*.2,1)):0;const n=Math.floor(m.userData.n*u/3)*3;m.geometry.setDrawRange(0,n);m.visible=n>0}}
  }}}

/* ================= RED CELL ================= */
const RR=3.91,C0=.207161,C2=2.002558,C4=-1.122762;
const efH=(rho,rd)=>{const q=Math.min(1,rho),d=Math.min(1,rd===undefined?rho:rd);return .5*RR*Math.sqrt(Math.max(0,1-q*q))*(C0+C2*d*d+C4*d*d*d*d)};
const SPIKE_E=Array.from({length:28},(_,i)=>fib(28,i,.3));
const SPIKE_A=(()=>{const r=rng(31),L=[];for(let i=0;i<8;i++){const d=new V3(r()*2-1,(r()*2-1)*.8,r()*2-1).normalize();L.push([d,.8+r()*1.0,.1+r()*.07])}return L})();
const SHAPES={
  disc:d=>{const rho=Math.hypot(d.x,d.z),s=d.y<0?-1:1;return[RR*d.x,s*efH(rho),RR*d.z]},
  sphero:d=>[2.95*d.x,2.95*d.y,2.95*d.z],
  ellipto:d=>{const[x,y,z]=SHAPES.disc(d);return[x*1.4,y*.95,z*.66]},
  target:d=>{const rho=Math.hypot(d.x,d.z),s=d.y<0?-1:1,R2=4.2;return[R2*d.x,s*(efH(rho)*.72+1.05*Math.exp(-((rho/.3)**2))),R2*d.z]},
  stomato:d=>{const rho=Math.hypot(d.x,d.z),s=d.y<0?-1:1,ph=Math.atan2(d.z,d.x),rd=rho*Math.sqrt(Math.cos(ph)**2*.3+Math.sin(ph)**2*2.4);return[3.7*d.x,s*efH(rho,rd)*.95+1.5*(1-rho*rho)-.75,3.7*d.z]},
  sickle:d=>{const u=d.x,tp=Math.pow(Math.max(1e-4,1-u*u),.32),X=5.3*u,Y=.9*d.y*tp,Z=1.6*d.z*tp,Rb=4.4,a=X/Rb;return[(Rb-Z)*Math.sin(a),Y,Rb-(Rb-Z)*Math.cos(a)-1.6]},
  echino:d=>{let e=0;for(const p of SPIKE_E){const c=d.x*p.x+d.y*p.y+d.z*p.z;e+=Math.exp(-2*(1-c)/.017)}const k=1+.17*e;return[3.25*d.x*k,1.95*d.y*k,3.25*d.z*k]},
  acantho:d=>{let e=0;for(const[p,a,w]of SPIKE_A){const c=d.x*p.x+d.y*p.y+d.z*p.z;e+=a*Math.exp(-2*(1-c)/(w*w))}const k=2.75+e;return[d.x*k,d.y*k*.92,d.z*k]},
  dacro:d=>{const[x,y,z]=SHAPES.disc(d),rho=Math.hypot(d.x,d.z),ph=Math.atan2(d.z,d.x),t=Math.pow(Math.max(0,Math.cos(ph)),8)*rho**3;return[.88*(x+4.6*t)-1,.88*y*(1-.72*t),.88*z*(1-.4*t)]}};
function rbcGeo(W,H,k){const g=new T.SphereGeometry(1,W,H),p=g.attributes.position,d=new V3();for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i);const v=SHAPES[k](d);p.setXYZ(i,v[0],v[1],v[2])}g.computeVertexNormals();fixSeams(g,W,H);return g}
const RBC=[
 ['disc','Discocyte','Normal red cell',"A biconcave disc about 7.8 µm across, 2.5 µm thick at the rim and 1 µm at the centre. The shape gives a large surface for its volume, so the cell can fold through 3 µm slits in the splenic cords. On a film the thin centre shows as central pallor, about one third of the diameter."],
 ['sphero','Spherocyte','Hereditary spherocytosis, warm AIHA, burns, ABO HDN',"Membrane is lost (defects of ankyrin, band 3, spectrin or protein 4.2, or antibody-coated membrane bitten off by macrophages). Surface area falls for the same volume, so the cell becomes a small, dense sphere without central pallor. Rigid spheres are trapped in the spleen. MCHC is high and osmotic fragility is increased."],
 ['ellipto','Elliptocyte','Hereditary elliptocytosis; iron deficiency (pencil cells); myelofibrosis; megaloblastic anaemia',"Horizontal defects of the skeleton (spectrin self-association, protein 4.1) stop the cell from springing back into a disc after it is stretched in the circulation, so it stays oval."],
 ['target','Target cell (codocyte)','Liver disease, thalassaemia, HbC and HbE, after splenectomy, iron deficiency',"There is too much membrane for the cell's volume. The extra membrane bulges in the centre, giving a bull's-eye on the film. These cells resist osmotic lysis."],
 ['stomato','Stomatocyte','Hereditary stomatocytosis, alcohol, liver disease, Rh-null; often an artefact',"A cup-shaped cell. Seen face-on, the curved surface shows as a slit-like or mouth-shaped pallor. Over-hydration of the cell or lipid changes in the inner leaflet bend the membrane inwards."],
 ['sickle','Sickle cell (drepanocyte)','HbSS, HbSC, HbS/β-thalassaemia',"When deoxygenated, HbS polymerises into long rigid fibres that stretch the cell into a crescent. Sickled cells block small vessels (vaso-occlusion) and are destroyed early (haemolysis). Repeated sickling damages the membrane until cells stay sickled."],
 ['echino','Echinocyte (burr cell)','Artefact (slow drying, stored EDTA blood), uraemia, pyruvate kinase deficiency, stored transfused blood',"10 to 30 short, evenly spaced spicules over the whole surface. The outer leaflet expands relative to the inner one. The change is often reversible."],
 ['acantho','Acanthocyte (spur cell)','Severe liver disease (spur cell anaemia), abetalipoproteinaemia, McLeod phenotype, neuroacanthocytosis, after splenectomy',"A dense cell with 2 to 20 irregular spikes of unequal length, often with knobbed tips, and no central pallor. The membrane has abnormal lipids (excess cholesterol or abnormal phospholipids)."],
 ['dacro','Dacrocyte (teardrop cell)','Primary myelofibrosis and marrow infiltration (leucoerythroblastic film), thalassaemia, megaloblastic anaemia',"A cell with a single tail, deformed as it squeezes out of a fibrotic marrow or through the spleen. Many teardrops with nucleated red cells and immature granulocytes point to a marrow problem."]];
function buildRBC(api){
  const{scene,ren,orbit}=api;ren.setClearColor(0x140709);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xfff0f0,0x2a0a14,.9));
  const bgG=new T.Group();scene.add(bgG);{const n=api.low?26:44,inst=new T.InstancedMesh(rbcGeo(36,24,'disc'),new T.MeshPhysicalMaterial({color:0x9c0f19,roughness:.4,sheen:.8,sheenColor:new T.Color(0xff6a6a),clearcoat:.3}),n),d=new T.Object3D(),r=rng(41);
    for(let i=0;i<n;i++){const v=new V3(r()*2-1,r()*2-1,r()*2-1).normalize().multiplyScalar(30+r()*20);d.position.copy(v);d.rotation.set(r()*6,r()*6,r()*6);d.scale.setScalar(.85+r()*.3);d.updateMatrix();inst.setMatrixAt(i,d.matrix)}bgG.add(inst);
    const ND=400,g=new T.BufferGeometry(),a=new Float32Array(ND*3);for(let i=0;i<ND;i++){const v=new V3(r()*2-1,r()*2-1,r()*2-1).multiplyScalar(26);v.setLength(14+v.length());a.set([v.x,v.y,v.z],i*3)}g.setAttribute('position',new T.BufferAttribute(a,3));
    bgG.add(new T.Points(g,new T.PointsMaterial({size:.12,map:dot(),color:0xffd0c0,transparent:true,opacity:.5,depthWrite:false})))}
  const key=new T.DirectionalLight(0xffffff,2.8);key.position.set(4,7,6);scene.add(key);
  const rim=new T.DirectionalLight(0x9ab8ff,1.8);rim.position.set(-5,2,-7);scene.add(rim);
  const fill=new T.DirectionalLight(0xffc8c8,.8);fill.position.set(0,-6,3);scene.add(fill);
  const W=144,H=112,geo=new T.SphereGeometry(1,W,H),pos=geo.attributes.position,N=pos.count;
  const dirs=new Float32Array(pos.array),cache={};
  const shapeArr=k=>{if(cache[k])return cache[k];const a=new Float32Array(N*3),d=new V3();for(let i=0;i<N;i++){d.set(dirs[i*3],dirs[i*3+1],dirs[i*3+2]);const v=SHAPES[k](d);a[i*3]=v[0];a[i*3+1]=v[1];a[i*3+2]=v[2]}return cache[k]=a};
  const clip=new T.Plane(new V3(0,0,-1),0);
  const mat=new T.MeshPhysicalMaterial({color:0xb8131e,roughness:.36,clearcoat:.45,clearcoatRoughness:.3,sheen:1,sheenRoughness:.45,sheenColor:new T.Color(0xff8080),emissive:0x2a0204,envMapIntensity:1.1,side:T.DoubleSide});
  const mesh=new T.Mesh(geo,mat);scene.add(mesh);
  const capM=new T.MeshStandardMaterial({color:0x7d0d18,roughness:.7,side:T.DoubleSide,emissive:0x1a0004}),cap=new T.Mesh(new T.BufferGeometry(),capM);cap.visible=false;scene.add(cap);
  const capEdge=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffd0d0}));capEdge.visible=false;scene.add(capEdge);
  const ghost=new T.Mesh(rbcGeo(72,48,'disc'),new T.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.09,depthWrite:false}));ghost.visible=false;scene.add(ghost);
  let cur='disc',from=shapeArr('disc'),to=from,u=1,cut=false;
  pos.array.set(from);pos.needsUpdate=true;geo.computeVertexNormals();fixSeams(geo,W,H);
  function buildCap(){const row=W+1,a=pos.array,P=[];for(let iy=0;iy<=H;iy++){const k=(iy*row)*3;P.push(new T.Vector2(a[k],a[k+1]))}for(let iy=H;iy>=0;iy--){const k=(iy*row+W/2)*3;P.push(new T.Vector2(a[k],a[k+1]))}
    cap.geometry.dispose();cap.geometry=new T.ShapeGeometry(new T.Shape(P),1);cap.position.z=.001;
    capEdge.geometry.dispose();capEdge.geometry=new T.BufferGeometry().setFromPoints(P.map(p=>new V3(p.x,p.y,.01)))}
  function setCut(on){cut=on&&cur!=='sickle';mat.clippingPlanes=cut?[clip]:[];mat.needsUpdate=true;cap.visible=capEdge.visible=cut;if(cut){buildCap();orbit.flyTo({th:0,ph:1.42,r:12})}}
  api.ctrl.innerHTML='<div class="l3-chips" data-k="shape" role="group" aria-label="Red cell shape">'+RBC.map(r=>'<button type="button" data-s="'+r[0]+'" aria-pressed="'+(r[0]==='disc')+'">'+r[1].replace(/ \(.*/,'')+'</button>').join('')+'</div>'+
    '<div class="l3-row l3-opts"><label><input type="checkbox" data-o="cut"> Cut in half</label><label><input type="checkbox" data-o="ghost"> Outline of a normal cell</label><label><input type="checkbox" data-o="spin" checked> Turn slowly</label>'+
    '<span class="l3-views"><button type="button" data-v="top">View as on a film</button><button type="button" data-v="side">Side view</button></span></div>';
  const cutB=api.ctrl.querySelector('[data-o="cut"]');
  function cap1(k){const r=RBC.find(x=>x[0]===k);api.cap.innerHTML='<b>'+r[1]+'.</b> '+r[3]+(k==='stomato'?' The model is shown from below so you can see into the cup.':'')+'<span class="l3-seen"><b>Seen in:</b> '+r[2]+'</span>'+(k==='sickle'?'<span class="l3-seen">The cut view is not available for the curved sickle cell.</span>':'')}
  api.ctrl.querySelector('[data-k="shape"]').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b||b.dataset.s===cur)return;api.ctrl.querySelectorAll('[data-s]').forEach(x=>x.setAttribute('aria-pressed',x===b));
    from=new Float32Array(pos.array);cur=b.dataset.s;to=shapeArr(cur);u=0;if(cur==='stomato'&&!cut)orbit.flyTo({tx:new V3(),ph:2.25,r:12.5});else if(orbit.st.ph>1.6&&!cut)orbit.flyTo({tx:new V3(),ph:1.08});cap1(cur);cutB.disabled=cur==='sickle';if(cur==='sickle'&&cut){cutB.checked=false;setCut(false)}});
  api.ctrl.querySelector('.l3-opts').addEventListener('change',e=>{const o=e.target.dataset.o;if(o==='cut')setCut(e.target.checked);else if(o==='ghost')ghost.visible=e.target.checked;else if(o==='spin')orbit.auto=e.target.checked});
  api.ctrl.querySelector('.l3-views').addEventListener('click',e=>{const v=e.target.dataset.v;if(v==='top')orbit.flyTo({tx:new V3(),ph:.02,r:13});if(v==='side')orbit.flyTo({tx:new V3(),ph:1.5,r:13})});
  api.story={mode:'shapes',stage:()=>Math.max(0,RBC.findIndex(r=>r[0]===cur)),restart:()=>cap1(cur)};
  cap1('disc');
  return{focus:()=>orbit.st.r,fx:p=>{p.range=1.6;p.bloom=.3},tick(dt,now){bgG.rotation.y=now*.02;bgG.rotation.x=Math.sin(now*.05)*.1;if(u<1){u=Math.min(1,u+dt/.9);const e=ease(u),a=pos.array;for(let i=0;i<a.length;i++)a[i]=from[i]+(to[i]-from[i])*e;pos.needsUpdate=true;geo.computeVertexNormals();fixSeams(geo,W,H);geo.computeBoundingSphere();if(cut)buildCap()}}}}

/* ---------------- shared timeline UI for story scenes ---------------- */
function storyUI(api,o){
  const st={t:0,playing:false,playTo:1,mode:Object.keys(o.modes)[0]};const K=Object.keys(o.modes);api.story=st;
  api.ctrl.innerHTML='<div class="l3-row"><button class="l3-play" type="button">▶ Play</button><button class="l3-replay" type="button" title="Start again from the beginning, with the voice">↺ Replay</button><input type="range" min="0" max="1000" value="0" aria-label="Timeline"><span class="l3-pct">0%</span></div>'+
    '<div class="l3-chips" data-k="stage" role="group" aria-label="Stage">'+o.stages.map((s,i)=>'<button type="button" data-i="'+i+'"><b>'+(i+1)+'</b> '+s[0]+'</button>').join('')+'</div>'+
    (K.length>1?'<div class="l3-chips l3-dis" data-k="dis" role="group" aria-label="'+(o.modeLabel||'Compare')+'"><span>'+(o.modeLabel||'Compare')+':</span>'+K.map(k=>'<button type="button" data-d="'+k+'" aria-pressed="'+(k===st.mode)+'">'+o.modes[k].name+'</button>').join('')+'</div>':'');
  const playB=api.ctrl.querySelector('.l3-play'),rg=api.ctrl.querySelector('input'),pct=api.ctrl.querySelector('.l3-pct'),stB=[...api.ctrl.querySelectorAll('[data-k="stage"] button')];
  const setPlay=on=>{const ch=st.playing!==on;st.playing=on;playB.textContent=on?'❚❚ Pause':'▶ Play';if(ch&&api.onPlay)api.onPlay(on)};
  playB.onclick=()=>{if(st.playing){setPlay(false);return}if(st.t>=.999)st.t=0;st.playTo=1;setPlay(true)};
  rg.oninput=()=>{st.t=rg.value/1000;setPlay(false)};
  stB.forEach(b=>b.onclick=()=>{const s=o.stages[+b.dataset.i];st.t=s[1];st.playTo=s[2];setPlay(true)});
  const dz=api.ctrl.querySelector('[data-k="dis"]');
  if(dz)dz.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;st.mode=b.dataset.d;dz.querySelectorAll('[data-d]').forEach(x=>x.setAttribute('aria-pressed',x===b));
    const m=o.modes[st.mode];if(m.info)api.showInfo(m.title||m.name,'<p>'+m.info+'</p>',o.modeKicker||'Disorder');else api.info.hidden=true;
    api.orbit.reset();api.stage.querySelectorAll('.l3-lb.on').forEach(x=>x.classList.remove('on'));st.t=0;st.playTo=1;setPlay(true);if(o.onMode)o.onMode(st.mode)});
  let ls=-1,lm='';
  st.update=dt=>{if(st.playing){st.t=holdT(api,st.t,Math.min(st.playTo,st.t+dt/o.dur),o.stages);if(st.t>=st.playTo-1e-6)setPlay(false)}
    rg.value=Math.round(st.t*1000);pct.textContent=Math.round(st.t*100)+'%';
    let i=o.stages.findIndex(s=>st.t<s[2]);if(i<0)i=o.stages.length-1;
    if(i!==ls||st.mode!==lm){ls=i;lm=st.mode;const caps=o.modes[st.mode].caps||o.modes[K[0]].caps;api.cap.innerHTML='<b>'+(i+1)+' · '+o.stages[i][0]+'.</b> '+caps[Math.min(i,caps.length-1)];stB.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))}};
  st.stage=()=>ls;
  st.restart=()=>{const i=Math.max(0,ls),s=o.stages[i];st.t=s[1];st.playTo=1;ls=-1;setPlay(true)};
  api.ctrl.querySelector('.l3-replay').onclick=()=>{st.t=0;st.playTo=1;ls=-1;if(st.playing&&api.onPlay)api.onPlay(true);setPlay(true)};
  setTimeout(()=>setPlay(true),300);
  return st}

/* ================= RED CELL MEMBRANE ================= */
function helixCurve(a,b,ph,turns,rad,droop){const d=new V3().subVectors(b,a),L=d.length();d.normalize();const n1=new V3(0,1,0),n2=new V3().crossVectors(d,n1).normalize();n1.crossVectors(n2,d).normalize();
  const pts=[];const N=Math.max(12,Math.round(L*10));for(let i=0;i<=N;i++){const u=i/N,an=u*turns*Math.PI*2+ph;const p=new V3().lerpVectors(a,b,u);p.y-=droop*Math.sin(Math.PI*u);p.addScaledVector(n1,Math.cos(an)*rad).addScaledVector(n2,Math.sin(an)*rad);pts.push(p)}return new T.CatmullRomCurve3(pts)}
function helixBundle(n,h,R,seed){const r=rng(seed),gs=[];for(let k=0;k<n;k++){const a=k/n*6.283+r()*.3,cx=Math.cos(a)*R,cz=Math.sin(a)*R,pts=[];for(let i=0;i<=40;i++){const u=i/40,an=u*h*9+k;pts.push(new V3(cx+Math.cos(an)*.06,u*h,cz+Math.sin(an)*.06))}
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),80,.04,6);g.userData.col=[.25,.62,.47];gs.push(g)}return mergeGeos(gs)}
function buildMembrane(api){
  const{scene,ren}=api;const BG=0x1a2230;ren.setClearColor(BG);scene.fog=new T.Fog(BG,12,30);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xe8f0ff,0x302020,.6));const k1=new T.DirectionalLight(0xffffff,2.2);k1.position.set(5,-8,6);scene.add(k1);const k2=new T.DirectionalLight(0xa8c4ff,1.4);k2.position.set(-6,8,-4);scene.add(k2);
  const R=rng(31),dum=new T.Object3D(),root=new T.Group();scene.add(root);
  const X0=-7,X1=7.6,Z0=-4.3,Z1=4.3,SP=.3,TOP=.95,BOT=.05;
  // lattice of junctional complexes
  const NODES=[],EDGES=[];const NR=4,NC=6,dx=2.4,dzz=2.08,x0=-6,z0=-3.12,YS=-1.15;
  for(let r=0;r<NR;r++)for(let c=0;c<NC;c++)NODES.push(new V3(x0+c*dx+(r%2)*dx/2,YS+(R()-.5)*.12,z0+r*dzz));
  const id=(r,c)=>r>=0&&r<NR&&c>=0&&c<NC?r*NC+c:-1;
  for(let r=0;r<NR;r++)for(let c=0;c<NC;c++){const a=id(r,c);const nb=[id(r,c+1)].concat(r%2===0?[id(r+1,c-1),id(r+1,c)]:[id(r+1,c),id(r+1,c+1)]);nb.forEach(b=>{if(b>=0)EDGES.push([a,b])})}
  // proteins anchored on some edges (ankyrin–band 3)
  const ANK=EDGES.map((e,i)=>i).filter(i=>i%2===0);const HSdef=new Set(ANK.filter((_,k)=>k%3===1));const HEbrk=new Set(EDGES.map((e,i)=>i).filter(i=>i%3===0));
  // spectrin strands, as half-edges anchored at their node so they can retract
  const mA=new T.MeshStandardMaterial({color:0xd8493f,roughness:.45,emissive:0x2a0604}),mB=new T.MeshStandardMaterial({color:0x4f78d8,roughness:.45,emissive:0x060f2a});
  const skel=new T.Group();root.add(skel);const HALF=[];const RING=[];
  const ringG=new T.TorusGeometry(.09,.025,8,20),ringM=new T.MeshStandardMaterial({color:0xfff1c4,emissive:0x2a2008,roughness:.4});
  EDGES.forEach(([a,b],ei)=>{const A=NODES[a],B=NODES[b],M=new V3().lerpVectors(A,B,.5);M.y-=.32;
    for(const [P,Q,sgn] of [[A,M,0],[B,M,1]]){const g=new T.Group();g.position.copy(P);skel.add(g);
      for(const [mat,ph] of [[mA,0],[mB,Math.PI]]){const c=helixCurve(new V3(),new V3().subVectors(Q,P),ph+sgn*1.3,3.2,.075,.12);g.add(new T.Mesh(new T.TubeGeometry(c,70,.042,6),mat))}
      HALF.push({g,ei,P,Q})}
    const ring=new T.Mesh(ringG,ringM);ring.position.copy(M);ring.lookAt(B.x,M.y,B.z);skel.add(ring);RING.push(ring)});
  // junctional complexes: actin protofilament (gold beads), protein 4.1 (orange), adducin (cap)
  const nb=NODES.length*14,act=new T.InstancedMesh(new T.SphereGeometry(.07,10,8),new T.MeshStandardMaterial({color:0xe7b347,roughness:.35,emissive:0x2a1800}),nb);skel.add(act);
  const p41=new T.InstancedMesh(new T.SphereGeometry(.17,16,12),new T.MeshStandardMaterial({color:0xf08a3c,roughness:.45}),NODES.length);skel.add(p41);
  const add=new T.InstancedMesh(new T.SphereGeometry(.12,14,10),new T.MeshStandardMaterial({color:0x9b6bd6,roughness:.45}),NODES.length);skel.add(add);
  let k=0;NODES.forEach((N,i)=>{const a=R()*Math.PI;for(let j=0;j<14;j++){const u=(j/13-.5)*1.1;dum.position.set(N.x+Math.cos(a)*u+Math.cos(j*2.2)*.05,N.y+Math.sin(j*2.2)*.05,N.z+Math.sin(a)*u);dum.scale.setScalar(1);dum.updateMatrix();act.setMatrixAt(k++,dum.matrix)}
    dum.position.set(N.x+.25,N.y+.22,N.z+.15);dum.scale.set(1.2,.9,1);dum.updateMatrix();p41.setMatrixAt(i,dum.matrix);dum.position.set(N.x+Math.cos(a)*.62,N.y,N.z+Math.sin(a)*.62);dum.scale.setScalar(1);dum.updateMatrix();add.setMatrixAt(i,dum.matrix)});
  // ankyrin + band 3 + protein 4.2 at selected edges
  const ankM=new T.MeshStandardMaterial({color:0x8e5bd0,roughness:.5,emissive:0x12062a}),b3cM=new T.MeshStandardMaterial({color:0x3aa58a,roughness:.45}),p42M=new T.MeshStandardMaterial({color:0xe77fb0,roughness:.5});
  const bundle=helixBundle(8,1.15,.2,5),bundleM=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,emissive:0x05140e});
  const B3=[];ANK.forEach(ei=>{const[a,b]=EDGES[ei];const A=NODES[a],Bn=NODES[b];const p=new V3().lerpVectors(A,Bn,.4);p.y-=.24;
    const g=new T.Group();root.add(g);const ank=new T.Mesh(new T.SphereGeometry(.22,18,14),ankM);ank.scale.set(1.25,.9,1);ank.position.set(p.x,p.y+.22,p.z);
    const cyto=new T.Mesh(new T.SphereGeometry(.24,18,14),b3cM);cyto.position.set(p.x,-.38,p.z);cyto.scale.set(1.3,.85,1);
    const link=new T.Mesh(new T.CylinderGeometry(.05,.05,1,6),ankM);stretch(link,ank.position,cyto.position);
    const tm=new T.Mesh(bundle,bundleM);tm.position.set(p.x,-.12,p.z);const tm2=new T.Mesh(bundle,bundleM);tm2.position.set(p.x+.5,-.12,p.z+.1);
    const c42=new T.Mesh(new T.SphereGeometry(.14,14,10),p42M);c42.position.set(p.x+.35,-.42,p.z-.18);
    g.add(ank,cyto,link,tm,tm2,c42);B3.push({g,ei,p:new V3(p.x+.25,0,p.z),ank,cyto,tm,c42})});
  // glycophorin C (single helix) above each junction, glycan chains on top
  const gpcM=new T.MeshStandardMaterial({color:0x3fb7c9,roughness:.4}),glyM=new T.MeshStandardMaterial({color:0xf1a3c8,roughness:.5,emissive:0x2a0a18});
  const GP=[];NODES.forEach((N,i)=>{if(i%2)return;const g=new T.Group();root.add(g);const h=new T.Mesh(helixBundle(1,1.15,0,i),gpcM);h.position.set(N.x+.3,-.12,N.z+.2);
    const st=new T.Mesh(new T.CylinderGeometry(.035,.035,1,6),gpcM);stretch(st,new V3(N.x+.25,N.y+.3,N.z+.15),new V3(N.x+.3,-.12,N.z+.2));g.add(h,st);
    const gl=new T.InstancedMesh(new T.SphereGeometry(.06,8,6),glyM,18);let q=0;for(let br=0;br<3;br++){let p=new V3(N.x+.3,1.05,N.z+.2);for(let s=0;s<6;s++){p=p.clone().add(new V3((R()-.5)*.18+(br-1)*.06,.13,(R()-.5)*.18));dum.position.copy(p);dum.scale.setScalar(1);dum.updateMatrix();gl.setMatrixAt(q++,dum.matrix)}}g.add(gl);GP.push({g,tip:new V3(N.x+.3,1.75,N.z+.2)})});
  // lipid bilayer: heads (instanced) and tails
  const LIP=[];for(let x=X0;x<=X1;x+=SP)for(let z=Z0;z<=Z1;z+=SP*.88){const jx=x+(Math.round(z/SP)%2)*SP/2;let ok=true;for(const b of B3){if(Math.hypot(jx-b.p.x,z-b.p.z)<.5){ok=false;break}}for(const g of GP){}if(ok)LIP.push([jx,z])}
  const NL=LIP.length,headG=new T.SphereGeometry(.13,12,9),tailG=new T.CylinderGeometry(.035,.035,.38,5);
  const headM=new T.MeshStandardMaterial({color:0xaeb2bd,roughness:.45,envMapIntensity:.6}),tailM=new T.MeshStandardMaterial({color:0x6d7079,roughness:.6});
  const hO=new T.InstancedMesh(headG,headM,NL),hI=new T.InstancedMesh(headG,headM,NL),tO=new T.InstancedMesh(tailG,tailM,NL*2),tI=new T.InstancedMesh(tailG,tailM,NL*2);root.add(hO,hI,tO,tI);
  // HS microvesicles
  const VES=[...HSdef].slice(0,3).map((ei,i)=>{const b=B3.find(x=>x.ei===ei);const g=new T.Group();root.add(g);const n1=220,n2=140;const o=new T.InstancedMesh(headG,headM,n1+n2);let q=0;
    for(let j=0;j<n1;j++){const d=fib(n1,j,0).multiplyScalar(.95);dum.position.copy(d);dum.scale.setScalar(1);dum.updateMatrix();o.setMatrixAt(q++,dum.matrix)}for(let j=0;j<n2;j++){const d=fib(n2,j,1).multiplyScalar(.58);dum.position.copy(d);dum.updateMatrix();o.setMatrixAt(q++,dum.matrix)}
    const core=new T.Mesh(new T.SphereGeometry(.8,24,16),tailM);g.add(o,core);g.visible=false;return{g,x:b.p.x,z:b.p.z,t0:.3+i*.12}});
  let sx=1,mode='normal';const hole=[0,0,0];
  function layout(t){const pos=new V3();let qi=0;
    for(let i=0;i<NL;i++){const[x0,z0]=LIP[i];let x=x0*sx,z=z0/Math.sqrt(sx);let hide=false;
      if(mode==='hs')for(let v=0;v<VES.length;v++){const V=VES[v];if(hole[v]>0&&Math.hypot(x0-V.x,z0-V.z)<hole[v])hide=true}
      const s=hide?0:1;dum.rotation.set(0,0,0);
      dum.position.set(x,TOP,z);dum.scale.setScalar(s);dum.updateMatrix();hO.setMatrixAt(i,dum.matrix);
      dum.position.set(x,BOT,z);dum.updateMatrix();hI.setMatrixAt(i,dum.matrix);
      for(const o of[-.05,.05]){dum.position.set(x+o,TOP-.24,z);dum.updateMatrix();tO.setMatrixAt(qi,dum.matrix);dum.position.set(x+o,BOT+.24,z);dum.updateMatrix();tI.setMatrixAt(qi,dum.matrix);qi++}}
    for(const m of[hO,hI,tO,tI])m.instanceMatrix.needsUpdate=true}
  // modes
  const MODES={normal:{name:'Normal',caps:[
      'The membrane is a lipid bilayer tied to a protein skeleton underneath. Spectrin tetramers (α red, β blue) form a hexagonal net between junctional complexes of short actin, protein 4.1 and adducin.',
      'Vertical links hold the bilayer onto the net: band 3 binds ankyrin, which binds β-spectrin (with protein 4.2), and glycophorin C binds protein 4.1. Horizontal links hold the net together: spectrin dimers meet head to head at the self-association site, and spectrin binds actin with protein 4.1.',
      'Under shear in the circulation the spectrin coils unfold and the net stretches.',
      'Released, the net springs back, so a 7.8 µm cell can fold through 3 µm splenic slits and recover its biconcave shape.']},
    hs:{name:'Hereditary spherocytosis',title:'Hereditary spherocytosis: vertical defect',info:'Defects of ankyrin (commonest), band 3, β- or α-spectrin, or protein 4.2. Usually autosomal dominant. Film: spherocytes; raised MCHC; EMA binding reduced; osmotic fragility increased (worse after 24 h incubation); DAT negative. Splenectomy corrects the anaemia but not the shape.',caps:[
      'Hereditary spherocytosis is a vertical defect: ankyrin, band 3, spectrin or protein 4.2 is reduced, so patches of bilayer are not tied to the skeleton.',
      'Where the vertical links are missing, the bilayer is free to bulge away from the net.',
      'The loose lipid buds off as microvesicles. Each vesicle carries membrane but almost no volume.',
      'The cell loses surface area for the same volume and rounds up into a spherocyte. Less deformable, it is trapped and removed in the spleen.']},
    he:{name:'Hereditary elliptocytosis',title:'Hereditary elliptocytosis: horizontal defect',info:'Defects of α-spectrin (commonest), β-spectrin or protein 4.1 weaken spectrin self-association or spectrin–actin junctions. Usually autosomal dominant and mild. Film: elliptocytes (more than 25%). Homozygous or compound forms cause hereditary pyropoikilocytosis with fragments and microspherocytes.',caps:[
      'Hereditary elliptocytosis is a horizontal defect: mutant α-spectrin, β-spectrin or protein 4.1 weakens the joints of the net, mostly where dimers meet to form tetramers.',
      'The bilayer is still well anchored, so little membrane is lost.',
      'Under shear, weak tetramers come apart into dimers at the self-association sites.',
      'The broken net cannot spring back, so the cell stays elongated: an elliptocyte. When many joints fail (pyropoikilocytosis), cells fragment.']}};
  const UI=storyUI(api,{dur:16,stages:[['The membrane',0,.18],['Links',.18,.36],['Stress',.36,.62],['Outcome',.62,1]],modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m;if(m==='hs')api.orbit.flyTo({tx:new V3(0,.8,0),r:11,ph:1.05,th:.5})}});
  // labels
  const vis=(a,b)=>UI.t>=a&&UI.t<=b;
  api.labels=[
    {title:'Lipid bilayer',r:7,pos:()=>new V3(-2.2*sx,TOP+.05,Z1/Math.sqrt(sx)),text:'Two leaflets of phospholipid and cholesterol. The outer leaflet is rich in phosphatidylcholine; the inner one holds phosphatidylserine, kept inside by flippase.'},
    {title:'Band 3',r:5,pos:()=>{const b=B3[2];return b.g.visible?new V3(b.p.x*sx-.25,1.1,b.p.z/Math.sqrt(sx)):null},text:'The anion exchanger (chloride for bicarbonate) and the main anchor of the bilayer: its cytoplasmic domain binds ankyrin and protein 4.2. About 25% of HS cases. Southeast Asian ovalocytosis is a band 3 deletion.'},
    {title:'Ankyrin',r:5,pos:()=>{const b=B3[0];return b.ank.visible?b.ank.getWorldPosition(new V3()):null},text:'The bridge between band 3 and β-spectrin. Ankyrin defects are the commonest cause of hereditary spherocytosis (about 50%).'},
    {title:'Protein 4.2',r:5,pos:()=>{const b=B3[4];return b.c42.visible?b.c42.getWorldPosition(new V3()):null},text:'Stabilises the band 3–ankyrin link. Its deficiency causes a recessive form of HS, common in Japan.'},
    {title:'Spectrin tetramer',r:5,pos:()=>{const h=HALF[6];return h.g.getWorldPosition(new V3()).add(new V3(.3,-.1,0))},text:'α- and β-spectrin twist into a dimer; two dimers join head to head into a tetramer, the long elastic strut of the net. α-spectrin mutations are the commonest cause of HE.'},
    {title:'Self-association site',r:4.5,pos:()=>{const r=RING[[...HEbrk][1]];return r.visible&&r.scale.x>.5?r.getWorldPosition(new V3()):null},text:'Where two spectrin dimers meet to form a tetramer. Mutations here weaken the net horizontally and cause hereditary elliptocytosis and pyropoikilocytosis.'},
    {title:'Junctional complex',r:5,pos:()=>{const N=NODES[8];return skel.localToWorld(N.clone())},text:'Short actin filaments capped by adducin and tropomodulin, where six spectrin ends meet. Protein 4.1 strengthens spectrin–actin binding and links to glycophorin C. Protein 4.1 deficiency causes HE.'},
    {title:'Glycophorin C',r:5,pos:()=>GP[1].g.visible?new V3(GP[1].tip.x*sx,1.1,GP[1].tip.z/Math.sqrt(sx)):null,text:'A transmembrane glycoprotein that ties the bilayer to protein 4.1 (a second vertical link). Carries the Gerbich blood group antigens.'},
    {title:'Microvesicle',r:6,pos:()=>{const v=VES[0];return v.g.visible&&v.g.position.y>1.6?v.g.position.clone():null},text:'In HS, bilayer that has lost its anchor buds off. The cell loses surface area but keeps its volume, so it becomes spherical.'}];
  api.labels.forEach(L=>L.kicker='Structure');
  const VM=[{tx:new V3(0,-.2,0),r:10.5,ph:1.95,th:.45},{tx:new V3(-1,-.9,0),r:8,ph:2.25,th:.6},{tx:new V3(0,0,0),r:12.5,ph:1.5,th:.3},{tx:new V3(0,.5,0),r:11,ph:1.15,th:.45}];let lastM=-1;api.views=VM;
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=.5;p.bloom=.15},tick(dt,now){UI.update(dt);const t=UI.t;{const si=UI.stage();if(si!==lastM){lastM=si;if(UI.playing)api.orbit.flyTo(VM[si],1.6)}}
    // stretch profile
    const up=ease(seg(t,.38,.56)),down=ease(seg(t,.66,.86));const peak=1.5,rest=mode==='he'?1.32:1;sx=1+(peak-1)*up-(peak-rest)*down;
    skel.scale.set(sx,1,1/Math.sqrt(sx));
    for(const b of B3){const def=mode==='hs'&&HSdef.has(b.ei);b.ank.visible=b.cyto.visible=b.c42.visible=!def;b.tm.visible=!def;b.g.position.set(b.p.x*(sx-1),0,b.p.z*(1/Math.sqrt(sx)-1))}
    for(const g of GP)g.g.position.set(g.tip.x*(sx-1),0,g.tip.z*(1/Math.sqrt(sx)-1));
    // HE: tetramers break during stretch and retract
    const br=mode==='he'?ease(seg(t,.46,.6)):0;
    for(const h of HALF){const broken=HEbrk.has(h.ei)&&br>0;h.g.scale.setScalar(broken?1-.35*br:1);h.g.rotation.z=broken?(h.Q.x>h.P.x?-1:1)*.25*br:0}
    RING.forEach((r,i)=>{const b=HEbrk.has(i)&&br>0;r.scale.setScalar(b?1-br:1);r.visible=!b||br<.98});
    // HS vesicles
    VES.forEach((V,i)=>{const u=mode==='hs'?seg(t,V.t0,V.t0+.38):0;V.g.visible=u>0;hole[i]=u>0?.95*ease(c01(u*2.2)):0;
      if(u>0){const e=ease(u);V.g.position.set(V.x*sx,lerp(.5,3.4,e),V.z/Math.sqrt(sx)+e*.6);V.g.scale.setScalar(lerp(.35,1,ease(c01(u*2))))}});
    layout(t)}}}
/* ================= HAEMOGLOBIN ================= */
function globinGeo(seed,rgb){const r=rng(seed),gs=[];const H=[];
  for(let i=0;i<8;i++){const c=fib(8,i,seed*.7).multiplyScalar(.6);const d=new V3(r()-.5,r()-.5,r()-.5).normalize();const L=.75+r()*.75;H.push([c.clone().addScaledVector(d,-L/2),c.clone().addScaledVector(d,L/2),L])}
  H.forEach(([a,b,L],i)=>{const g=new T.TubeGeometry(helixCurve(a,b,r()*6,L*2.7,.13,0),Math.round(L*60),.075,7);const sh=.85+r()*.3;g.userData.col=[rgb[0]*sh,rgb[1]*sh,rgb[2]*sh];gs.push(g);
    if(i<7){const n=H[i+1][0],m=new V3().lerpVectors(b,n,.5).multiplyScalar(1.35);const l=new T.TubeGeometry(new T.CatmullRomCurve3([b,m,n]),24,.035,5);l.userData.col=[rgb[0]*.7,rgb[1]*.7,rgb[2]*.7];gs.push(l)}});
  return mergeGeos(gs)}
function buildHb(api){
  const{scene,ren}=api;const BG=0x0d1220;ren.setClearColor(BG);scene.fog=new T.Fog(BG,14,40);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xe6eeff,0x2a1820,.6));const k1=new T.DirectionalLight(0xffffff,2.3);k1.position.set(5,8,7);scene.add(k1);const k2=new T.DirectionalLight(0x9ab8ff,1.5);k2.position.set(-6,-3,-7);scene.add(k2);
  const R=rng(51),dum=new T.Object3D();
  const COL={a:[.78,.16,.2],b:[.2,.36,.85],g:[.16,.62,.4]};
  const gA=globinGeo(3,COL.a),gB=globinGeo(7,COL.b),gG=globinGeo(7,COL.g);
  const gM=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,envMapIntensity:.8,emissive:0x080808});
  const SUB=[['α1',gA,new V3(-.85,.7,.48)],['α2',gA,new V3(.85,-.7,.48)],['β1',gB,new V3(.85,.7,-.48)],['β2',gB,new V3(-.85,-.7,-.48)]];
  const mol=new T.Group();scene.add(mol);const D1=new T.Group(),D2=new T.Group();mol.add(D1,D2);
  const haemM=new T.MeshStandardMaterial({color:0x7a0d12,roughness:.35,emissive:0x3a0408}),feM=new T.MeshStandardMaterial({color:0xe08a2a,roughness:.3,metalness:.4,emissive:0x3a1a00});
  const o2M=new T.MeshStandardMaterial({color:0xff3b3b,roughness:.3,emissive:0x5a0505});
  const S=SUB.map(([nm,geo,p],i)=>{const g=new T.Group();g.position.copy(p);(i===0||i===2?D1:D2).add(g);const m=new T.Mesh(geo,gM);m.rotation.set(i,i*2,i*.5);g.add(m);
    const out=p.clone().normalize();const hp=out.clone().multiplyScalar(.72);const hm=new T.Group();hm.position.copy(hp);hm.lookAt(hp.clone().add(new V3(out.z,.3,-out.x)));
    const disc=new T.Mesh(new T.CylinderGeometry(.27,.27,.05,24),haemM);disc.rotation.x=Math.PI/2;const ring=new T.Mesh(new T.TorusGeometry(.23,.03,8,24),haemM);
    const fe=new T.Mesh(new T.SphereGeometry(.09,14,10),feM);hm.add(disc,ring,fe);g.add(hm);
    const o2=new T.Group();const a1=new T.Mesh(new T.SphereGeometry(.11,14,10),o2M),a2=a1.clone();a1.position.x=-.09;a2.position.x=.09;o2.add(a1,a2);scene.add(o2);o2.visible=false;
    const st=new T.Vector3(...[[-4,3,2],[4,-3,3],[3,4,-3],[-4,-3,-2]][i]);
    return{nm,g,m,hm,fe,o2,st,out,geoSwap:i>=2}});
  // 2,3-DPG in the central cavity between the beta chains
  const dpg=new T.Group();{const pM=new T.MeshStandardMaterial({color:0xf0d44a,roughness:.35,emissive:0x2a2200}),cM=new T.MeshStandardMaterial({color:0x9aa3ad,roughness:.4});
    for(let i=0;i<5;i++){const s=new T.Mesh(new T.SphereGeometry(i<3?.1:.14,12,9),i<3?cM:pM);s.position.set((i-2)*.15,Math.sin(i)*.1,0);dpg.add(s)}}
  scene.add(dpg);
  // beta-6 valine sticky patch (HbS)
  const val=new T.Mesh(new T.SphereGeometry(.16,16,12),new T.MeshStandardMaterial({color:0x7dff6a,emissive:0x1f6a12,roughness:.3}));S[2].g.add(val);val.position.set(.55,.55,-.35);
  // HbS fibre (low-detail tetramers)
  const blob=(()=>{const gs=[];[[-.5,.4,.3,COL.a],[.5,-.4,.3,COL.a],[.5,.4,-.3,COL.b],[-.5,-.4,-.3,COL.b]].forEach(([x,y,z,c])=>{const g=new T.SphereGeometry(.55,14,10);g.translate(x,y,z);g.userData.col=c;gs.push(g)});return mergeGeos(gs)})();
  const NF=72,fib1=new T.InstancedMesh(blob,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}),NF);fib1.frustumCulled=false;scene.add(fib1);
  const FP=[];const fr=rng(9);for(let i=0;i<NF;i++){const s=i%4,k=Math.floor(i/4);const a=k*.55+s*Math.PI/2;FP.push({to:new V3(-9+k*1.05,Math.cos(a)*1.25+3.4,Math.sin(a)*1.25-3.5),from:new V3((fr()-.5)*24,(fr()-.5)*14+5,(fr()-.5)*14-6),rot:new V3(fr()*6,fr()*6,fr()*6)})}
  // floating O2 / CO2 dust
  const ND=260,dg=new T.BufferGeometry(),da=new Float32Array(ND*3),dc=new Float32Array(ND*3);for(let i=0;i<ND;i++){const v=new V3((R()-.5)*30,(R()-.5)*18,(R()-.5)*20);da.set([v.x,v.y,v.z],i*3);const c=R()<.5?[1,.35,.35]:[.6,.8,1];dc.set(c,i*3)}
  dg.setAttribute('position',new T.BufferAttribute(da,3));dg.setAttribute('color',new T.BufferAttribute(dc,3));const dust=new T.Points(dg,new T.PointsMaterial({size:.09,map:dot(),vertexColors:true,transparent:true,opacity:.7,depthWrite:false}));scene.add(dust);
  let mode='hba';
  const MODES={hba:{name:'HbA (α₂β₂)',caps:[
      'Adult haemoglobin is a tetramer of two α (red) and two β (blue) globin chains. Each chain folds into eight helices around a pocket that holds one haem: a porphyrin ring with ferrous iron (Fe²⁺) at its centre.',
      'Without oxygen the molecule is in the tense (T) state. Salt bridges hold the subunits tight and 2,3-DPG sits in the central cavity between the β chains, keeping oxygen affinity low.',
      'In the lungs the first O₂ binds slowly. Each binding loosens the T state, so the next ones bind faster (cooperativity): the α1β1 pair rotates about 15° against α2β2, the cavity narrows and 2,3-DPG is pushed out. This is the relaxed (R) state and the reason the dissociation curve is sigmoid.',
      'In the tissues, H⁺ and CO₂ (Bohr effect), heat and 2,3-DPG favour the T state again, so oxygen is released where it is needed: the curve shifts right.']},
    hbf:{name:'HbF (α₂γ₂)',title:'Fetal haemoglobin',info:'γ chains carry serine instead of histidine at position 143, so 2,3-DPG binds poorly. HbF therefore has a higher oxygen affinity (left-shifted curve), which lets the fetus take oxygen from maternal blood. HbF is normally under 1% in adults; it is raised in β-thalassaemia, HPFH and with hydroxyurea, and it inhibits HbS polymerisation.',caps:[
      'Fetal haemoglobin has two α and two γ (green) chains.',
      'γ chains bind 2,3-DPG poorly, so the cavity stays empty and the molecule is less held in the T state.',
      'Oxygen binds more easily than to HbA: higher affinity, curve shifted left. This lets the fetus pull oxygen across the placenta.',
      'HbF gives up oxygen less readily. In sickle cell disease it dilutes HbS and blocks polymer contacts, which is why hydroxyurea helps.']},
    hbs:{name:'HbS (β6 Glu→Val)',title:'Sickle haemoglobin',info:'A point mutation in <i>HBB</i> (GAG→GTG) puts valine instead of glutamic acid at β6. Oxygen binding is normal, but deoxygenated HbS molecules stick together through the hydrophobic valine patch and polymerise into long 14-strand fibres. Polymerisation depends on deoxygenation, HbS concentration (MCHC), and the time spent in the microcirculation; HbF inhibits it.',caps:[
      'Sickle haemoglobin has one change: valine replaces glutamic acid at position 6 of each β chain (bright green), leaving a hydrophobic sticky patch on the surface.',
      'Oxygenated HbS behaves normally. The trouble starts when it gives up its oxygen.',
      'Once deoxygenated, the valine patch fits a pocket on a neighbouring molecule, and molecules start to stack.',
      'Chains of deoxy-HbS twist into long, rigid fibres that stretch the red cell into a sickle. Reoxygenation melts them at first, but repeated cycles damage the membrane and cells stay sickled.']}};
  const UI=storyUI(api,{dur:20,stages:[['Structure',0,.2],['Deoxy (T state)',.2,.42],['Oxygen loading (R state)',.42,.72],['In the tissues',.72,1]],modes:MODES,modeLabel:'Haemoglobin',modeKicker:'Variant',onMode:m=>{mode=m;gG.userData.on=m==='hbf'}});
  const lv=(a,b)=>UI.t>=a&&UI.t<=b,tmp=new V3();
  api.labels=[
    {title:'α chain',r:6,pos:()=>S[0].g.getWorldPosition(new V3()).add(new V3(-.6,.7,.3)),text:'141 amino acids, coded by two genes on each chromosome 16 (<i>HBA1</i>, <i>HBA2</i>). Losing α genes causes α-thalassaemia.'},
    {title:'β chain',r:6,pos:()=>mode==='hbf'?null:S[2].g.getWorldPosition(new V3()).add(new V3(.6,.7,-.3)),text:'146 amino acids, coded by <i>HBB</i> on chromosome 11. Reduced output causes β-thalassaemia; the β6 change gives HbS, β26 HbE, and β6 Glu→Lys HbC.'},
    {title:'γ chain',r:6,pos:()=>mode==='hbf'?S[2].g.getWorldPosition(new V3()).add(new V3(.6,.7,-.3)):null,text:'Fetal β-like chain (<i>HBG1</i>, <i>HBG2</i> on chromosome 11). The switch from γ to β happens around birth; BCL11A represses γ in adults.'},
    {title:'Haem',r:4,pos:()=>S[1].hm.getWorldPosition(new V3()),text:'Protoporphyrin IX with iron at its centre, sitting in a pocket between helices E and F. Haem synthesis needs eight enzymes; defects cause porphyrias and sideroblastic anaemia.'},
    {title:'Iron (Fe²⁺)',r:3.5,pos:()=>S[0].fe.getWorldPosition(new V3()),text:'Only ferrous iron binds oxygen. Oxidised to ferric (Fe³⁺) it forms methaemoglobin, which cannot carry oxygen (cyanosis with a normal PaO₂).'},
    {title:'Oxygen',r:4,pos:()=>{const s=S[3];return s.o2.visible?s.o2.position.clone():null},text:'Each haem binds one O₂, so each tetramer carries four. Carbon monoxide binds about 240 times more tightly.'},
    {title:'2,3-DPG',r:4,pos:()=>dpg.visible?dpg.position.clone():null,text:'2,3-bisphosphoglycerate from the Rapoport–Luebering shunt of glycolysis. It binds the β chains in the central cavity and stabilises the T state, shifting the curve right. It rises in anaemia and at altitude; it falls in stored blood.'},
    {title:'β6 valine',r:3.5,pos:()=>mode==='hbs'?val.getWorldPosition(new V3()):null,text:'The single amino acid change of sickle cell disease. In deoxy-HbS it docks into a hydrophobic pocket (β85–β88) of the next molecule, starting polymerisation.'},
    {title:'HbS polymer fibre',r:9,pos:()=>mode==='hbs'&&UI.t>.86?new V3(-1,4.7,-3.5):null,text:'Seven pairs of twisted double strands form a 14-strand fibre about 21 nm wide. Bundles of fibres deform the cell into a sickle and make it rigid.'}];
  api.labels.forEach(L=>L.kicker='Structure');
  const st0=api.orbit;const VH=[{tx:new V3(0,0,0),r:9,ph:1.2,th:.4},{tx:new V3(0,0,-.6),r:6.2,ph:1.25,th:.9},{tx:new V3(0,0,0),r:7.4,ph:1.1,th:-.3},{tx:new V3(0,.4,0),r:10.5,ph:1.25,th:.4}];let lastH=-1;api.views=VH;
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=.55;p.bloom=.12},tick(dt,now){UI.update(dt);const t=UI.t;{const si=UI.stage();if(si!==lastH){lastH=si;if(UI.playing&&!(mode==='hbs'&&si===3))api.orbit.flyTo(VH[si],1.6)}}if(mode==='hbs'&&t>.74&&t<.8&&!this.fl){this.fl=1;api.orbit.flyTo({tx:new V3(0,1.6,-1.5),r:17,ph:1.25},1.6)}if(t<.7)this.fl=0;
    const hbf=mode==='hbf',hbs=mode==='hbs';
    S[2].m.geometry=S[3].m.geometry=hbf?gG:gB;val.visible=hbs;
    // T -> R transition while loading, back to T in tissues
    const load=seg(t,.44,.7),unload=seg(t,.76,.95);const R_=ease(load)*(1-ease(unload));
    D1.rotation.z=R_*.13;D2.rotation.z=-R_*.13;D1.position.set(0,0,R_*.12);D2.position.set(0,0,-R_*.12);
    S.forEach((s,i)=>{s.m.rotation.y=i*2+Math.sin(now*.6+i)*.03});
    mol.rotation.y=now*.08;mol.position.y=Math.sin(now*.5)*.08;
    // oxygen: cooperative binding (each faster), released in tissues
    const order=[0,2,1,3],gaps=[.0,.12,.19,.24];
    S.forEach((s,i)=>{const k=order.indexOf(i),ts=.45+gaps[k],te=ts+(.13-k*.025);let u=ease(seg(t,ts,te));const off=ease(seg(t,.77+k*.04,.9+k*.03));
      const site=s.fe.getWorldPosition(new V3()).add(s.g.getWorldDirection(tmp).set(0,0,0)).add(s.out.clone().applyQuaternion(mol.quaternion).multiplyScalar(.28));
      const away=s.st.clone().applyQuaternion(mol.quaternion);
      s.o2.visible=t>.4&&(u>0||off>0)&&!(off>=1);
      if(off>0)s.o2.position.lerpVectors(site,away.clone().multiplyScalar(1.4),off);else s.o2.position.lerpVectors(away,site,u);
      s.o2.rotation.set(now+i,now*.7,0)});
    // DPG: sits in cavity in T state (not with HbF), expelled in R
    const cav=new V3(0,0,-1.25).applyQuaternion(mol.quaternion).add(mol.position);const outP=new V3(0,.5,-4.5).applyQuaternion(mol.quaternion);
    let din=ease(seg(t,.22,.34));if(hbf)din=din*(1-ease(seg(t,.3,.4)));const dOut=Math.max(ease(seg(t,.5,.62))*(1-ease(seg(t,.8,.93))),hbf?ease(seg(t,.3,.4)):0);
    dpg.visible=t>.2;dpg.position.lerpVectors(new V3(-3,-3,-5),cav,din).lerp(outP,dOut);dpg.rotation.set(now,now*.6,0);
    // HbS fibre forms in the tissues
    const fu=hbs?ease(seg(t,.76,.98)):0;fib1.visible=fu>0;
    if(fu>0){for(let i=0;i<NF;i++){const F=FP[i],u=c01(fu*1.6-i/NF*.6);dum.position.lerpVectors(F.from,F.to,ease(u));dum.rotation.set(F.rot.x*(1-u),F.rot.y*(1-u)+i*.55,F.rot.z*(1-u));dum.scale.setScalar(.42);dum.updateMatrix();fib1.setMatrixAt(i,dum.matrix)}fib1.instanceMatrix.needsUpdate=true}
    dust.rotation.y=now*.01}}}
/* ================= CELL-BASED COAGULATION ================= */
function molGeo(n,seed,rgb,sz){const r=rng(seed),gs=[];let p=new V3();for(let i=0;i<n;i++){const rad=(sz||.2)*(.75+r()*.6);const g=new T.SphereGeometry(rad,14,10);g.translate(p.x,p.y,p.z);const sh=.85+r()*.3;g.userData.col=[rgb[0]*sh,rgb[1]*sh,rgb[2]*sh];gs.push(g);
  p=p.clone().add(new V3(r()-.5,r()-.5,r()-.5).normalize().multiplyScalar((sz||.2)*1.3));}return mergeGeos(gs).center()}
function buildCoag(api){
  const{scene,ren}=api;const BG=0x0c0f1c;ren.setClearColor(BG);scene.fog=new T.Fog(BG,16,42);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xeef2ff,0x2a1414,.55));const k1=new T.DirectionalLight(0xfff2e6,2.4);k1.position.set(3,10,8);scene.add(k1);const k2=new T.DirectionalLight(0x9ab8ff,1.4);k2.position.set(-6,3,-8);scene.add(k2);
  const R=rng(61),dum=new T.Object3D(),tmp=new V3();
  const RC=8,CL=new V3(-6.6,-7.4,0),CP=new V3(6.6,-7.4,0);
  const onCell=(C,x,z,lift)=>{const dx=x-C.x,dz=z-C.z;const y=C.y+Math.sqrt(Math.max(0,RC*RC-dx*dx-dz*dz));const n=new V3(dx,y-C.y,dz).normalize();return{p:new V3(x,y,z).addScaledVector(n,lift||0),n}};
  const bump=noiseTex(256,5,1200);bump.repeat.set(6,3);
  const tfCell=new T.Mesh(new T.SphereGeometry(RC,96,64),rimify(new T.MeshPhysicalMaterial({color:0xc4826a,roughness:.55,sheen:.6,sheenColor:new T.Color(0xffd0b0),bumpMap:bump,bumpScale:1.5}),0xffb48a,.38,2.6));tfCell.position.copy(CL);scene.add(tfCell);
  const pltM=rimify(new T.MeshPhysicalMaterial({color:0x8a84b4,roughness:.55,envMapIntensity:.45,sheen:.3,sheenColor:new T.Color(0xe6e0ff),bumpMap:bump,bumpScale:1.2,emissive:0x000000}),0xb9a8ff,.38,2.6);
  const plt=new T.Mesh(new T.SphereGeometry(RC,96,64),pltM);plt.position.copy(CP);scene.add(plt);
  // filopodia on the platelet
  const filM=pltM;for(let i=0;i<14;i++){const x=CP.x+(R()-.5)*9,z=(R()-.5)*7;const s=onCell(CP,x,z,0);const m=new T.Mesh(new T.CylinderGeometry(.035,.1,1,8).translate(0,.5,0),filM);m.position.copy(s.p);m.quaternion.setFromUnitVectors(UP,s.n.clone().add(new V3((R()-.5)*.6,0,(R()-.5)*.6)).normalize());m.scale.set(1,1.2+R()*2,1);scene.add(m)}
  const MOL=(n,seed,c,sz)=>{const g=molGeo(n,seed,c,sz);return()=>new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.4,envMapIntensity:.8}))};
  const C={tf:[.25,.72,.45],vii:[.95,.8,.2],x:[.62,.58,.55],xa:[1,.55,.15],ix:[.55,.6,.7],ixa:[.3,.55,1],v:[.6,.5,.6],va:[.85,.35,.85],viii:[.6,.6,.5],viiia:[.2,.85,.85],th:[.95,.15,.18],at:[.55,.3,.9],xi:[.55,.55,.55],xia:[.95,.9,.9],vwf:[.65,.6,.9]};
  const mk={tf:MOL(5,1,C.tf,.2),vii:MOL(5,2,C.vii,.19),x:MOL(6,3,C.x,.21),ix:MOL(6,4,C.ix,.2),v:MOL(7,5,C.v,.22),viii:MOL(7,6,C.viii,.22),th:MOL(4,7,C.th,.17),at:MOL(6,8,C.at,.2),xi:MOL(6,9,C.xi,.2)};
  const recol=(m,c,u)=>{m.material.color.setRGB(1,1,1).lerp(new T.Color(c[0]*1.6,c[1]*1.6,c[2]*1.6),u)};
  const add=(m,p)=>{scene.add(m);m.position.copy(p);m.scale.setScalar(1.5);return m};
  // left (TF-bearing cell)
  const TF=[[-5.2,-.6],[-3.6,.9],[-4.4,-2.2],[-6.8,1.4],[-2.8,-1.2]].map(([x,z])=>{const s=onCell(CL,x,z,.25);const m=add(mk.tf(),s.p);m.scale.set(1.5,2,1.5);return{m,s}});
  const VII=TF.slice(0,2).map((f,i)=>({m:add(mk.vii(),new V3()),from:new V3(-6+i*3,6,3-i*5),to:f.s.p.clone().addScaledVector(f.s.n,.55)}));
  const XL={m:add(mk.x(),new V3()),from:new V3(-9,5,-3),site:TF[0].s.p.clone().addScaledVector(TF[0].s.n,.5).add(new V3(.6,0,.2))};
  const VAL={m:add(mk.v(),new V3()),site:onCell(CL,-4.4,.0,.45).p};
  const IX={m:add(mk.ix(),new V3()),from:new V3(-2,6,4),site:TF[1].s.p.clone().addScaledVector(TF[1].s.n,.55).add(new V3(.5,0,-.3))};
  // right (platelet)
  const PS={tenIX:onCell(CP,3.6,.4,.5).p,tenVIII:onCell(CP,4.3,.95,.5).p,proXa:onCell(CP,5.2,-.6,.5).p,proVa:onCell(CP,5.95,-.05,.5).p,xi:onCell(CP,3.3,-1.8,.5).p};
  const VIII={m:add(mk.viii(),new V3()),from:new V3(2.5,5,-3)};const vwfL=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new V3(1,5.6,-4),new V3(2,5.2,-3.4),new V3(3,5.8,-3),new V3(4,5.3,-2.4),new V3(5,5.9,-2)]),60,.06,6),new T.MeshStandardMaterial({color:0xa799e0,roughness:.5}));scene.add(vwfL);
  const VR={m:add(mk.v(),new V3()),from:new V3(9,5,3)};const XI={m:add(mk.xi(),new V3()),from:new V3(1,5,-5)};
  const IXP={m:add(mk.ix(),new V3()),from:new V3(-1,6,3)};const XP={m:add(mk.x(),new V3()),from:new V3(9,6,-3)};
  // thrombin particles
  const NT=150,thG=molGeo(4,7,C.th,.2),thI=new T.InstancedMesh(thG,new T.MeshStandardMaterial({vertexColors:true,roughness:.35,emissive:0x400406}),NT);thI.frustumCulled=false;scene.add(thI);
  const TP=[];const tr=rng(71);for(let i=0;i<NT;i++){const small=i<10;TP.push({small,te:small?.2+i*.012:.58+tr()*.18,d:new V3(tr()-.5,.6+tr(),tr()-.5).normalize(),sp:2+tr()*4,at:tr()})}
  // antithrombin (heparin mode)
  const ATN=14,ATs=[];for(let i=0;i<ATN;i++){const m=add(mk.at(),new V3());ATs.push({m,base:new V3((tr()-.5)*14,2.5+tr()*4,(tr()-.5)*8),ph:tr()*6})}
  // fibrinogen and fibrin
  const NFg=36,fgG=(()=>{const gs=[];[[-.45,0,0,.17],[0,0,0,.12],[.45,0,0,.17]].forEach(([x,y,z,r])=>{const g=new T.SphereGeometry(r,10,8);g.translate(x,y,z);g.userData.col=[.95,.75,.35];gs.push(g)});const c=new T.CylinderGeometry(.04,.04,.9,6).rotateZ(Math.PI/2);c.userData.col=[.9,.7,.3];gs.push(c);return mergeGeos(gs)})();
  const fgI=new T.InstancedMesh(fgG,new T.MeshStandardMaterial({vertexColors:true,roughness:.45}),NFg);fgI.frustumCulled=false;scene.add(fgI);const FG=[];for(let i=0;i<NFg;i++)FG.push({p:new V3((tr()-.5)*18,3+tr()*5,-1-tr()*6),r:new V3(tr()*6,tr()*6,tr()*6)});
  const fibM=new T.MeshStandardMaterial({color:0xe2552a,emissive:0x4a1004,roughness:.45});const FIB=[];
  for(let i=0;i<34;i++){const pts=[];let p=new V3((tr()-.5)*16,1.2+tr()*4.5,(tr()-.5)*8);for(let k=0;k<6;k++){pts.push(p.clone());p=p.clone().add(new V3((tr()*2-1)*3,(tr()*2-1)*1.2,(tr()*2-1)*2));p.y=clamp(p.y,.9,6.5)}
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),90,.045+tr()*.03,6);g.setDrawRange(0,0);const m=new T.Mesh(g,fibM);m.frustumCulled=false;m.userData={n:g.index.count,d:tr()};scene.add(m);FIB.push(m)}
  let mode='normal';
  const MODES={normal:{name:'Normal',caps:[
      'On a tissue-factor-bearing cell outside the vessel, injury exposes tissue factor (green). Factor VIIa (yellow) binds it, and TF:VIIa activates factor X and factor IX. Xa with a little Va makes a small amount of thrombin.',
      'That small amount of thrombin reaches nearby platelets already stuck at the injury. It activates them (they expose phosphatidylserine), frees factor VIII from vWF and activates it, and activates factors V and XI.',
      'On the activated platelet, IXa with VIIIa (the tenase) makes Xa directly on the platelet surface; Xa with Va (the prothrombinase) produces a burst of thrombin, many times more than in initiation.',
      'Thrombin cuts fibrinopeptides from fibrinogen; fibrin monomers line up and polymerise into strands, cross-linked by factor XIIIa, that bind the platelet plug into a stable clot.']},
    ha:{name:'Haemophilia A',title:'Haemophilia A (factor VIII deficiency)',info:'X-linked; 1 in 5000 males. Initiation is normal, but without VIIIa there is no tenase on the platelet, so the thrombin burst fails. Prolonged APTT, normal PT; low FVIII:C. Severe (&lt;1%) causes joint and muscle bleeds.',caps:[null,'Amplification starts, but there is no factor VIII to release from vWF.','Without VIIIa there is no tenase: little Xa is made on the platelet, and the thrombin burst does not happen.','Only scattered fibrin forms, so the clot is weak and bleeding restarts: joint and muscle bleeds.']},
    hb:{name:'Haemophilia B',title:'Haemophilia B (factor IX deficiency)',info:'X-linked (Christmas disease), about 1 in 30,000 males. Clinically like haemophilia A. Prolonged APTT, normal PT; low FIX. Factor IX is vitamin K dependent.',caps:['Initiation is normal except that there is no factor IX for TF:VIIa to activate.',null,'Without IXa there is no tenase on the platelet, so the thrombin burst fails.','Fibrin formation is poor and the clot is weak.']},
    hep:{name:'Heparin + antithrombin',title:'Heparin and antithrombin',info:'Antithrombin is the main natural inhibitor of thrombin and Xa (also IXa, XIa). Heparin binds antithrombin and speeds it up about 1000-fold. Unfractionated heparin acts on thrombin and Xa (monitor APTT or anti-Xa); LMWH and fondaparinux act mainly on Xa (anti-Xa). Inherited antithrombin deficiency causes thrombosis.',caps:[null,null,'Antithrombin (purple), accelerated by heparin, grabs thrombin and Xa as soon as they form and inactivates them.','With most thrombin neutralised, little fibrin forms.']}};
  MODES.ha.caps=MODES.ha.caps.map((c,i)=>c||MODES.normal.caps[i]);MODES.hb.caps=MODES.hb.caps.map((c,i)=>c||MODES.normal.caps[i]);MODES.hep.caps=MODES.hep.caps.map((c,i)=>c||MODES.normal.caps[i]);
  const UI=storyUI(api,{dur:24,stages:[['Initiation',0,.3],['Amplification',.3,.52],['Propagation',.52,.76],['Fibrin',.76,1]],modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m}});
  const lv=(a,b)=>UI.t>=a&&UI.t<=b;
  api.labels=[
    {title:'Tissue factor',r:6,pos:()=>TF[3].m.position.clone(),text:'A transmembrane receptor on fibroblasts and other cells outside the vessel. It meets plasma only after injury, which starts coagulation. Also expressed by monocytes in sepsis and by some cancers.'},
    {title:'TF:VIIa',r:5,pos:()=>lv(.08,.32)?VII[0].m.position.clone():null,text:'The extrinsic tenase. About 1% of factor VII circulates already active; bound to tissue factor it activates X and IX. Blocked by TFPI once Xa forms. Measured by the PT.'},
    {title:'Factor Xa',r:5,pos:()=>lv(.14,.32)?XL.m.position.clone():null,text:'The point where the old intrinsic and extrinsic pathways meet. Target of rivaroxaban, apixaban, edoxaban and of LMWH via antithrombin.'},
    {title:'Thrombin',r:6,pos:()=>{if(!lv(.22,.95))return null;const i=UI.t<.5?2:40;thI.getMatrixAt(i,dum.matrix);const p=new V3().setFromMatrixPosition(dum.matrix);return p.y>-20?p:null},text:'Factor IIa: the central enzyme. It turns fibrinogen into fibrin, activates platelets (PAR-1, PAR-4), factors V, VIII, XI and XIII, and, bound to thrombomodulin, activates protein C. Target of dabigatran and argatroban.'},
    {title:'Activated platelet',r:8,pos:()=>lv(.32,1)?onCell(CP,8,2.5,.2).p:null,text:'Activation flips phosphatidylserine to the outer leaflet. This negatively charged surface, with calcium, is where the tenase and prothrombinase complexes assemble.'},
    {title:'VIII released from vWF',r:5,pos:()=>lv(.34,.5)&&mode!=='ha'?VIII.m.position.clone():null,text:'vWF carries factor VIII and protects it from breakdown. Thrombin cleaves VIII, freeing VIIIa. Low vWF lowers FVIII too (type 2N vWD looks like mild haemophilia A).'},
    {title:'Tenase (IXa:VIIIa)',r:4.5,pos:()=>lv(.52,.78)&&mode!=='ha'&&mode!=='hb'?PS.tenIX.clone().add(new V3(.3,.5,.3)):null,text:'The intrinsic tenase makes Xa about 50 times faster than TF:VIIa. Missing in haemophilia A (VIII) and B (IX).'},
    {title:'Prothrombinase (Xa:Va)',r:4.5,pos:()=>lv(.52,.8)?PS.proXa.clone().add(new V3(.3,.5,0)):null,text:'Xa with Va, calcium and phospholipid converts prothrombin to thrombin about 300,000 times faster than Xa alone. Factor V Leiden resists inactivation by activated protein C.'},
    {title:'Fibrinogen',r:6,pos:()=>{const p=FG[5].p;return lv(.6,.9)?p.clone():null},text:'Factor I: a dimer of three chains (Aα, Bβ, γ) with a central E domain and two outer D domains. Thrombin releases fibrinopeptides A and B, exposing sites that let monomers assemble.'},
    {title:'Fibrin',r:6,pos:()=>{const m=FIB[4];return lv(.85,1)&&m.visible?m.localToWorld(m.geometry.parameters.path.getPoint(.35)):null},text:'Polymerised fibrin, cross-linked by factor XIIIa. Plasmin later breaks it into fragments including D-dimer.'},
    {title:'Antithrombin',r:5,pos:()=>mode==='hep'?ATs[0].m.position.clone():null,text:'A serpin that traps thrombin and Xa in a 1:1 complex. Heparin makes it work about 1000 times faster.'}];
  api.labels.forEach(L=>L.kicker='Structure');
  const flyP=(m,from,to,a,b,ref)=>{const u=ease(seg(UI.t,a,b));m.position.lerpVectors(from,to,u);return u};
  const VIEWS=[{tx:new V3(-3.2,1.3,0),r:11,ph:1.18,th:-.12},{tx:new V3(0,1.9,0),r:14,ph:1.2,th:.12},{tx:new V3(3.6,1.4,0),r:10.5,ph:1.15,th:.22},{tx:new V3(0,2.8,0),r:19,ph:1.2,th:0}];api.views=VIEWS;let lastStC=-1;
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=.8;p.bloom=.2},tick(dt,now){UI.update(dt);{const si=UI.stage();if(si!==lastStC){lastStC=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.5)}}const t=UI.t;const ha=mode==='ha',hb=mode==='hb',hep=mode==='hep';const bob=x=>Math.sin(now*1.3+x)*.06;
    // initiation
    VII.forEach((v,i)=>{flyP(v.m,v.from,v.to,.02+i*.03,.1+i*.03);v.m.rotation.set(now*.3+i,now*.2,0)});
    {const a=flyP(XL.m,XL.from,XL.site,.08,.16);recol(XL.m,ease(seg(t,.16,.2))>0?C.xa:C.x,1);XL.m.position.lerp(VAL.site.clone().add(new V3(.55,0,.2)),ease(seg(t,.19,.24)))}
    VAL.m.position.copy(VAL.site);recol(VAL.m,C.va,1);VAL.m.visible=true;
    IX.m.visible=!hb;if(!hb){flyP(IX.m,IX.from,IX.site,.1,.18);recol(IX.m,t>.19?C.ixa:C.ix,1);IX.m.position.lerp(PS.tenIX,ease(seg(t,.24,.5)))}
    // amplification on the platelet
    const act=ease(seg(t,.3,.45));pltM.emissive.setRGB(.12*act,.05*act,.01*act);pltM.color.setRGB(lerp(.54,.72,act),lerp(.52,.58,act),lerp(.7,.6,act));
    VIII.m.visible=!ha;vwfL.visible=true;if(!ha){VIII.m.position.lerpVectors(new V3(3,5.8,-3).add(new V3(0,-.35,0)),PS.tenVIII,ease(seg(t,.36,.5)));recol(VIII.m,t>.4?C.viiia:C.viii,1)}
    flyP(VR.m,VR.from,PS.proVa,.32,.48);recol(VR.m,t>.4?C.va:C.v,1);
    flyP(XI.m,XI.from,PS.xi,.34,.5);recol(XI.m,t>.44?C.xia:C.xi,1);
    IXP.m.visible=!hb;if(!hb){flyP(IXP.m,IXP.from,PS.tenIX.clone().add(new V3(-.6,.1,-.5)),.3,.5);recol(IXP.m,C.ixa,1)}
    // tenase makes Xa which joins Va: prothrombinase
    const ten=!(ha||hb);XP.m.visible=true;if(ten){XP.m.position.lerpVectors(XP.from,PS.tenIX.clone().add(new V3(.5,.25,.5)),ease(seg(t,.5,.56)));XP.m.position.lerp(PS.proXa,ease(seg(t,.56,.62)));recol(XP.m,t>.56?C.xa:C.x,1)}else{XP.m.position.lerpVectors(XP.from,XP.from.clone().add(new V3(-2,-1,1)),ease(seg(t,.5,.7)));recol(XP.m,C.x,1)}
    // thrombin: trickle from TF cell, burst from platelet
    let made=0;for(let i=0;i<NT;i++){const P=TP[i];let ok=t>P.te;if(!P.small&&!ten&&i>22)ok=false;let p;
      if(ok){const tau=t-P.te;if(P.small){const s=VAL.site.clone().add(new V3(.5,.4,0));const tgt=onCell(CP,3+P.at*3,(P.at-.5)*3,.5).p;p=s.lerp(tgt,ease(c01(tau/.2)));p.y+=Math.sin(c01(tau/.2)*Math.PI)*2.5}
        else{p=PS.proXa.clone().addScaledVector(P.d,P.sp*c01(tau/.25)*1.6);p.x-=c01(tau/.25)*P.at*6}
        const killed=hep&&P.at<.85&&tau>.04;if(killed&&tau>.1)ok=false;if(ok)made++}
      if(!ok){dum.position.set(0,-50,0);dum.scale.setScalar(0)}else{dum.position.copy(p);dum.scale.setScalar(1);dum.rotation.set(now+i,now*.7+i,0)}dum.updateMatrix();thI.setMatrixAt(i,dum.matrix)}thI.instanceMatrix.needsUpdate=true;
    ATs.forEach((a,i)=>{a.m.visible=hep;if(hep)a.m.position.copy(a.base).add(new V3(Math.sin(now*.4+a.ph)*1.2,Math.cos(now*.3+a.ph)*.6,0))});
    // fibrinogen to fibrin
    const strength=hep?.12:ten?1:.18;
    for(let i=0;i<NFg;i++){const F=FG[i];const gone=t>.78+((i*37)%70)/70*.18*(1/strength)&&i/NFg<strength*1.2;dum.position.copy(F.p).add(new V3(Math.sin(now*.3+i)*.3,Math.cos(now*.25+i)*.2,0));dum.rotation.set(F.r.x+now*.2,F.r.y,F.r.z);dum.scale.setScalar(gone?0:1);dum.updateMatrix();fgI.setMatrixAt(i,dum.matrix)}fgI.instanceMatrix.needsUpdate=true;
    FIB.forEach((m,i)=>{const ok=i/FIB.length<strength;const u=ok?ease(seg(t,.78+m.userData.d*.12,1)):0;const n=Math.floor(m.userData.n*u/3)*3;m.geometry.setDrawRange(0,n);m.visible=n>0});
    [VII[0].m,VII[1].m,XL.m,IX.m,VR.m,XI.m].forEach((m,i)=>{m.position.y+=bob(i)*0})}}}
/* ================= IRON ABSORPTION AND HEPCIDIN ================= */
function superEllipsoid(a,b,c,e,W,H){const g=new T.SphereGeometry(1,W||64,H||48),p=g.attributes.position;const f=x=>Math.sign(x)*Math.pow(Math.abs(x),e);for(let i=0;i<p.count;i++)p.setXYZ(i,a*f(p.getX(i)),b*f(p.getY(i)),c*f(p.getZ(i)));g.computeVertexNormals();return g}
function buildIron(api){
  const{scene,ren}=api;const BG=0x0e0b14;ren.setClearColor(BG);scene.fog=new T.Fog(BG,16,40);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xfff2ea,0x221420,.6));const k1=new T.DirectionalLight(0xfff2e6,2.2);k1.position.set(4,9,8);scene.add(k1);const k2=new T.DirectionalLight(0x9ab8ff,1.3);k2.position.set(-6,-2,-8);scene.add(k2);
  const R=rng(81),dum=new T.Object3D(),col=new T.Color();
  const HX=1.55,HY=3.2,HZ=1.55;
  const cellG=superEllipsoid(HX,HY,HZ,.38),cellM=new T.MeshPhysicalMaterial({color:0xe7a98f,roughness:.5,transparent:true,opacity:.32,depthWrite:true,side:T.DoubleSide,sheen:.5,sheenColor:new T.Color(0xffd6c4)});
  const sideM=cellM.clone();sideM.opacity=.55;
  [-3.3,0,3.3].forEach(x=>{const m=new T.Mesh(cellG,x?sideM:cellM);m.position.x=x;m.renderOrder=3;scene.add(m)});
  // brush border microvilli
  const NV=3*70,mv=new T.InstancedMesh(new T.CapsuleGeometry(.07,.55,4,8),new T.MeshStandardMaterial({color:0xf0b8a0,roughness:.5}),NV);let q=0;
  for(const cx of[-3.3,0,3.3])for(let i=0;i<70;i++){const x=cx+(R()-.5)*2.6,z=(R()-.5)*2.6;dum.position.set(x,HY+.25,z);dum.rotation.set((R()-.5)*.15,0,(R()-.5)*.15);dum.scale.setScalar(1);dum.updateMatrix();mv.setMatrixAt(q++,dum.matrix)}scene.add(mv);
  // nucleus
  const nuc=new T.Mesh(new T.SphereGeometry(.7,32,24),new T.MeshStandardMaterial({color:0x6a3f8a,roughness:.5}));nuc.scale.set(1,1.4,1);nuc.position.set(0,-1.7,0);scene.add(nuc);
  const MOLM=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.4,envMapIntensity:.8});
  const DMT1=[[-.6,.3],[.5,-.4],[.2,.7]].map(([x,z],i)=>{const m=new T.Mesh(molGeo(7,20+i,[.25,.5,1],.15),MOLM());m.position.set(x,HY-.05,z);m.scale.set(1,1.8,1);scene.add(m);return m});
  const DCY=[[-1,-.2],[.95,.3]].map(([x,z],i)=>{const m=new T.Mesh(molGeo(5,30+i,[1,.55,.2],.14),MOLM());m.position.set(x,HY+.05,z);scene.add(m);return m});
  const FPN=[[-.8,.3],[.7,-.3],[0,.8],[.1,-.85]].map(([x,z],i)=>{const m=new T.Mesh(molGeo(8,40+i,[.65,.3,.95],.15),MOLM());const p=new V3(x,-HY+.05,z);m.position.copy(p);m.scale.set(1,1.9,1);scene.add(m);return{m,p}});
  const HEPH=FPN.map((f,i)=>{const m=new T.Mesh(molGeo(4,50+i,[.3,.8,.7],.12),MOLM());m.position.copy(f.p).add(new V3(.32,.05,.1));scene.add(m);return m});
  // ferritin cages with iron cores
  const ferM=new T.MeshStandardMaterial({color:0xe9c46a,roughness:.35,flatShading:true,transparent:true,opacity:.55}),coreM=new T.MeshStandardMaterial({color:0x8a3d12,roughness:.5,emissive:0x2a0c02});
  const FER=[[-.7,1.2,.3],[.6,.8,-.4],[-.2,.2,.6],[.7,1.7,.4],[-.6,-.1,-.6]].map(p=>{const g=new T.Group();g.position.set(...p);const sh=new T.Mesh(new T.IcosahedronGeometry(.3,1),ferM),co=new T.Mesh(new T.SphereGeometry(.2,14,10),coreM);g.add(sh,co);scene.add(g);return{g,co}});
  // capillary with transferrin
  const cap=new T.Mesh(new T.CylinderGeometry(1.3,1.3,26,48,1,true).rotateZ(Math.PI/2),new T.MeshPhysicalMaterial({color:0xc0505a,roughness:.5,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:true}));cap.position.set(0,-5.3,0);scene.add(cap);
  const tfM=new T.MeshStandardMaterial({color:0xe88ab0,roughness:.4}),feM=new T.MeshStandardMaterial({color:0xff8a1e,emissive:0x5a2400,roughness:.3});
  const TF=[];for(let i=0;i<12;i++){const g=new T.Group();const l1=new T.Mesh(new T.SphereGeometry(.24,16,12),tfM),l2=l1.clone();l1.position.x=-.2;l2.position.x=.2;const f1=new T.Mesh(new T.SphereGeometry(.08,10,8),feM),f2=f1.clone();f1.position.set(-.2,.22,0);f2.position.set(.2,.22,0);g.add(l1,l2,f1,f2);scene.add(g);TF.push({g,f1,f2,ph:i*2.17,y:(R()-.5)*1.4,z:(R()-.5)*1.4})}
  const rbcI=new T.InstancedMesh(rbcGeo(32,20,'disc'),new T.MeshPhysicalMaterial({color:0xa80f1b,roughness:.4,sheen:.6,sheenColor:new T.Color(0xff6a6a)}),6);rbcI.frustumCulled=false;scene.add(rbcI);
  // iron atoms
  const NI=110,feI=new T.InstancedMesh(new T.SphereGeometry(.1,12,9),new T.MeshStandardMaterial({color:0xffffff,roughness:.3,emissive:0x111111}),NI);feI.frustumCulled=false;scene.add(feI);
  const FE=[];for(let i=0;i<NI;i++)FE.push({s:R()*.62,x0:(R()-.5)*3,z0:(R()-.5)*3,d:i%DMT1.length,c:i%DCY.length,fpn:i%4,fer:i%FER.length,r:R()});
  const C3=new T.Color(0xc4501a),C2=new T.Color(0x4af0c8);
  // hepcidin
  const NH=10,hepG=new T.TubeGeometry(new T.CatmullRomCurve3([new V3(-.25,0,0),new V3(-.1,.2,0),new V3(.1,.2,0),new V3(.25,0,0),new V3(.1,-.1,0)]),24,.06,6),hepM=new T.MeshStandardMaterial({color:0xffe14a,emissive:0x4a3a00,roughness:.3});
  const HEP=[];for(let i=0;i<NH;i++){const m=new T.Mesh(hepG,hepM);m.scale.setScalar(1.6);scene.add(m);HEP.push({m,f:i%4,from:new V3(-12+R()*3,-5.3+(R()-.5),(R()-.5)),dl:R()*.08})}
  let mode='normal';
  const MD={normal:{store:.35,flux:1,hep:1,sat:.3,core:.6},id:{store:.05,flux:1.6,hep:0,sat:.1,core:.15},acd:{store:1,flux:.7,hep:4,sat:.12,core:1},hh:{store:.05,flux:1.8,hep:0,sat:.85,core:.2}};
  const MODES={normal:{name:'Normal',caps:[
      'Dietary non-haem iron is mostly ferric (Fe³⁺, brown). At the duodenal brush border, duodenal cytochrome b (DCYTB, orange) reduces it to ferrous iron (Fe²⁺, cyan), which enters the cell through DMT1 (blue). Haem iron enters separately and is freed by haem oxygenase.',
      'Inside the enterocyte, iron is either stored in ferritin (gold cages) or passed to the basolateral side. Iron left in ferritin is lost when the cell sheds after 2–3 days.',
      'Ferroportin (purple), the only known iron exporter, pumps Fe²⁺ out; hephaestin oxidises it to Fe³⁺ so it can load onto transferrin (pink) in the blood. Normal transferrin saturation is 20–45%.',
      'Hepcidin (yellow), made by the liver when iron stores or IL-6 are high, binds ferroportin and makes it internalised and degraded. Less iron leaves the gut and macrophages: hepcidin is the master regulator.']},
    id:{name:'Iron deficiency',title:'Iron deficiency',info:'Low iron stores switch hepcidin off (and HIF-2α raises DMT1, DCYTB and ferroportin), so absorption rises up to 3–5 fold. Ferritin low (&lt;30 µg/L (&lt;30 ng/mL)), transferrin saturation low (&lt;16–20%), TIBC high. Oral iron is best absorbed on alternate days, because each dose briefly raises hepcidin.',caps:[null,'With hepcidin low, little iron is held back in ferritin.',null,'There is almost no hepcidin, so every ferroportin stays at the surface and absorption is maximal. Transferrin saturation is still low because demand is high.']},
    acd:{name:'Anaemia of inflammation',title:'Anaemia of inflammation (chronic disease)',info:'IL-6 drives hepcidin up. Ferroportin is degraded in enterocytes and macrophages, so iron is trapped: serum iron and transferrin saturation fall while ferritin is normal or high. Oral iron is poorly absorbed; intravenous iron may help.',caps:[null,'With hepcidin high, iron is held in ferritin instead of leaving the cell.','Most ferroportin has already been removed, so very little iron reaches transferrin: low serum iron and saturation.','Inflammation (IL-6) keeps hepcidin high, so ferroportin is degraded: iron is trapped in enterocytes and macrophages despite normal stores.']},
    hh:{name:'Haemochromatosis',title:'HFE haemochromatosis',info:'C282Y homozygosity (about 1 in 200 of northern European descent) blunts hepcidin production. Absorption stays high despite full stores, transferrin saturation exceeds 45% early, and iron builds up in liver, heart, pancreas, joints and skin. Treated by venesection.',caps:[null,null,'Ferroportin runs at full speed and transferrin becomes heavily saturated (above 45%), the first lab sign.','Hepcidin is inappropriately low for the body iron, so absorption never switches off and iron accumulates in the liver, heart and pancreas.']}};
  ['id','acd','hh'].forEach(k=>MODES[k].caps=MODES[k].caps.map((c,i)=>c||MODES.normal.caps[i]));
  const VIEWS=[{tx:new V3(0,3,0),r:8,ph:1.05,th:.35},{tx:new V3(0,.7,0),r:7,ph:1.3,th:.3},{tx:new V3(0,-4,0),r:9,ph:1.35,th:.4},{tx:new V3(0,-.8,0),r:15,ph:1.35,th:.45}];
  const UI=storyUI(api,{dur:28,stages:[['Uptake',0,.25],['Storage',.25,.45],['Export',.45,.7],['Hepcidin',.7,1]],modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m}});
  let lastSt=-1;
  api.labels=[
    {title:'DCYTB',r:4,pos:()=>DCY[0].position.clone().add(new V3(0,.2,0)),text:'Duodenal cytochrome b, a ferrireductase on the brush border. Vitamin C helps by keeping iron ferrous.'},
    {title:'DMT1',r:4,pos:()=>DMT1[1].position.clone().add(new V3(0,.3,0)),text:'Divalent metal transporter 1 carries Fe²⁺ (and other divalent metals such as lead) into the enterocyte. Its expression rises in iron deficiency.'},
    {title:'Ferritin',r:4,pos:()=>FER[0].g.position.clone(),text:'A 24-subunit protein shell that can hold up to 4500 iron atoms. Serum ferritin reflects body stores but rises with inflammation.'},
    {title:'Ferroportin',r:4,pos:()=>FPN[0].m.visible?FPN[0].m.position.clone():null,text:'The only known cellular iron exporter, on enterocytes, macrophages and hepatocytes. Hepcidin binding causes its internalisation. Ferroportin disease is a dominant form of iron overload.'},
    {title:'Hephaestin',r:4,pos:()=>HEPH[1].position.clone(),text:'A copper-dependent ferroxidase that converts Fe²⁺ to Fe³⁺ for loading onto transferrin (ceruloplasmin does the same in plasma). Copper deficiency can cause iron-deficient anaemia.'},
    {title:'Transferrin',r:5,pos:()=>TF[3].g.position.clone(),text:'Carries two Fe³⁺ per molecule to cells with transferrin receptor 1, mainly erythroblasts. TIBC is a measure of transferrin.'},
    {title:'Hepcidin',r:5,pos:()=>{const h=HEP[0];return h.m.visible?h.m.position.clone():null},text:'A 25-amino-acid peptide from the liver. Raised by iron and IL-6; lowered by iron deficiency, hypoxia and erythroferrone from active erythropoiesis (why iron overload develops in thalassaemia).'},
    {title:'Brush border',r:6,pos:()=>new V3(-3.3,HY+.6,.5),text:'Microvilli of the duodenal enterocyte, where nearly all dietary iron is absorbed. Coeliac disease and duodenal surgery reduce absorption.'}];
  api.labels.forEach(L=>L.kicker='Structure');
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=1.3;p.bloom=.2},tick(dt,now){UI.update(dt);const t=UI.t,M=MD[mode];
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.4)}
    // ferroportin: hepcidin binding removes it
    const hepU=ease(seg(t,.72,.92));const lost=n=>mode==='acd'?(n<3?1:hepU):mode==='normal'?(n===0?hepU:0):0;
    FPN.forEach((f,i)=>{const L=lost(i);f.m.visible=L<.98;f.m.position.copy(f.p).add(new V3(0,L*1.2,0));f.m.scale.set(1-L*.6,1.9*(1-L*.6),1-L*.6);HEPH[i].visible=true});
    HEP.forEach((h,i)=>{const show=M.hep>0&&(mode==='acd'?i<8:i<3);h.m.visible=show&&t>.7;if(!h.m.visible)return;const f=FPN[h.f];const u=ease(seg(t,.7+h.dl,.8+h.dl));h.m.position.lerpVectors(h.from,f.p.clone().add(new V3(.1,-.25,0)),u);if(lost(h.f)>0)h.m.position.y=lerp(h.m.position.y,f.m.position.y-.2,lost(h.f));h.m.rotation.set(now+i,now*.8,0)});
    const expOK=i=>{const open=FPN.filter((f,k)=>lost(k)<.5).length;return open>0};
    // iron atoms
    for(let i=0;i<NI;i++){const F=FE[i];const s=F.s/M.flux,store=F.r<M.store;let p=null,c=C3;const tau=t-s;
      if(tau>0){const d=DMT1[F.d].position,dc=DCY[F.c].position,fer=FER[F.fer].g.position,fp=FPN[F.fpn%4].p;
        if(tau<.05){p=new V3(F.x0,7,F.z0).lerp(dc.clone().add(new V3(0,.3,0)),ease(tau/.05))}
        else if(tau<.08){p=dc.clone().add(new V3(0,.3,0)).lerp(d.clone().add(new V3(0,.4,0)),ease((tau-.05)/.03));c=C2}
        else if(tau<.13){p=d.clone().add(new V3(0,.4,0)).lerp(d.clone().add(new V3(F.r-.5,-1.3,0)),ease((tau-.08)/.05));c=C2}
        else if(store||!expOK(i)){if(tau<.2){p=d.clone().add(new V3(F.r-.5,-1.3,0)).lerp(fer,ease((tau-.13)/.07));c=C2}else p=null}
        else if(tau<.22){p=d.clone().add(new V3(F.r-.5,-1.3,0)).lerp(fp.clone().add(new V3(0,.3,0)),ease((tau-.13)/.09));c=C2}
        else if(tau<.26){p=fp.clone().add(new V3(0,.3,0)).lerp(new V3(fp.x,-4.6,fp.z),ease((tau-.22)/.04));c=tau>.24?C3:C2}
        else if(tau<.5){p=new V3(fp.x+(tau-.26)*30,-4.6-Math.min(.4,(tau-.26)*4),fp.z);c=C3;if(p.x>12)p=null}}
      if(p){dum.position.copy(p);dum.scale.setScalar(1)}else{dum.position.set(0,-80,0);dum.scale.setScalar(0)}dum.updateMatrix();feI.setMatrixAt(i,dum.matrix);feI.setColorAt(i,c)}
    feI.instanceMatrix.needsUpdate=true;if(feI.instanceColor)feI.instanceColor.needsUpdate=true;
    FER.forEach((f,i)=>{const fill=M.core*(.5+.5*ease(seg(t,.15,.5)));f.co.scale.setScalar(Math.max(.15,fill));f.g.rotation.y=now*.2+i});
    TF.forEach((f,i)=>{const x=((now*1.4+f.ph*2)%26)-13;f.g.position.set(x,-5.3+f.y*.6,f.z*.6);f.g.rotation.set(now*.3+i,now*.2,0);f.f1.visible=((i*7)%10)/10<M.sat;f.f2.visible=((i*3+5)%10)/10<M.sat});
    for(let i=0;i<6;i++){const x=((now*1.1+i*4.4)%26)-13;dum.position.set(x,-5.3+Math.sin(i)*.5,Math.cos(i*2)*.5);dum.rotation.set(now*.4+i,i,0);dum.scale.setScalar(.25);dum.updateMatrix();rbcI.setMatrixAt(i,dum.matrix)}rbcI.instanceMatrix.needsUpdate=true}}}

function buildFib(api){
  const{scene,ren}=api;const BG=0x0d0a12;ren.setClearColor(BG);scene.fog=new T.Fog(BG,15,38);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xfff0ea,0x24141c,.6));const k1=new T.DirectionalLight(0xfff0e0,2.3);k1.position.set(5,9,7);scene.add(k1);const k2=new T.DirectionalLight(0x8fb0ff,1.3);k2.position.set(-7,2,-6);scene.add(k2);
  const R=rng(97),dum=new T.Object3D(),col=new T.Color(),tmp=new V3();
  const EY=-4.6;
  // endothelium: a floor of bulging endothelial cells
  const bump=noiseTex(256,9,1400);bump.repeat.set(5,5);
  const floor=new T.Mesh(new T.PlaneGeometry(60,40,1,1).rotateX(-Math.PI/2),new T.MeshPhysicalMaterial({color:0x8a3c44,roughness:.6,sheen:.5,sheenColor:new T.Color(0xffb0a0),bumpMap:bump,bumpScale:1}));floor.position.y=EY-.25;scene.add(floor);
  const NEC=46,ec=new T.InstancedMesh(new T.SphereGeometry(1,32,16),rimify(new T.MeshPhysicalMaterial({color:0xb4606a,roughness:.5,sheen:.6,sheenColor:new T.Color(0xffc4b4),bumpMap:bump,bumpScale:.8}),0xff9aa4,.3,3),NEC);
  for(let i=0;i<NEC;i++){const x=(i%9-4)*3.2+(R()-.5)*1.2+((i/9|0)%2)*1.6,z=((i/9|0)-2.5)*2.4+(R()-.5)*.6;dum.position.set(x,EY-.2,z);dum.rotation.set(0,R()*3,0);dum.scale.set(1.9+R()*.4,.38,1.1+R()*.3);dum.updateMatrix();ec.setMatrixAt(i,dum.matrix)}scene.add(ec);
  // fibrin network: nodes and fibres (each fibre = two halves so a cut can recoil)
  const NN=78,nodes=[];while(nodes.length<NN){const p=new V3((R()-.5)*2,(R()-.5)*2,(R()-.5)*2);if(p.lengthSq()>1)continue;p.multiply(new V3(6.6,2.7,3.8));p.y+=.2;nodes.push(p)}
  const E=[],seen=new Set();nodes.forEach((a,i)=>{const d=nodes.map((b,j)=>[a.distanceTo(b),j]).sort((x,y)=>x[0]-y[0]);for(let k=1;k<=3;k++){const j=d[k][1],key=Math.min(i,j)+'_'+Math.max(i,j);if(seen.has(key))continue;seen.add(key);const b=nodes[j];const m=a.clone().lerp(b,.5).add(new V3((R()-.5)*.5,(R()-.5)*.5,(R()-.5)*.5));const dir=b.clone().sub(a).normalize();let nrm=new V3(0,1,0).cross(dir);if(nrm.lengthSq()<.01)nrm.set(1,0,0);nrm.normalize();E.push({a,b,m,nrm,bi:nrm.clone().cross(dir).normalize(),r:R()})}});
  const NE=E.length;
  const fibBump=noiseTex(128,12,500);fibBump.wrapS=fibBump.wrapT=T.RepeatWrapping;fibBump.repeat.set(1,6);
  const fibG=new T.CylinderGeometry(.05,.05,1,10,6,true).translate(0,.5,0);
  const fibM=rimify(new T.MeshPhysicalMaterial({color:0xe6dcc4,roughness:.42,sheen:.7,sheenColor:new T.Color(0xfff6e2),bumpMap:fibBump,bumpScale:2,envMapIntensity:.8}),0xffe9b8,.35,2.5);
  const halves=new T.InstancedMesh(fibG,fibM,NE*2);halves.frustumCulled=false;scene.add(halves);
  const knots=new T.InstancedMesh(new T.IcosahedronGeometry(.085,2),fibM,NN);nodes.forEach((p,i)=>{dum.position.copy(p);dum.rotation.set(0,0,0);dum.scale.setScalar(1+R()*.4);dum.updateMatrix();knots.setMatrixAt(i,dum.matrix)});scene.add(knots);
  // trapped red cells
  const NR=13,rbcI=new T.InstancedMesh(rbcGeo(32,20,'disc'),rimify(new T.MeshPhysicalMaterial({color:0xa30f1c,roughness:.4,sheen:.6,sheenColor:new T.Color(0xff6a6a)}),0xff4a4a,.4,3),NR);rbcI.frustumCulled=false;scene.add(rbcI);
  const RB=[];for(let i=0;i<NR;i++){const p=new V3((R()-.5)*9,(R()-.5)*3.2,(R()-.5)*4.4);RB.push({p,rot:new T.Euler(R()*3,R()*3,R()*3),v:p.clone().setY(p.y*.3+1.2).normalize()})}
  // molecules (instanced, white vertex colours tinted per instance)
  const IM=(g,c,em)=>{const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.35,envMapIntensity:.8,color:c,emissive:em||0x000000}),NE);m.frustumCulled=false;scene.add(m);return m};
  const W=[1,1,1];
  const plgI=IM(molGeo(7,71,W,.17),0x4a86ff),tpaI=IM(molGeo(5,72,W,.16),0x3fdc84),plmI=IM(molGeo(7,71,W,.17),0xff4f9a,0xa0104a),paiI=IM(molGeo(5,73,W,.15),0xffa21e),apI=IM(molGeo(6,74,W,.16),0xb06cff);
  const txaI=new T.InstancedMesh(new T.SphereGeometry(.07,8,6),new T.MeshStandardMaterial({color:0xffffff,emissive:0x9ae8ff,emissiveIntensity:1.6}),NE*2);txaI.frustumCulled=false;scene.add(txaI);
  const ddG=mergeGeos([Object.assign(new T.SphereGeometry(.2,14,10).translate(-.3,0,0),{userData:{col:[1,.85,.5]}}),Object.assign(new T.SphereGeometry(.2,14,10).translate(.3,0,0),{userData:{col:[1,.85,.5]}}),Object.assign(new T.SphereGeometry(.14,12,8),{userData:{col:[.95,.6,.3]}}),Object.assign(new T.CylinderGeometry(.06,.06,.6,8).rotateZ(Math.PI/2),{userData:{col:[1,.8,.5]}})]);
  const ddI=new T.InstancedMesh(ddG,new T.MeshStandardMaterial({vertexColors:true,roughness:.35,emissive:0x3a2008}),NE);ddI.frustumCulled=false;scene.add(ddI);
  // per-fibre schedule
  const order=E.map((e,i)=>i).sort((x,y)=>E[x].r-E[y].r);const rank=new Array(NE);order.forEach((k,i)=>rank[k]=i/NE);
  E.forEach(e=>{const ang=R()*6.28;e.plgFrom=new V3(Math.cos(ang)*14,(R()-.3)*6,Math.sin(ang)*9);e.tpaFrom=new V3((R()-.5)*16,EY+.2,(R()-.5)*10);e.paiFrom=new V3((R()-.5)*18,EY+.3+R()*2,(R()-.5)*12);e.apFrom=new V3(Math.cos(ang+2)*13,(R()-.2)*5,Math.sin(ang+2)*9);e.dv=e.m.clone().normalize().add(new V3((R()-.5)*.6,.3+R()*.4,(R()-.5)*.6)).normalize();e.j=R()});
  let mode='normal';
  const MD={normal:{cut:.45,mol:.22,t0:.45,t1:.78,pai:.12},txa:{cut:.03,mol:.3,t0:.5,t1:.78,pai:.12},tpa:{cut:.92,mol:.4,t0:.28,t1:.62,pai:.05},pai:{cut:.06,mol:.3,t0:.5,t1:.78,pai:.85}};
  const MODES={normal:{name:'Normal',caps:[
      'A fibrin clot: cross-linked fibrin fibres hold red cells in place. Plasminogen and tPA both have binding sites for fibrin, so the clot itself is where fibrinolysis happens.',
      'Endothelium releases tissue plasminogen activator (tPA, green). Plasminogen (blue) binds lysine residues on fibrin through its kringle domains, next to tPA. On fibrin, tPA converts plasminogen to plasmin (pink) hundreds of times faster than in plasma.',
      'Plasmin cuts fibrin. The fibres recoil, red cells are freed, and the cross-linked fragments released include D-dimer (gold): proof that cross-linked fibrin has been broken down.',
      'Free tPA is mopped up by PAI-1 (orange) and free plasmin by α2-antiplasmin (violet), within seconds. So lysis stays local to the clot and circulating fibrinogen is spared.']},
    txa:{name:'Tranexamic acid',title:'Tranexamic acid',info:'Tranexamic acid is a lysine analogue. It fills the lysine-binding sites on plasminogen so it cannot attach to fibrin, and very little plasmin forms on the clot. Used in trauma (within 3 hours), postpartum haemorrhage, menorrhagia, dental bleeding in haemophilia and surgery.',caps:[null,'Tranexamic acid (white dots) occupies the lysine-binding sites of plasminogen, so plasminogen cannot settle on fibrin.','Without plasminogen on the fibre, tPA has nothing to activate: the clot stays intact.',null]},
    tpa:{name:'Thrombolysis (alteplase)',title:'Thrombolytic therapy',info:'Recombinant tPA (alteplase, tenecteplase) floods the clot with activator, so lysis is fast and complete. Used in acute ischaemic stroke, massive pulmonary embolism and, where PCI is unavailable, myocardial infarction. The main risk is bleeding, including intracranial haemorrhage.',caps:[null,'A bolus of alteplase saturates the clot with tPA, so plasmin forms everywhere at once.','Almost every fibre is cut and D-dimer rises steeply; some plasmin escapes and also digests fibrinogen.','There is too much tPA for PAI-1 to neutralise, which is why bleeding is the main complication.']},
    pai:{name:'High PAI-1',title:'Raised PAI-1',info:'PAI-1 rises in obesity and metabolic syndrome, sepsis, pregnancy and with some malignancies. Too much PAI-1 neutralises tPA before it reaches fibrin, so clots resist lysis: a thrombotic tendency. Rare PAI-1 deficiency does the opposite and causes delayed bleeding after trauma or surgery.',caps:[null,'Excess PAI-1 (orange) captures tPA in plasma before it reaches the clot.','Very little plasmin forms and only a few fibres are cut: the clot persists.',null]}};
  ['txa','tpa','pai'].forEach(k=>MODES[k].caps=MODES[k].caps.map((c,i)=>c||MODES.normal.caps[i]));
  const first=order[0];
  const VIEWS=[{tx:new V3(0,0,0),r:14,ph:1.2,th:.5},{tx:E[first].m.clone(),r:5.5,ph:1.15,th:.7},{tx:new V3(0,0,0),r:10.5,ph:1.2,th:.2},{tx:new V3(0,-.5,0),r:15,ph:1.15,th:-.3}];
  const UI=storyUI(api,{dur:26,stages:[['Fibrin clot',0,.2],['Activation',.2,.45],['Lysis',.45,.8],['Control',.8,1]],modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m}});
  let lastSt=-1;
  const cur={plg:[],tpa:[],plm:[],pai:[],ap:[],dd:[]};
  const pick=(arr,i0)=>{for(let k=0;k<NE;k++){const i=order[(k+(i0||0))%NE];if(arr[i])return arr[i].clone()}return null};
  api.labels=[
    {title:'Fibrin',r:6,pos:()=>E[order[NE-1]].m.clone(),text:'Cross-linked by factor XIIIa, fibrin forms the scaffold of the clot. Its lysine residues are the docking sites for plasminogen and tPA.'},
    {title:'tPA',r:4.5,pos:()=>pick(cur.tpa,2),text:'Tissue plasminogen activator, released by endothelium (exercise, stress, venous occlusion, DDAVP). Weak in plasma, highly active on fibrin. Urokinase (uPA) is the other activator, mainly in tissues and urine.'},
    {title:'Plasminogen',r:4.5,pos:()=>pick(cur.plg,1),text:'A liver-made zymogen whose kringle domains bind lysine on fibrin. It is incorporated into the clot as it forms.'},
    {title:'Plasmin',r:4.5,pos:()=>pick(cur.plm),text:'A serine protease that cleaves fibrin (and fibrinogen, factors V and VIII). Bound to fibrin it is shielded from α2-antiplasmin.'},
    {title:'D-dimer',r:5,pos:()=>pick(cur.dd),text:'A fragment with two D domains joined by a factor XIIIa cross-link, so it comes only from cross-linked fibrin. A normal D-dimer helps exclude VTE when pre-test probability is low; it is raised in DIC, pregnancy, malignancy, infection and old age.'},
    {title:'PAI-1',r:4.5,pos:()=>pick(cur.pai),text:'Plasminogen activator inhibitor 1, from endothelium and platelets, is the main brake on tPA. It is an acute-phase reactant.'},
    {title:'α2-antiplasmin',r:4.5,pos:()=>pick(cur.ap),text:'Neutralises free plasmin within a fraction of a second. Factor XIIIa cross-links it into fibrin, protecting the clot. Deficiency causes a bleeding disorder.'},
    {title:'Endothelium',r:7,pos:()=>new V3(-6,EY+.3,2),text:'Endothelial cells release tPA and PAI-1 and regulate the balance between clot formation and removal.'}];
  api.labels.forEach(L=>L.kicker='Fibrinolysis');
  const hide=(I,i)=>{dum.position.set(0,-90,0);dum.scale.setScalar(0);dum.updateMatrix();I.setMatrixAt(i,dum.matrix)};
  const put=(I,i,p,s,rx,ry)=>{dum.position.copy(p);dum.rotation.set(rx||0,ry||0,0);dum.scale.setScalar(s*.8);dum.updateMatrix();I.setMatrixAt(i,dum.matrix)};
  const dir=new V3(),q=new T.Quaternion();
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=1.25;p.bloom=.14},tick(dt,now){UI.update(dt);const t=UI.t,M=MD[mode];
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.4)}
    let freed=0;
    for(let i=0;i<NE;i++){const e=E[i],cutting=rank[i]<M.cut,tc=cutting?lerp(M.t0,M.t1,rank[i]/Math.max(M.cut,.001)):9;
      const blocked=!cutting&&(mode==='pai'?rank[i]<.8:false);
      const wob=new V3(Math.sin(now*1.3+i),Math.cos(now*1.1+i*1.7),Math.sin(now*.9+i*.6)).multiplyScalar(.06);
      const active=rank[i]<M.mol;
      const ta=(cutting?tc:lerp(M.t0,M.t1,rank[i]))-.22;
      const site=e.m.clone().addScaledVector(e.nrm,.32),site2=e.m.clone().addScaledVector(e.bi,.34);
      // fibre halves
      const rec=ease(seg(t,tc,tc+.06));if(t>=tc)freed++;
      [[e.a,1],[e.b,-1]].forEach(([s,sg],h)=>{const m2=e.m;dir.subVectors(m2,s);const L=dir.length();dir.normalize();q.setFromUnitVectors(UP,dir);dum.position.copy(s);dum.quaternion.copy(q);dum.scale.set(1,L*(1-.62*rec),1);dum.updateMatrix();halves.setMatrixAt(i*2+h,dum.matrix)});
      // plasminogen
      cur.plg[i]=cur.plm[i]=cur.tpa[i]=cur.pai[i]=cur.ap[i]=cur.dd[i]=null;
      if(active&&t>ta){const u=ease(seg(t,ta,ta+.1));let p;
        if(mode==='txa'){const back=seg(t,ta+.1,ta+.3);p=e.plgFrom.clone().lerp(site,u*.82-back*.5);p.add(wob.clone().multiplyScalar(4))}
        else p=e.plgFrom.clone().lerp(site,u).add(wob);
        const conv=cutting?seg(t,tc-.07,tc-.03):0;
        if(conv<1){put(plgI,i,p,1,now*.3+i,i);cur.plg[i]=p}else hide(plgI,i);
        if(conv>0){let pp=p.clone();if(t>tc+.02)pp.addScaledVector(e.dv,Math.min(1.5,(t-tc-.02)*14));const ap0=Math.max(tc+.08,.8+e.j*.06),fade=ease(seg(t,ap0+.06,ap0+.1));
          if(fade<1){put(plmI,i,pp,(.6+.4*conv)*(1+.15*Math.sin(now*9+i))*(1-fade),now*.6+i,i);cur.plm[i]=fade<.5?pp:null}else hide(plmI,i);
          if(t>ap0&&fade<1){const ua=ease(seg(t,ap0,ap0+.06));const ap=e.apFrom.clone().lerp(pp.clone().add(new V3(.35,.1,0)),ua);put(apI,i,ap,1-fade,now*.4,i);cur.ap[i]=fade<.5?ap:null}else hide(apI,i)}
        else{hide(plmI,i);hide(apI,i)}
        // TXA molecules on plasminogen
        if(mode==='txa'&&conv<1){put(txaI,i*2,p.clone().add(new V3(.2,.18,0)),1);put(txaI,i*2+1,p.clone().add(new V3(-.15,.22,.12)),1)}else{hide(txaI,i*2);hide(txaI,i*2+1)}
      }else{hide(plgI,i);hide(plmI,i);hide(apI,i);hide(txaI,i*2);hide(txaI,i*2+1)}
      // tPA (from endothelium) and PAI-1
      const tt=ta+.02,inter=mode==='pai'?!cutting&&active:false;
      if(active&&t>tt){const u=ease(seg(t,tt,tt+.11));let p;
        if(inter){const meet=e.tpaFrom.clone().lerp(site2,.45);p=e.tpaFrom.clone().lerp(site2,.45*u);if(u>=1)p=meet.clone().add(new V3(0,-(t-tt-.11)*6,0));const up=ease(seg(t,tt,tt+.11));const pa=e.paiFrom.clone().lerp(meet.clone().add(new V3(.3,0,0)),up);if(u>=1)pa.y=p.y;put(paiI,i,pa,1,now*.5,i);cur.pai[i]=pa}
        else{p=e.tpaFrom.clone().lerp(site2,u).add(wob);
          // late PAI-1 capture of tPA leaving the clot
          const tl=Math.max(tc+.04,.82+e.j*.06);if(rank[i]<M.pai*3&&t>tl){const ul=ease(seg(t,tl,tl+.06));const pa=e.paiFrom.clone().lerp(p.clone().add(new V3(.3,.05,0)),ul);put(paiI,i,pa,1,now*.5,i);cur.pai[i]=pa;if(ul>=1){p.addScaledVector(new V3(0,1,0),(t-tl-.06)*5);pa.y=p.y;put(paiI,i,pa,1,now*.5,i)}}else hide(paiI,i)}
        if(p.y>9||p.y<EY-1){hide(tpaI,i);hide(paiI,i)}else{put(tpaI,i,p,1,now*.4+i,i*.7);cur.tpa[i]=p}}
      else{hide(tpaI,i);hide(paiI,i)}
      // D-dimer released at the cut
      if(t>tc){const k=t-tc,dp=e.m.clone().addScaledVector(e.dv,k*16);const s=Math.min(1,k*30)*(1-ease(seg(k,.18,.26)));if(s>0){put(ddI,i,dp,s,now*.7+i,now*.5);cur.dd[i]=k<.12?dp:null}else hide(ddI,i)}else hide(ddI,i);
    }
    [halves,plgI,tpaI,plmI,paiI,apI,ddI,txaI].forEach(I=>I.instanceMatrix.needsUpdate=true);
    // red cells drift free when most of the clot is lysed
    const lib=ease(Math.min(1,freed/NE*1.5)),rt=Math.max(0,t-.55);
    RB.forEach((b,i)=>{const p=b.p.clone().addScaledVector(b.v,Math.min(4,lib*rt*12));dum.position.copy(p);dum.rotation.set(b.rot.x+now*.1*lib,b.rot.y,b.rot.z);dum.scale.setScalar(.19);dum.updateMatrix();rbcI.setMatrixAt(i,dum.matrix)});rbcI.instanceMatrix.needsUpdate=true}}}

function buildPnh(api){
  const{scene,ren}=api;const BG=0x0b0c16;ren.setClearColor(BG);scene.fog=new T.Fog(BG,14,44);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xf2f0ff,0x2a1018,.6));const k1=new T.DirectionalLight(0xfff0e6,2.3);k1.position.set(4,10,6);scene.add(k1);const k2=new T.DirectionalLight(0x90b0ff,1.4);k2.position.set(-6,3,-7);scene.add(k2);
  const R=rng(131),dum=new T.Object3D(),tmp=new V3();
  const RC=11,CC=new V3(0,-RC,0);
  const onS=(x,z,lift)=>{const y=Math.sqrt(Math.max(0,RC*RC-x*x-z*z))-RC;const n=new V3(x,y+RC,z).normalize();return{p:new V3(x,y,z).addScaledVector(n,lift||0),n}};
  const basis=n=>{let a=new V3(1,0,0).cross(n);if(a.lengthSq()<.01)a.set(0,0,1);a.normalize();return[a,n.clone().cross(a).normalize()]};
  const bump=noiseTex(256,17,1600);bump.repeat.set(8,8);
  const memM=rimify(new T.MeshPhysicalMaterial({color:0xb4232f,roughness:.45,sheen:.7,sheenColor:new T.Color(0xff8a8a),bumpMap:bump,bumpScale:1.4,clearcoat:.25,clearcoatRoughness:.5}),0xff6a70,.4,2.8);
  const mem=new T.Mesh(new T.SphereGeometry(RC,128,80),memM);mem.position.copy(CC);scene.add(mem);
  {const bg=new T.InstancedMesh(rbcGeo(40,24,'disc'),rimify(new T.MeshPhysicalMaterial({color:0x8a1420,roughness:.45,sheen:.6,sheenColor:new T.Color(0xff6a6a)}),0xff4a4a,.45,3),9);for(let i=0;i<9;i++){const a=i/9*6.283+R()*.4,el=.15+R()*.7;dum.position.set(Math.cos(a)*Math.cos(el)*24,Math.sin(el)*16-2,Math.sin(a)*Math.cos(el)*24);dum.rotation.set(R()*3,R()*3,R()*3);dum.scale.setScalar(.9+R()*.4);dum.updateMatrix();bg.setMatrixAt(i,dum.matrix)}scene.add(bg)}
  const C_RED=new T.Color(0xb4232f),C_GHOST=new T.Color(0xd9a0a4);
  const MOL=(n,seed,sz,c,em)=>{const g=molGeo(n,seed,[1,1,1],sz);return()=>new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.38,envMapIntensity:.85,color:c,emissive:em||0}))};
  const scatter=(n,rad,minD,avoid)=>{const out=[];let g=0;while(out.length<n&&g++<4000){const a=R()*6.283,r=Math.sqrt(R())*rad;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(out.concat(avoid||[]).some(q=>Math.hypot(q[0]-x,q[1]-z)<minD))continue;out.push([x,z])}return out};
  // MAC pore sites first, so other molecules keep clear of them
  const SITES=[[0,0],[2.6,1.4],[-2.4,1.9],[1.2,-2.8],[-2.8,-1.6]];
  // transmembrane proteins present in every cell (band 3, glycophorins)
  const tmM=MOL(6,140,.17,0x9aa0b4);scatter(16,7,1.2,SITES).forEach(([x,z])=>{const s=onS(x,z,.08);const m=tmM();m.position.copy(s.p);m.quaternion.setFromUnitVectors(UP,s.n);m.scale.set(1,1.4,1);scene.add(m)});
  // GPI-anchored proteins: a glycolipid stalk plus the protein
  const gpiM=new T.MeshStandardMaterial({color:0xffe9a8,emissive:0x2a2000,roughness:.4});
  const stalk=(s,h,seed)=>{const r=rng(seed),[a,b]=basis(s.n),pts=[];for(let i=0;i<=6;i++){const u=i/6;pts.push(s.p.clone().addScaledVector(s.n,u*h).addScaledVector(a,Math.sin(u*5+seed)*.06).addScaledVector(b,Math.cos(u*4+seed)*.06))}return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.035,6),gpiM)};
  const anchorM=new T.MeshStandardMaterial({color:0xffd27a,emissive:0x3a2800,roughness:.35});
  const used=SITES.slice();
  const cd55Pos=scatter(9,6.5,1.1,used);used.push(...cd55Pos);const cd59Pos=scatter(11,6.5,1,used);used.push(...cd59Pos);
  const scrM=new T.MeshStandardMaterial({color:0x2ec4c8,roughness:.35,envMapIntensity:.9});
  const CD55=cd55Pos.map(([x,z],i)=>{const s=onS(x,z,0),g=new T.Group();g.add(stalk(s,.5,i*3));const an=new T.Mesh(new T.SphereGeometry(.07,10,8),anchorM);an.position.copy(s.p);g.add(an);
    let p=s.p.clone().addScaledVector(s.n,.55);const d=s.n.clone().add(new V3((R()-.5)*.5,0,(R()-.5)*.5)).normalize();for(let k=0;k<4;k++){const b=new T.Mesh(new T.SphereGeometry(.15,16,12),scrM);b.scale.set(.85,1.25,.85);b.position.copy(p);b.quaternion.setFromUnitVectors(UP,d);g.add(b);p=p.clone().addScaledVector(d,.32)}
    scene.add(g);return{g,top:p,s}});
  const cd59M=MOL(4,150,.15,0x5fe06a);
  const CD59=cd59Pos.map(([x,z],i)=>{const s=onS(x,z,0),g=new T.Group();g.add(stalk(s,.4,i*5+1));const an=new T.Mesh(new T.SphereGeometry(.07,10,8),anchorM);an.position.copy(s.p);g.add(an);const m=cd59M();m.position.copy(s.p).addScaledVector(s.n,.55);g.add(m);scene.add(g);return{g,m,s,home:m.position.clone()}});
  // C3b deposits
  const NC3=40,c3I=new T.InstancedMesh(molGeo(6,160,[1,1,1],.12),new T.MeshStandardMaterial({vertexColors:true,roughness:.38,color:0xff9a2e,emissive:0x2a1000}),NC3);c3I.frustumCulled=false;scene.add(c3I);
  const C3=scatter(NC3,6.2,.5,SITES.concat(SITES.map(([x,z])=>[x+.6,z+.6]),SITES.map(([x,z])=>[x-.6,z-.6]))).map(([x,z])=>{const s=onS(x,z,.2);const near=CD55.reduce((b,c)=>Math.min(b,Math.hypot(c.s.p.x-x,c.s.p.z-z)),99);return{s,from:s.p.clone().addScaledVector(s.n,9).add(new V3((R()-.5)*6,0,(R()-.5)*6)),t0:.2+R()*.2,near,j:R()}});
  // inhibitor dots for the proximal-inhibitor mode
  const inhI=new T.InstancedMesh(new T.SphereGeometry(.09,8,6),new T.MeshStandardMaterial({color:0xffffff,emissive:0x8ae0ff,emissiveIntensity:1.8}),NC3);inhI.frustumCulled=false;scene.add(inhI);
  // MAC: C5b-8 complex and a ring of C9 at each site
  const C5=[MOL(5,170,.2,0xc46a2a),MOL(4,171,.17,0xd4b04a),MOL(4,172,.17,0x8a6ad8),MOL(5,173,.18,0xd85a8a)];
  const NC9=16,c9I=new T.InstancedMesh(new T.CapsuleGeometry(.085,.62,4,10),new T.MeshPhysicalMaterial({color:0xe8e4ff,roughness:.3,clearcoat:.6,envMapIntensity:1}),SITES.length*NC9);c9I.frustumCulled=false;scene.add(c9I);
  const abG=mergeGeos([Object.assign(new T.CapsuleGeometry(.08,.5,4,8).translate(0,-.25,0),{userData:{col:[.85,.88,1]}}),Object.assign(new T.CapsuleGeometry(.08,.45,4,8).rotateZ(.7).translate(-.17,.17,0),{userData:{col:[.75,.8,1]}}),Object.assign(new T.CapsuleGeometry(.08,.45,4,8).rotateZ(-.7).translate(.17,.17,0),{userData:{col:[.75,.8,1]}})]);
  const abM=new T.MeshStandardMaterial({vertexColors:true,roughness:.3,envMapIntensity:1});
  const MAC=SITES.map(([x,z],k)=>{const s=onS(x,z,0),[a,b]=basis(s.n),g=new T.Group();const parts=C5.map((f,i)=>{const m=f();m.position.set((i%2-.5)*.32,(i>>1)*.3,0);g.add(m);return m});scene.add(g);
    const ab=new T.Mesh(abG,abM);ab.scale.setScalar(1.6);scene.add(ab);
    const from=s.p.clone().addScaledVector(s.n,8).add(new V3((R()-.5)*5,0,(R()-.5)*5));return{s,a,b,g,ab,from,t0:.45+k*.035,cd59:CD59.reduce((best,c)=>c.s.p.distanceTo(s.p)<best.s.p.distanceTo(s.p)?c:best,CD59[0])}});
  // haemoglobin escaping through pores
  const NHB=SITES.length*36,hbI=new T.InstancedMesh(new T.SphereGeometry(.12,12,9),new T.MeshStandardMaterial({color:0xff3040,emissive:0xc0101c,emissiveIntensity:1.4,roughness:.3}),NHB);hbI.frustumCulled=false;scene.add(hbI);
  const HB=[];for(let i=0;i<NHB;i++)HB.push({k:i%SITES.length,ph:R(),dx:(R()-.5)*1.6,dz:(R()-.5)*1.6});
  let mode='normal';
  const MD={normal:{gpi:1,c3:1,c3stay:0,mac:1,ring:0,ecu:0,inh:0},pnh:{gpi:0,c3:1,c3stay:1,mac:1,ring:1,ecu:0,inh:0},ecu:{gpi:0,c3:1,c3stay:1,mac:0,ring:0,ecu:1,inh:0},prox:{gpi:0,c3:0,c3stay:0,mac:0,ring:0,ecu:0,inh:1}};
  const MODES={normal:{name:'Normal red cell',caps:[
      'A normal red cell carries two complement regulators on glycosylphosphatidylinositol (GPI) anchors: CD55 (decay-accelerating factor, teal) and CD59 (membrane inhibitor of reactive lysis, green). Ordinary transmembrane proteins (grey) do not need the anchor.',
      'The alternative pathway ticks over all the time and drops C3b (orange) on every surface. On a normal cell, CD55 breaks up the C3 convertase, so C3b does not build up.',
      'If C5b-8 does insert, CD59 binds it and stops C9 from polymerising: no pore forms.',
      'The membrane stays intact and the cell survives its normal 120 days.']},
    pnh:{name:'PNH',title:'Paroxysmal nocturnal haemoglobinuria',info:'An acquired, somatic PIGA mutation in a haematopoietic stem cell blocks GPI-anchor synthesis, so all its progeny lack CD55 and CD59. Complement lyses the red cells inside vessels: haemoglobinuria, high LDH, absent haptoglobin, a negative DAT, thrombosis, and often marrow failure. Diagnosis is by flow cytometry (FLAER, CD59 on red cells, CD24/CD14 on neutrophils and monocytes).',caps:[
      'A PNH (type III) red cell: the PIGA mutation means no GPI anchor, so CD55 and CD59 are missing. The transmembrane proteins are still there.',
      'With no CD55, C3b keeps landing and amplifying on the surface.',
      'C5 is cleaved, C5b-8 inserts and 12 to 18 C9 molecules polymerise into a ring: the membrane attack complex (MAC), a pore about 10 nm wide.',
      'Haemoglobin pours out through the pores: intravascular haemolysis, haemoglobinuria and free haemoglobin that mops up nitric oxide (dysphagia, abdominal pain, erectile dysfunction, thrombosis).']},
    ecu:{name:'PNH + eculizumab',title:'C5 inhibition (eculizumab, ravulizumab)',info:'A humanised antibody binds C5 and prevents its cleavage, so no MAC forms: intravascular haemolysis and thrombosis fall dramatically. C3b still coats the PNH cells, so some patients keep extravascular haemolysis in the spleen and liver (DAT positive for C3d). Meningococcal vaccination is essential.',caps:[null,'C3b still builds up on the PNH cell, because C5 inhibitors act downstream.','The antibody (Y shape) grips C5 in plasma, so C5b-8 never reaches the membrane.','No pores and no haemoglobin leak. The C3b-coated cells may still be removed in the spleen: extravascular haemolysis.']},
    prox:{name:'PNH + proximal inhibitor',title:'Proximal complement inhibition',info:'Pegcetacoplan (C3 inhibitor), iptacopan (factor B inhibitor) and danicopan (factor D inhibitor) act at the C3 step. They block both C3b coating and the MAC, so they control intravascular and extravascular haemolysis. Breakthrough haemolysis can occur with infection or missed doses.',caps:[null,'The inhibitor (white dots) blocks the C3 step, so C3b does not settle on the membrane.','With no C3 convertase, C5 is not activated and no MAC forms.','The PNH cell survives despite lacking CD55 and CD59.']}};
  ['ecu','prox'].forEach(k=>MODES[k].caps=MODES[k].caps.map((c,i)=>c||MODES.pnh.caps[i]));
  const VIEWS=[{tx:CD55[0].s.p.clone(),r:7.5,ph:1.05,th:.5},{tx:new V3(0,0,0),r:11,ph:.9,th:.3},{tx:MAC[0].s.p.clone().add(new V3(0,.6,0)),r:6.8,ph:.8,th:.6},{tx:new V3(0,1,0),r:11.5,ph:.85,th:.2}];
  const UI=storyUI(api,{dur:26,stages:[['GPI anchors',0,.2],['C3 attack',.2,.45],['Attack complex',.45,.75],['Outcome',.75,1]],modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m}});
  let lastSt=-1;
  api.labels=[
    {title:'CD55 (DAF)',r:4,pos:()=>MD[mode].gpi?CD55[1].top.clone():null,text:'Decay-accelerating factor: four short consensus repeats on a GPI anchor. It dissociates C3 and C5 convertases. Its absence causes the Cromer-null phenotype and CHAPLE disease.'},
    {title:'CD59 (MIRL)',r:4,pos:()=>MD[mode].gpi?CD59[2].m.position.clone():null,text:'Membrane inhibitor of reactive lysis binds C8 and C9 and blocks MAC assembly. It is the more important regulator: inherited CD59 deficiency alone causes a PNH-like illness.'},
    {title:'GPI anchor',r:3.5,pos:()=>MD[mode].gpi?CD59[0].s.p.clone():null,text:'A glycolipid built in the endoplasmic reticulum; PIGA catalyses the first step. More than 20 proteins use it, including CD14, CD16, CD24, CD48 and the FLAER binding site, which is why flow cytometry can detect PNH clones.'},
    {title:'C3b',r:4,pos:()=>{const c=C3.find(c=>c.vis);return c?c.cur.clone():null},text:'Generated continuously by the alternative pathway. It tags surfaces for macrophages (opsonisation) and forms the C3 and C5 convertases.'},
    {title:'MAC (C5b-9)',r:3.8,pos:()=>MAC[0].vis?MAC[0].s.p.clone().addScaledVector(MAC[0].s.n,.5):null,text:'C5b, C6, C7 and C8 insert into the lipid bilayer and recruit a ring of C9 that punches a pore through the membrane.'},
    {title:'Eculizumab',r:4,pos:()=>mode==='ecu'&&MAC[1].ab.visible?MAC[1].ab.position.clone():null,text:'A humanised monoclonal antibody against C5. Ravulizumab is a longer-acting version given every 8 weeks. Both raise the risk of Neisseria infection.'},
    {title:'Haemoglobin',r:5,pos:()=>MAC[0].hb?MAC[0].s.p.clone().addScaledVector(MAC[0].s.n,1.5):null,text:'Free haemoglobin is filtered into urine (dark morning urine), deposits iron in the kidneys (haemosiderinuria) and scavenges nitric oxide.'},
    {title:'Red cell membrane',r:7,pos:()=>onS(-5,4.5,.1).p,text:'The outer leaflet of the red cell. In PNH the cell looks normal on the film; the defect is only seen with flow cytometry.'}];
  api.labels.forEach(L=>L.kicker='Complement');
  const hide=(I,i)=>{dum.position.set(0,-90,0);dum.scale.setScalar(0);dum.updateMatrix();I.setMatrixAt(i,dum.matrix)};
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=1.2;p.bloom=.16},tick(dt,now){UI.update(dt);const t=UI.t,M=MD[mode];
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.4)}
    CD55.forEach(c=>c.g.visible=!!M.gpi);CD59.forEach(c=>c.g.visible=!!M.gpi);
    // C3b
    C3.forEach((c,i)=>{c.vis=false;const t0=c.t0;if(t<t0){hide(c3I,i);hide(inhI,i);return}
      const u=ease(seg(t,t0,t0+.08));let p,s=1;
      if(!M.c3){p=c.from.clone().lerp(c.s.p,.72*u);p.y+=Math.sin(now*1.2+i)*.15;dum.position.copy(p).add(new V3(.18,.15,0));dum.scale.setScalar(1);dum.updateMatrix();inhI.setMatrixAt(i,dum.matrix)}
      else{p=c.from.clone().lerp(c.s.p,u);hide(inhI,i);
        if(!M.c3stay){const d=seg(t,t0+.09,t0+.16);p.addScaledVector(c.s.n,d*3);s=1-ease(d)}}
      if(s<=.01){hide(c3I,i);return}
      dum.position.copy(p);dum.quaternion.setFromUnitVectors(UP,c.s.n);dum.rotateY(i);dum.scale.setScalar(s);dum.updateMatrix();c3I.setMatrixAt(i,dum.matrix);c.cur=p;c.vis=u>=1&&s>.9});
    c3I.instanceMatrix.needsUpdate=true;inhI.instanceMatrix.needsUpdate=true;
    // MAC
    let leak=0;
    MAC.forEach((m,k)=>{m.vis=false;m.hb=false;const t0=m.t0;
      // C5 complex travelling to the membrane (or caught by antibody)
      const u=ease(seg(t,t0,t0+.08));
      if(M.ecu){m.g.visible=t>t0-.05;const hold=m.from.clone().lerp(m.s.p,.7*u);hold.y+=Math.sin(now+k)*.2;m.g.position.copy(hold);m.g.rotation.set(now*.3+k,now*.2,0);m.g.scale.setScalar(.8);m.ab.visible=m.g.visible;m.ab.position.copy(hold).add(new V3(0,.55,0));m.ab.rotation.set(Math.PI,now*.3,0)}
      else{m.ab.visible=false;const show=!!M.mac&&t>t0;m.g.visible=show;if(show){const p=m.from.clone().lerp(m.s.p.clone().addScaledVector(m.s.n,.3).addScaledVector(m.a,.75),u);m.g.position.copy(p);m.g.quaternion.setFromUnitVectors(UP,m.s.n);m.g.scale.setScalar(.75);m.vis=u>=1}}
      // CD59 grabs the complex on a normal cell
      if(mode==='normal'){const c=m.cd59,g=ease(seg(t,t0+.08,t0+.13));c.m.position.copy(c.home).lerp(m.s.p.clone().addScaledVector(m.s.n,.75),g*.85)}
      // C9 ring
      const n9=!M.mac?0:M.ring?Math.floor(NC9*ease(seg(t,t0+.09,t0+.24))):(t>t0+.09?1:0);
      for(let j=0;j<NC9;j++){const id=k*NC9+j;if(j>=n9){hide(c9I,id);continue}const a=j/NC9*6.283,rr=M.ring?.62:.5;const base=m.s.p.clone().addScaledVector(m.a,Math.cos(a)*rr).addScaledVector(m.b,Math.sin(a)*rr);const dn=m.s.n.clone().addScaledVector(m.a,Math.cos(a)*.12).addScaledVector(m.b,Math.sin(a)*.12).normalize();dum.position.copy(base).addScaledVector(m.s.n,.12);dum.quaternion.setFromUnitVectors(UP,dn);const fd=M.ring?1:1-seg(t,t0+.16,t0+.22);dum.scale.setScalar(Math.max(.001,fd));dum.updateMatrix();c9I.setMatrixAt(id,dum.matrix)}
      if(M.ring&&t>t0+.24){m.hb=true;leak+=1}});
    c9I.instanceMatrix.needsUpdate=true;
    // haemoglobin streaming out of pores
    HB.forEach((h,i)=>{const m=MAC[h.k];if(!m.hb){hide(hbI,i);return}const st=t-(m.t0+.24);const u=((st*5+h.ph)%1);if(st*5<h.ph){hide(hbI,i);return}const p=m.s.p.clone().addScaledVector(m.s.n,.2+u*4.5).addScaledVector(m.a,h.dx*u*1.6).addScaledVector(m.b,h.dz*u*1.6);dum.position.copy(p);dum.scale.setScalar(1-u*.5);dum.updateMatrix();hbI.setMatrixAt(i,dum.matrix)});hbI.instanceMatrix.needsUpdate=true;
    // the lysing cell pales
    const pale=M.ring?ease(seg(t,.72,.98))*.7:0;memM.color.copy(C_RED).lerp(C_GHOST,pale);memM.sheenColor.setRGB(1,.54+pale*.3,.54+pale*.3)}}}

/* ================= ENDOTHELIUM ================= */
const ENDO={
 full:{dur:98,stages:[['Barrier',0,.11],['Vasodilators',.11,.26],['Anticoagulant surface',.26,.52],['Fibrinolysis',.52,.63],['Injury',.63,.83],['Procoagulant switch',.83,1]],
  acts:{bar:[0,.11],dil:[.11,.26],at:[.26,.33],tfpi:[.33,.4],tm:[.4,.46,.52],apc:[.46,.52],lys:[.52,.63],inj:[.63,.83,1.01],sw:[.83,1,1.01]},injury:true,
  modes:{normal:{name:'Normal',caps:[
   'Healthy endothelium is a smooth, unbroken lining. It hides the collagen beneath it from the blood. Its glycocalyx carries a negative charge, like platelets, so platelets that drift to the wall are pushed away again.',
   'Endothelial cells release prostacyclin (cyan) and nitric oxide (green). In platelets, prostacyclin raises cyclic AMP and nitric oxide raises cyclic GMP, so calcium stays low and the platelets stay at rest. In smooth muscle the same signals relax the vessel. On the surface, the enzyme CD39 (violet) breaks down ADP (orange) and removes a platelet activator.',
   'The surface is also anticoagulant. Heparan sulphate holds antithrombin (blue), which traps thrombin (red). TFPI (teal) captures factor Xa (yellow) and then shuts down tissue factor with factor VIIa. Thrombin that lands on thrombomodulin (violet) changes its job: it activates protein C, and activated protein C (gold) with protein S destroys factors Va and VIIIa.',
   'Endothelium releases tissue plasminogen activator (green). On fibrin it turns plasminogen into plasmin, which cuts the fibres, so stray fibrin is cleared from the healthy wall. Endothelium also makes PAI-1 (orange), which switches tPA off again.',
   'Now the lining is breached and collagen is exposed. Neighbouring cells release endothelin (red) and the smooth muscle contracts to narrow the vessel. Weibel–Palade bodies empty von Willebrand factor (lilac strings) and P-selectin onto the surface. Von Willebrand factor binds the collagen and catches passing platelets, which stick, activate and pile up. Thrombospondin from the same stores helps them spread and aggregate.',
   'Cells under the breach carry tissue factor (magenta), which starts coagulation: thrombin forms and fibrin (cream) binds the plug together. Activated endothelium shows selectins and other adhesion molecules, so a white cell rolls in and stops. Just beyond the injury, intact cells still make prostacyclin, nitric oxide and thrombomodulin, and that keeps the clot from spreading.']}}},
 ac:{dur:48,stages:[['Antithrombin',0,.25],['TFPI',.25,.5],['Thrombomodulin',.5,.75],['Activated protein C',.75,1]],
  acts:{at:[0,.25],tfpi:[.25,.5],tm:[.5,.75,1.01],apc:[.75,1,1.01]},
  modes:{normal:{name:'Normal',caps:[
   'Heparan sulphate on the glycocalyx works like natural heparin. It holds antithrombin (blue) and speeds it up. Antithrombin traps thrombin (red) and factor Xa in a one-to-one complex, which is carried away and cleared.',
   'Tissue factor pathway inhibitor (teal) sits on the endothelial surface. First it binds factor Xa (yellow). The pair then locks onto tissue factor with factor VIIa, shown here on a microparticle, and the first step of coagulation is shut down.',
   'Thrombomodulin (violet) captures thrombin. Bound thrombin can no longer clot fibrinogen or activate platelets. Instead it activates protein C (white), which the endothelial protein C receptor holds beside it. Activated protein C glows gold.',
   'Activated protein C leaves the wall and joins its cofactor, protein S (pink), on a platelet surface. Together they cut factors Va and VIIIa, and thrombin generation slows down.']},
   fvl:{name:'Factor V Leiden',title:'Factor V Leiden',info:'Factor V Leiden (arginine 506 to glutamine) is the commonest inherited thrombophilia in Europeans. Heterozygotes have about 5 times, and homozygotes 50 times or more, the usual risk of venous thrombosis. Screen with the APC resistance test and confirm by DNA analysis.',caps:[null,null,null,
   'Factor V Leiden: activated protein C cannot cut factor Va at its main site, arginine 506. Factor VIIIa is still destroyed, but factor Va survives and thrombin generation goes on for longer.']},
   pcd:{name:'Protein C deficiency',title:'Protein C deficiency',info:'Heterozygous protein C deficiency causes venous thrombosis and warfarin-induced skin necrosis: protein C has a half-life of only about 8 hours, so it falls before the clotting factors do. Homozygous deficiency causes neonatal purpura fulminans.',caps:[null,null,
   'Protein C deficiency: the receptor beside thrombomodulin is empty. Thrombin still binds thrombomodulin, but there is little protein C to activate.',
   'With no activated protein C, factors Va and VIIIa are not switched off, and thrombin generation continues.']}}},
 vwf:{dur:44,stages:[['Stored',0,.15],['Release',.15,.45],['Platelet capture',.45,.7],['ADAMTS13',.7,1]],acts:{},glass:true,
  modes:{normal:{name:'Normal',caps:[
   'Endothelial cells store von Willebrand factor as very large multimers inside rod-shaped Weibel–Palade bodies (lilac), together with P-selectin.',
   'Thrombin, histamine, adrenaline or desmopressin (red signal) make the bodies fuse with the cell membrane. Ultra-large von Willebrand factor strings unroll into the flowing blood but stay anchored to the cell.',
   'Shear stretches the strings and exposes their A1 domains. Platelets bind through glycoprotein Ib and line up like beads on a string.',
   'ADAMTS13 (green) cuts the stretched strings in the A2 domain. The smaller multimers float away, the platelets are released, and the surface is clean again.']},
   ttp:{name:'TTP (no ADAMTS13)',title:'Thrombotic thrombocytopenic purpura',info:'ADAMTS13 activity is below 10%, from an autoantibody (immune TTP) or an inherited deficiency (Upshaw–Schulman syndrome). The result is thrombocytopenia with microangiopathic haemolysis and organ ischaemia. Treat urgently with plasma exchange, steroids, rituximab and caplacizumab.',caps:[null,null,null,
   'In TTP an antibody (white) blocks ADAMTS13, so the ultra-large strings are not cut. Platelets keep piling onto them and form microthrombi that block small vessels and shear passing red cells into fragments.']}}}};
Object.values(ENDO).forEach(P=>{const n=P.modes.normal.caps;Object.keys(P.modes).forEach(k=>{P.modes[k].caps=P.modes[k].caps.map((c,i)=>c||n[i])})});
function buildEndo(api,pk){
  const PR=ENDO[pk],{scene,ren}=api;const BG=0x0d0a12;ren.setClearColor(BG);scene.fog=new T.Fog(BG,22,50);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xfff0ea,0x24141c,.65));const k1=new T.DirectionalLight(0xfff0e0,2.3);k1.position.set(5,10,8);scene.add(k1);const k2=new T.DirectionalLight(0x8fb0ff,1.2);k2.position.set(-8,3,-6);scene.add(k2);
  const R=rng(211),dum=new T.Object3D(),col=new T.Color(),c2=new T.Color(),OFF=new V3(0,-90,0),dyn=[];
  const inst=(g,m,n,isDyn)=>{const I=new T.InstancedMesh(g,m,n);I.frustumCulled=false;scene.add(I);if(isDyn!==false)dyn.push(I);return I};
  const put=(I,i,p,s,rx,ry,rz)=>{dum.position.copy(p);dum.rotation.set(rx||0,ry||0,rz||0);if(typeof s==='number')dum.scale.setScalar(s);else dum.scale.copy(s);
    // an instance flattened to zero in one axis gives broken normals (NaN), which some Windows GPUs draw as a black blocky patch: hide it instead
    if(Math.min(Math.abs(dum.scale.x),Math.abs(dum.scale.y),Math.abs(dum.scale.z))<1e-4){dum.position.copy(OFF);dum.scale.setScalar(0)}dum.updateMatrix();I.setMatrixAt(i,dum.matrix)};
  const std=(c,em,ei,rough)=>new T.MeshStandardMaterial({color:c,roughness:rough||.35,envMapIntensity:.8,emissive:em||0,emissiveIntensity:ei===undefined?1:ei});
  const mol=(n,seed,sz,c,em,cnt)=>inst(molGeo(n,seed,[1,1,1],sz),new T.MeshStandardMaterial({vertexColors:true,roughness:.35,envMapIntensity:.8,color:c,emissive:em||0}),cnt);
  const dotI=(r,c,em,ei,cnt)=>inst(new T.SphereGeometry(r,10,8),std(c,em,ei),cnt);
  const frac=x=>x-Math.floor(x),v=(x,y,z)=>new V3(x,y,z);
  /* ---- wall: cut-away of endothelium, collagen and smooth muscle ---- */
  const bump=noiseTex(256,9,1400);bump.repeat.set(2,2);
  const CELLS=[];for(let r=0;r<4;r++)for(let c=0;c<9;c++)CELLS.push({p:v((c-4)*3.1+(r%2)*1.55,0,-6+r*2.2),ry:(R()-.5)*.3,sx:1.72+R()*.12,sz:1.22+R()*.1,row:r,used:false,hurt:false});
  const GAP0=v(.6,0,-1.6);let GAP=GAP0.clone();
  if(PR.injury){const h=CELLS.map((c,i)=>[c.p.distanceTo(GAP0),i]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>CELLS[x[1]]);GAP.set(0,0,0);h.forEach(c=>{c.hurt=true;GAP.add(c.p)});GAP.multiplyScalar(1/3)}
  const NEC=CELLS.length;
  const cellM=new T.MeshPhysicalMaterial({color:0xa04c5c,roughness:.55,sheen:.35,sheenColor:new T.Color(0xffc4b4),bumpMap:bump,bumpScale:.6,transparent:!!PR.glass,opacity:PR.glass?.3:1,depthWrite:!PR.glass});
  const cellI=inst(new T.SphereGeometry(1,36,18),cellM,NEC,false),nucI=inst(new T.SphereGeometry(1,20,12),new T.MeshPhysicalMaterial({color:0x7e3a66,roughness:.45,sheen:.5,sheenColor:new T.Color(0xffb0e0)}),NEC,false);
  const top=(c,dx,dz)=>{dx=dx||0;dz=dz||0;return v(c.p.x+dx,.36*Math.sqrt(Math.max(.15,1-dx*dx/(c.sx*c.sx)-dz*dz/(c.sz*c.sz))),c.p.z+dz)};
  const pick=(x,z,reuse)=>{let b=null,bd=1e9;CELLS.forEach(c=>{if(c.hurt||(c.used&&!reuse))return;if(PR.injury&&c.p.distanceTo(GAP)<3.3&&!reuse)return;const d=Math.hypot(c.p.x-x,c.p.z-z);if(d<bd){bd=d;b=c}});b.used=true;return b};
  // glycocalyx
  const HAIR=[];CELLS.forEach((c,ci)=>{for(let k=0;k<11;k++){let dx,dz;do{dx=(R()*2-1)*c.sx;dz=(R()*2-1)*c.sz}while(dx*dx/(c.sx*c.sx)+dz*dz/(c.sz*c.sz)>.72);HAIR.push({c,p:top(c,dx,dz),rx:(R()-.5)*.5,rz:(R()-.5)*.5,h:.8+R()*.5})}});
  const hairI=inst(new T.CylinderGeometry(.016,.022,.34,5).translate(0,.17,0),std(0xa9dcff,0x2a6a9a,.7),HAIR.length,false);
  // subendothelium
  const slab=(w,h,d,x,y,z,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshPhysicalMaterial({color:c,roughness:.75}));m.position.set(x,y,z);scene.add(m);return m};
  slab(28.4,.34,11.6,0,-.78,-1.5,0x6e3646);slab(28.4,.5,13.8,0,-1.95,-.4,0x24121c);
  const NCO=PR.injury?98:80,colI=inst(new T.CylinderGeometry(.06,.06,1,7).rotateZ(Math.PI/2),new T.MeshPhysicalMaterial({color:0xe8dcc0,roughness:.55,sheen:.5,sheenColor:new T.Color(0xfff4dc)}),NCO,false);
  for(let i=0;i<NCO;i++){if(PR.glass)put(colI,i,OFF,0);else if(i<80)put(colI,i,v((R()-.5)*26,-.5+(R()-.5)*.14,-7+R()*11),v(3+R()*3,1,1),0,(R()-.5)*1.2,0);else put(colI,i,v(GAP.x+(R()-.5)*2.2,-.46+(R()-.5)*.1,GAP.z+(R()-.5)*2.6),v(2.2+R()*1.6,1.25,1.25),0,(R()-.5)*2.4,0)}
    const MUS=[];for(let i=0;i<27;i++)for(let k=0;k<3;k++)MUS.push({p:v(-13+i*1.0,-1.38,-5.6+k*4.4+(i%2)*2.2-1),j:R()});
  const musI=inst(new T.SphereGeometry(1,16,10),new T.MeshPhysicalMaterial({color:0xffffff,roughness:.55,sheen:.5,sheenColor:new T.Color(0xffb0a0)}),MUS.length,false);
  const C_MUS=new T.Color(0xb0485a),C_RELAX=new T.Color(0x5f8fe8),C_TIGHT=new T.Color(0xff5a2c);
  /* ---- blood ---- */
  const NR=34,rbcI=inst(rbcGeo(28,18,'disc'),new T.MeshPhysicalMaterial({color:0xa30f1c,roughness:.4,sheen:.6,sheenColor:new T.Color(0xff6a6a)}),NR,false);
  const RB=[];for(let i=0;i<NR;i++)RB.push({x0:R()*28,y:3.3+R()*4.6,z:-7+R()*9.5,sp:1.3+R()*.9,ph:R()*6,rot:[R()*3,R()*3,R()*3]});
  const NP=18,pltI=inst(new T.SphereGeometry(1,20,12),new T.MeshPhysicalMaterial({color:0xffffff,roughness:.4,sheen:.5,sheenColor:new T.Color(0xffffff)}),NP,false);
  const PL=[];for(let i=0;i<NP;i++)PL.push({x0:R()*28,y:1.35+R()*1.5,z:-6.4+R()*7.2,sp:.9+R()*.6,ph:R()*6,j:R()});
  const flow=(o,now)=>v(((o.x0+now*o.sp)%28+28)%28-14,o.y+Math.sin(now*.7+o.ph)*.14,o.z);
  const C_PLT=new T.Color(0xc9b8a6),C_CALM=new T.Color(0x7fb4ff),C_ACT=new T.Color(0xffa63a);
  /* ---- actors ---- */
  const front=CELLS.filter(c=>c.row===3&&!c.hurt),srcUp=CELLS.filter((c,i)=>!c.hurt&&c.row<3&&i%2===0);
  const NPG=44,NNO=44,pgI=dotI(.12,0x58e6ff,0x1fb5ff,1.8,NPG),noI=dotI(.085,0xb8ffb0,0x4dff7a,2,NNO);
  const EM=[];for(let i=0;i<NPG;i++){const down=i%3===0,c=down?front[i%front.length]:srcUp[i%srcUp.length];EM.push({c,down,ph:R(),dx:(R()-.5)*1.8,dz:(R()-.5)*1.2,far:c.p.distanceTo(GAP)>6.5})}
  const cd39C=[[-1.5,-3.8],[4.6,-6],[-4.6,-6],[7.7,-3.8]].map(q=>pick(q[0],q[1],true));
  const knobG=mergeGeos([Object.assign(new T.CylinderGeometry(.035,.035,.3,6).translate(0,.15,0),{userData:{col:[.75,.75,.8]}}),Object.assign(new T.SphereGeometry(.13,12,10).translate(0,.36,0),{userData:{col:[1,1,1]}})]);
  const knobM=(c,em)=>new T.MeshStandardMaterial({vertexColors:true,color:c,emissive:em,emissiveIntensity:.6,roughness:.35});
  const cdI=inst(knobG,knobM(0xb884ff,0x5a2ad0),cd39C.length),adpI=dotI(.1,0xffa040,0xff6a00,1.4,12);
  const ADP=[];for(let i=0;i<12;i++)ADP.push({k:i%cd39C.length,ph:R(),o:v((R()-.5)*3,1.6+R()*1.2,(R()-.5)*2)});
  // antithrombin
  const atC=[[-9,-3.8],[-7.5,-1.6],[-6,-3.8],[-9.1,.6]].map(q=>pick(q[0],q[1]));
  const AT=[];atC.forEach(c=>{AT.push(top(c,-.5,.2).add(v(0,.4,0)));AT.push(top(c,.6,-.3).add(v(0,.4,0)))});
  const atI=mol(6,81,.13,0x4a86ff,0x0a1a60,AT.length),thrI=mol(5,82,.14,0xff3b30,0x7a0a08,12),deadI=mol(5,82,.14,0x8d8790,0,8);
  // TFPI
  const tfC=[[-3,.6],[-4.6,-1.6]].map(q=>pick(q[0],q[1]));const TF=tfC.map(c=>top(c,.1,.1).add(v(0,.34,0)));
  const tfpiI=mol(6,83,.12,0x1fd1b4,0x064a40,2),xaI=mol(4,84,.13,0xffd84a,0x6a4a00,2),mpI=inst(new T.SphereGeometry(.3,18,12),std(0xc98a94,0x200408,1,.6),2),tfkI=dotI(.11,0xff3fb4,0xb00a70,1.2,12),ringI=inst(new T.TorusGeometry(.62,.03,8,36),std(0xffffff,0xbfefff,1.6),2);
  // thrombomodulin, EPCR, protein C
  const tmC=[[6.2,-1.6],[7.7,-3.8],[9.3,-1.6],[7.7,.6]].map(q=>pick(q[0],q[1]));
  const TM=tmC.map(c=>top(c,-.25,0)),EP=tmC.map(c=>top(c,.45,.25));
  const tmI=inst(knobG,knobM(0xa56cff,0x4a1ac0),4),epI=inst(knobG,knobM(0xe8c070,0x6a4a10),4),pcI=mol(4,85,.11,0xf4f4f8,0x303038,4),apcI=mol(4,85,.11,0xffc832,0xd08a00,4),psI=mol(4,86,.11,0xff8ac0,0x7a1a48,4);
  const SUBP=v(6.6,3.0,-2),SUB=[v(-.55,-.36,-.3),v(.5,-.36,.35),v(-.1,-.36,.5),v(.3,-.36,-.5)].map(o=>o.add(SUBP));
  const actPltI=inst(new T.SphereGeometry(1,28,16),new T.MeshPhysicalMaterial({color:0xe6973a,roughness:.45,sheen:.5,sheenColor:new T.Color(0xffe0a0)}),1);
  const vaI=dotI(.17,0xc79bff,0x3a1a80,.8,8),v8I=dotI(.17,0x6fe0e8,0x0a4a58,.8,8);
  // fibrinolysis
  const LC=v(-6.5,2.3,-1.6),FB=[];for(let i=0;i<10;i++){const a=v((R()-.5)*4.6,(R()-.5)*1.5,(R()-.5)*3).add(LC),b=v((R()-.5)*4.6,(R()-.5)*1.5,(R()-.5)*3).add(LC);FB.push({a,b,m:a.clone().lerp(b,.5)})}
  const fibM=new T.MeshPhysicalMaterial({color:0xd9c9a8,roughness:.5,sheen:.6,sheenColor:new T.Color(0xfff4dc)});
  const fibI=inst(new T.CylinderGeometry(.06,.06,1,8).translate(0,.5,0),fibM,20+16),tpaI=mol(5,72,.13,0x3fdc84,0x0a5a2a,8),paiI=mol(5,73,.12,0xffa21e,0x6a3a00,6),plmI=dotI(.1,0xff4f9a,0xa0104a,1.6,10);
  const tpaC=[0,1,2,3,4,5].map(i=>pick(LC.x-3+i*1.3,(i%2?-3.8:-1.6),true));
  // injury
  const etI=dotI(.12,0xff3030,0xff0808,1.8,24),ET=[];for(let i=0;i<24;i++){const c=front[(i*2+1)%front.length];ET.push({c,ph:R(),dx:(R()-.5)*1.6})}
  const near=CELLS.filter(c=>!c.hurt).sort((a,b)=>a.p.distanceTo(GAP)-b.p.distanceTo(GAP));
  const pselC=PR.glass?[]:near.slice(0,6),pselI=inst(knobG,knobM(0xffd0e4,0xff5a9a),14);
  const PSEL=[];pselC.forEach(c=>{PSEL.push(top(c,-.4,.3));PSEL.push(top(c,.5,-.3))});
  const NS=6,NSEG=26,strI=inst(new T.SphereGeometry(.085,10,8),std(0xc9a2ff,0x6a35d0,.9),NS*NSEG);
  const ancC=PR.glass?[[-5,-1.6],[-4.6,-3.8],[-3.3,.6]].map(q=>pick(q[0],q[1])):near.filter(c=>c.p.x<GAP.x-.5).slice(0,3);
  const STR=[];for(let s=0;s<NS;s++){const c=ancC[s%ancC.length];STR.push({c,a:top(c,(s<3?.5:-.3),(s<3?-.35:.4)),ph:R()*6,kc:5+(s%3),zs:(R()-.5)*.5})}
  const strP=(s,k,now,g,cut,out)=>{const S=STR[s],u=k/NSEG;out.copy(S.a);out.x+=k*.26;
    if(PR.injury){const d=ease(c01(k/7));out.y=lerp(S.a.y+.06,-.28+(s%3)*.07,d);out.z+=(GAP.z-S.a.z)*d*.75+S.zs*u*3}else{out.y+=.1+1.5*u*(1-.35*u)+.1*Math.sin(now*1.7+k*.45+S.ph)*u*3;out.z+=S.zs*u*3+.14*Math.sin(now*1.3+k*.4+S.ph)*u*3}
    if(cut>0&&k>S.kc){out.x+=cut*7;out.y+=cut*2.2}return out};
  const wpbI=inst(new T.CapsuleGeometry(.1,.5,4,10).rotateZ(Math.PI/2),std(0xb48cff,0x7a3cf0,1.7),PR.glass?26:1);
  const WPB=[];if(PR.glass){CELLS.forEach((c,ci)=>{const anc=ancC.indexOf(c);const n=anc>=0?4:(ci%3===0?2:0);for(let k=0;k<n;k++)WPB.push({c,anc,o:v((R()<.5?-1:1)*(.55+R()*.35)*c.sx*.75,-.02+(R()-.5)*.1,(R()-.5)*c.sz*1.0),ry:R()*3,j:R()})})}
  const adI=mol(5,91,.13,0x3fdc84,0x0a5a2a,NS),igI=mol(3,92,.1,0xf0f0f4,0x404048,NS),sigI=mol(4,82,.12,0xff3b30,0x7a0a08,6);
  // gap contents
  const SITE=[];for(let i=0;i<9;i++)SITE.push(v(GAP.x+(R()-.5)*2.6,-.12+(i>4?.26:0)+R()*.08,GAP.z+(R()-.5)*2.3));
  const TFK=[];for(let i=0;i<8;i++)TFK.push(v(GAP.x+(R()-.5)*2.8,-.36,GAP.z+(R()-.5)*2.5));
  const F2=[];for(let i=0;i<16;i++){const a=v(GAP.x+(R()-.5)*3.4,-.3+R()*.3,GAP.z+(R()-.5)*3),b=v(GAP.x+(R()-.5)*3.4,.25+R()*.8,GAP.z+(R()-.5)*3);F2.push({a,b})}
  const thpI=dotI(.09,0xff4a3a,0xff1a10,1.8,16),THP=[];for(let i=0;i<16;i++)THP.push({ph:R(),d:v((R()-.5)*2.6,1.4+R()*1.4,(R()-.5)*2.4)});
  const wbcI=inst(new T.SphereGeometry(.72,32,20),new T.MeshPhysicalMaterial({color:0xf2ead8,roughness:.6,sheen:.6,sheenColor:new T.Color(0xffffff),bumpMap:bump,bumpScale:1.2}),1);
  /* ---- story ---- */
  let mode='normal';
  const UI=storyUI(api,{dur:PR.dur,stages:PR.stages,modes:PR.modes,modeLabel:'Compare',onMode:m=>{mode=m}});
  const VIEWS={full:[[0,{tx:v(0,.8,-.5),r:21,ph:1.12,th:.3}],[.11,{tx:v(0,.4,1),r:15,ph:1.2,th:.15}],[.26,{tx:v(-7.6,.9,-2),r:9.5,ph:1.18,th:.3}],[.33,{tx:v(-3.8,.8,-.5),r:7.5,ph:1.2,th:.25}],[.4,{tx:v(7.7,.7,-1.6),r:8.5,ph:1.15,th:.2}],[.46,{tx:v(7.2,1.7,-1.8),r:9.5,ph:1.3,th:.35}],[.52,{tx:v(-6.5,1.3,-1.6),r:9.5,ph:1.2,th:.35}],[.63,{tx:v(GAP.x,-.2,GAP.z+1.6),r:14,ph:1.08,th:.2}],[.83,{tx:v(GAP.x-1,.4,GAP.z),r:14,ph:1.12,th:-.25}]],
    ac:[[0,{tx:v(-7.8,.9,-2.2),r:8.5,ph:1.2,th:.3}],[.25,{tx:v(-3.8,.8,-.5),r:6.5,ph:1.2,th:.25}],[.5,{tx:v(7.7,.7,-1.6),r:8,ph:1.15,th:.2}],[.75,{tx:v(7.2,1.7,-1.8),r:9,ph:1.3,th:.35}]],
    vwf:[[0,{tx:v(-4,.2,-1.6),r:8.5,ph:1.0,th:.3}],[.15,{tx:v(-2.5,.9,-1.6),r:11,ph:1.2,th:.25}],[.45,{tx:v(-1,1.2,-1.6),r:11.5,ph:1.25,th:.15}],[.7,{tx:v(0,1.3,-1.6),r:13.5,ph:1.2,th:.2}]]}[pk];
  const cur={};const L=(title,key,r,text)=>({title,r,pos:()=>cur[key]?cur[key].clone():null,text});
  const LBL={
    cell:L('Endothelial cell','cell',7,'One flat layer of cells lines every blood vessel. At rest it is antiplatelet, anticoagulant and profibrinolytic. When injured or inflamed it switches to the opposite.'),
    gly:L('Glycocalyx','gly',5,'A negatively charged coat of proteoglycans rich in heparan sulphate. It repels platelets and holds antithrombin and TFPI on the surface.'),
    col:L('Subendothelial collagen','col',7,'Hidden by intact endothelium. Once exposed it binds von Willebrand factor and activates platelets through GPVI and α2β1, and it activates the contact system.'),
    mus:L('Smooth muscle','mus',8,'Relaxes with nitric oxide and prostacyclin. Contracts with endothelin, with thromboxane A2 and serotonin from platelets, and by a nerve reflex after injury.'),
    plt:L('Platelet','plt',5,'Resting platelets circulate as discs close to the wall. Prostacyclin and nitric oxide keep them quiet.'),
    pg:L('Prostacyclin (PGI2)','pg',5,'Made from arachidonic acid by endothelial cyclo-oxygenase. Acts on the platelet IP receptor to raise cyclic AMP. Half-life is a few minutes.'),
    no:L('Nitric oxide','no',5,'Made from arginine by endothelial nitric oxide synthase. Raises cyclic GMP in platelets and smooth muscle. Half-life is 3 to 5 seconds.'),
    cd:L('CD39 (ecto-ADPase)','cd',4.5,'A surface enzyme that breaks ATP and ADP down to AMP, so ADP released by platelets cannot recruit more platelets.'),
    at:L('Antithrombin on heparan sulphate','at',4.5,'A serpin that inhibits thrombin and factors Xa, IXa, XIa and XIIa. Heparan sulphate, like heparin, speeds it up about a thousand times.'),
    thr:L('Thrombin','thr',4.5,'The central enzyme of coagulation. On intact endothelium it is trapped by antithrombin or captured by thrombomodulin.'),
    tfpi:L('TFPI','tfpi',4.5,'Tissue factor pathway inhibitor. It binds factor Xa, and the pair then inhibits the tissue factor–VIIa complex. Heparin releases it from the endothelial surface.'),
    tm:L('Thrombomodulin','tm',4.5,'An endothelial receptor for thrombin. The complex activates protein C, and also TAFI. It is lost from the surface in sepsis and inflammation.'),
    epcr:L('EPCR and protein C','epcr',4.5,'The endothelial protein C receptor presents protein C to the thrombin–thrombomodulin complex and speeds its activation about twenty times.'),
    apc:L('Activated protein C','apc',4.5,'A vitamin K dependent serine protease. With protein S it inactivates factors Va and VIIIa on phospholipid surfaces.'),
    sub:L('Factors Va and VIIIa','sub',5,'The cofactors of prothrombinase and tenase. Cutting them is how the protein C system slows thrombin generation.'),
    tpa:L('tPA','tpa',4.5,'Tissue plasminogen activator, released by endothelium in response to thrombin, venous occlusion, exercise and desmopressin.'),
    pai:L('PAI-1','pai',4.5,'Plasminogen activator inhibitor 1, from endothelium and platelets. It rises in inflammation and makes the surface antifibrinolytic.'),
    fib:L('Fibrin','fib',5.5,'Fibrin is both the product of coagulation and the surface on which tPA activates plasminogen.'),
    et:L('Endothelin','et',6,'A 21 amino acid peptide and the most potent vasoconstrictor known. It also promotes platelet aggregation and attracts leucocytes.'),
    vwf:L('Von Willebrand factor','vwf',5.5,'Released from Weibel–Palade bodies as ultra-large multimers. It bridges collagen to platelet GP Ib, and it carries factor VIII in plasma.'),
    psel:L('P-selectin','psel',4.5,'Stored in Weibel–Palade bodies and platelet α granules. On the surface it makes leucocytes and platelets roll and stick.'),
    plug:L('Platelet plug','plug',5.5,'Platelets adhere through von Willebrand factor and collagen, activate, release ADP and thromboxane A2, and aggregate through fibrinogen and αIIbβ3.'),
    tf:L('Tissue factor','tf',5,'Constitutive on cells beneath the endothelium, and induced on endothelium and monocytes by endotoxin, interleukin 1 and TNF. With factor VIIa it starts coagulation.'),
    wbc:L('Leucocyte','wbc',5,'Selectins make it roll, and then ICAM-1 and VCAM-1 hold it firmly. This is how haemostasis and inflammation are linked.'),
    wpb:L('Weibel–Palade body','wpb',4.5,'A rod-shaped storage granule unique to endothelium. It holds von Willebrand factor, P-selectin, thrombospondin, interleukin 8 and endothelin.'),
    ad:L('ADAMTS13','ad',4.5,'A plasma metalloprotease made by hepatic stellate cells. It cuts von Willebrand factor between tyrosine 1605 and methionine 1606 in the A2 domain when shear unfolds it.')};
  api.labels={full:['cell','gly','col','mus','plt','pg','no','cd','at','thr','tfpi','tm','apc','tpa','pai','fib','et','vwf','psel','plug','tf','wbc'],ac:['cell','gly','at','thr','tfpi','tm','epcr','apc','sub'],vwf:['cell','wpb','vwf','plt','psel','ad']}[pk].map(k=>LBL[k]);
  api.labels.forEach(l=>l.kicker='Endothelium');
  const q=new T.Quaternion(),dir=new V3(),tp=new V3();
  const fibre=(i,a,b,g)=>{dir.subVectors(b,a);const Ln=dir.length();dir.normalize();q.setFromUnitVectors(UP,dir);dum.position.copy(a);dum.quaternion.copy(q);dum.scale.set(1,Math.max(.001,Ln*g),1);dum.updateMatrix();fibI.setMatrixAt(i,dum.matrix)};
  let lastSt=-1;
  // static instances
  HAIR.forEach((h,i)=>put(hairI,i,h.p,v(1,h.h,1),h.rx,0,h.rz));
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=1.3;p.bloom=.15},tick(dt,now){UI.update(dt);const t=UI.t;
    let si=0;for(let i=0;i<VIEWS.length;i++)if(t>=VIEWS[i][0]-1e-6)si=i;if(si!==lastSt){if(lastSt>=0||si>0)api.orbit.flyTo(VIEWS[si][1],1.6);lastSt=si}
    const P={},on={};for(const k in PR.acts){const a=PR.acts[k];P[k]=seg(t,a[0],a[1]);on[k]=t>=a[0]&&t<(a[2]||a[1])}
    for(const k in cur)cur[k]=null;
    dyn.forEach(I=>{for(let i=0;i<I.count;i++)put(I,i,OFF,0)});
    const inj=on.inj?P.inj:0,sw=on.sw?P.sw:0,relax=on.dil?ease(seg(P.dil,.15,.6)):0,tight=inj?ease(seg(inj,.12,.45)):0;
    // wall
    const gone=inj?ease(seg(inj,0,.14)):0;
    CELLS.forEach((c,i)=>{const s=c.hurt?1-gone:1;tp.copy(c.p);if(c.hurt)tp.y-=gone*.4;put(cellI,i,tp,v(c.sx*s,.36*s,c.sz*s),0,c.ry,0);tp.y+=.2;put(nucI,i,tp,v(.6*s,.24*s,.44*s),0,c.ry,0)});
    if(PR.injury)HAIR.forEach((h,i)=>{if(h.c.hurt)put(hairI,i,h.p,v(1,h.h*(1-gone),1),h.rx,0,h.rz)});
    MUS.forEach((m,i)=>{const pulse=1+.02*Math.sin(now*1.2+m.j*6);put(musI,i,m.p,v(.42*(1-.07*relax+.2*tight)*pulse,.3*(1-.07*relax+.2*tight),2.1*(1+.1*relax-.2*tight)),0,0,0);col.copy(C_MUS).lerp(C_RELAX,relax*.75).lerp(C_TIGHT,tight*.6);musI.setColorAt(i,col)});
    cur.cell=top(CELLS[8]);cur.gly=HAIR[40].p.clone().add(v(0,.3,0));cur.col=v(-9,-.45,3.6);cur.mus=v(6,-1.2,5.6);
    // red cells
    RB.forEach((b,i)=>{put(rbcI,i,flow(b,now),.2,b.rot[0]+now*.3,b.rot[1],b.rot[2]+now*.2)});
    // strings (needed by platelets)
    let g=0,cut=0,capU=0;
    if(pk==='vwf'){g=ease(seg(t,.3,.47));capU=seg(t,.45,.7);cut=mode==='ttp'?0:ease(seg(t,.8,.97))}else if(inj)g=ease(seg(inj,.22,.5));
    const fadeS=cut?1-seg(cut,.75,1):1;
    if(g>0)for(let s=0;s<NS;s++)for(let k=0;k<NSEG;k++){if(k>=g*NSEG)break;strP(s,k,now,g,cut,tp);const far=cut>0&&k>STR[s].kc;put(strI,s*NSEG+k,tp,v(1.75,1,1).multiplyScalar(far?fadeS:1),0,0,.25)}
    if(g>.3)cur.vwf=strP(1,Math.min(8,Math.floor(g*NSEG)-1),now,g,0,v(0,0,0)).clone();
    // platelets
    const calm=on.dil?ease(seg(P.dil,.3,.7)):0;let plugN=0;
    PL.forEach((o,j)=>{const p=flow(o,now);let sc=1,act=0,rz=Math.sin(now*.5+o.ph)*.5,rx=Math.cos(now*.4+o.ph)*.4;
      if(on.bar&&j<5){const d=Math.pow(Math.sin(Math.PI*seg(P.bar,.08+.14*j,.5+.14*j)),.7);p.y=lerp(p.y,.82,d);p.z=lerp(p.z,-1.6+(j-2)*1.2,d)}
      if(inj&&j>=5&&j<14){const k=j-5,u=ease(seg(inj,.42+.05*k,.68+.05*k));if(u>0){p.lerp(SITE[k],u);act=u;sc=1+.3*u;rz*=1-u;rx*=1-u;if(u>.9)plugN++}}
      if(pk==='vwf'&&capU>0){const nA=mode==='ttp'?NP:12;if(j<nA){const s=j%NS,k=Math.min(NSEG-2,3+((j*5)%(NSEG-6))),late=j>=12?seg(t,.72+.02*(j-12),.9+.02*(j-12)):1,u=ease(seg(capU,.08+.06*j,.4+.06*j))*ease(late);
        if(u>0){strP(s,k,now,g,cut,tp);tp.y+=.16;const rel=cut>0&&k>STR[s].kc?ease(seg(cut,.45,1)):0;p.lerp(tp,u*(1-rel));act=u*.5*(1-rel);rz*=1-u;rx*=1-u}}}
      put(pltI,j,p,v(.3*sc,.11*sc,.3*sc),rx,0,rz);col.copy(C_PLT).lerp(C_CALM,calm*.8).lerp(C_ACT,act);pltI.setColorAt(j,col)});
    cur.plt=flow(PL[15],now);if(plugN>2)cur.plug=SITE[6].clone().add(v(0,.3,0));
    // prostacyclin, nitric oxide, CD39
    const dilA=on.dil?ease(seg(P.dil,0,.12)):0,limit=sw?ease(seg(sw,.5,.7)):0;
    if(dilA>0||limit>0)EM.forEach((e,i)=>{const a=Math.max(dilA,e.far&&!e.down?limit:0);if(a<=0)return;const st0=top(e.c,e.dx*.3,e.down?1:e.dz*.3);
      let l=frac(now*.16+e.ph);const end=e.down?v(e.c.p.x+e.dx,-1.15,4.9+e.dz):v(e.c.p.x+e.dx*1.6,2.9+e.dz,e.c.p.z+e.dz*1.4);
      tp.copy(st0).lerp(end,l);if(e.down)tp.y+=Math.sin(l*Math.PI)*.9;put(pgI,i,tp,Math.sin(l*Math.PI)*a*1.2);if(i===4)cur.pg=tp.clone();
      l=frac(now*.3+e.ph*1.7+.4);tp.copy(st0).lerp(end,l*.7);tp.x+=Math.sin(now*3+i)*.12;if(e.down)tp.y+=Math.sin(l*.7*Math.PI)*.9;put(noI,i,tp,Math.sin(l*Math.PI)*a*1.2);if(i===7)cur.no=tp.clone()});
    if(dilA>0){cd39C.forEach((c,i)=>{put(cdI,i,top(c,.2,.2).add(v(0,-.03,0)),dilA)});cur.cd=top(cd39C[0],.2,.2).add(v(0,.36,0));
      ADP.forEach((a,i)=>{const kp=top(cd39C[a.k],.2,.2).add(v(0,.36,0)),l=frac(now*.14+a.ph);tp.copy(kp).add(a.o).lerp(kp,ease(l));put(adpI,i,tp,dilA*(1-seg(l,.85,1))*Math.min(1,l*8))})}
    // antithrombin
    if(on.at){const u=P.at,a=ease(seg(u,0,.08));AT.forEach((p,i)=>{const k=i/2,bound=i%2===0&&k<4;let pp=p.clone();
        if(bound){const ua=ease(seg(u,.08+.13*k,.4+.13*k)),ud=ease(seg(u,.6+.09*k,1));const from=p.clone().add(v(-5-k,4.2+k*.6,2));const th=from.lerp(p.clone().add(v(.24,.1,0)),ua);
          const drift=v(ud*6,ud*3,0);pp.add(drift);th.add(drift);const fs=1-seg(ud,.75,1);
          if(ua<1)put(thrI,k,th.add(v(Math.sin(now*2+k)*.06,Math.cos(now*1.7+k)*.06,0)),1,now*.5+k,k);else put(deadI,k,th,fs*(1+.08*Math.sin(now*6+k)),k,k);
          if(k===1)cur.thr=th.clone();put(atI,i,pp,a*fs,i,now*.2+i)}
        else put(atI,i,pp.add(v(0,Math.sin(now*1.5+i)*.03,0)),a,i,now*.2+i)});cur.at=AT[1].clone()}
    // TFPI
    if(on.tfpi){const u=P.tfpi,a=ease(seg(u,0,.08));TF.forEach((p,k)=>{put(tfpiI,k,p,a,k,now*.2);const ua=ease(seg(u,.06+.1*k,.36+.1*k)),ub=ease(seg(u,.42+.1*k,.74+.1*k));
        tp.copy(p).add(v(-4.5,3.6+k,1.5)).lerp(v(p.x+.26,p.y+.12,p.z),ua);put(xaI,k,tp,1,now*.4*(1-ua),k);
        if(ub>0){const m=v(p.x-6,p.y+3,p.z+1.2).lerp(v(p.x-.5,p.y+.22,p.z+.08),ub);put(mpI,k,m,1);put(tfkI,k,m.clone().add(v(.24,.16,0)),1);put(tfkI,k+2,m.clone().add(v(.1,-.2,.2)),.8)}
        const lk=ease(seg(u,.78+.08*k,.9+.08*k));if(lk>0)put(ringI,k,v(p.x-.1,p.y+.12,p.z),lk*(1+.05*Math.sin(now*5)),Math.PI/2+.3,now*.6,0)});cur.tfpi=TF[0].clone()}
    // thrombomodulin and protein C
    const tmOn=on.tm||on.apc;
    if(tmOn){const u=on.apc?Math.max(P.tm,1):P.tm,a=ease(seg(u,0,.08)),ul=on.apc?P.apc:0;
      TM.forEach((p,k)=>{put(tmI,k,p.clone().add(v(0,-.03,0)),v(1.25,1.5,1.25).multiplyScalar(a));put(epI,k,EP[k].clone().add(v(0,-.03,0)),a);
        const ua=ease(seg(u,.06+.1*k,.4+.1*k));tp.copy(p).add(v(-4-k,4,2)).lerp(v(p.x,p.y+.74,p.z),ua);put(thrI,4+k,tp,1,ua<1?now*.5+k:k,k);if(k===0&&!on.at)cur.thr=tp.clone();
        if(mode==='pcd')return;const uc=ease(seg(u,.52+.09*k,.68+.09*k)),home=v(EP[k].x,EP[k].y+.5,EP[k].z);
        if(uc<1)put(pcI,k,home,a*(1-uc),k,now*.2);
        if(uc>0){const lv=ease(seg(ul,.04+.08*k,.42+.08*k)),tgt=SUB[k].clone().add(v(0,-.3,0));const stuck=mode==='fvl'&&k<2;const back=stuck?ease(seg(ul,.5+.08*k,.8+.08*k)):0;
          tp.copy(home).lerp(tgt,lv*(1-.45*back));tp.y+=Math.sin(lv*Math.PI)*.5;put(apcI,k,tp,uc*(1+.14*Math.sin(now*7+k)),now*.4,k);if(k===0)cur.apc=tp.clone();
          if(lv>.5)put(psI,k,v(tp.x+.24,tp.y+.05,tp.z+.1),ease(seg(lv,.5,.8)),k,now*.3)}});
      cur.tm=v(TM[0].x,TM[0].y+.5,TM[0].z);cur.epcr=v(EP[1].x,EP[1].y+.45,EP[1].z);
      if(on.apc){const ap=ease(seg(ul,0,.1));put(actPltI,0,SUBP,v(1.25*ap,.3*ap,1.1*ap),0,0,.05);
        SUB.forEach((p,k)=>{const I=k<2?vaI:v8I,survive=mode==='pcd'||(mode==='fvl'&&k<2);const us=survive?0:ease(seg(ul,.44+.08*k,.6+.08*k)),fs=survive?1:1-seg(ul,.72+.06*k,.95);
          const w=survive?1+.1*Math.sin(now*5+k):1;put(I,k*2,v(p.x-.15-us*.7,p.y-us*.5,p.z),ap*fs*w);put(I,k*2+1,v(p.x+.15+us*.7,p.y-us*.25,p.z+us*.3),ap*fs*w)});cur.sub=SUB[0].clone()}
      if(pk!=='ac'&&!on.apc){/* resting pose only */}}
    // fibrinolysis
    if(on.lys){const u=P.lys,a=ease(seg(u,0,.08));FB.forEach((f,i)=>{const tc=.44+.045*i,rec=ease(seg(u,tc,tc+.1)),fs=1-seg(u,tc+.12,tc+.3);fibre(i*2,f.a,f.m,a*(1-.8*rec)*(fs>0?1:0));fibre(i*2+1,f.b,f.m,a*(1-.8*rec)*(fs>0?1:0));
        if(u>tc-.08&&u<tc+.08)put(plmI,i,f.m,1+.3*Math.sin(now*10+i))});
      tpaC.forEach((c,k)=>{const f=FB[k],ua=ease(seg(u,.05+.05*k,.36+.05*k)),tl=.74+.035*k,ul=ease(seg(u,tl,tl+.12));tp.copy(top(c)).lerp(f.m.clone().add(v(.15,.15,0)),ua);if(ul>=1)tp.add(v((u-tl-.12)*14,(u-tl-.12)*8,0));
        put(tpaI,k,tp,1,now*.4+k,k);if(k===2)cur.tpa=tp.clone();if(k<5&&u>tl){const pa=top(tpaC[(k+2)%6]).lerp(tp.clone().add(v(.26,.05,0)),ul);if(ul>=1)pa.copy(tp).add(v(.26,.05,0));put(paiI,k,pa,1,now*.5,k);if(k===1)cur.pai=pa.clone()}});
      if(u<.6)cur.fib=FB[3].m.clone()}
    // injury
    if(inj>0){const ea=ease(seg(inj,.08,.2))*(1-.6*sw);ET.forEach((e,i)=>{const l=frac(now*.17+e.ph);tp.copy(top(e.c,e.dx*.3,1)).lerp(v(e.c.p.x+e.dx,-1.15,4.6+e.ph*1.6),l);tp.y+=Math.sin(l*Math.PI)*.8;put(etI,i,tp,Math.sin(l*Math.PI)*ea*1.2);if(i===3&&ea>.3)cur.et=tp.clone()});
      const pa=ease(seg(inj,.2,.36));PSEL.forEach((p,i)=>put(pselI,i,p.clone().add(v(0,-.03,0)),pa));if(pa>.5)cur.psel=PSEL[2].clone().add(v(0,.36,0))}
    if(sw>0){const a=ease(seg(sw,0,.14));TFK.forEach((p,i)=>put(tfkI,4+i,p,a*1.5*(1+.12*Math.sin(now*4+i))));cur.tf=TFK[1].clone();
      const ta=ease(seg(sw,.12,.25));THP.forEach((h,i)=>{const l=frac(now*.22+h.ph);tp.copy(GAP).add(v(h.d.x*.4,-.2,h.d.z*.4)).lerp(v(GAP.x+h.d.x,h.d.y,GAP.z+h.d.z),l);put(thpI,i,tp,Math.sin(l*Math.PI)*ta*1.3)});
      F2.forEach((f,i)=>{const gg=ease(seg(sw,.28+.03*i,.5+.03*i));if(gg>0)fibre(20+i,f.a,f.b,gg)});if(sw>.6)cur.fib=F2[2].b.clone();
      const wu=ease(seg(sw,.18,.8)),x=lerp(-14,GAP.x-4.4,wu),zz=PSEL.length?PSEL[2].z:GAP.z;put(wbcI,0,v(x,.36+.66,zz),v(1,1-.12*seg(sw,.8,1),1),0,0,-x/.72);cur.wbc=v(x,1.6,zz)}
    // Weibel-Palade bodies and ADAMTS13 (close-up scene)
    if(pk==='vwf'){const rel=seg(t,.15,.45);WPB.forEach((w,i)=>{if(i>=wpbI.count)return;tp.copy(w.c.p).add(w.o);let s=1,ry=w.ry+Math.sin(now*.6+w.j*6)*.15;
        if(w.anc>=0){const ur=ease(seg(rel,.18+.05*(i%4),.5+.05*(i%4)));const S=STR[(w.anc+(i%2)*3)%NS];tp.lerp(v(S.a.x,S.a.y-.04,S.a.z),ur);s=1-ease(seg(rel,.5+.05*(i%4),.75+.05*(i%4)))}
        put(wpbI,i,tp,s,0,ry,0)});{const w=t<.4?WPB.find(w=>w.anc>=0):(WPB.find(w=>w.anc<0&&Math.abs(w.c.p.x)<4&&w.c.row>1)||WPB[0]);cur.wpb=w.c.p.clone().add(w.o)}
      const sg=seg(t,.15,.34);if(sg>0&&sg<1)ancC.forEach((c,i)=>{for(let k=0;k<2;k++){const ua=ease(seg(sg,.05+.1*k,.6+.1*k));tp.copy(top(c)).add(v(-5,4+k,2-i)).lerp(top(c,(k-.5)*.8,.2).add(v(0,.18,0)),ua);put(sigI,i*2+k,tp,1-seg(sg,.85,1),now*.5,k)}});
      const pa=ease(seg(t,.32,.45));PSEL.length||ancC.forEach((c,i)=>{put(pselI,i*2,top(c,-.7,.5).add(v(0,-.03,0)),pa);put(pselI,i*2+1,top(c,.2,.7).add(v(0,-.03,0)),pa)});if(pa>.5)cur.psel=top(ancC[0],-.7,.5).add(v(0,.36,0));
      const ua0=seg(t,.7,.85);if(ua0>0)for(let s=0;s<NS;s++){const ua=ease(seg(ua0,.05+.1*s,.6+.1*s));strP(s,STR[s].kc,now,g,0,tp);const tgt=tp.clone().add(v(0,.22,0));const from=tgt.clone().add(v(-6,4+s*.4,2));
        const stop=mode==='ttp'?.62:1;from.lerp(tgt,ua*stop);const fs=cut?1-seg(cut,.6,1):1;if(mode==='ttp')from.y+=Math.sin(now*2+s)*.08;put(adI,s,from,fs,now*.3+s,s);if(s===1)cur.ad=from.clone();
        if(mode==='ttp')put(igI,s,from.clone().add(v(.2,.16,.05)),1,s,now*.2)}}
    [cellI,nucI,hairI,musI,rbcI,pltI].concat(dyn).forEach(I=>{I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true})}}}
/* ================= SPLEEN (red pulp filter) ================= */
function buildSpleen(api){
  const{scene,ren}=api;const BG=0x130a13;ren.setClearColor(BG);scene.fog=new T.Fog(BG,22,52);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xffe8ee,0x26121c,.62));const k1=new T.DirectionalLight(0xfff0e2,2.4);k1.position.set(6,10,9);scene.add(k1);const k2=new T.DirectionalLight(0x9fb4ff,1.2);k2.position.set(-8,3,-7);scene.add(k2);
  const pl=new T.PointLight(0xff7a70,26,14,1.6);pl.position.set(0,-2.6,0);scene.add(pl);
  const R=rng(211),dum=new T.Object3D(),col=new T.Color(),frac=x=>x-Math.floor(x);
  const YC=-2.6,RS=3.2,A0=.35,A1=4.36,NS=20,dA=(A1-A0)/(NS-1),XL=40;
  const wall=(x,a,r)=>new V3(x,YC+r*Math.sin(a),r*Math.cos(a));
  // venous sinus: stave (littoral) cells with nuclei bulging into the lumen
  const bump=noiseTex(256,17,1200);bump.repeat.set(10,1);
  const stM=rimify(new T.MeshPhysicalMaterial({color:0xc56c7c,roughness:.5,sheen:.7,sheenColor:new T.Color(0xffc2c8),bumpMap:bump,bumpScale:.6,envMapIntensity:.7}),0xff8a9c,.45,3);
  const stI=new T.InstancedMesh(new T.CapsuleGeometry(1,XL,8,18).rotateZ(Math.PI/2),stM,NS);
  const nuI=new T.InstancedMesh(new T.SphereGeometry(1,20,14),stM,NS*2);
  for(let k=0;k<NS;k++){const a=A0+k*dA;dum.position.copy(wall(0,a,RS));dum.rotation.set(Math.PI/2-a,0,0);dum.scale.set(1,.15,.305);dum.updateMatrix();stI.setMatrixAt(k,dum.matrix);
    for(let j=0;j<2;j++){dum.position.copy(wall(-10+j*10+R()*8,a,RS-.16));dum.scale.set(.95,.24,.25);dum.updateMatrix();nuI.setMatrixAt(k*2+j,dum.matrix)}}
  scene.add(stI,nuI);
  // ring fibres of basement membrane
  const rgM=new T.MeshPhysicalMaterial({color:0xdcc79c,roughness:.55,sheen:.5,sheenColor:new T.Color(0xfff2d0)});
  for(let x=-12;x<=12.01;x+=1.5){const P=[];for(let i=0;i<=40;i++)P.push(wall(x+Math.sin(i*.7+x)*.05,A0-.08+(A1-A0+.16)*i/40,RS+.25));scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P),80,.055,6,false),rgM))}
  // macrophages of the cord
  const macB=noiseTex(256,23,2200);macB.repeat.set(3,2);
  const NM=7,macG=(()=>{const g=new T.SphereGeometry(1,56,40),p=g.attributes.position,d=new V3(),r=rng(5),pods=[];for(let i=0;i<7;i++)pods.push([new V3(r()*2-1,r()*1.2-.6,r()*2-1).normalize(),.35+r()*.4]);
    for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i).normalize();let k=1+.1*Math.sin(d.x*4+1)*Math.sin(d.y*3.3)+.08*Math.sin(d.z*5+d.x*2);for(const[q,h]of pods)k+=h*Math.exp(-(1-d.dot(q))/.035);p.setXYZ(i,d.x*k,d.y*k*.85,d.z*k)}g.computeVertexNormals();fixSeams(g,56,40);return g})();
  const MAC=[];for(let i=0;i<NM;i++){const a=1.3+(i%3)*.25+R()*.1,p=wall(-6.6+i*2.25+(R()-.5)*.5,a,RS+1.75+R()*.5);
    const m=new T.Mesh(macG,rimify(new T.MeshPhysicalMaterial({color:0x8f78b8,roughness:.55,sheen:.5,sheenColor:new T.Color(0xd8c4ff),emissive:0xff9a5a,emissiveIntensity:0,envMapIntensity:.5,bumpMap:macB,bumpScale:.8}),0xb48cff,.3,3));
    m.position.copy(p);m.rotation.set(R()*6,R()*6,R()*6);scene.add(m);MAC.push({m,p,a,load:0,s:.92+R()*.2})}
  // reticular meshwork
  {const nodes=[];let g=0;while(nodes.length<74&&g++<4000){const p=wall((R()-.5)*24,.15+R()*3.5,RS+.9+R()*5);if(p.y<YC-.5)continue;nodes.push(p)}MAC.forEach(M=>nodes.push(M.p.clone()));
   const E=[],seen=new Set();nodes.forEach((a,i)=>{const d=nodes.map((b,j)=>[a.distanceTo(b),j]).sort((x,y)=>x[0]-y[0]);for(let k=1;k<=3;k++){const j=d[k][1],key=Math.min(i,j)+'_'+Math.max(i,j);if(seen.has(key)||d[k][0]>5.5)continue;seen.add(key);E.push([a,nodes[j]])}});
   const fI=new T.InstancedMesh(new T.CylinderGeometry(.028,.028,1,6).translate(0,.5,0),new T.MeshStandardMaterial({color:0x5f536e,roughness:.8}),E.length),dir=new V3();
   E.forEach(([a,b],i)=>{dir.subVectors(b,a);const L=dir.length();dir.normalize();dum.position.copy(a);dum.quaternion.setFromUnitVectors(UP,dir);dum.scale.set(1,L,1);dum.updateMatrix();fI.setMatrixAt(i,dum.matrix)});scene.add(fI);dum.quaternion.identity()}
  // penicillar arteriole ending openly in the cord
  const MOUTH=new V3(-8.8,5.4,0),arte=new T.CatmullRomCurve3([new V3(-19,11.5,-2),new V3(-13.2,8,-.8),MOUTH]);
  scene.add(new T.Mesh(new T.TubeGeometry(arte,48,1.0,24,false),rimify(new T.MeshPhysicalMaterial({color:0xb5485a,roughness:.5,sheen:.6,sheenColor:new T.Color(0xffb0b0),side:T.DoubleSide,bumpMap:bump,bumpScale:.5}),0xff7a8a,.4,3)));
  // red cells
  const N=32,cellM=()=>rimify(new T.MeshPhysicalMaterial({color:0xffffff,roughness:.38,sheen:.6,sheenColor:new T.Color(0xff7a7a),envMapIntensity:.8}),0xff3a3a,.35,3);
  const mk=g=>{const m=new T.InstancedMesh(g,cellM(),N);m.frustumCulled=false;for(let i=0;i<N;i++)m.setColorAt(i,col.set(0xb3121f));scene.add(m);return m};
  const I={disc:mk(rbcGeo(32,20,'disc')),sph:mk(rbcGeo(24,16,'sphero')),sick:mk(rbcGeo(32,20,'sickle'))},SC={disc:.19,sph:.17,sick:.15};
  const hjI=new T.InstancedMesh(new T.SphereGeometry(.1,12,8),new T.MeshStandardMaterial({color:0x35125e,roughness:.3,emissive:0x2a0a55,emissiveIntensity:.8}),N);hjI.frustumCulled=false;scene.add(hjI);
  const igI=new T.InstancedMesh(new T.SphereGeometry(.1,10,8),new T.MeshStandardMaterial({color:0xffd24a,emissive:0xffa000,emissiveIntensity:1.3,roughness:.3}),N*4);igI.frustumCulled=false;scene.add(igI);
  const IGO=[new V3(.52,.2,.2),new V3(-.42,.2,-.35),new V3(.1,-.2,.55),new V3(-.3,-.2,-.4)];
  const m4=new T.Matrix4(),C=[];
  for(let i=0;i<N;i++){const sp=i%10===3||i%10===7,mi=sp?(i%10===3?2:3)+(i>19?1:0):(R()*NM)|0;
    const k=1+((R()*4)|0),a=A0+(k+.5)*dA,xs=sp?MAC[mi].p.x+(R()-.5)*1.2:-5.5+R()*11;
    let best=0,bd=1e9;const pre=wall(xs,a,RS+.95);MAC.forEach((M,j)=>{const d=M.p.distanceTo(pre);if(d<bd){bd=d;best=j}});
    const off=new V3((R()-.5)*.3,(R()-.5)*1.1,(R()-.5)*1.1);
    const w1=new V3(lerp(MOUTH.x,xs,.35)+(R()-.5)*2,3+R()*2.6,(R()-.5)*3.6),w2=new V3(lerp(MOUTH.x,xs,.75)+(R()-.5)*1.5,2+R()*2.2,(R()-.2)*3);
    const M2=MAC[best].p,touch=M2.clone().add(new V3((R()-.5)*.6,1.05,.5+R()*.4));
    const rA=new V3(0,Math.sin(a),Math.cos(a)),tA=new V3(0,Math.cos(a),-Math.sin(a));
    C.push({ph:(i*.618034+R()*.02)%1,q:R(),hjq:i%10===7,old:i%10===3,a,xs,pre,off,mac:best,
      path:new T.CatmullRomCurve3([MOUTH.clone().add(off.clone().multiplyScalar(.6)),w1,w2,pre]),
      pathA:new T.CatmullRomCurve3([MOUTH.clone().add(off.clone().multiplyScalar(.6)),w1,touch,pre]),
      qs:new T.Quaternion().setFromRotationMatrix(m4.makeBasis(rA,tA,new V3(-1,0,0))),
      lum:new V3(0,YC+(R()-.5)*3,(R()-.5)*3),e:new T.Euler(R()*6,R()*6,R()*6),sp:.25+R()*.4})}
  // blood already flowing in the sinus
  const NB=14,bgI=new T.InstancedMesh(rbcGeo(24,14,'disc'),new T.MeshPhysicalMaterial({color:0xa30f1c,roughness:.42,sheen:.6,sheenColor:new T.Color(0xff6a6a)}),NB);bgI.frustumCulled=false;scene.add(bgI);
  const BGc=[];for(let i=0;i<NB;i++)BGc.push({ph:R(),a:R()*6.28,r:R()*1.9,e:new T.Euler(R()*6,R()*6,R()*6)});
  let mode='normal';
  const MODES={normal:{name:'Normal',caps:[
      'The red pulp has an open circulation. Penicillar arterioles end openly and empty their blood straight into the cords of Billroth, outside any vessel.',
      'In the cords, red cells creep through a reticular meshwork crowded with macrophages. The cords are short of glucose and oxygen and slightly acidic: a stress test that only healthy cells pass.',
      'To return to the circulation, each cell must squeeze through a slit of only 1–3 µm between the stave-shaped endothelial cells of a venous sinus. A normal disc, 7–8 µm across, folds and passes.',
      'Pitting: a rigid inclusion such as a Howell–Jolly body (violet) cannot cross the slit, so it is pinched off and eaten by a macrophage while the cell goes on. Culling: an aged, stiff cell (dark) cannot fold, is held in the cord and is phagocytosed.',
      'Cells that pass flow along the venous sinus to the splenic vein. The spleen receives about 5% of the cardiac output, so red cells are tested again and again during their 120-day life.']},
    hs:{name:'Hereditary spherocytosis',title:'Hereditary spherocytosis',info:'Loss of membrane (defects of ankyrin, band 3, spectrin or protein 4.2) gives spherocytes with too little surface for their volume. They cannot fold through the slits, are held in the cords, lose still more membrane there and are finally phagocytosed: extravascular haemolysis with splenomegaly. Splenectomy stops the haemolysis, although spherocytes remain on the film.',caps:[null,
      'Spherocytes arrive with the normal cells. In the cords, low glucose and acidity cost them still more membrane: splenic conditioning.',
      'A sphere has no spare membrane, so it cannot fold through a slit of 1–3 µm. Spherocytes are turned back on the cord side.',
      'Trapped spherocytes are eaten by cord macrophages: extravascular haemolysis, with jaundice, gallstones and a large spleen.',
      'Only the remaining discs reach the sinus. Splenectomy removes the filter, so the anaemia is corrected although spherocytes stay on the film.']},
    sickle:{name:'Sickle cell disease',title:'Sickle cell disease',info:'Deoxygenated HbS polymerises in the slow, hypoxic cords. Rigid sickled cells are trapped. In young children, sudden trapping of a large volume of blood causes acute splenic sequestration: a falling haemoglobin with a rapidly enlarging spleen. Repeated infarction then shrinks the spleen (autosplenectomy), with Howell–Jolly bodies on the film and a risk of pneumococcal sepsis.',caps:[null,
      'The cords are slow, hypoxic and acidic: ideal conditions for HbS to polymerise. More cells sickle here.',
      'Rigid sickled cells cannot pass the slits. They stay in the cords and block them.',
      'Trapped sickle cells are phagocytosed, and congested cords can hold a large volume of blood: acute splenic sequestration.',
      'Repeated blockage infarcts the spleen. By late childhood it is small and fibrotic (autosplenectomy) and the patient is hyposplenic.']},
    aiha:{name:'Warm AIHA',title:'Warm autoimmune haemolytic anaemia',info:'IgG, with or without complement, coats the red cells. Cord macrophages carry Fc receptors for IgG: they swallow some cells whole and bite pieces of membrane off others, which reseal as microspherocytes. The direct antiglobulin test is positive. Steroids are first line; rituximab and splenectomy are used for relapse.',caps:[
      'Red cells coated with IgG (gold) enter the cords from the arteriole.',
      'Macrophage Fc receptors recognise the IgG. Some cells are swallowed whole. Others lose a bite of membrane and reseal as spherocytes.',
      'Spherocytes are less deformable, so each passage through a slit is harder than the last.',
      'Phagocytosis in the cords is extravascular haemolysis: jaundice, a raised LDH, spherocytes on the film and a positive direct antiglobulin test.',null]}};
  ['hs','sickle','aiha'].forEach(k=>MODES[k].caps=MODES[k].caps.map((c,i)=>c||MODES.normal.caps[i]));
  const slitP=wall((MAC[3].p.x+MAC[4].p.x)/2,A0+2.5*dA,RS);
  const VIEWS=[{tx:new V3(-2,1.2,0),r:24,ph:1.1,th:.35},{tx:new V3(-6.2,3.9,0),r:10.5,ph:1.12,th:.12},{tx:slitP,r:6.5,ph:1.2,th:.75},{tx:MAC[3].p.clone().lerp(wall(MAC[3].p.x,A0+2.5*dA,RS),.5),r:8,ph:1.1,th:.3},{tx:new V3(5,YC+.3,0),r:12.5,ph:1.5,th:1.15}];
  const UI=storyUI(api,{dur:38,stages:[['Open circulation',0,.16],['Cords of Billroth',.16,.38],['The slit',.38,.6],['Pitting and culling',.6,.82],['Venous sinus',.82,1]],modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m}});
  let lastSt=-1;const cur={slit:null};api.views=VIEWS;
  api.labels=[
    {title:'Penicillar arteriole',r:9,pos:()=>arte.getPoint(.82).add(new V3(0,1,0)),text:'A terminal branch of the central arteriole. Most end openly in the cords (open, slow circulation); a minority connect straight to a sinus (closed, fast pathway).'},
    {title:'Cord of Billroth',r:9,pos:()=>new V3(-3.4,4.6,-1),text:'The tissue between the sinuses: reticular fibres, reticular cells and many macrophages. Blood percolates slowly here, with a high haematocrit and little glucose.'},
    {title:'Macrophage',r:5.5,pos:()=>MAC[3].p.clone().add(new V3(0,.8,0)),text:'Cord macrophages remove aged and abnormal red cells, inclusions, antibody-coated cells and bacteria. Iron from haem is recycled to transferrin and the porphyrin ring becomes bilirubin.'},
    {title:'Stave (littoral) cell',r:7,pos:()=>wall(5.2,A0+dA*2,RS+.2),text:'Long endothelial cells that run along the sinus like the staves of a barrel. They have slits between them and no tight junctions.'},
    {title:'Ring fibres',r:7,pos:()=>wall(-9,1.2,RS+.3),text:'Hoops of basement membrane that wrap the sinus like the hoops of a barrel. The basement membrane is discontinuous, so cells can cross between the hoops.'},
    {title:'Interendothelial slit',r:5,pos:()=>cur.slit||slitP.clone(),text:'The gap between two stave cells, only about 1–3 µm wide when a cell is crossing. It is the narrowest passage in the circulation and the test of red cell deformability.'},
    {title:'Venous sinus',r:9,pos:()=>new V3(7.5,YC-.2,.6),text:'Sinuses drain to pulp veins, trabecular veins and the splenic vein, which joins the portal vein.'}];
  api.labels.forEach(L=>L.kicker='Spleen');
  const hide=(M,i)=>{dum.position.set(0,-90,0);dum.scale.setScalar(0);dum.updateMatrix();M.setMatrixAt(i,dum.matrix)};
  const eu=new T.Euler(),qa=new T.Quaternion(),p=new V3(),RED=new T.Color(0xb3121f),OLD=new T.Color(0x6e2420),EAT=new T.Color(0x4a1418),v3=new V3();
  return{focus:()=>api.orbit.st.r,fx:P=>{P.range=1.3;P.bloom=.12},tick(dt,now){UI.update(dt);
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.5)}
    MAC.forEach(M=>M.load=0);cur.slit=null;
    for(let i=0;i<N;i++){const c=C[i],u=frac(now/15+c.ph);
      // what happens to this cell in this mode
      let shape='disc',kind='n',tE0=.72,tE1=.9,uS=.62;
      if(mode==='normal'){if(c.old)kind='T';else if(c.hjq)kind='hj'}
      else if(mode==='hs'){if(c.q<.66){shape='sph';kind='T'}}
      else if(mode==='sickle'){if(c.q<.56){shape='sick';kind='T';tE0=.82;tE1=.96}}
      else{kind=c.q<.36?'E':'B';uS=.7}
      const aih=mode==='aiha',path=aih?c.pathA:c.path;
      let s=Math.min(1,u/.03),sq=0,eat=0,vis=true;
      if(u<.12)p.copy(arte.getPoint(.5+.5*u/.12)).addScaledVector(c.off,.6);
      else if(u<.5)p.copy(path.getPoint((u-.12)/.38));
      else if(kind==='T'){
        if(u<.6){const v=(u-.5)/.1;p.copy(wall(c.xs,c.a,RS+.95-.45*Math.sin(Math.PI*v)*(.7+.3*Math.sin(v*18))))}
        else if(u<tE0){const v=ease(seg(u,.6,Math.min(tE0,.72)));p.copy(c.pre).lerp(v3.copy(MAC[c.mac].p).add(new V3(0,1.1,.3)),v);if(tE0>.75)p.x+=Math.sin(now*.8+i)*.05}
        else{eat=seg(u,tE0,tE1);p.copy(MAC[c.mac].p).add(v3.set(0,1.1,.3).multiplyScalar(1-ease(eat)));s*=1-ease(eat);if(eat>=1)vis=false}}
      else if(u<uS){const v=(u-.5)/(uS-.5);p.copy(wall(c.xs,c.a,lerp(RS+.95,RS-.9,ease(v))));sq=Math.sin(Math.PI*v);if(!cur.slit&&v>.2&&v<.8)cur.slit=wall(c.xs,c.a,RS)}
      else{const v=(u-uS)/(1-uS);p.copy(wall(c.xs,c.a,RS-.9)).lerp(c.lum,ease(Math.min(1,v*2.2)));p.x=c.xs+(15.5-c.xs)*v*(.4+.6*v);s*=1-seg(u,.95,1)}
      if(kind==='E'&&u>.373){eat=seg(u,.373,.5);p.copy(c.pathA.getPoint(.667)).lerp(MAC[c.mac].p,ease(eat));s=1-ease(eat);sq=0;if(eat>=1)vis=false}
      if(kind==='B'&&u>.39)shape='sph';
      if(eat>0&&eat<1)MAC[c.mac].load+=Math.sin(Math.PI*eat);
      for(const k in I)if(k!==shape||!vis)hide(I[k],i);
      eu.set(c.e.x+now*c.sp,c.e.y+now*c.sp*.7,c.e.z);dum.quaternion.setFromEuler(eu);
      if(sq>0)dum.quaternion.slerp(c.qs,Math.min(1,sq*1.6));
      if(vis){const b=SC[shape]*s,k=Math.min(1,sq*1.25);dum.position.copy(p);dum.scale.set(b*(1+.4*k),b*(1-.62*k),b*(1+.1*k));dum.updateMatrix();I[shape].setMatrixAt(i,dum.matrix);
        col.copy(mode==='normal'&&c.old?OLD:RED);if(eat>0)col.lerp(EAT,eat);I[shape].setColorAt(i,col)}
      // Howell-Jolly body: pinched off at the slit
      if(kind==='hj'&&u>.03&&u<.78){if(u<.56)v3.set(.42,.06,.1).multiplyScalar(s).applyQuaternion(dum.quaternion).add(p);else if(u<.63)v3.copy(wall(c.xs,c.a,RS+.4));else v3.copy(wall(c.xs,c.a,RS+.4)).lerp(MAC[c.mac].p,ease(seg(u,.63,.76)));
        if(u>.63)MAC[c.mac].load+=.5*Math.sin(Math.PI*seg(u,.63,.78));
        dum.position.copy(v3);dum.scale.setScalar(s*(1-seg(u,.72,.78)));dum.updateMatrix();hjI.setMatrixAt(i,dum.matrix)}else hide(hjI,i);
      // IgG coat
      const ig=aih&&vis&&u>.03&&(kind==='E'?eat<.6:u<.39);qa.copy(dum.quaternion);
      for(let j=0;j<4;j++){if(ig){v3.copy(IGO[j]).multiplyScalar(s).applyQuaternion(qa).add(p);dum.position.copy(v3);dum.scale.setScalar(s);dum.updateMatrix();igI.setMatrixAt(i*4+j,dum.matrix)}else hide(igI,i*4+j)}
    }
    for(const k in I){I[k].instanceMatrix.needsUpdate=true;if(I[k].instanceColor)I[k].instanceColor.needsUpdate=true}
    hjI.instanceMatrix.needsUpdate=true;igI.instanceMatrix.needsUpdate=true;
    MAC.forEach((M,i)=>{const L=Math.min(2,M.load);M.m.scale.setScalar(M.s*(1+.09*L+.02*Math.sin(now*1.3+i)));M.m.rotation.y+=dt*.05;M.m.material.emissiveIntensity=.03+.14*L});
    BGc.forEach((b,i)=>{const v=frac(now/11+b.ph);dum.position.set(-13+v*28,YC+b.r*Math.sin(b.a),b.r*Math.cos(b.a));dum.rotation.set(b.e.x+now*.3,b.e.y+now*.2,b.e.z);dum.scale.setScalar(.19*Math.min(1,v/.06)*(1-seg(v,.92,1)));dum.updateMatrix();bgI.setMatrixAt(i,dum.matrix)});bgI.instanceMatrix.needsUpdate=true}}}

/* ================= FLOW CYTOMETER ================= */
function buildFlow(api){
  const{scene,ren}=api;const BG=0x070a13;ren.setClearColor(BG);scene.fog=new T.Fog(BG,30,70);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xdfe8ff,0x10121c,.7));const k1=new T.DirectionalLight(0xffffff,2.0);k1.position.set(6,10,9);scene.add(k1);const k2=new T.DirectionalLight(0x7fa0ff,1.0);k2.position.set(-8,3,-6);scene.add(k2);
  const dum=new T.Object3D(),frac=x=>x-Math.floor(x),hash=(i,c)=>frac(Math.sin(i*127.1+c*311.7)*43758.5453),R=rng(404);
  const glass=(g,op,c)=>new T.Mesh(g,new T.MeshPhysicalMaterial({color:c||0xbfe6ff,transparent:true,opacity:op,roughness:.08,metalness:0,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.2}));
  const metal=c=>new T.MeshStandardMaterial({color:c,roughness:.35,metalness:.8,envMapIntensity:.9});
  const light=(c,op)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const add=(m,x,y,z)=>{m.position.set(x||0,y||0,z||0);scene.add(m);return m};
  // ---- fluidics: nozzle, sheath, needle, core ----
  add(glass(new T.CylinderGeometry(2.3,1,3,40,1,true),.2),0,5.5,0);
  add(glass(new T.CylinderGeometry(1,1,9.5,40,1,true),.13),0,-.75,0);
  add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.5,4.4,2.5)),new T.LineBasicMaterial({color:0x9fd0ff,transparent:true,opacity:.55})),0,0,0);
  add(glass(new T.BoxGeometry(2.5,4.4,2.5),.05),0,0,0);
  add(new T.Mesh(new T.CylinderGeometry(.93,.93,9.5,32),new T.MeshBasicMaterial({color:0x3f86d8,transparent:true,opacity:.1,depthWrite:false})),0,-.75,0);
  add(new T.Mesh(new T.CylinderGeometry(.3,.2,3.6,20,1,true),Object.assign(metal(0xb9c2cf),{side:T.DoubleSide})),0,6.7,0);
  const core=add(new T.Mesh(new T.CylinderGeometry(1,1,10.4,20),new T.MeshBasicMaterial({color:0xffc98a,transparent:true,opacity:.16,depthWrite:false})),0,-.3,0);
  const NP=80,spI=new T.InstancedMesh(new T.SphereGeometry(.035,6,4),new T.MeshBasicMaterial({color:0x9fd4ff,transparent:true,opacity:.7}),NP);spI.frustumCulled=false;scene.add(spI);
  const SP=[];for(let i=0;i<NP;i++)SP.push({a:R()*6.28,r:.42+R()*.45,ph:R(),v:.8+R()*.4});
  // ---- laser and forward scatter ----
  add(new T.Mesh(new T.BoxGeometry(3,1.3,1.3),metal(0x2a3550)),-10,0,0);
  add(new T.Mesh(new T.CylinderGeometry(.45,.45,.14,28).rotateZ(Math.PI/2),new T.MeshPhysicalMaterial({color:0xcfe8ff,transparent:true,opacity:.45,roughness:.05})),-4.6,0,0);
  add(new T.Mesh(new T.CylinderGeometry(.07,.07,8.5,10).rotateZ(Math.PI/2),light(0x35a0ff,.85)),-4.25,0,0);
  const beam2=add(new T.Mesh(new T.CylinderGeometry(.06,.06,6.6,10).rotateZ(Math.PI/2),light(0x35a0ff,.5)),3.3,0,0);
  const fscC=add(new T.Mesh(new T.ConeGeometry(1.05,8.2,28,1,true).translate(0,-4.1,0).rotateZ(Math.PI/2),light(0x4ab0ff,.1)));
  add(new T.Mesh(new T.BoxGeometry(.12,.42,1.6),new T.MeshStandardMaterial({color:0x111318,roughness:.6})),6.6,0,0);
  add(new T.Mesh(new T.BoxGeometry(.6,2.4,2.4),metal(0x2a3550)),8.6,0,0);
  const fscF=add(new T.Mesh(new T.CylinderGeometry(.95,.95,.08,28).rotateZ(Math.PI/2),new T.MeshStandardMaterial({color:0x0a1830,emissive:0x35a0ff,emissiveIntensity:0,roughness:.3})),8.27,0,0);
  // ---- side optics: lens, dichroic mirrors, filters, PMTs ----
  const ZL=2.6,Z1=4.6,Z2=6.8,Z3=9.2,XP=3.3;
  const sideC=add(new T.Mesh(new T.ConeGeometry(.6,ZL,24,1,true).translate(0,-ZL/2,0).rotateX(-Math.PI/2),light(0xbfe0ff,.08)));
  const lens=add(new T.Mesh(new T.SphereGeometry(.66,28,18),new T.MeshPhysicalMaterial({color:0xd8f0ff,transparent:true,opacity:.5,roughness:.03,envMapIntensity:1.5})),0,0,ZL);lens.scale.z=.3;
  const bz=(z0,z1,c)=>add(new T.Mesh(new T.CylinderGeometry(.3,.3,z1-z0,16,1,true).rotateX(Math.PI/2),light(c,.1)),0,0,(z0+z1)/2);
  const bx=(z,c)=>add(new T.Mesh(new T.CylinderGeometry(.3,.3,XP-.5,16,1,true).rotateZ(Math.PI/2),light(c,.1)),(XP-.5)/2,0,z);
  const bA=bz(ZL,Z1,0xdfeaff),bB=bz(Z1,Z2,0xd8ff70),bC=bz(Z2,Z3-.6,0xff9a2e),bS=bx(Z1,0x4ab0ff),bG=bx(Z2,0x4dff7a);
  const dich=(z,c)=>{const m=add(new T.Mesh(new T.BoxGeometry(1.25,1.1,.06),new T.MeshPhysicalMaterial({color:c,transparent:true,opacity:.55,roughness:.05,metalness:.3,envMapIntensity:1.6})),0,0,z);m.rotation.y=-Math.PI/4;return m};
  dich(Z1,0x8fc8ff);dich(Z2,0xa8ffb0);
  const PMT=[];const pmt=(x,z,along,c,name)=>{const g=new T.Group();g.position.set(x,0,z);if(along==='x')g.rotation.z=-Math.PI/2;else g.rotation.x=Math.PI/2;
    const body=new T.Mesh(new T.CylinderGeometry(.55,.55,1.8,28),metal(0x1c2233));body.position.y=1.25;g.add(body);
    const face=new T.Mesh(new T.CylinderGeometry(.5,.5,.06,28),new T.MeshStandardMaterial({color:0x101010,emissive:c,emissiveIntensity:0,roughness:.3}));face.position.y=.34;g.add(face);
    const filt=new T.Mesh(new T.CylinderGeometry(.5,.5,.07,28),new T.MeshPhysicalMaterial({color:c,transparent:true,opacity:.6,roughness:.05}));filt.position.y=0;g.add(filt);scene.add(g);PMT.push({g,face,name});return g};
  pmt(XP,Z1,'x',0x4ab0ff,'ssc');pmt(XP,Z2,'x',0x4dff7a,'fitc');pmt(0,Z3-.4,'z',0xff9a2e,'pe');
  // ---- screen with live dot plots ----
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const cx=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const SCR=new V3(8.2,5.6,-3.2),scr=new T.Group();scr.position.copy(SCR);scr.rotation.y=-.38;scene.add(scr);
  scr.add(new T.Mesh(new T.BoxGeometry(8.5,4.4,.25),metal(0x1a2030)));const face=new T.Mesh(new T.PlaneGeometry(8,4),new T.MeshBasicMaterial({map:tex,toneMapped:false}));face.position.z=.14;scr.add(face);
  [[8.9,0,0],[XP+2.2,0,Z1],[XP+2.2,0,Z2],[0,0,Z3+1.6]].forEach((p,i)=>{const a=new V3(p[0],p[1],p[2]),b=SCR.clone().add(new V3(-3+i*1.6,-2.2,-.2));
    scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a,a.clone().add(new V3(1.2,-1.6,-.5)),new V3(lerp(a.x,b.x,.6)+2,-2.6,lerp(a.z,b.z,.6)),b.clone().add(new V3(0,-2.5,-.3)),b]),40,.05,6,false),new T.MeshStandardMaterial({color:0x30384c,roughness:.6})))});
  const TY={lym:{n:'Lymphocytes',c:'#5aa0ff',h:0x6f9fe8,r:.2,fsc:.3,ssc:.12,cd45:.84,g:6,o:0},mono:{n:'Monocytes',c:'#58d68d',h:0x79c79a,r:.27,fsc:.52,ssc:.3,cd45:.7,g:5,o:0},
    neu:{n:'Neutrophils',c:'#f5a742',h:0xe2a56a,r:.3,fsc:.62,ssc:.7,cd45:.56,g:4,o:0},bla:{n:'Blasts',c:'#ff5a6e',h:0xd9647a,r:.26,fsc:.46,ssc:.16,cd45:.36,g:2,o:4}};
  const typeFor=(m,h)=>m==='blasts'?(h<.72?'bla':h<.85?'lym':h<.96?'neu':'mono'):(h<.6?'neu':h<.9?'lym':'mono');
  let mode='normal',EV=[],dirty=true,rc=.2;
  const gs=()=>{let s=0;for(let i=0;i<4;i++)s+=R();return(s-2)*.9};
  const addEv=(k,dbl)=>{const t=TY[k],w=(mode==='high'?.17:.1)*(k==='neu'?1.25:1);EV.push({k,fx:clamp(t.fsc*(dbl?1.75:1)+gs()*w,.03,.97),fy:clamp(t.ssc*(dbl?1.25:1)+gs()*w*1.2,.03,.97),cx:clamp(t.cd45+gs()*w,.03,.97),age:0});if(EV.length>460)EV.shift();dirty=true};
  const seed=()=>{EV=[];for(let i=0;i<110;i++)addEv(typeFor(mode,R()),mode==='high'&&R()<.15);EV.forEach(e=>e.age=9)};
  function draw(){cx.fillStyle='#101a33';cx.fillRect(0,0,1024,512);
    [['Forward scatter (FSC) →','fx'],['CD45 FITC →','cx']].forEach(([lab,key],p)=>{const X=p*512+70,Y=40,W=410,H=400;cx.fillStyle='#070b16';cx.fillRect(X,Y,W,H);cx.strokeStyle='#5d6c8f';cx.lineWidth=2;cx.strokeRect(X,Y,W,H);
      cx.strokeStyle='rgba(120,140,180,.14)';cx.lineWidth=1;for(let i=1;i<4;i++){cx.beginPath();cx.moveTo(X+W*i/4,Y);cx.lineTo(X+W*i/4,Y+H);cx.moveTo(X,Y+H*i/4);cx.lineTo(X+W,Y+H*i/4);cx.stroke()}
      cx.fillStyle='#c9d6f5';cx.font='600 22px system-ui,sans-serif';cx.textAlign='center';cx.fillText(lab,X+W/2,Y+H+38);cx.save();cx.translate(X-26,Y+H/2);cx.rotate(-Math.PI/2);cx.fillText('Side scatter (SSC) →',0,0);cx.restore();
      for(const e of EV){cx.fillStyle=TY[e.k].c;cx.globalAlpha=e.age<.6?1:.8;const s=e.age<.6?13:7;cx.fillRect(X+e[key]*W-s/2,Y+H-e.fy*H-s/2,s,s)}cx.globalAlpha=1;
      const seen={};EV.forEach(e=>seen[e.k]=1);cx.font='600 17px system-ui,sans-serif';cx.textAlign='left';for(const k in seen){const t=TY[k];cx.fillStyle=t.c;cx.fillText(t.n,X+clamp((key==='fx'?t.fsc:t.cd45)*W+26,6,W-120),Y+H-t.ssc*H-22)}});
    tex.needsUpdate=true;dirty=false}
  // ---- cells ----
  const NSL=10,CAP=NSL*2,bumpN=noiseTex(128,31,900);
  const cI={};for(const k in TY){const m=new T.InstancedMesh(new T.SphereGeometry(1,28,18),rimify(new T.MeshPhysicalMaterial({color:TY[k].h,emissive:TY[k].h,emissiveIntensity:.35,roughness:.45,sheen:.4,sheenColor:new T.Color(0xffffff),bumpMap:k==='neu'?bumpN:null,bumpScale:k==='neu'?1.6:0,envMapIntensity:.7}),0xffffff,.25,3),CAP);m.frustumCulled=false;scene.add(m);cI[k]=m}
  const gI=new T.InstancedMesh(new T.SphereGeometry(.06,8,6),new T.MeshBasicMaterial({color:0x58ff8a}),CAP*6);gI.frustumCulled=false;scene.add(gI);
  const oI=new T.InstancedMesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:0xffa030}),CAP*4);oI.frustumCulled=false;scene.add(oI);
  const GD=[],OD=[];for(let j=0;j<6;j++)GD.push(fib(6,j,.4));for(let j=0;j<4;j++)OD.push(fib(4,j,1.7));
  const hideI=(M,i)=>{dum.position.set(0,-90,0);dum.scale.setScalar(0);dum.updateMatrix();M.setMatrixAt(i,dum.matrix)};
  const done=new Array(NSL).fill(-1);
  const MODES={normal:{name:'Normal blood',caps:[
      'The sample is injected into the centre of a faster stream of sheath fluid. The sheath squeezes it into a narrow core, so the cells line up in single file: hydrodynamic focusing.',
      'One by one, the cells cross a focused laser beam at the interrogation point. Each crossing lasts a few microseconds and gives one pulse of light at every detector.',
      'Light scattered forwards, at a small angle to the beam, rises with cell size: forward scatter. A bar blocks the direct beam. Light scattered at 90 degrees rises with granules and nuclear complexity: side scatter.',
      'Antibodies carry fluorochromes. Excited at 488 nm, FITC emits green and PE emits orange. Dichroic mirrors split the light by wavelength, and a bandpass filter in front of each photomultiplier tube lets one colour through.',
      'The electronics turn every pulse into a number, so each cell becomes one dot, called an event. On CD45 against side scatter, lymphocytes, monocytes and neutrophils fall into separate clusters that can be gated.']},
    blasts:{name:'Acute leukaemia',title:'Acute leukaemia',info:'Blasts have dim CD45 and low side scatter, so they fall into the blast gate, between the lymphocytes and the granulocytes on the CD45 against side scatter plot. In this sample they also carry CD34, labelled with PE (orange).',caps:[null,null,
      'Blasts are medium-sized cells with few granules: forward scatter is moderate and side scatter is low.',
      'Blasts carry less CD45 than mature cells, so their green signal is dim. The CD34 antibody, labelled with PE, lights up the blasts only.',
      'A new cluster appears with dim CD45 and low side scatter: the blast gate. The normal clusters shrink.']},
    high:{name:'High flow rate',title:'High flow rate',info:'Raising the sample pressure pushes more sample through and widens the core. Cells no longer cross the centre of the beam, and two may cross together (coincidence). Data are acquired faster but measurements are less precise, with a higher CV. Use a low rate when resolution matters, as in DNA ploidy analysis.',caps:[
      'At a high flow rate the sample core widens and the cells are no longer in single file.',
      'Cells cross the beam off centre, and sometimes two cross together: a doublet is recorded as one large event.',null,null,
      'The clusters spread out, and doublets appear with a high forward scatter. Doublets are removed by plotting pulse area against pulse height.']}};
  ['blasts','high'].forEach(k=>MODES[k].caps=MODES[k].caps.map((c,i)=>c||MODES.normal.caps[i]));
  const VIEWS=[{tx:new V3(0,4.6,0),r:10.5,ph:1.25,th:.45},{tx:new V3(0,0,0),r:6.5,ph:1.3,th:.55},{tx:new V3(2,0,2.2),r:19,ph:.8,th:.5},{tx:new V3(1.4,0,6.4),r:10.5,ph:.95,th:1.25},{tx:SCR.clone(),r:9.5,ph:1.45,th:-.3}];
  const UI=storyUI(api,{dur:40,stages:[['Fluidics',0,.18],['Laser',.18,.36],['Scatter',.36,.58],['Fluorescence',.58,.8],['Dot plot',.8,1]],modes:MODES,modeLabel:'Compare',modeKicker:'Sample',onMode:m=>{mode=m;seed()}});
  seed();api.views=VIEWS;let lastSt=-1;
  api.labels=[
    {title:'Sample needle',r:7,pos:()=>new V3(.3,7.6,0),text:'The sample (cells stained with antibodies) is injected through a needle into the centre of the flow cell. The sample pressure sets the flow rate.'},
    {title:'Sheath fluid',r:7,pos:()=>new V3(1.6,5.4,.6),text:'Buffered saline that surrounds the sample. It flows faster than the sample and narrows it into a thin core without mixing with it (laminar flow).'},
    {title:'Core stream',r:6,pos:()=>new V3(0,2.9,.2),text:'The focused sample stream. At a low flow rate it is about as wide as one cell, so each cell crosses the centre of the beam.'},
    {title:'Laser, 488 nm',r:8,pos:()=>new V3(-9.4,.7,0),text:'The blue argon-type laser excites FITC, PE, PerCP and PE tandem dyes. Clinical instruments add red (633 nm) and violet (405 nm) lasers for more colours.'},
    {title:'Interrogation point',r:5,pos:()=>new V3(0,0,.5),text:'Where the laser meets the stream. Light is scattered and fluorochromes are excited only while a cell is inside the beam.'},
    {title:'Obscuration bar',r:7,pos:()=>new V3(6.6,.35,0),text:'Blocks the direct laser beam so that only light scattered at a small angle (about 0.5 to 10 degrees) reaches the forward detector.'},
    {title:'FSC detector',r:8,pos:()=>new V3(8.4,1.3,0),text:'A photodiode in line with the laser. Forward scatter is roughly proportional to cell size and is also used as the threshold that triggers an event.'},
    {title:'Collection lens',r:6,pos:()=>new V3(0,.7,ZL),text:'Collects light leaving the cell at 90 degrees: side scatter and all the fluorescence.'},
    {title:'Dichroic mirror',r:6,pos:()=>new V3(0,.65,Z1),text:'Reflects light below (or above) a set wavelength and transmits the rest, so each colour is steered to its own detector. Long-pass and short-pass types exist.'},
    {title:'Bandpass filter',r:5,pos:()=>new V3(XP,.6,Z2),text:'Passes a narrow band only, for example 530/30 nm for FITC and 585/42 nm for PE. Overlap of emission spectra that still gets through is corrected by compensation.'},
    {title:'PMT',r:6,pos:()=>new V3(XP+1.4,.65,Z1),text:'A photomultiplier tube turns a few photons into a measurable electrical pulse. Its voltage sets the gain of that channel. Side scatter and each fluorescence colour have their own PMT.'},
    {title:'Dot plot',r:9,pos:()=>SCR.clone().add(new V3(-3.4,1.9,.4)),text:'Each dot is one cell (event). Its position shows two measurements at once. Clusters are selected with gates and reported as percentages.'}];
  api.labels.forEach(L=>L.kicker='Flow cytometer');
  let F=0,lastNow=null;
  return{focus:()=>api.orbit.st.r,fx:P=>{P.range=1.5;P.bloom=.2},tick(dt,now){UI.update(dt);
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.5)}
    const hi=mode==='high';rc=lerp(rc,hi?.55:.2,Math.min(1,dt*3+(dt===0?1:0)));core.scale.set(rc,1,rc);
    const dn=lastNow===null?0:Math.max(0,Math.min(1.2,now-lastNow));lastNow=now;F+=dn*(hi?.26:.15);
    let fsc=0,ssc=0,gr=0,or=0,n=0;for(const k in cI)cI[k].count=0;let ng=0,no=0;const cnt={lym:0,mono:0,neu:0,bla:0};
    for(let i=0;i<NSL;i++){const q=F+i/NSL,u=frac(q),cyc=Math.floor(q),h=hash(i,cyc),k=typeFor(mode,h),dbl=hi&&hash(i+50,cyc)<.24;
      const y=8-u*13.5,a=hash(i+9,cyc)*6.28,rr=hi?rc*.75*hash(i+20,cyc):.03;
      for(let d=0;d<(dbl?2:1);d++){const kk=d?typeFor(mode,hash(i+70,cyc)):k,t=TY[kk],yy=y+d*(t.r+TY[k].r+.03),x=Math.cos(a+d*2)*rr,z=Math.sin(a+d*2)*rr,M=cI[kk],idx=cnt[kk]++;
        const vis=yy<4.9;dum.position.set(x,yy,z);dum.rotation.set(now*.6+i,now*.4,i);dum.scale.setScalar(vis?t.r*Math.min(1,(4.9-yy)*4+.3):0);dum.updateMatrix();M.setMatrixAt(idx,dum.matrix);
        for(let j=0;j<t.g;j++){if(vis){dum.position.copy(GD[j]).multiplyScalar(t.r*1.02).applyEuler(dum.rotation).add(new V3(x,yy,z));const e=dum.rotation.clone();dum.scale.setScalar(1);dum.updateMatrix();gI.setMatrixAt(ng++,dum.matrix);dum.rotation.copy(e)}}
        for(let j=0;j<t.o;j++){if(vis){dum.position.copy(OD[j]).multiplyScalar(t.r*1.02).applyEuler(dum.rotation).add(new V3(x,yy,z));dum.scale.setScalar(1);dum.updateMatrix();oI.setMatrixAt(no++,dum.matrix)}}
        const g=Math.exp(-(yy/.24)*(yy/.24))*(hi?Math.exp(-rr*rr*2):1);fsc+=g*t.fsc*1.6;ssc+=g*t.ssc*1.5;gr+=g*t.cd45*t.g/5;or+=g*(t.o?1:0)}
      if(y<=0&&done[i]!==cyc){if(done[i]!==-1||u<.7)addEv(k,dbl);done[i]=cyc}}
    for(const k in cI){cI[k].count=cnt[k];cI[k].instanceMatrix.needsUpdate=true}gI.count=ng;oI.count=no;gI.instanceMatrix.needsUpdate=true;oI.instanceMatrix.needsUpdate=true;
    SP.forEach((s,i)=>{const v=frac(F*s.v*1.6+s.ph),y=7-v*12.4,k=y>4?1+(y-4)/3*1.15:1;dum.position.set(Math.cos(s.a)*s.r*k,y,Math.sin(s.a)*s.r*k);dum.rotation.set(0,0,0);dum.scale.setScalar(1);dum.updateMatrix();spI.setMatrixAt(i,dum.matrix)});spI.instanceMatrix.needsUpdate=true;
    fsc=Math.min(1,fsc);ssc=Math.min(1,ssc);gr=Math.min(1,gr);or=Math.min(1,or);const any=Math.max(ssc,gr,or);
    beam2.material.opacity=.5-.3*Math.min(1,fsc+ssc);fscC.material.opacity=.05+.5*fsc;fscF.material.emissiveIntensity=.2+2.2*fsc;
    sideC.material.opacity=.04+.4*any;bA.material.opacity=.05+.5*any;bS.material.opacity=.015+.75*ssc;bB.material.opacity=.015+.55*Math.max(gr,or);bG.material.opacity=.015+.75*gr;bC.material.opacity=.012+.8*or;
    PMT[0].face.material.emissiveIntensity=.15+2.5*ssc;PMT[1].face.material.emissiveIntensity=.15+2.5*gr;PMT[2].face.material.emissiveIntensity=.15+2.5*or;
    let fresh=false;for(const e of EV){if(e.age<.6){fresh=true}e.age+=dn}if(dirty||fresh)draw()}}}

/* ================= HAEMATOPOIESIS ================= */
const HP_CAPS=/*HP_CAPS*/[
"Haematopoiesis starts in the bone marrow niche. A rare haematopoietic stem cell (centre) rests against osteoblasts and reticular stromal cells beside a sinusoid. These cells hold it in place with CXCL12 and feed it stem cell factor, SCF (yellow dots). The stem cell is CD34 positive and divides only rarely.",
"The stem cell divides asymmetrically. One daughter stays in the niche to self-renew; the other leaves as a multipotent progenitor. Further divisions commit it to one of two families: the common myeloid progenitor (left) and the common lymphoid progenitor (right). Each step narrows its choices.",
"The common myeloid progenitor gives the megakaryocyte-erythroid progenitor. Erythropoietin, EPO, from the kidney drives the red cell line: the erythroblast shrinks, extrudes its nucleus and becomes a red cell. Thrombopoietin, TPO, from the liver drives the megakaryocyte, a giant polyploid cell that sheds platelets.",
"The other myeloid branch is the granulocyte-monocyte progenitor. G-CSF drives neutrophil production, and M-CSF with GM-CSF drives monocytes. IL-5 gives eosinophils and IL-3 gives basophils. Notice the lobed nucleus of the neutrophil and the kidney-shaped nucleus of the monocyte.",
"On the lymphoid side, the common lymphoid progenitor depends on Flt3 ligand and IL-7. It gives B cells, which mature in the marrow, T cell precursors, which travel to the thymus, and natural killer cells, which depend on IL-15.",
"Mature cells squeeze through the sinusoid wall into the circulation: red cells, neutrophils, monocytes and lymphocytes, while the megakaryocyte sheds platelets into the vessel. A block or a clonal expansion at any level gives disease: aplastic anaemia, leukaemia, myelodysplasia or a myeloproliferative neoplasm."
];
/* Minimal GLB reader (meshes made in Blender, no GLTFLoader needed): returns {name: BufferGeometry}. */
function readGLB(buf){const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546C67)throw Error('not glb');
  let o=12,json=null,bin=null;while(o<dv.byteLength){const len=dv.getUint32(o,true),ty=dv.getUint32(o+4,true);if(ty===0x4E4F534A)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,o+8,len)));else if(ty===0x004E4942)bin=o+8;o+=8+len}
  const CT={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  const acc=i=>{const a=json.accessors[i],v=json.bufferViews[a.bufferView],C=CT[a.componentType],n=NC[a.type];return new C(buf.slice(bin+(v.byteOffset||0)+(a.byteOffset||0),bin+(v.byteOffset||0)+(a.byteOffset||0)+a.count*n*C.BYTES_PER_ELEMENT))};
  const out={};(json.nodes||[]).forEach(nd=>{if(nd.mesh===undefined)return;const p=json.meshes[nd.mesh].primitives[0],g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(acc(p.attributes.POSITION),3));if(p.attributes.NORMAL!==undefined)g.setAttribute('normal',new T.BufferAttribute(acc(p.attributes.NORMAL),3));else g.computeVertexNormals();
    if(p.indices!==undefined)g.setIndex(new T.BufferAttribute(acc(p.indices),1));out[nd.name]=g});return out}
let HAEMO_GLB=null;
function loadHaemoGLB(){if(!HAEMO_GLB)HAEMO_GLB=fetch('media/3d/haemo_cells.glb').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(readGLB);return HAEMO_GLB}
function buildHaemo(api){
  const{scene,ren}=api;const BG=0x120810;ren.setClearColor(BG);scene.fog=new T.Fog(BG,32,90);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xf2f0ff,0x2a1018,.7));const k1=new T.DirectionalLight(0xfff0e6,2.4);k1.position.set(5,12,14);scene.add(k1);const k2=new T.DirectionalLight(0x90b0ff,1.3);k2.position.set(-8,4,-8);scene.add(k2);
  const R=rng(2024),dum=new T.Object3D();
  const SPH=new T.SphereGeometry(1,36,24),CYL=new T.CylinderGeometry(1,1,1,10);
  const mat=(c,o)=>rimify(new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:.42,sheen:.6,sheenColor:new T.Color(0xffd0d8),clearcoat:.2},o||{})),0xffb0c0,.18,3);
  const nuc=c=>new T.MeshStandardMaterial({color:c,roughness:.55,emissive:new T.Color(c).multiplyScalar(.3),envMapIntensity:.5});
  const M=(g,m,x,y,z,sx,sy,sz)=>{const o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);return o};
  const cb=noiseTex(128,5,500);cb.repeat.set(3,2);const body=(r,c,op)=>{const m=M(SPH,mat(c,{transparent:true,opacity:op||.6,bumpMap:cb,bumpScale:1.2}),0,0,0,r);m.renderOrder=2;return m};
  const G=(...a)=>{const g=new T.Group();a.forEach(x=>g.add(x));return g};
  // ---- background: marrow fat, a few red cells ----
  for(let i=0;i<9;i++){const r=1.3+R()*1.1,m=M(SPH,mat(0xe8d49a,{transparent:true,opacity:.2,depthWrite:false,roughness:.5}),-15+i*3.7+R()*2,-2+R()*14,-8-R()*5,r);scene.add(m)}
  const rg=rbcGeo(40,24,'disc');rg.computeBoundingBox();const rw=rg.boundingBox.max.x-rg.boundingBox.min.x,RBCS=1.5/rw;
  {const bg=new T.InstancedMesh(rg,mat(0x8a1420,{roughness:.45}),14);for(let i=0;i<14;i++){dum.position.set(-16+R()*32,-3+R()*17,-4-R()*4);dum.rotation.set(R()*3,R()*3,R()*3);dum.scale.setScalar(RBCS*(1.1+R()*.5));dum.updateMatrix();bg.setMatrixAt(i,dum.matrix)}scene.add(bg)}
  // ---- niche: bone, osteoblasts, reticular cells ----
  const bump=noiseTex(256,31,1400);bump.repeat.set(5,2);
  scene.add(M(new T.SphereGeometry(1,64,32),mat(0xd9c9a6,{roughness:.8,sheen:0,clearcoat:0,bumpMap:bump,bumpScale:2}),0,-4.7,-.5,12,3.3,4.2));
  const surf=(x,z)=>-4.7+3.3*Math.sqrt(Math.max(0,1-(x/12)**2-((z+.5)/4.2)**2));
  const obM=mat(0xe8a86c,{roughness:.5});const OB=[];
  for(let i=-5;i<=5;i++){const x=i*.95+(R()-.5)*.2,z=-.1+(R()-.5)*.8,m=M(SPH,obM,x,surf(x,z)+.3,z,.52,.36,.52);m.rotation.y=R()*3;scene.add(m);OB.push(m)}
  const carM=mat(0xb7c88a,{roughness:.5}),CAR=[[-2.5,-.2,.3],[2.6,.2,-.1]];
  CAR.forEach((c,k)=>{scene.add(M(SPH,carM,c[0],c[1],c[2],.55));for(let j=0;j<6;j++){const a=j/6*6.283+k,e=new V3(c[0]+Math.cos(a)*1.5,c[1]+Math.sin(a)*1.0-.1,c[2]-Math.abs(Math.sin(a*2))*.5);const m=new T.Mesh(CYL,carM);stretch(m,new V3(c[0],c[1],c[2]),e);m.scale.x=m.scale.z=.04;scene.add(m)}});
  // ---- sinusoid (top) with flowing blood ----
  const VY=9.9,VZ=-1.2;
  {const v=M(new T.CylinderGeometry(1.3,1.3,30,48,1,true),mat(0xff7a86,{transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide,roughness:.2}),0,VY,VZ,1);v.rotation.z=Math.PI/2;v.renderOrder=1;scene.add(v);
   const enM=mat(0xf0c0c8,{roughness:.5});for(let i=0;i<11;i++){const x=-12+i*2.4+R(),a=.35+R()*1.2;const m=M(SPH,enM,x,VY+Math.sin(a)*1.3,VZ+Math.cos(a)*1.3,.5,.14,.4);m.rotation.z=-a+Math.PI/2*0;scene.add(m)}}
  const NB=12,bl=new T.InstancedMesh(rg,mat(0xb4232f,{roughness:.45}),NB);scene.add(bl);const BL=[];for(let i=0;i<NB;i++)BL.push({x:-13+i*2.2,y:(R()-.5)*1.1,z:(R()-.5)*.9,ph:R()*6});
  // ---- the lineage tree ----
  const GF={scf:0xffd24a,il3:0xffa24a,flt:0xb4ff6a,epo:0xff6a3a,tpo:0x4fe08a,gcsf:0x40d8ff,mcsf:0x6a8aff,il7:0xc080ff,il15:0xff6ad0};
  const lobe=(x,y,z,r)=>M(SPH,nuc(0x5a2f8f),x,y,z,r);
  const mk={
    hsc:()=>G(body(.85,0xe2c8f0,.4),M(SPH,nuc(0x6a3aa0),0,0,0,.62)),
    mpp:()=>G(body(.74,0xdcdcf6,.4),M(SPH,nuc(0x6a3aa0),0,0,0,.52)),
    cmp:()=>G(body(.74,0xf6d6c4,.4),M(SPH,nuc(0x6a3aa0),0,0,0,.52)),
    clp:()=>G(body(.74,0xc6dcf6,.4),M(SPH,nuc(0x5a4aa0),0,0,0,.54)),
    mep:()=>G(body(.74,0xf2b8b8,.4),M(SPH,nuc(0x6a3aa0),0,0,0,.52)),
    gmp:()=>G(body(.74,0xe8dcaa,.4),M(SPH,nuc(0x6a3aa0),0,0,0,.52)),
    ery:()=>G(body(.7,0xe8688a,.6),M(SPH,nuc(0x3a1a5a),0,0,0,.4)),
    mk:()=>G(body(1.55,0xd88ed8,.4),lobe(-.45,.2,0,.5),lobe(.25,.5,.1,.5),lobe(.5,-.2,-.1,.5),lobe(-.2,-.45,.2,.48),lobe(-.7,-.3,-.1,.4)),
    neu:()=>G(body(.82,0xf2c4b4,.4),lobe(-.34,.1,0,.27),lobe(0,-.18,.1,.27),lobe(.34,.12,0,.27)),
    mono:()=>{const k=M(new T.TorusGeometry(.4,.21,16,32,4.7),nuc(0x5a3a9a),0,0,0,1);k.rotation.z=.5;return G(body(1,0xa4bae6,.5),k)},
    b:()=>G(body(.64,0x8ab4f2,.3),M(SPH,nuc(0x3a3a9a),0,0,0,.5)),
    t:()=>G(body(.64,0x8ee8a8,.3),M(SPH,nuc(0x2a5a7a),0,0,0,.5)),
    nk:()=>{const g=G(body(.68,0xf28cc0,.3),M(SPH,nuc(0x6a2a7a),-.08,0,0,.42));const s=M(SPH,nuc(0xc02050),0,0,0,.07);for(let i=0;i<9;i++){const q=fib(9,i,1).multiplyScalar(.42);const c=s.clone();c.position.set(q.x+.18,q.y,q.z);g.add(c)}return g}};
  const ND=[
   {id:'hsc',x:0,y:0,ta:-1},
   {id:'mpp',par:'hsc',x:0,y:1.9,ta:.16,gf:'scf'},
   {id:'cmp',par:'mpp',x:-4.1,y:3.8,ta:.22,gf:'il3'},{id:'clp',par:'mpp',x:4.1,y:3.8,ta:.25,gf:'flt'},
   {id:'mep',par:'cmp',x:-6.2,y:5.6,ta:.37,gf:'il3'},{id:'ery',par:'mep',x:-8,y:7.6,ta:.43,gf:'epo',leaf:1},{id:'mk',par:'mep',x:-4.7,y:7.6,ta:.47,gf:'tpo'},
   {id:'gmp',par:'cmp',x:-1.9,y:5.6,ta:.55,gf:'il3'},{id:'neu',par:'gmp',x:-2.6,y:7.6,ta:.6,gf:'gcsf',leaf:1},{id:'mono',par:'gmp',x:-.1,y:7.6,ta:.63,gf:'mcsf',leaf:1},
   {id:'b',par:'clp',x:2.9,y:7.6,ta:.71,gf:'il7',leaf:1},{id:'t',par:'clp',x:5.2,y:7.6,ta:.74,gf:'il7',leaf:1},{id:'nk',par:'clp',x:7.4,y:7.6,ta:.77,gf:'il15',leaf:1}];
  const N={};ND.forEach(n=>{N[n.id]=n;n.g=mk[n.id]();n.g.visible=false;scene.add(n.g);n.cur=new V3(n.x,n.y,0);n.base=new V3(n.x,n.y,0);n.ph=R()*6;
    if(n.par){n.eM=new T.MeshStandardMaterial({color:GF[n.gf],emissive:GF[n.gf],emissiveIntensity:.6,transparent:true,opacity:.55,roughness:.4});n.e=new T.Mesh(CYL,n.eM);n.e.visible=false;scene.add(n.e)}});
  // Blender cell models (media/3d/haemo_cells.glb) replace the simple spheres once loaded; ?blender=0 keeps the old look
  if(!/[?&]blender=0/.test(location.search))loadHaemoGLB().then(GM=>{ND.forEach(n=>{const b=GM[n.id+'_body'],c=GM[n.id+'_nuc'];if(!b||!c)return;const g=n.g,bm=g.children[0].material,nm=g.children[1].material;
    bm.bumpMap=null;bm.needsUpdate=true;const keep=n.id==='nk'?g.children.slice(2):[];g.clear();
    const mb=new T.Mesh(b,bm);mb.renderOrder=2;g.add(mb,new T.Mesh(c,nm));const gr=GM[n.id+'_gran'];if(gr)g.add(new T.Mesh(gr,nm));keep.forEach(k=>g.add(k))})}).catch(()=>{});
  // red cell: normoblast -> extruded nucleus -> disc
  const rbcM=mat(0xc02a38,{roughness:.4}),rbc=new T.Mesh(rg,rbcM);rbc.scale.setScalar(RBCS*.95);rbc.visible=false;scene.add(rbc);
  const ejM=M(SPH,nuc(0x3a1a5a),0,0,0,.3);ejM.visible=false;scene.add(ejM);
  // platelets shed by the megakaryocyte
  const NP=10,plI=new T.InstancedMesh(new T.CylinderGeometry(.2,.2,.07,12),mat(0xd8c4f0,{roughness:.4}),NP);plI.frustumCulled=false;scene.add(plI);const PL=[];for(let i=0;i<NP;i++)PL.push({ph:R(),dx:(R()-.5)*1.6,dz:(R()-.5)*.8,sp:.1+R()*.04});
  // growth-factor particles: ride along each active branch; yellow SCF dots orbit the stem cell
  const EL=ND.filter(n=>n.par),NG=EL.length*5+14,gI=new T.InstancedMesh(new T.SphereGeometry(.1,8,6),new T.MeshBasicMaterial({color:0xffffff}),NG);gI.frustumCulled=false;scene.add(gI);
  const GP=[];EL.forEach(n=>{for(let j=0;j<5;j++)GP.push({n,ph:j/5+R()*.1})});for(let j=0;j<14;j++)GP.push({n:null,ph:R()});
  GP.forEach((p,i)=>gI.setColorAt(i,new T.Color(p.n?GF[p.n.gf]:GF.scf)));gI.instanceColor.needsUpdate=true;
  const aura=M(SPH,new T.MeshBasicMaterial({color:0xffd24a,transparent:true,opacity:.05,depthWrite:false,blending:T.AdditiveBlending}),0,0,0,1.5);aura.renderOrder=3;scene.add(aura);
  const hide=(I,i)=>{dum.position.set(0,-99,0);dum.scale.setScalar(0);dum.updateMatrix();I.setMatrixAt(i,dum.matrix)};
  const ST=[['Niche',0,.14],['Commitment',.14,.34],['Red cells, platelets',.34,.54],['Myeloid cells',.54,.68],['Lymphoid cells',.68,.84],['Into blood',.84,1]];
  const VIEWS=[{tx:new V3(0,.4,0),r:10.5,ph:1.4,th:.2},{tx:new V3(0,3.2,0),r:16.5,ph:1.42,th:.1},{tx:new V3(-6,6.2,0),r:14.5,ph:1.42,th:.1},{tx:new V3(-2.2,6.2,0),r:14.5,ph:1.42,th:.1},{tx:new V3(4.6,6,0),r:14.5,ph:1.42,th:.1},{tx:new V3(0,5,0),r:20,ph:1.42,th:.1}];
  const UI=storyUI(api,{dur:38,stages:ST,modes:{normal:{name:'Normal',caps:HP_CAPS}}});let lastSt=-1,fitA=0;
  const L=(title,text,fn,r,st)=>({title,text,r:r||4.5,pos:()=>st.includes(UI.stage())?fn():null,kicker:'Haematopoiesis'});
  const nl=(id,title,text,r,dy,st)=>L(title,text,()=>{const n=N[id];return n.vis?n.cur.clone().add(new V3(0,dy||0,0)):null},r,st);
  api.labels=[
   nl('hsc','Haematopoietic stem cell','Long-term HSC: CD34 positive, CD38 negative, CD90 positive, CD45RA negative. Very rare, quiescent and able to self-renew. It is the cell that reconstitutes the marrow after a stem cell transplant.',4,0,[0,1]),
   L('Niche cells','CXCL12-abundant reticular (CAR) cells and other mesenchymal stromal cells around the sinusoids make CXCL12 and stem cell factor (KIT ligand). SCF binds KIT (CD117) and CXCL12 binds CXCR4 on the stem cell; together they keep it in the niche and alive.',()=>new V3(CAR[0][0],CAR[0][1],CAR[0][2]),4.5,[0]),
   L('Osteoblasts','Osteoblasts line the endosteal bone surface and help keep the stem cell quiet. Bone, marrow fat and the sinusoid wall together make up the niche.',()=>OB[3].position.clone(),4.5,[0]),
   nl('cmp','Common myeloid progenitor','CFU-GEMM. It can still make red cells, platelets, granulocytes and monocytes. It needs SCF with IL-3 and GM-CSF.',4.5,0,[1,2,3]),
   nl('clp','Common lymphoid progenitor','Makes B, T and natural killer cells. It needs Flt3 ligand and IL-7. B cells mature in the marrow; T cell precursors leave for the thymus.',4.5,0,[1,4]),
   nl('mep','Megakaryocyte-erythroid progenitor','EPO pushes it towards red cells and TPO towards megakaryocytes, with GATA1 as a key transcription factor. Both lines are made in the same place.',4.5,0,[2]),
   nl('gmp','Granulocyte-monocyte progenitor','CFU-GM. G-CSF drives neutrophils, M-CSF monocytes and GM-CSF both. IL-5 drives eosinophils and IL-3 drives basophils.',4.5,0,[3]),
   nl('ery','Erythroid cell (EPO)','Erythropoietin, made by peritubular cells of the kidney when oxygen is low, drives the proerythroblast to orthochromatic normoblast. The nucleus is extruded to give the reticulocyte, which matures into the red cell within 1 to 2 days.',4,1.1,[2]),
   nl('mk','Megakaryocyte (TPO)','Thrombopoietin, mainly from the liver, stimulates it. It becomes polyploid by endomitosis, sits against the sinusoid and extends proplatelets that shed platelets into the blood. One megakaryocyte makes thousands of platelets.',5,1.9,[2]),
   nl('neu','Neutrophil (G-CSF)','G-CSF drives its production; recombinant G-CSF (filgrastim) is used after chemotherapy. The nucleus has three or more lobes.',4,1.2,[3]),
   nl('mono','Monocyte (M-CSF)','M-CSF and GM-CSF drive it. It leaves the marrow quickly and becomes a macrophage in the tissues. The nucleus is kidney-shaped.',4,1.4,[3]),
   nl('b','B cell (IL-7)','B cell precursors mature in the marrow under IL-7 and rearrange their immunoglobulin genes. Naive B cells leave for lymph nodes and spleen.',4,1,[4]),
   nl('t','T cell precursor','Leaves the marrow for the thymus, where Notch signalling and IL-7 drive T cell development.',4,1,[4]),
   nl('nk','NK cell (IL-15)','Develops from the common lymphoid progenitor under IL-15. It needs no antigen receptor rearrangement.',4,1,[4]),
   L('Sinusoid','Marrow sinusoids are thin, fenestrated vessels. Mature cells squeeze through the endothelium to enter the blood, and megakaryocytes push proplatelets through it.',()=>new V3(-9,VY+1.4,VZ),6,[5])];
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=1.2;p.bloom=.03},tick(dt,now){UI.update(dt);const t=UI.t;
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.4)}
    {const a=api.stage.clientWidth/Math.max(1,api.stage.clientHeight);if(Math.abs(a-fitA)>.01){fitA=a;api.cam.fov=a<1.25?2*Math.atan(Math.tan(20*Math.PI/180)*1.25/a)*180/Math.PI:40;api.cam.updateProjectionMatrix()}}
    // cells
    ND.forEach((n,i)=>{const par=n.par?N[n.par]:null,u=n.ta<0?1:ease(seg(t,n.ta,n.ta+.05));n.vis=u>.98;n.g.visible=u>.01;
      const home=par?par.base.clone().lerp(n.base,u):n.base.clone();let s=Math.max(.001,u);
      if(n.leaf&&n.id!=='mk'){const k=['ery','neu','mono','b','t','nk'].indexOf(n.id),e=ease(seg(t,.86+k*.012,.93));home.z=lerp(0,VZ,e);home.y=lerp(n.base.y,VY+(k%2?.3:-.3),e);if(t>.93)home.x+=(t-.93)*55;s*=1-seg(home.x,8.4,9.6)}
      n.cur.copy(home);home.x+=Math.sin(now*.9+n.ph)*.07;home.y+=Math.sin(now*1.1+n.ph*2)*.09;n.g.position.copy(home);n.g.rotation.set(0,now*.25+n.ph,0);n.g.scale.setScalar(s*(n.leaf&&n.id!=='ery'?1.3:1));
      if(n.e){const eu=ease(seg(t,n.ta-.02,n.ta+.04)),a=par.base,b=a.clone().lerp(n.base,eu);n.e.visible=eu>.01;stretch(n.e,a,b);n.e.scale.x=n.e.scale.z=.05;n.eu=eu}});
    aura.position.set(0,0,0);aura.scale.setScalar(1.5+Math.sin(now*1.4)*.12);
    // red cell maturation: nucleus extrusion at the end of stage 3
    {const n=N.ery,x=ease(seg(t,.5,.54)),fade=1-seg(t,.5,.54);if(x>0&&n.g.visible){n.g.scale.setScalar(n.g.scale.x*Math.max(.001,1-x*.999));rbc.visible=true;rbc.position.copy(n.g.position);rbc.rotation.set(Math.PI/2*.2,now*.4,.25);rbc.scale.setScalar(RBCS*.95*Math.max(.001,x)*(n.g.scale.x>.001?1:1))
        const s0=n.cur.x>8.4?1-seg(n.cur.x,8.4,9.6):1;rbc.scale.multiplyScalar(s0);ejM.visible=x<1||t<.7;ejM.position.copy(n.g.position).add(new V3(-x*1.8,-x*.5,.3));ejM.scale.setScalar(.3*(1-seg(t,.54,.62)));if(ejM.scale.x<.01)ejM.visible=false}
      else{rbc.visible=false;ejM.visible=false}}
    // platelets
    {const m=N.mk,on=t>m.ta+.1;for(let i=0;i<NP;i++){const p=PL[i];if(!on){hide(plI,i);continue}const u=(now*p.sp+p.ph)%1;dum.position.set(m.cur.x+p.dx*(.5+u),m.cur.y+.9+u*2.4,p.dz*u+u*VZ*.6);dum.rotation.set(now+i,now*.7,i);dum.scale.setScalar(Math.sin(Math.PI*u)*1.3+.001);dum.updateMatrix();plI.setMatrixAt(i,dum.matrix)}plI.instanceMatrix.needsUpdate=true}
    // growth-factor dots
    GP.forEach((p,i)=>{if(!p.n){const a=now*.55+p.ph*6.283,rr=1.45+.3*Math.sin(now+i);const on=t<.34||true;dum.position.set(Math.cos(a)*rr,Math.sin(a*1.3)*rr*.8,Math.sin(a)*rr);dum.scale.setScalar(.8);dum.updateMatrix();gI.setMatrixAt(i,dum.matrix);return}
      if(!p.n.eu||p.n.eu<.99){hide(gI,i);return}const u=(p.ph+now*.16)%1,a=N[p.n.par].base,b=p.n.base;dum.position.copy(a).lerp(b,u);dum.position.x+=Math.sin(now*2+i)*.12;dum.position.z+=Math.cos(now*2+i)*.12;dum.scale.setScalar(Math.sin(Math.PI*u)+.2);dum.updateMatrix();gI.setMatrixAt(i,dum.matrix)});
    gI.instanceMatrix.needsUpdate=true;
    // blood in the sinusoid
    BL.forEach((b,i)=>{const x=((b.x+now*.9+15)%30)-15;dum.position.set(x,VY+b.y+Math.sin(now+b.ph)*.15,VZ+b.z);dum.rotation.set(now*.6+b.ph,b.ph,now*.4);dum.scale.setScalar(RBCS*.9);dum.updateMatrix();bl.setMatrixAt(i,dum.matrix)});bl.instanceMatrix.needsUpdate=true}}}

/* ================= THALASSAEMIA: GLOBIN CHAIN IMBALANCE ================= */
const TH_CAPS=/*TH_CAPS*/{
maj:[
"In the erythroblast, four α-globin genes on chromosome 16 and two β-globin genes on chromosome 11 normally make equal numbers of α and β chains, which pair at once into haemoglobin A, α₂β₂. In β thalassaemia major both β genes are mutated, so β chains are absent (β⁰) or very few (β⁺), while α chains are still made at the normal rate.",
"Watch the two bars. α chains keep coming, but there are almost no β partners, so little haemoglobin A is made. Each cell holds less haemoglobin, which is why the red cells are small and pale: microcytic and hypochromic. The unpaired α chains pile up in the cytoplasm.",
"Free α chains cannot form a stable tetramer. They oxidise to hemichromes and precipitate as inclusion bodies on the inner face of the membrane. Their haem and free iron generate reactive oxygen species, which damage membrane proteins such as protein 4.1 and band 3 and make the cell rigid.",
"This is an erythroblastic island in the marrow. Most erythroblasts loaded with α-chain inclusions die by apoptosis before they mature, and the central macrophage eats them. This is ineffective erythropoiesis, the core of β thalassaemia. Anaemia raises erythropoietin, so the erythroid marrow expands and deforms the bones, yet few cells reach the blood. Cells that still make γ chains have less excess α and survive better, so HbF rises.",
"The few red cells that escape carry rigid inclusions. Macrophages in the spleen and liver pit out the inclusions or destroy the whole cell, so haemolysis adds to the anaemia. The spleen and liver enlarge from this work and from extramedullary haemopoiesis. Ineffective erythropoiesis also suppresses hepcidin, so iron absorption rises; with transfusions this leads to iron overload."],
trait:[
"In β thalassaemia trait one β gene is mutated and the other is normal. β chain output is about half of normal, while all four α genes work.",
"α chains are made somewhat faster than β chains, so there is a mild excess of α chains. Less haemoglobin A is made, and the cells are small: low MCV and MCH, with a normal or slightly low haemoglobin. HbA₂, α₂δ₂, is typically raised above 3.5%, the key diagnostic test.",
"The small excess of free α chains is mostly broken down by proteolytic enzymes in the erythroblast, so only a few small inclusions form.",
"Ineffective erythropoiesis is mild: almost all erythroblasts mature and leave the marrow. The marrow is not greatly expanded and there are no bone changes.",
"The red cells survive nearly normally. There is no significant splenomegaly and no iron overload, so iron should not be given unless iron deficiency is proved. The film shows microcytes, target cells and basophilic stippling."],
hbh:[
"In HbH disease three of the four α-globin genes are deleted or inactive. α chains are scarce, while both β genes work normally.",
"Now β chains are in excess. Without α partners, four β chains join to form HbH, β₄ (the blue clusters). In the fetus the excess γ chains form Hb Bart's, γ₄. Both bind oxygen very tightly and release little of it to the tissues.",
"Unlike free α chains, β₄ tetramers are soluble, so little precipitates in the erythroblast. HbH is unstable, though: it oxidises and precipitates as the red cell ages in the circulation.",
"Because the erythroblasts are spared, ineffective erythropoiesis is much milder than in β thalassaemia. Most erythroblasts mature and reach the blood, and marrow expansion is modest.",
"As the cells age, HbH precipitates into many small inclusions; stained with brilliant cresyl blue they give a golf-ball appearance. The spleen removes these cells, so the anaemia is mainly haemolytic and the spleen enlarges. Oxidant drugs and infection make haemolysis worse."],
norm:[
"A normal erythroblast. Four α-globin genes on chromosome 16 and two β-globin genes on chromosome 11 make α and β chains in equal numbers.",
"The ratio of α to β chain synthesis is close to one. Each α chain meets a β partner at once, giving αβ dimers and then haemoglobin A, α₂β₂. No chains are left over.",
"With no free chains there is no precipitation. The cell fills with soluble haemoglobin, and the membrane stays flexible.",
"In the erythroblastic island, erythroblasts mature around a central macrophage, which takes up the extruded nuclei. Nearly all of them reach the blood as reticulocytes: erythropoiesis is effective.",
"Normal red cells are flexible and fold through the slits of the splenic sinuses. They live about 120 days, and the spleen stays small."]};
function chainGeo(seed){const r=rng(seed),gs=[],H=[];
  for(let i=0;i<5;i++){const c=fib(5,i,seed).multiplyScalar(.3),d=new V3(r()-.5,r()-.5,r()-.5).normalize(),L=.5+r()*.35;H.push([c.clone().addScaledVector(d,-L/2),c.clone().addScaledVector(d,L/2),L])}
  H.forEach(([a,b,L],i)=>{const g=new T.TubeGeometry(helixCurve(a,b,r()*6,L*2.6,.08,0),Math.round(L*40),.065,6);const sh=.82+r()*.3;g.userData.col=[sh,sh,sh];gs.push(g);
    if(i<4){const n=H[i+1][0],l=new T.TubeGeometry(new T.CatmullRomCurve3([b,new V3().lerpVectors(b,n,.5).multiplyScalar(1.3),n]),12,.03,5);l.userData.col=[.7,.7,.7];gs.push(l)}});
  return mergeGeos(gs)}
function buildThal(api){
  const{scene,ren}=api;const BG=0x110a14;ren.setClearColor(BG);scene.fog=new T.Fog(BG,30,95);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xf2f0ff,0x2a1018,.7));const k1=new T.DirectionalLight(0xfff0e6,2.4);k1.position.set(5,10,12);scene.add(k1);const k2=new T.DirectionalLight(0x90b0ff,1.3);k2.position.set(-8,3,-7);scene.add(k2);
  const R=rng(7311),dum=new T.Object3D(),HID=new T.Matrix4().makeScale(0,0,0);
  const SPH=new T.SphereGeometry(1,40,28),SPHL=new T.SphereGeometry(1,14,10),CYL=new T.CylinderGeometry(1,1,1,16);
  const mat=(c,o)=>rimify(new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:.42,sheen:.6,sheenColor:new T.Color(0xffd0d8),clearcoat:.2},o||{})),0xffb0c0,.18,3);
  const M=(g,m,x,y,z,sx,sy,sz)=>{const o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);return o};
  const hideI=(I,i)=>I.setMatrixAt(i,HID);
  const frac=x=>x-Math.floor(x),hsh=(i,c)=>frac(Math.sin(i*127.1+c*311.7)*43758.5453);
  const C_DEG=new T.Color(0x666060),C_SH0=new T.Color(0x9a88cc),C_SH1=new T.Color(0xe0607a),C_EB0=new T.Color(0x8c7ac8),C_EBM=new T.Color(0xb07a9a),C_EBN=new T.Color(0xd86a86),ISL=new V3(20,0,0),C_A=new T.Color(0xf0503c),C_B=new T.Color(0x3f8cff),C_HC=new T.Color(0xa8741e),tc=new T.Color();
  let mode='maj';
  const GENES={maj:[4,0],trait:[4,1],hbh:[1,2],norm:[4,2]},NUM={maj:[40,5],trait:[40,24],hbh:[12,40],norm:[40,40]};
  /* ===== zone A: the erythroblast ===== */
  const CR=3;const cb=noiseTex(128,9,500);cb.repeat.set(3,2);
  const shM=mat(0x9a88cc,{transparent:true,opacity:.24,roughness:.3,bumpMap:cb,bumpScale:.8});const shell=M(SPH,shM,0,0,0,CR);shell.renderOrder=2;scene.add(shell);
  const NUC=new V3(-1.35,.25,-.6);const nb=noiseTex(128,4,900);nb.repeat.set(2,2);
  scene.add(M(SPH,new T.MeshStandardMaterial({color:0x5a3a9a,roughness:.6,bumpMap:nb,bumpScale:2.5,emissive:0x2a1050,emissiveIntensity:.35}),NUC.x,NUC.y,NUC.z,1.2,1.12,1.15));
  // polysomes: an mRNA thread with ribosomes
  const POLY={a:new V3(.7,1.05,1.05),b:new V3(.7,-1.05,1.05)};
  const riboM=new T.MeshStandardMaterial({color:0xe8dcc0,roughness:.5,emissive:0x302010,emissiveIntensity:.3});
  const polyPts={};
  ['a','b'].forEach(k=>{const c=POLY[k],pts=[];for(let i=0;i<=24;i++){const u=i/24;pts.push(new V3(c.x-1+u*2,c.y+Math.sin(u*7)*.18,c.z+Math.cos(u*5)*.2))}const cu=new T.CatmullRomCurve3(pts);
    scene.add(new T.Mesh(new T.TubeGeometry(cu,60,.025,5),new T.MeshStandardMaterial({color:k==='a'?0xffb0a0:0xa8c8ff,emissive:k==='a'?0x802010:0x103080,emissiveIntensity:.6})));
    polyPts[k]=[];for(let i=0;i<6;i++){const p=cu.getPoint(.08+i*.168);polyPts[k].push(p);const g=new T.Group();g.add(M(SPHL,riboM,0,.07,0,.15,.12,.15),M(SPHL,riboM,0,-.09,0,.11,.09,.11));g.position.copy(p);scene.add(g)}});
  // the gene panel (schematic loci) above the cell
  const GY=[5.15,4.45],chrM=new T.MeshStandardMaterial({color:0x8a7ea8,roughness:.55});
  const GPOS={a:[],b:[]};const bandM=[],crosses=[];
  const rod=(x0,x1,y)=>{const m=new T.Mesh(new T.CapsuleGeometry(.17,x1-x0,6,16),chrM);m.rotation.z=Math.PI/2;m.position.set((x0+x1)/2,y,0);scene.add(m)};
  GY.forEach(y=>{rod(-4.6,-1.4,y);rod(1.4,4.6,y);[-3.4,-2.6].forEach(x=>GPOS.a.push(new V3(x,y,0)));GPOS.b.push(new V3(2.9,y,0))});
  const mkBand=(p,c)=>{const m=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.2,roughness:.35});const b=new T.Mesh(CYL,m);b.rotation.z=Math.PI/2;b.position.copy(p);b.scale.set(.215,.36,.215);scene.add(b);bandM.push({m,c:new T.Color(c)});
    const xm=new T.MeshBasicMaterial({color:0xff3030}),x=new T.Group();[1,-1].forEach(s=>{const q=new T.Mesh(new T.BoxGeometry(.62,.07,.07),xm);q.rotation.z=s*.78;x.add(q)});x.position.copy(p).add(new V3(0,0,.3));x.visible=false;scene.add(x);crosses.push(x)};
  GPOS.a.forEach(p=>mkBand(p,0xff5a46));GPOS.b.forEach(p=>mkBand(p,0x4aa0ff));
  const setGenes=()=>{const[ga,gb]=GENES[mode];const onA=[[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3]];const aOn=ga===4?[0,1,2,3]:[3];const bOn=gb===2?[0,1]:gb===1?[1]:[];
    for(let i=0;i<6;i++){const on=i<4?aOn.includes(i):bOn.includes(i-4),B=bandM[i];B.m.color.copy(on?B.c:new T.Color(0x2c2a34));B.m.emissive.copy(on?B.c:new T.Color(0));crosses[i].visible=!on}};
  // mRNA dots flowing from active genes to their polysome
  const NM=36,mI=new T.InstancedMesh(new T.SphereGeometry(.06,8,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}),NM);mI.frustumCulled=false;mI.renderOrder=1;scene.add(mI);
  for(let i=0;i<NM;i++)mI.setColorAt(i,i<24?new T.Color(0xff8a70):new T.Color(0x80b8ff));mI.instanceColor.needsUpdate=true;
  // ratio bars
  const BX=-5.6,BY=-2.7;scene.add(M(new T.BoxGeometry(1.7,.12,.8),new T.MeshStandardMaterial({color:0x4a4058,roughness:.6}),BX,BY-.06,0,1));
  const barA=M(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xf0503c,emissive:0x701808,emissiveIntensity:.5,roughness:.4}),BX-.4,BY,0,.5,.01,.5),barB=M(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x3f8cff,emissive:0x0a2a70,emissiveIntensity:.5,roughness:.4}),BX+.4,BY,0,.5,.01,.5);scene.add(barA,barB);
  // chains
  const cyto=()=>{for(;;){const p=new V3((R()*2-1)*2.3,(R()*2-1)*2.3,(R()*2-1)*2.3);if(p.length()<2.35&&p.distanceTo(NUC)>1.55)return p.add(new V3(.25,0,0))}};
  const NC=80,cI=new T.InstancedMesh(chainGeo(3),new T.MeshStandardMaterial({vertexColors:true,roughness:.38,envMapIntensity:.9}),NC);cI.frustumCulled=false;scene.add(cI);
  for(let i=0;i<NC;i++)cI.setColorAt(i,C_A);
  const CH=[];for(let i=0;i<NC;i++){const a=i<40;CH.push({a,src:polyPts[a?'a':'b'][i%6],home:cyto(),ph:R()*6,rx:R()*6,ry:R()*6})}
  const TC=[];for(let i=0;i<24;i++)TC.push(cyto().multiplyScalar(.95));
  const TET=[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]].map(v=>new V3(...v).normalize().multiplyScalar(.27));
  const SITES=[];for(let i=0;i<6;i++){const a=-.9+i*.55,d=new V3(Math.cos(a)*.75,Math.sin(a*1.7)*.55,.62).normalize();SITES.push(d.multiplyScalar(2.45).add(new V3(.3,0,0)))}
  // inclusion blobs at the membrane
  const incM=new T.MeshStandardMaterial({color:0x6e4312,roughness:.75,emissive:0x1e0e00,emissiveIntensity:.4,bumpMap:nb,bumpScale:3});
  const INC=SITES.map((s,k)=>{const g=new T.Group();for(let j=0;j<6;j++){const q=fib(6,j,k).multiplyScalar(.2);g.add(M(SPHL,incM,q.x,q.y,q.z,.2+R()*.12))}g.position.copy(s);g.scale.setScalar(.001);scene.add(g);return g});
  const NR=36,rI=new T.InstancedMesh(new T.SphereGeometry(.05,8,6),new T.MeshBasicMaterial({color:0xfff2a0,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending}),NR);rI.frustumCulled=false;rI.renderOrder=1;scene.add(rI);const RS=[];for(let i=0;i<NR;i++)RS.push({s:i%6,d:new V3(R()-.5,R()-.5,R()-.5).normalize(),ph:R()});
  let TETS=[];
  function plan(){const[na,nb]=NUM[mode];TETS=[];CH.forEach(c=>{c.on=false;c.tet=null;c.site=null;c.deg=false});
    const A=CH.slice(0,na),B=CH.slice(40,40+nb);A.forEach((c,i)=>{c.on=true;c.tb=.02+.31*(i+.5)/na+(R()-.5)*.004});B.forEach((c,i)=>{c.on=true;c.tb=.02+.31*(i+.5)/nb+(R()-.5)*.004});
    const n=Math.min(na>>1,nb>>1);let k=0;
    for(;k<n;k++){const mem=[A[2*k],A[2*k+1],B[2*k],B[2*k+1]];TETS.push({c:TC[k%24],ph:R()*6,f:Math.max(...mem.map(m=>m.tb))+.025});mem.forEach((m,j)=>{m.tet=TETS.length-1;m.slot=j})}
    const xb=B.slice(2*n);for(let j=0;j+3<xb.length;j+=4){const mem=xb.slice(j,j+4);TETS.push({c:TC[(k++)%24],ph:R()*6,f:Math.max(...mem.map(m=>m.tb))+.025});mem.forEach((m,q)=>{m.tet=TETS.length-1;m.slot=q})}
    A.slice(2*n).forEach((c,j)=>{c.j=j;if(mode==='maj'||(mode==='trait'&&j<4)){c.site=j%(mode==='maj'?6:1);c.off=new V3(R()-.5,R()-.5,R()-.5).multiplyScalar(.5)}else c.deg=true})}
  /* ===== zone B: erythroblastic island in the marrow ===== */
  const XB=20,EBR=3.4;const macM=mat(0xe2c6a8,{roughness:.6,sheen:.3,bumpMap:cb,bumpScale:2});
  const lumpy=(seed,amp)=>{const g=new T.SphereGeometry(1,48,32),p=g.attributes.position,v=new V3(),r=rng(seed),L=[];for(let i=0;i<7;i++)L.push([fib(7,i,seed).clone(),.15+r()*.25]);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);let e=0;for(const[d,a]of L)e+=a*Math.exp(-(1-v.dot(d))*7);v.multiplyScalar(1+e*amp);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g};
  scene.add(M(lumpy(5,1),macM,XB,0,-.3,1.55));
  const EBP=[];for(let i=0;i<8;i++){const a=i/8*6.283+.2;EBP.push(new V3(XB+Math.cos(a)*EBR,Math.sin(a)*EBR*.92,0))}
  EBP.forEach(p=>{const m=new T.Mesh(CYL,macM);stretch(m,new V3(XB,0,-.3),p.clone().lerp(new V3(XB,0,0),.25));m.scale.x=m.scale.z=.17;scene.add(m)});
  const EB=EBP.map((p,i)=>{const sm=mat(0x8c7ac8,{roughness:.4}),g=new T.Group(),s=M(SPH,sm,0,0,0,.8),n=M(SPHL,new T.MeshStandardMaterial({color:0x3a1a6a,roughness:.55,bumpMap:nb,bumpScale:2}),0,0,0,.46);g.add(s,n);g.position.copy(p);scene.add(g);
    const fr=[];for(let j=0;j<5;j++){const f=M(SPHL,sm,0,0,0,.25);f.visible=false;scene.add(f);fr.push({m:f,d:fib(5,j,i).multiplyScalar(.75)})}
    const inc=[];for(let j=0;j<4;j++){const q=fib(4,j,i*3).multiplyScalar(.7);const c=M(SPHL,incM,q.x,q.y,q.z+.15,.15);c.visible=false;g.add(c);inc.push(c)}
    return{p,g,s,n,sm,fr,inc,ph:R()*6}});
  const XEB=[];for(let i=0;i<10;i++){const a=i/10*6.283,g=new T.Group(),sm=mat(0x8070c0,{roughness:.4});g.add(M(SPHL,sm,0,0,0,.58),M(SPHL,new T.MeshStandardMaterial({color:0x3a1a6a}),0,0,0,.36));g.position.set(XB+Math.cos(a)*5.6,Math.sin(a)*5,-.8+R()*.6);g.scale.setScalar(.001);scene.add(g);XEB.push(g)}
  const FATE={maj:[0,1,2,4,5,7],trait:[3],hbh:[6],norm:[]};
  // sinusoid above the island
  const SY=6.6;{const v=M(new T.CylinderGeometry(1.1,1.1,26,40,1,true),mat(0xff7a86,{transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}),XB,SY,-.6,1);v.rotation.z=Math.PI/2;v.renderOrder=1;scene.add(v)}
  const rg=rbcGeo(36,22,'disc'),tg=rbcGeo(36,22,'target');rg.computeBoundingBox();const RS0=1.25/(rg.boundingBox.max.x-rg.boundingBox.min.x);
  const reticM=mat(0xd8607a,{roughness:.45});const RET=EB.map(()=>{const m=new T.Mesh(rg,reticM);m.visible=false;scene.add(m);return m});
  const NE=24,eI=new T.InstancedMesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:0xffa040}),NE);eI.frustumCulled=false;scene.add(eI);
  /* ===== zone C: splenic red pulp, with spleen and liver behind ===== */
  const XC=40;const stM=mat(0xc98a98,{roughness:.5});
  for(let k=0;k<7;k++){const y=-2.7+k*.9,m=new T.Mesh(new T.CapsuleGeometry(.31,4.2,6,14),stM);m.rotation.x=Math.PI/2;m.position.set(XC,y,0);scene.add(m)}
  const SLY=[];for(let k=0;k<6;k++)SLY.push(-2.25+k*.9);
  const MAC=[new V3(XC-2.3,1.9,-.5),new V3(XC-2.7,-1.7,.4),new V3(XC-4.6,.2,-1.4)];
  MAC.forEach((p,i)=>scene.add(M(lumpy(11+i,1.1),macM,p.x,p.y,p.z,1.05)));
  const NRB=18,tI=new T.InstancedMesh(tg,mat(0xffffff,{roughness:.45}),NRB),nI=new T.InstancedMesh(rg,mat(0xffffff,{roughness:.45}),NRB);tI.frustumCulled=nI.frustumCulled=false;scene.add(tI,nI);
  for(let i=0;i<NRB;i++){tI.setColorAt(i,C_A);nI.setColorAt(i,C_A)}
  const tgB=new T.Box3().setFromBufferAttribute(tg.attributes.position),TS0=1.1/(tgB.max.x-tgB.min.x);
  const NDOT=NRB*6,dI=new T.InstancedMesh(SPHL,new T.MeshStandardMaterial({color:0x4a2a6a,roughness:.6,emissive:0x100818}),NDOT);dI.frustumCulled=false;scene.add(dI);
  const RC=[];for(let i=0;i<NRB;i++)RC.push({sl:i%6,dy:(R()-.5)*.5,dz:(R()-.5)*1.8,ph:R()*6,rot:R()*6});
  // organs in the background
  const spG=new T.SphereGeometry(1,64,40);{const p=spG.attributes.position,v=new V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);p.setXYZ(i,v.x*2.7,v.y*1.2*(1-.35*v.x*v.x)+.7*(1-v.x*v.x),v.z*.8)}spG.computeVertexNormals()}
  const lvG=new T.SphereGeometry(1,64,40);{const p=lvG.attributes.position,v=new V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const u=(v.x+1)/2;p.setXYZ(i,v.x*3.4,v.y*1.5*(1-.55*u)+.4*u,v.z*1.7*(1-.4*u))}lvG.computeVertexNormals()}
  const orgM=c=>mat(c,{roughness:.55,transparent:true,opacity:.55,bumpMap:cb,bumpScale:1.5});
  const spleen=new T.Mesh(spG,orgM(0x7a2a4a));spleen.position.set(XC+5.5,-1.2,-9);spleen.rotation.z=-.5;scene.add(spleen);
  const liver=new T.Mesh(lvG,orgM(0x8a3a2a));liver.position.set(XC-8.5,3.6,-10);liver.rotation.z=.15;scene.add(liver);
  const NFe=40,feI=new T.InstancedMesh(SPHL,new T.MeshStandardMaterial({color:0xc06010,emissive:0x803000,emissiveIntensity:.8}),NFe);feI.frustumCulled=false;scene.add(feI);const FE=[];for(let i=0;i<NFe;i++)FE.push(new V3((R()*2-1)*2.4,(R()*2-1)*.8,.9+R()*.5));
  /* ===== story ===== */
  const ST=[['Globin genes',0,.18],['Chain imbalance',.18,.36],['Precipitation',.36,.54],['Ineffective erythropoiesis',.54,.76],['Spleen and liver',.76,1]];
  const MODES={maj:{name:'β thalassaemia major',title:'β thalassaemia major',info:'Two mutated β genes (β⁰ or severe β⁺). Severe anaemia from 6 to 12 months of age as HbF falls, transfusion dependence, hepatosplenomegaly, bone changes and iron overload. HbF is raised and HbA is absent or low.',caps:TH_CAPS.maj},
    trait:{name:'β thalassaemia trait',title:'β thalassaemia trait (minor)',info:'One mutated β gene. Mild microcytic anaemia or none, a normal or raised red cell count, and HbA₂ above 3.5%. Symptomless. Important for genetic counselling.',caps:TH_CAPS.trait},
    hbh:{name:'HbH disease (α)',title:'HbH disease',info:'Three of four α genes lost (--/-α). Moderate microcytic haemolytic anaemia with splenomegaly. HbH (β₄) 5–30% on electrophoresis or HPLC, and golf-ball inclusions with brilliant cresyl blue.',caps:TH_CAPS.hbh},
    norm:{name:'Normal',title:'Normal',info:'Balanced α and β chain synthesis (α:β close to 1). Every chain finds a partner and the cell fills with haemoglobin A.',caps:TH_CAPS.norm}};
  const VIEWS=[{tx:new V3(0,1.6,0),r:17.5,ph:1.36,th:.12},{tx:new V3(-1.4,1.2,0),r:17.5,ph:1.34,th:.3},{tx:new V3(.4,0,.4),r:9.5,ph:1.2,th:-.12},{tx:new V3(XB,.9,0),r:16.5,ph:1.32,th:.1},{tx:new V3(XC-1.5,.6,-3),r:19,ph:1.3,th:.3}];
  const UI=storyUI(api,{dur:46,stages:ST,modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m;setGenes();plan()}});setGenes();plan();let lastSt=-1,fitA=0;
  const L=(title,text,fn,r,st)=>({title,text,r:r||4.5,pos:()=>st.includes(UI.stage())?fn():null,kicker:'Thalassaemia'});
  api.labels=[
    L('α-globin genes','Two genes on each chromosome 16 (HBA2 and HBA1), four in all. Deletions are the usual cause of α thalassaemia: one gene lost is a silent carrier, two lost is α thalassaemia trait, three lost is HbH disease, and four lost is Hb Bart\'s hydrops fetalis. A schematic of the gene loci, drawn outside the nucleus for clarity.',()=>new V3(-3,5.6,0),6,[0,1]),
    L('β-globin gene','One HBB gene on each chromosome 11. Over 300 mutations, mostly point mutations, reduce (β⁺) or abolish (β⁰) its output; about 20 cause most cases. Two affected genes give β thalassaemia major or intermedia; one gives the trait.',()=>new V3(2.9,5.6,0),6,[0,1]),
    L('Polysome','Ribosomes reading globin mRNA. Each new chain takes up a haem and folds. α-haemoglobin-stabilising protein (AHSP) holds a free α chain briefly until a β partner arrives.',()=>POLY.a.clone(),5,[0,1]),
    L('α : β chain ratio','The number of α (red) and β (blue) chains made so far. In globin chain synthesis studies the α:β ratio is about 1 in normal people, about 2 in β thalassaemia trait and much higher in β thalassaemia major.',()=>new V3(BX,BY+2.2,0),6,[1]),
    L('Haemoglobin tetramer','HbA is α₂β₂, built from two stable αβ dimers. In HbH disease the spare β chains form β₄ tetramers (all blue).',()=>{const T_=TETS[0];return T_&&UI.t>T_.f?T_.c.clone():null},4,[1,2]),
    L('Inclusion body','Precipitated α chains and hemichromes bound to the inner face of the membrane. They are seen in marrow erythroblasts with methyl violet staining, and in blood red cells after splenectomy.',()=>mode==='maj'||mode==='trait'?SITES[0].clone():null,3.5,[2]),
    L('Reactive oxygen species','Haem, hemin and free iron from the degraded α chains drive oxygen radical formation (Fenton reaction). Membrane proteins and lipids are oxidised; the cell loses potassium and water, gains calcium and becomes rigid.',()=>mode==='maj'?SITES[2].clone():null,3.5,[2]),
    L('Central macrophage','The nurse cell of the erythroblastic island. It supplies iron, takes up the extruded nuclei and, in β thalassaemia, engulfs the erythroblasts that die.',()=>new V3(XB,0,0),6,[3]),
    L('Dying erythroblast','Apoptosis of erythroblasts carrying α-chain inclusions, from the polychromatic stage onwards. In β thalassaemia major a large share of erythroid output is destroyed inside the marrow.',()=>mode==='maj'?EBP[1].clone():null,5,[3]),
    L('Erythropoietin','Anaemia and tissue hypoxia raise EPO from the kidney. The erythroid marrow expands several-fold, widening the marrow cavities (hair-on-end skull, frontal bossing, overgrown maxilla), and haemopoiesis restarts in the liver and spleen.',()=>new V3(XB-6,-3,0),6,[3]),
    L('Reticulocyte','The cells that survive lose their nucleus and cross the sinusoid wall. In β thalassaemia major the reticulocyte count is low for the degree of anaemia, a sign of ineffective erythropoiesis.',()=>new V3(XB+2,SY,-.6),6,[3]),
    L('Splenic macrophage','Macrophages in the red pulp cords remove rigid red cells with inclusions: either the inclusion is pitted out or the whole cell is eaten (extravascular haemolysis). Kupffer cells in the liver do the same.',()=>MAC[0].clone(),5,[4]),
    L('Sinus slit','Red cells must fold through 1–3 µm slits between the endothelial cells of the venous sinus. Rigid cells and cells with inclusions are held back.',()=>new V3(XC,SLY[3],0),5,[4]),
    L('Spleen','Splenomegaly comes from work hypertrophy, extramedullary haemopoiesis and pooling of red cells. Hypersplenism worsens the anaemia and raises the transfusion need.',()=>spleen.position.clone(),9,[4]),
    L('Liver and iron','Hepatomegaly from extramedullary haemopoiesis and iron. Erythroferrone from the expanded erythroid marrow suppresses hepcidin, so more iron is absorbed; each transfused unit adds about 200–250 mg of iron. Iron collects in the liver, heart and endocrine glands, so chelation is needed.',()=>liver.position.clone(),9,[4])];
  const P=new V3(),Q=new V3(),eu=new T.Euler(),qq=new T.Quaternion(),ZAX=new V3(0,0,1);
  // draw only the part of the story near the camera (three zones far apart along x)
  const ZX=[0,XB,XC],ZONE=[[],[],[]],Z_OF={[cI.id]:0,[mI.id]:0,[rI.id]:0,[eI.id]:1,[tI.id]:2,[nI.id]:2,[dI.id]:2,[feI.id]:2};
  EB.forEach(e=>e.fr.forEach(f=>{Z_OF[f.m.id]=1}));RET.forEach(m=>{Z_OF[m.id]=1});
  scene.children.forEach(o=>{if(o.isLight)return;let z=Z_OF[o.id];if(z===undefined){const x=o.position.x;z=x<10?0:x<30?1:2}ZONE[z].push(o);o.traverse(c=>c.layers.set(z+1))});
  const zoneVis=()=>{const tx=api.orbit.st.tx.x,r=api.orbit.st.r;for(let k=0;k<3;k++){if(Math.abs(tx-ZX[k])<6+r*.5)api.cam.layers.enable(k+1);else api.cam.layers.disable(k+1)}};
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=1.2;p.bloom=.04},tick(dt,now){UI.update(dt);const t=UI.t;
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.6)}
    zoneVis();
    {const a=api.stage.clientWidth/Math.max(1,api.stage.clientHeight);if(Math.abs(a-fitA)>.01){fitA=a;api.cam.fov=a<1.25?2*Math.atan(Math.tan(20*Math.PI/180)*1.25/a)*180/Math.PI:40;api.cam.updateProjectionMatrix()}}
    const maj=mode==='maj';
    /* zone A */
    const[ga,gb]=GENES[mode];let made=[0,0];
    CH.forEach((c,i)=>{if(!c.on||t<c.tb){hideI(cI,i);return}made[c.a?0:1]++;
      const u=ease(seg(t,c.tb,c.tb+.035));P.lerpVectors(c.src,c.home,u);P.x+=Math.sin(now*.9+c.ph)*.08;P.y+=Math.sin(now*1.1+c.ph*2)*.08;P.z+=Math.sin(now*.7+c.ph*3)*.08;
      let s=.5*Math.min(1,.25+u*1.5);tc.copy(c.a?C_A:C_B);eu.set(c.rx+now*.4,c.ry+now*.3,0);
      if(c.tet!==null){const T_=TETS[c.tet],v=ease(seg(t,T_.f,T_.f+.03));Q.copy(TET[c.slot]).applyAxisAngle(UP,now*.5+T_.ph);Q.add(T_.c);Q.x+=Math.sin(now*.6+T_.ph)*.12;Q.y+=Math.sin(now*.8+T_.ph)*.12;P.lerp(Q,v);s*=1-.2*v;eu.set(c.slot*1.6*v+c.rx*(1-v),now*.5*v+c.ry*(1-v),c.slot*.9)}
      else if(c.site!==null){const v=ease(seg(t,.37+c.j*.003,.47+c.j*.003));Q.copy(SITES[c.site]).add(c.off);P.lerp(Q,v);tc.lerp(C_HC,v);s*=1-.3*v}
      else if(c.deg){const v=seg(t,.38+c.j*.004,.46+c.j*.004);s*=Math.max(.001,1-v);tc.lerp(C_DEG,v)}
      dum.position.copy(P);dum.quaternion.setFromEuler(eu);dum.scale.setScalar(s);dum.updateMatrix();cI.setMatrixAt(i,dum.matrix);cI.setColorAt(i,tc)});
    cI.instanceMatrix.needsUpdate=true;cI.instanceColor.needsUpdate=true;
    barA.scale.y=Math.max(.01,made[0]*.085);barA.position.y=BY+barA.scale.y/2;barB.scale.y=Math.max(.01,made[1]*.085);barB.position.y=BY+barB.scale.y/2;
    // cell colour: more haemoglobin = pinker
    {const hb=seg(t,.1,.5)*({norm:1,trait:.75,hbh:.55,maj:.3}[mode]);shM.color.copy(C_SH0).lerp(C_SH1,hb)}
    // mRNA
    for(let i=0;i<NM;i++){const isA=i<24,g=isA?(i%4):(i-24)%2,on=isA?(ga===4||g===3):(gb===2||(gb===1&&g===1));if(!on||t>.4){hideI(mI,i);continue}
      const gp=isA?GPOS.a[g]:GPOS.b[g],dst=polyPts[isA?'a':'b'][i%6],u=frac(now*.35+i*.173);P.copy(gp).lerp(NUC,ease(Math.min(1,u*2)));if(u>.5)P.copy(NUC).lerp(dst,ease((u-.5)*2));dum.position.copy(P);dum.scale.setScalar(Math.sin(Math.PI*u)+.2);dum.quaternion.identity();dum.updateMatrix();mI.setMatrixAt(i,dum.matrix)}
    mI.instanceMatrix.needsUpdate=true;
    const ig=ease(seg(t,.42,.52));INC.forEach((g,k)=>{const sz=maj?1:(mode==='trait'&&k===0?.45:0);g.scale.setScalar(Math.max(.001,ig*sz));g.rotation.y=now*.1+k});
    RS.forEach((r,i)=>{if(!maj||ig<.05||t>.6){hideI(rI,i);return}const u=frac(now*.8+r.ph);dum.position.copy(SITES[r.s]).addScaledVector(r.d,.25+u*.9);dum.scale.setScalar(ig*Math.sin(Math.PI*u)*1.4+.001);dum.quaternion.identity();dum.updateMatrix();rI.setMatrixAt(i,dum.matrix)});rI.instanceMatrix.needsUpdate=true;
    /* zone B */
    const die=FATE[mode];let order=0;
    EB.forEach((e,i)=>{const dies=die.includes(i);const k=dies?order++:0;e.g.position.copy(e.p);e.g.position.x+=Math.sin(now*.8+e.ph)*.05;e.g.position.y+=Math.sin(now+e.ph)*.05;
      const mat_=seg(t,.56,.66);e.sm.color.copy(C_EB0).lerp(maj?C_EBM:C_EBN,mat_);
      if(dies){const ds=.57+k*.018,inc=seg(t,ds,ds+.03),bleb=ease(seg(t,ds+.03,ds+.06)),eat=ease(seg(t,ds+.06,ds+.11));
        e.inc.forEach(c=>{c.visible=inc>0;c.scale.setScalar(.15*inc+.001)});e.g.visible=bleb<1;e.g.scale.setScalar(Math.max(.001,1-.55*bleb));e.n.scale.setScalar(.46*(1-.3*bleb));
        e.fr.forEach(f=>{f.m.visible=bleb>0&&eat<1;P.copy(e.p).addScaledVector(f.d,1+bleb*.5);P.lerp(ISL,eat);f.m.position.copy(P);f.m.scale.setScalar(.27*(1-eat)+.001)});RET[i].visible=false}
      else{e.inc.forEach(c=>c.visible=false);e.fr.forEach(f=>f.m.visible=false);const ext=ease(seg(t,.62,.66)),out=ease(seg(t,.66,.74));
        e.g.visible=true;e.g.scale.setScalar(1);e.s.visible=ext<1;e.n.position.copy(ISL).sub(e.p).multiplyScalar(.75*ext);e.n.scale.setScalar(.46*(1-ext*.6));e.n.visible=out<.9;
        const R_=RET[i];R_.visible=ext>0;P.copy(e.p);P.z+=.2;Q.set(e.p.x+(i-4)*.4,SY,-.6);P.lerp(Q,out);if(t>.74)P.x+=(now*1.2+i*1.7)%10-3;R_.position.copy(P);R_.rotation.set(1.2,now*.5+i,.3);R_.scale.setScalar(RS0*(maj?.78:.95)*Math.max(.001,ext))}});
    XEB.forEach((g,i)=>{const lim={maj:10,hbh:4,trait:0,norm:0}[mode];g.scale.setScalar(i<lim?Math.max(.001,ease(seg(t,.6+i*.008,.68+i*.008))):.001);g.rotation.y=now*.3+i});
    {const n={maj:24,trait:6,hbh:10,norm:4}[mode];for(let i=0;i<NE;i++){if(i>=n||t<.54){hideI(eI,i);continue}const u=frac(now*.25+i/n);P.set(XB-11+u*9,-4.5+Math.sin(i*2.1)*1.6+u*3,(hsh(i,1)-.5)*2);dum.position.copy(P);dum.scale.setScalar(Math.sin(Math.PI*u)+.2);dum.quaternion.identity();dum.updateMatrix();eI.setMatrixAt(i,dum.matrix)}eI.instanceMatrix.needsUpdate=true}
    /* zone C */
    {const thal=mode!=='norm',I=thal?tI:nI,O=thal?nI:tI,cyc=now*.11;let di=0;
      RC.forEach((c,i)=>{const q=cyc+i/NRB,u=frac(q),h=hsh(i,Math.floor(q)),sy=SLY[c.sl];
        const fate=mode==='maj'?(h<.45?2:h<.7?1:0):mode==='hbh'?(h<.3?2:h<.6?1:0):mode==='trait'?(h<.06?2:0):0;
        const x=XC-10+u*16,mac=MAC[c.sl<3?0:1];let sc=thal?TS0*(mode==='trait'?.8:.85):RS0*1.05,sq=1-.65*Math.exp(-(((x-XC)/.6)**2));
        P.set(x,lerp(sy+c.dy,sy,seg(x,XC-3,XC-.4)),lerp(c.dz,0,seg(x,XC-3,XC-.4))*(x<XC?1:1)+0);if(x>XC)P.z=lerp(0,c.dz,seg(x,XC,XC+3));P.y+=Math.sin(now+c.ph)*.06;
        let eat=0;if(fate===2){eat=ease(seg(x,XC-3.2,XC-1.2));P.lerp(mac,eat);sc*=Math.max(.001,1-eat)}
        dum.position.copy(P);dum.quaternion.setFromEuler(eu.set(0,0,Math.PI/2));qq.setFromAxisAngle(UP,c.rot+(fate===2?now:0));dum.quaternion.premultiply(qq);
        dum.scale.set(sc,sc*(fate===2?1:sq),sc*(fate===2?1:sq));dum.updateMatrix();I.setMatrixAt(i,dum.matrix);hideI(O,i);
        tc.setHex(thal?(mode==='trait'?0xd8505e:0xe0788a):0xc02a38);I.setColorAt(i,tc);
        // inclusions riding on the cell
        const nd=mode==='maj'?2:mode==='hbh'?6:0,pit=fate===1?ease(seg(x,XC-1.8,XC-.6)):0;
        for(let j=0;j<6;j++){const id=i*6+j;if(j>=nd||eat>.95||(fate===0&&mode==='maj'&&j>0)){hideI(dI,id);continue}
          const a=j*1.05+c.ph,rr=mode==='maj'?.18:.3;Q.set(Math.cos(a)*rr*(sc/TS0),.17,Math.sin(a)*rr*(sc/TS0));Q.applyQuaternion(dum.quaternion);Q.add(P);
          if(pit>0)Q.lerp(mac,pit);dum.position.copy(Q);dum.scale.setScalar((mode==='maj'?.16:.075)*(1-eat)*(1-pit*.7)+.001);dum.quaternion.identity();dum.updateMatrix();dI.setMatrixAt(id,dum.matrix)}});
      I.instanceMatrix.needsUpdate=true;O.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true;dI.instanceMatrix.needsUpdate=true}
    {const g=ease(seg(t,.78,.95)),f={maj:.55,hbh:.4,trait:.04,norm:0}[mode];spleen.scale.setScalar(1+g*f);liver.scale.setScalar(1+g*f*.6);
      const fe=maj?ease(seg(t,.86,.99)):0;FE.forEach((p,i)=>{if(fe*NFe<=i){hideI(feI,i);return}P.copy(p).multiply(liver.scale).applyAxisAngle(ZAX,liver.rotation.z).add(liver.position);dum.position.copy(P);dum.scale.setScalar(.12);dum.quaternion.identity();dum.updateMatrix();feI.setMatrixAt(i,dum.matrix)});feI.instanceMatrix.needsUpdate=true}
  }}}

/* ================= SICKLE CELL ================= */
const HS_CAPS=/*HS_CAPS*/[
"Inside a red cell the haemoglobin tetramers float freely, packed at about 340 grams per litre. In sickle cell anaemia a single point mutation changes the sixth amino acid of beta globin from glutamic acid to valine. While the cell is oxygenated, this HbS behaves almost like HbA and the cell is a normal biconcave disc.",
"In the tissues, oxygen leaves the haemoglobin. Deoxygenated HbS exposes the valine as a sticky hydrophobic patch (orange), which fits into a pocket on a neighbouring molecule. Low oxygen, acidosis, dehydration and fever all push the cell towards this state.",
"After a delay, which depends on the haemoglobin concentration and on how long the cell stays deoxygenated, the molecules stack into long, rigid, helical polymers. The fibres align along the cell. Fetal haemoglobin, HbF, does not join the polymer, so a cell rich in HbF resists sickling.",
"The stiff fibres push on the membrane and bend the cell into a crescent. At first, reoxygenation melts the fibres and the cell recovers. After repeated cycles the membrane is damaged, the cell loses water, and it stays sickled. These irreversibly sickled cells are destroyed early, so haemolysis follows.",
"Rigid sickled cells, together with adherent red cells and white cells, stick to the endothelium and wedge at the entrance to small vessels. Flow stops, the tissue downstream becomes ischaemic, and the patient has a painful vaso-occlusive crisis."
];
const HS_CAPS2=/*HS_CAPS2*/[
"Inside a red cell the haemoglobin tetramers float freely, packed at about 340 grams per litre. In sickle cell anaemia a single point mutation changes the sixth amino acid of beta globin from glutamic acid to valine. While the cell is oxygenated, this HbS behaves almost like HbA and the cell is a normal biconcave disc.",
"In the tissues, oxygen leaves the haemoglobin. Deoxygenated HbS exposes the valine as a sticky hydrophobic patch (orange), which fits into a pocket on a neighbouring molecule. Low oxygen, acidosis, dehydration and fever all push the cell towards this state.",
"With hydroxycarbamide, more of the haemoglobin is HbF (pink). HbF does not join the polymer, so the fibres are fewer and shorter, and they form later.",
"With so little polymer, the cell is only mildly deformed and recovers when it is reoxygenated. Fewer cells become irreversibly sickled.",
"The cells stay flexible and squeeze through the capillary, so flow continues and the tissue stays oxygenated. This is why hydroxycarbamide reduces pain crises and acute chest syndrome."
];
function buildSickle(api){
  const{scene,ren}=api;const BG=0x120a10;ren.setClearColor(BG);scene.fog=new T.Fog(BG,26,80);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xf2f0ff,0x2a1018,.7));const k1=new T.DirectionalLight(0xfff0e6,2.4);k1.position.set(5,10,9);scene.add(k1);const k2=new T.DirectionalLight(0x90b0ff,1.3);k2.position.set(-8,3,-7);scene.add(k2);
  const R=rng(5150),dum=new T.Object3D();
  const mat=(c,o)=>rimify(new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:.42,sheen:.6,sheenColor:new T.Color(0xffd0d8),clearcoat:.2},o||{})),0xffb0c0,.2,3);
  const VX=19;
  // ---- the deformable cell: disc -> sickle through one smooth map T(p,s) ----
  const DW=48,DH=32,base=rbcGeo(DW,DH,'disc'),k0=1.6/3.91;base.scale(k0,k0,k0);const P0=base.attributes.position.array.slice();
  const XE=1.6;
  function T3(x,y,z,s,o){if(s<1e-3){o[0]=x;o[1]=y;o[2]=z;return o}
    const xs=1+1.1*s,x1=x*xs;let y1=y*(1+.3*s),z1=z*(1-.62*s);const q=x1/(XE*xs),tp=Math.max(.12,1-.8*s*q*q);y1*=tp;z1*=tp;
    const k=s/4.2,a=x1*k,Rr=1/k,sag=Rr*(1-Math.cos(XE*xs*k))*.5;o[0]=(Rr-z1)*Math.sin(a);o[1]=y1;o[2]=Rr-(Rr-z1)*Math.cos(a)-sag;return o}
  const shell=new T.Mesh(base,mat(0xc4283a,{transparent:true,opacity:.34,roughness:.3}));shell.renderOrder=2;scene.add(shell);
  let lastS=-1;const tmp=[0,0,0];
  const setShape=s=>{if(Math.abs(s-lastS)<1e-4)return;lastS=s;const p=base.attributes.position.array;for(let i=0;i<p.length;i+=3){T3(P0[i],P0[i+1],P0[i+2],s,tmp);p[i]=tmp[0];p[i+1]=tmp[1];p[i+2]=tmp[2]}base.attributes.position.needsUpdate=true;base.computeVertexNormals();fixSeams(base,DW,DH);base.computeBoundingSphere()};
  // sickle geometry for the vessel
  const sg=rbcGeo(32,20,'disc');sg.scale(k0,k0,k0);{const p=sg.attributes.position.array;for(let i=0;i<p.length;i+=3){T3(p[i],p[i+1],p[i+2],1,tmp);p[i]=tmp[0];p[i+1]=tmp[1];p[i+2]=tmp[2]}sg.computeVertexNormals();fixSeams(sg,32,20)}
  const dg=rbcGeo(32,20,'disc');dg.scale(k0,k0,k0);
  // ---- haemoglobin beads ----
  const NB=224,bg=molGeo(4,7,[1,1,1],.06),bI=new T.InstancedMesh(bg,new T.MeshStandardMaterial({vertexColors:true,roughness:.4,envMapIntensity:.9}),NB);bI.frustumCulled=false;scene.add(bI);
  const pI=new T.InstancedMesh(new T.SphereGeometry(.035,8,6),new T.MeshStandardMaterial({color:0xff9a1e,emissive:0xff7a00,emissiveIntensity:1.6}),NB);pI.frustumCulled=false;scene.add(pI);
  const B=[];for(let i=0;i<NB;i++){let x,y,z;do{x=(R()*2-1)*1.35;z=(R()*2-1)*1.35;}while(x*x+z*z>1.8);y=(R()*2-1)*(.1+.1*(x*x+z*z)/1.8);B.push({x,y,z,rx:R()*6,ry:R()*6,rz:R()*6,ph:R()*6,f:R()<.5,i})}
  const HEX=[[0,0],[.13,0],[-.13,0],[.065,.113],[-.065,.113],[.065,-.113],[-.065,-.113]];
  const C_S=new T.Color(0xd23a30),C_F=new T.Color(0xf4a0c0);
  // oxygen
  const NO=26,oI=new T.InstancedMesh(new T.SphereGeometry(.05,10,8),new T.MeshBasicMaterial({color:0x7fd8ff}),NO);oI.frustumCulled=false;scene.add(oI);const OX=[];for(let i=0;i<NO;i++)OX.push({b:B[i*7%NB],d:new V3(R()-.5,R()*.6-.1,R()-.5).normalize(),ph:R()});
  // ---- vessel with a capillary entrance ----
  const prof=[];for(let i=0;i<=40;i++){const x=6+i*.7,u=seg(x,13.5,18.5);prof.push(new T.Vector2(lerp(2.5,.95,ease(u)),x))}
  const ves=new T.Mesh(new T.LatheGeometry(prof,40),mat(0xff7a86,{transparent:true,opacity:.1,depthWrite:false,side:T.DoubleSide,roughness:.2}));ves.rotation.z=-Math.PI/2;ves.position.set(0,0,0);ves.renderOrder=1;scene.add(ves);
  const vr=x=>lerp(2.5,.95,ease(seg(x,13.5,18.5)));
  const tis=new T.Mesh(new T.SphereGeometry(1,32,24),new T.MeshStandardMaterial({color:0x6a7aa0,transparent:true,opacity:.18,roughness:.8,depthWrite:false,emissive:0x203060,emissiveIntensity:.3}));tis.scale.set(6,3.2,3.2);tis.position.set(VX+9.5,0,0);tis.renderOrder=0;scene.add(tis);
  const QX=new T.Quaternion().setFromAxisAngle(new V3(1,0,0),Math.PI/2),QZ=new T.Quaternion(),ZZ=new V3(0,0,1);const NV=16,nI=new T.InstancedMesh(dg,mat(0xb4232f,{roughness:.45}),NV),sI=new T.InstancedMesh(sg,mat(0x8c1c2c,{roughness:.45}),NV);nI.frustumCulled=sI.frustumCulled=false;scene.add(nI,sI);
  const NS=7,VC=[];for(let i=0;i<NV;i++)VC.push({x:7+i*1.15,y:(R()-.5)*1.2,z:(R()-.5)*1.2,r:R()*6,sick:i%2===0&&i<NS*2,v:0,slot:null});
  const SL=[[16.2,.5,.2,1.1],[16.9,-.4,.5,2],[16.6,.2,-.55,.4],[17.7,-.2,-.1,2.6],[17.6,.6,-.4,.8],[17.9,-.7,.4,1.7],[18.3,.15,.15,.2]];
  let mode='ss';const ST=[['Oxygenated',0,.16],['Deoxygenation',.16,.36],['Polymerisation',.36,.56],['Sickling',.56,.76],['Occlusion',.76,1]];
  const MODES={ss:{name:'Sickle cell disease (HbSS)',caps:HS_CAPS},hu:{name:'With hydroxycarbamide (more HbF)',title:'Hydroxycarbamide',info:'Hydroxycarbamide (hydroxyurea) raises fetal haemoglobin. HbF does not enter the HbS polymer, so sickling and vaso-occlusion fall: fewer pain crises, fewer episodes of acute chest syndrome and fewer transfusions. The main toxicity is marrow suppression.',caps:HS_CAPS2}};
  const VIEWS=[{tx:new V3(0,0,0),r:6.5,ph:1.1,th:.35},{tx:new V3(0,0,0),r:6,ph:1.0,th:.1},{tx:new V3(0,0,0),r:5.6,ph:1.25,th:-.1},{tx:new V3(0,0,0),r:7,ph:.5,th:0},{tx:new V3(VX-2,0,0),r:11.5,ph:1.5,th:0}];
  const UI=storyUI(api,{dur:42,stages:ST,modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m;lastS=-1}});let lastSt=-1,fitA=0;
  const L=(title,text,fn,r,st)=>({title,text,r:r||3.5,pos:()=>st.includes(UI.stage())?fn():null,kicker:'Sickle cell'});
  api.labels=[
    L('HbS tetramer','Two alpha and two beta(S) chains. The only change is Glu6Val on the beta chain (HBB c.20A>T). In the oxygenated state HbS is soluble.',()=>new V3(B[3].x,B[3].y,B[3].z),3.2,[0]),
    L('Oxygen leaving','As the cell passes through tissues, oxygen is released. Deoxygenation is what exposes the valine patch.',()=>OX[0].cur||null,3.5,[1]),
    L('Valine patch','The hydrophobic valine at position 6 of deoxy HbS fits a complementary pocket on a neighbouring beta chain, the start of polymerisation.',()=>new V3(B[8].x,B[8].y+.1,B[8].z),3.2,[1]),
    L('HbS polymer','Double-stranded helical fibres of 14 strands. They form after a delay that is steeply dependent on HbS concentration. HbF and, to a lesser extent, HbA do not join the polymer.',()=>new V3(0,.05,.1),3.5,[2]),
    L('Sickled cell','The rigid crescent cannot squeeze through narrow slits. Repeated sickling damages the membrane (calcium entry, K-Cl cotransport and the Gardos channel dehydrate the cell) and makes the sickling irreversible.',()=>new V3(1.6,.3,.3),4,[3]),
    L('Vaso-occlusion','Sickled cells, reticulocytes, white cells and platelets adhere to activated endothelium and block small vessels. Inflammation, hypoxia and reperfusion injury keep the cycle going.',()=>new V3(VX-2,1.4,0),5,[4]),
    L('Ischaemic tissue','Downstream tissue is starved of oxygen: bone pain, acute chest syndrome, stroke, priapism and splenic infarction.',()=>new V3(VX+8,1.5,0),6,[4])];
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=1.2;p.bloom=.03},tick(dt,now){UI.update(dt);const t=UI.t,hu=mode==='hu';
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.4)}
    {const a=api.stage.clientWidth/Math.max(1,api.stage.clientHeight);if(Math.abs(a-fitA)>.01){fitA=a;api.cam.fov=a<1.25?2*Math.atan(Math.tan(20*Math.PI/180)*1.25/a)*180/Math.PI:40;api.cam.updateProjectionMatrix()}}
    const smax=hu?.28:1,s=ease(seg(t,.56,.72))*smax,poly=ease(seg(t,hu?.44:.38,hu?.54:.52)),sticky=ease(seg(t,.22,.34));
    setShape(s);shell.visible=t<.995||true;
    // beads
    const sl=B.filter(b=>!(hu&&b.f)),nS=sl.length;sl.forEach((b,j)=>{b.j=j});
    B.forEach((b,i)=>{const hf=hu&&b.f,chain=!hf;let x=b.x+Math.sin(now*1.3+b.ph)*.03*(1-poly*.9),y=b.y+Math.sin(now*1.1+b.ph*2)*.02*(1-poly),z=b.z+Math.sin(now*1.7+b.ph*3)*.03*(1-poly*.9);
      if(chain&&poly>0){const j=b.j,f=j%7,k=Math.floor(j/7),n=Math.ceil(nS/7),cx=(k-(n-1)/2)*(2.7/Math.max(n-1,1)),h=HEX[f];x=lerp(x,cx,poly);y=lerp(y,h[0]*.9,poly);z=lerp(z,h[1]+(f%2?.1:-.1)*0,poly)}
      T3(x,y,z,s,tmp);const sx=chain?(1+poly*.9)*(1+1.1*s*(poly>0?1:0)):1;
      dum.position.set(tmp[0],tmp[1],tmp[2]);dum.rotation.set(b.rx*(1-poly*(chain?1:0)),b.ry*(1-poly*(chain?1:0)),b.rz*(1-poly*(chain?1:0)));dum.scale.set(sx,1,1);dum.updateMatrix();bI.setMatrixAt(i,dum.matrix);
      bI.setColorAt(i,hf?C_F:C_S);
      if(chain&&sticky>0&&poly<.98){dum.position.set(tmp[0],tmp[1]+.07,tmp[2]);dum.scale.setScalar(sticky*(1-poly*.6)+.001);dum.updateMatrix();pI.setMatrixAt(i,dum.matrix)}else{dum.position.set(0,-99,0);dum.scale.setScalar(0);dum.updateMatrix();pI.setMatrixAt(i,dum.matrix)}});
    bI.instanceMatrix.needsUpdate=true;bI.instanceColor.needsUpdate=true;pI.instanceMatrix.needsUpdate=true;
    // oxygen escaping
    OX.forEach((o,i)=>{const u=seg(t,.18+o.ph*.06,.34);const on=u>0&&u<1;if(!on){dum.position.set(0,-99,0);dum.scale.setScalar(0)}else{o.cur=new V3(o.b.x,o.b.y,o.b.z).addScaledVector(o.d,.3+u*2.6);dum.position.copy(o.cur);dum.scale.setScalar(1-seg(u,.7,1))}dum.rotation.set(0,0,0);dum.updateMatrix();oI.setMatrixAt(i,dum.matrix)});oI.instanceMatrix.needsUpdate=true;
    // the cell dims away in stage 5 while the camera moves to the vessel
    shell.material.opacity=.34;
    // vessel flow
    if(t<.74){VC.forEach((c,i)=>{c.x=7+i*1.15;c.v=0;c.slot=null;c.fix=false;c.sick=hu?(i===4):(i%2===0&&i<NS*2)})}
    else{const jam=!hu;const q=VC.slice().sort((a,b)=>b.x-a.x);let lim=jam?15.6:99,si2=0;
      VC.filter(c=>c.sick&&jam).forEach(c=>{if(c.slot===null)c.slot=SL[si2++%SL.length]});
      q.forEach(c=>{if(c.sick&&jam){const sl=c.slot;if(!c.fix){c.x+=Math.min(1,dt*1.6)*(sl[0]-c.x)*.9+dt*.4;if(Math.abs(c.x-sl[0])<.15)c.fix=true}else c.x=lerp(c.x,sl[0],.1);c.y=lerp(c.y,sl[1],.05);c.z=lerp(c.z,sl[2],.05);return}
        const sp=2.2*(hu?1.15:1);let nx=c.x+sp*dt;const mx=lim;if(nx>mx)nx=Math.max(c.x,mx);c.x=nx;lim=Math.min(lim,c.x-.78);if(c.x>VX+13){c.x=7+R()*.6;c.y=(R()-.5)*1.2;c.z=(R()-.5)*1.2}})}
    VC.forEach((c,i)=>{const r=vr(c.x),ac=Math.min(.95,Math.max(0,r-.55));const yy=clamp(c.y,-ac,ac),zz=clamp(c.z,-ac,ac);const sk=c.sick;const I=sk?sI:nI,O=sk?nI:sI;
      const sc=sk?.6:.5*Math.min(1,r/1.1+.1);dum.position.set(c.x,yy,zz);dum.quaternion.copy(QX);if(sk)dum.quaternion.premultiply(QZ.setFromAxisAngle(ZZ,c.slot?c.slot[3]:c.r+now*.5));else dum.quaternion.premultiply(QZ.setFromAxisAngle(ZZ,.15*Math.sin(c.r+now*.4)));dum.scale.setScalar(sc);dum.updateMatrix();I.setMatrixAt(i,dum.matrix);dum.position.set(0,-99,0);dum.scale.setScalar(0);dum.updateMatrix();O.setMatrixAt(i,dum.matrix)});
    nI.instanceMatrix.needsUpdate=true;sI.instanceMatrix.needsUpdate=true;
    const isch=hu?0:ease(seg(t,.86,1));tis.material.emissiveIntensity=.3;tis.material.color.setRGB(.42-.14*isch,.48-.2*isch,.63-.3*isch);tis.material.opacity=.18+.12*isch}}}

/* ================= TTP: ADAMTS13 DEFICIENCY ================= */
const TTP_CAPS=/*TTP_CAPS*/[
"Endothelial cells store von Willebrand factor in Weibel–Palade bodies. When they are stimulated, VWF is released as ultra-large multimers: long strings (lilac) anchored to the vessel wall and stretched by the flow. In this form VWF is at its most adhesive.",
"Normally the protease ADAMTS13 (cyan) cuts each string at the A2 domain, the Tyr1605–Met1606 bond. In acquired TTP an autoantibody (orange) inactivates or clears ADAMTS13, so its activity falls below 10 percent and the strings are not cut. Congenital TTP, the Upshaw–Schulman syndrome, is caused by ADAMTS13 gene mutations.",
"Platelets (yellow) bind the uncut strings through GP Ib-IX-V and line up along them like beads. Shear stress in small arterioles and capillaries makes this worse.",
"The platelets pile up into microthrombi that are rich in VWF and poor in fibrin. They narrow arterioles and capillaries. Platelets are consumed, so the count falls, while PT and APTT stay normal.",
"Red cells forced past the partly blocked vessel and the VWF strands are cut into fragments: schistocytes, helmet cells and triangles. This is microangiopathic haemolytic anaemia, with high LDH, low haptoglobin and raised indirect bilirubin. Downstream tissue, mainly brain, heart and kidney, becomes ischaemic. TTP is an emergency: plasma exchange, steroids, rituximab and caplacizumab; avoid platelet transfusion."
];
const TTP_CAPS2=/*TTP_CAPS2*/[
TTP_CAPS[0],
"ADAMTS13 (cyan) cuts each string at the A2 domain. The strings are trimmed to normal-sized multimers, which float away as small, much less sticky pieces.",
"With normal-sized multimers, platelets (yellow) are not captured. They flow on in the centre of the stream and bind VWF only at a real site of vessel injury.",
"No microthrombus forms. The lumen stays open and the platelet count is normal.",
"Red cells pass through intact as biconcave discs, there are essentially no schistocytes on the film, and the tissue downstream receives its oxygen."
];
function buildTTP(api){
  const{scene,ren}=api;const BG=0x120a10;ren.setClearColor(BG);scene.fog=new T.Fog(BG,26,80);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xf2f0ff,0x2a1018,.7));const k1=new T.DirectionalLight(0xfff0e6,2.4);k1.position.set(5,10,9);scene.add(k1);const k2=new T.DirectionalLight(0x90b0ff,1.3);k2.position.set(-8,3,-7);scene.add(k2);
  const R=rng(913),dum=new T.Object3D();
  const mat=(c,o)=>rimify(new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:.42,sheen:.6,sheenColor:new T.Color(0xffd0d8),clearcoat:.2},o||{})),0xffb0c0,.2,3);
  const VL=24,VR=2.3,FY=-1.95;
  const ves=new T.Mesh(new T.CylinderGeometry(VR,VR,VL,48,1,true),mat(0xff7a86,{transparent:true,opacity:.1,depthWrite:false,side:T.DoubleSide,roughness:.2}));ves.rotation.z=Math.PI/2;ves.position.x=VL/2;ves.renderOrder=1;scene.add(ves);
  const fl=new T.Mesh(new T.BoxGeometry(VL,.1,2.2),mat(0xc86a78,{roughness:.6}));fl.position.set(VL/2,FY-.05,0);scene.add(fl);
  const tis=new T.Mesh(new T.SphereGeometry(1,32,24),new T.MeshStandardMaterial({color:0x6a7aa0,transparent:true,opacity:.18,roughness:.8,depthWrite:false,emissive:0x203060,emissiveIntensity:.3}));tis.scale.set(6,3.2,3.2);tis.position.set(VL+4.5,0,0);scene.add(tis);
  // VWF strings
  const NS=6,NB=26,A=[],AN=[],PH=[];for(let k=0;k<NS;k++){A.push(new V3(6.3+k*1.15,FY,(R()-.5)*1.5));AN.push(.2+R()*.12);PH.push(R()*6)}
  const bI=new T.InstancedMesh(new T.SphereGeometry(.1,8,6),new T.MeshStandardMaterial({color:0xb48cff,emissive:0x3a2070,roughness:.4}),NS*NB);bI.frustumCulled=false;scene.add(bI);
  const wI=new T.InstancedMesh(new T.SphereGeometry(.2,12,10),new T.MeshStandardMaterial({color:0xd8c0ff,roughness:.4}),NS);wI.frustumCulled=false;scene.add(wI);A.forEach((a,k)=>{dum.position.set(a.x,a.y+.02,a.z);dum.scale.set(1,.7,1);dum.updateMatrix();wI.setMatrixAt(k,dum.matrix)});
  const sp=(k,u,now,o,len)=>{const x=u*len,w=Math.sin(u*5+PH[k]-now*2.5)*.16*u;return o.set(A[k].x+Math.cos(AN[k])*x,Math.min(1.5,A[k].y+Math.sin(AN[k])*x),A[k].z+w)};
  // platelets
  const NP=84,pg=new T.SphereGeometry(.13,10,8),pI=new T.InstancedMesh(pg,new T.MeshStandardMaterial({color:0xf2c14e,emissive:0x4a3000,roughness:.45}),NP);pI.frustumCulled=false;scene.add(pI);
  const PL=[];for(let i=0;i<NP;i++){const a=R()*6.28,r=Math.sqrt(R())*1.7;PL.push({k:i%NS,u:.12+(Math.floor(i/NS)+R()*.6)/(NP/NS)*.85,x0:R()*VL,sp:1.4+R()*.5,fy:Math.sin(a)*r,fz:Math.cos(a)*r,cx:12.6+(R()-.5)*3.4,cy:FY+.2+R()*1.1,cz:(R()-.5)*1.6,o:new V3((R()-.5)*.28,(R()-.5)*.28,(R()-.5)*.28)})}
  // red cells and fragments
  const dg=rbcGeo(24,16,'disc');dg.scale(.11,.11,.11);const fg=new T.TetrahedronGeometry(.2);fg.scale(1.3,.5,.9);
  const NR=30,rI=new T.InstancedMesh(dg,mat(0xb4232f,{roughness:.45}),NR),fI=new T.InstancedMesh(fg,mat(0x8c1c2c,{roughness:.45}),NR);rI.frustumCulled=fI.frustumCulled=false;scene.add(rI,fI);
  const RC=[];for(let i=0;i<NR;i++){const a=R()*6.28,r=Math.sqrt(R())*1.5;RC.push({x:i*VL/NR,sp:1.9+R()*.4,y:Math.sin(a)*r,z:Math.cos(a)*r,r:R()*6,f:false})}
  // ADAMTS13 (cyan) and autoantibody (orange)
  const aI=new T.InstancedMesh(new T.OctahedronGeometry(.17),new T.MeshStandardMaterial({color:0x40e0ff,emissive:0x0a5a70,roughness:.35}),NS);aI.frustumCulled=false;scene.add(aI);
  const oI=new T.InstancedMesh(new T.SphereGeometry(.08,8,6),new T.MeshStandardMaterial({color:0xff9a1e,emissive:0xff7a00,emissiveIntensity:1.2}),NS*2);oI.frustumCulled=false;scene.add(oI);
  const SC=[];for(let k=0;k<NS;k++)SC.push(new V3());
  let mode='ttp';const ST=[['Release',0,.2],['ADAMTS13',.2,.42],['Platelet strings',.42,.62],['Microthrombus',.62,.8],['Schistocytes',.8,1]];
  const MODES={ttp:{name:'Acquired TTP (ADAMTS13 < 10%)',caps:TTP_CAPS,title:'Acquired TTP',info:'An autoantibody removes ADAMTS13 activity (below 10 percent). Ultra-large VWF multimers are not cleaved and trap platelets, causing thrombocytopenia, microangiopathic haemolytic anaemia and organ ischaemia. Diagnosis rests on the clinical picture, the film and ADAMTS13 activity before treatment. Treatment: plasma exchange, steroids, rituximab and caplacizumab. Platelet transfusion is avoided.'},normal:{name:'Normal ADAMTS13',caps:TTP_CAPS2,title:'Normal ADAMTS13',info:'With normal ADAMTS13 activity, ultra-large multimers are cut soon after release. Platelets are captured only at a real site of injury.'}};
  const VIEWS=[{tx:new V3(9.5,-1,0),r:10,ph:1.25,th:.35},{tx:new V3(10,-.8,0),r:7.5,ph:1.2,th:.2},{tx:new V3(11,-.8,0),r:9,ph:1.2,th:.25},{tx:new V3(12.5,-1,0),r:8,ph:1.25,th:-.3},{tx:new V3(16,0,0),r:13,ph:1.3,th:.1}];
  const UI=storyUI(api,{dur:42,stages:ST,modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m}});let lastSt=-1,fitA=0;
  const tp=()=>mode==='ttp',tmpv=new V3(),FR=new V3(),SU=new V3();
  const L=(title,text,fn,r,st,ttpOnly)=>({title,text,r:r||3.5,pos:()=>st.includes(UI.stage())&&(!ttpOnly||tp())?fn():null,kicker:'TTP'});
  api.labels=[
    L('Weibel–Palade body','Storage granule in the endothelial cell. It empties VWF as ultra-large multimers when the cell is stimulated.',()=>new V3(A[0].x,A[0].y+.2,A[0].z),3,[0]),
    L('Ultra-large VWF','Strings hundreds of times longer than plasma VWF. Flow stretches them and exposes the A1 domain, which binds platelet GP Ib.',()=>sp(1,.6,performance.now()/1000,new V3(),8),4,[0]),
    L('ADAMTS13','A metalloprotease that cuts VWF at the A2 domain (Tyr1605–Met1606) once shear has unfolded it. Normal activity keeps multimers short.',()=>SC[2].clone(),3,[1]),
    L('Anti-ADAMTS13 antibody','IgG autoantibody that blocks or clears the enzyme. Activity below 10 percent confirms TTP; it must be measured before plasma exchange.',()=>SC[4].clone().add(new V3(.2,.15,.1)),3,[1],true),
    L('Platelet string','Platelets bound along an uncut string. They are consumed here, which is why the count falls.',()=>sp(3,.7,performance.now()/1000,new V3(),8),3.5,[2],true),
    L('Microthrombus','Platelet and VWF rich, with little fibrin. It narrows the arteriole, hence the normal PT and APTT and the normal D-dimer.',()=>new V3(12.6,FY+.7,0),4.5,[3],true),
    L('Schistocyte','Red cell fragment, helmet or triangle, sheared by the strands and the narrowed lumen. More than 1 percent on the film suggests a microangiopathy.',()=>{const c=RC.find(c=>c.f&&c.x<VL-1);return c?FR.set(c.x,c.yy||0,c.z):null},3.2,[4],true),
    L('Ischaemic organ','Microthrombi starve the brain, heart and kidney of blood: confusion, stroke, raised creatinine and troponin.',()=>new V3(VL+4.5,1.8,0),6,[4],true)];
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=1.2;p.bloom=.03},tick(dt,now){UI.update(dt);const t=UI.t,T1=tp();
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.4)}
    {const a=api.stage.clientWidth/Math.max(1,api.stage.clientHeight);if(Math.abs(a-fitA)>.01){fitA=a;api.cam.fov=a<1.25?2*Math.atan(Math.tan(20*Math.PI/180)*1.25/a)*180/Math.PI:40;api.cam.updateProjectionMatrix()}}
    const rel=ease(seg(t,.0,.16)),cut=T1?0:ease(seg(t,.26,.42)),LEN=8*rel;
    // strings
    for(let k=0;k<NS;k++)for(let j=0;j<NB;j++){const u=j/(NB-1);let s=1,ue=u,dx=0;if(!T1){if(u>.5){dx=cut*cut*16*u;s=1-seg(cut,.45,.95)}else ue=u*(1-.45*cut)}
      sp(k,ue,now,tmpv,LEN);tmpv.x+=dx;dum.position.copy(tmpv);dum.scale.setScalar(Math.max(.001,s*(j===0?1.2:1)*(rel>.02?1:.001)));dum.rotation.set(0,0,0);dum.updateMatrix();bI.setMatrixAt(k*NB+j,dum.matrix)}
    bI.instanceMatrix.needsUpdate=true;
    // ADAMTS13 and antibody
    const av=ease(seg(t,.2,.27));for(let k=0;k<NS;k++){const ue=T1?.55:.5*(1-.45*cut);sp(k,ue,now,SC[k],LEN);SC[k].y+=.32+.08*Math.sin(now*2+k);SC[k].z+=.12;if(T1)SC[k].y+=.1*Math.sin(now*3+k)+.1;
      dum.position.copy(SC[k]);dum.rotation.set(now*1.3+k,now+k,0);dum.scale.setScalar(Math.max(.001,av));dum.updateMatrix();aI.setMatrixAt(k,dum.matrix);
      for(let q=0;q<2;q++){dum.position.set(SC[k].x+(q?.2:-.2),SC[k].y+.13,SC[k].z+.04);dum.scale.setScalar(T1?av:.001);dum.rotation.set(0,0,0);dum.updateMatrix();oI.setMatrixAt(k*2+q,dum.matrix)}}
    aI.instanceMatrix.needsUpdate=true;oI.instanceMatrix.needsUpdate=true;
    // platelets
    PL.forEach((p,i)=>{const f=i/NP,a=T1?ease(seg(t,.44+f*.12,.56+f*.12)):0,c=T1?ease(seg(t,.62+f*.08,.76+f*.08)):0;
      const fx=(p.x0+now*p.sp)%VL;let x=fx,y=p.fy,z=p.fz;
      if(a>0){sp(p.k,p.u,now,tmpv,LEN);x=lerp(x,tmpv.x+p.o.x,a);y=lerp(y,tmpv.y+.1+p.o.y,a);z=lerp(z,tmpv.z+p.o.z,a)}
      if(c>0){x=lerp(x,p.cx,c);y=lerp(y,p.cy,c);z=lerp(z,p.cz,c)}
      dum.position.set(x,y,z);dum.rotation.set(i,now*.6+i,0);dum.scale.set(1,.55,1);dum.updateMatrix();pI.setMatrixAt(i,dum.matrix)});pI.instanceMatrix.needsUpdate=true;
    // red cells
    const B=T1?ease(seg(t,.6,.76)):0;
    RC.forEach((c,i)=>{c.x+=dt*c.sp;if(c.x>VL+1){c.x=-1;c.f=false}
      if(!T1||t<.7)c.f=false;else if(c.x>12.8&&c.x<VL)c.f=true;
      const w=Math.exp(-Math.pow((c.x-12.5)/2.6,2));let yy=Math.max(c.y,FY+.2+(1.9)*B*w);const lim=Math.sqrt(Math.max(.01,(VR-.35)*(VR-.35)-c.z*c.z));yy=clamp(yy,-lim,lim);c.yy=yy;
      dum.position.set(c.x,yy,c.z);dum.rotation.set(c.r+now*(c.f?2:.5),c.r*.7+now*.3,c.r);dum.scale.setScalar(1);dum.updateMatrix();
      const hide=()=>{dum.position.set(0,-99,0);dum.scale.setScalar(0);dum.updateMatrix()};
      if(c.f){fI.setMatrixAt(i,dum.matrix);hide();rI.setMatrixAt(i,dum.matrix)}else{rI.setMatrixAt(i,dum.matrix);hide();fI.setMatrixAt(i,dum.matrix)}});
    rI.instanceMatrix.needsUpdate=true;fI.instanceMatrix.needsUpdate=true;
    const isch=T1?ease(seg(t,.86,1)):0;tis.material.color.setRGB(.42-.14*isch,.48-.2*isch,.63-.3*isch);tis.material.opacity=.18+.12*isch}}}

/*CML*//* ================= CML: t(9;22), BCR::ABL1, TKI ================= */
const CML_C0="Two different chromosomes sit side by side in a bone marrow stem cell. Chromosome 9 carries the ABL1 gene at band q34 (cyan), and chromosome 22 carries BCR at band q11 (orange). Normal ABL1 makes a tightly controlled tyrosine kinase.";
const CML_C1="Both chromosomes break and the tips are swapped: t(9;22)(q34;q11). The shortened chromosome 22 is the Philadelphia chromosome. It carries the head-to-tail BCR-ABL1 fusion gene, which is transcribed and translated into a hybrid protein, p210 in classic CML.";
const CML_C2="The BCR part contains a coiled-coil domain, so the fusion proteins join into tetramers. Held close together, the ABL1 kinase domains use ATP to phosphorylate one another and stay switched on. The normal brakes on ABL1 are lost: the kinase is constitutively active.";
const CML_C3="The active kinase phosphorylates many substrates and drives the RAS, MEK and ERK, the PI3K and AKT, and the JAK and STAT5 pathways. The result is relentless proliferation, resistance to apoptosis, and an excess of maturing granulocytes: the high white cell count of chronic myeloid leukaemia.";
const CML_C4="Imatinib enters the ATP pocket of the kinase domain and locks it in an inactive shape. ATP can no longer bind, phosphorylation stops, signalling falls silent, and the leukaemic cells stop dividing and die. Response is followed by BCR-ABL1 transcripts on the International Scale.";
const CML_C4R="A T315I gatekeeper mutation blocks the pocket, so imatinib cannot bind and the kinase keeps signalling. Nilotinib, dasatinib and bosutinib fail as well. Ponatinib is built to fit despite the bulky isoleucine, and it shuts the kinase down.";
function buildCml(api){
  const{scene,ren}=api;const BG=0x0a0e1c;ren.setClearColor(BG);scene.fog=new T.Fog(BG,30,95);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xe6ecff,0x20182a,.75));const k1=new T.DirectionalLight(0xfff2e6,2.3);k1.position.set(6,12,10);scene.add(k1);const k2=new T.DirectionalLight(0x8fb0ff,1.2);k2.position.set(-9,4,-8);scene.add(k2);
  const R=rng(922),dum=new T.Object3D();
  const M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.45,metalness:.05},o||{}));
  const WB=34;const C9=new T.Color(0x5f86d6),C22=new T.Color(0xd9a05a),CABL=new T.Color(0x39e6ff),CBCR=new T.Color(0xff8a2a);
  // ---------- chromosomes ----------
  function piece(y0,y1,col,pinch){const g=new T.Group();const n=Math.max(2,Math.round(Math.abs(y1-y0)/.34));
    for(const sg of[-1,1])for(let i=0;i<n;i++){const a=y0+(y1-y0)*i/n,b=y0+(y1-y0)*(i+1)/n,m=(a+b)/2;const pn=pinch!=null?Math.exp(-Math.pow((m-pinch)/.35,2)):0;
      const c=col.clone().multiplyScalar(i%2?1:.72);const h=new T.Mesh(new T.CylinderGeometry(.2,.2,Math.abs(b-a)*1.02,14),M(c,{roughness:.5}));h.position.set(sg*(.25-.17*pn),m,0);g.add(h);
      if(i===0||i===n-1){const s=new T.Mesh(new T.SphereGeometry(.2,14,10),M(col.clone().multiplyScalar(.85)));s.position.set(sg*(.25-.17*pn),i?b:a,0);g.add(s)}}
    return g}
  const ring=(col,y,gl)=>{const m=new T.Mesh(new T.TorusGeometry(.62,.1,10,28),M(col,{emissive:col,emissiveIntensity:gl||.9}));m.rotation.x=Math.PI/2;m.position.set(0,y,0);return m};
  // chromosome 9: body above breakpoint (y 0..5.2, centromere at 3.1), tip below (y -2.1..0)
  const body9=new T.Group(),tip9=new T.Group(),body22=new T.Group(),tip22=new T.Group();
  const ch9=piece(0,5.4,C9,3.2);body9.add(ch9);const tp9=piece(-2.2,0,C9);tip9.add(tp9);const abl=ring(CABL,-.9);tip9.add(abl);
  const ch22=piece(0,3.4,C22,2.1);body22.add(ch22);const tp22=piece(-2.9,0,C22);tip22.add(tp22);const bcr=ring(CBCR,.7);body22.add(bcr);
  const X9=-3.2,X22=3.2,BY=-1.2;
  body9.position.set(X9,BY,0);body22.position.set(X22,BY,0);scene.add(body9,body22,tip9,tip22);
  const fuse=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));scene.add(fuse);
  // ---------- BCR-ABL1 tetramer (world B) ----------
  const CX=new V3(WB-6,0,0);const kinM=M(0x6b7aa0,{roughness:.4}),coilM=M(0xff8a2a,{roughness:.4,emissive:0x331400}),pockM=M(0x0a1a22,{roughness:.9}),phM=M(0xffe14a,{emissive:0xffc400,emissiveIntensity:1.2}),atpM=M(0xe9b84a,{emissive:0x7a4a00,emissiveIntensity:.8});
  const gateM=M(0xff3b3b,{emissive:0x701010,emissiveIntensity:.8});
  const PH=[[1.9,.95,.15],[2.45,.3,.55],[2.35,-.25,-.6]];
  const U=[];for(let i=0;i<4;i++){const g=new T.Group();scene.add(g);
    const coil=new T.Mesh(new T.CylinderGeometry(.13,.13,1.5,10),coilM);coil.rotation.z=Math.PI/2;coil.position.x=.8;g.add(coil);
    for(let k=0;k<3;k++){const rr=new T.Mesh(new T.TorusGeometry(.17,.04,6,12),coilM);rr.rotation.y=Math.PI/2;rr.position.x=.25+k*.5;g.add(rr)}
    const nl=new T.Mesh(new T.SphereGeometry(.5,20,14),kinM);nl.position.set(1.95,.5,0);g.add(nl);
    const cl=new T.Mesh(new T.SphereGeometry(.78,22,16),kinM);cl.scale.set(1,.85,.95);cl.position.set(2.15,-.3,0);g.add(cl);
    const pk=new T.Mesh(new T.SphereGeometry(.26,14,10),pockM);pk.position.set(2.72,.2,0);pk.scale.set(.9,.8,1.1);g.add(pk);
    const gate=new T.Mesh(new T.SphereGeometry(.2,14,10),gateM);gate.position.set(2.62,.32,0);gate.visible=false;g.add(gate);
    const phs=PH.map(p=>{const s=new T.Mesh(new T.SphereGeometry(.14,12,8),phM);s.position.set(p[0],p[1],p[2]);s.scale.setScalar(.001);g.add(s);return s});
    const atp=new T.Group();atp.position.set(2.72,.3,0);const a1=new T.Mesh(new T.SphereGeometry(.19,12,8),atpM);atp.add(a1);for(let k=0;k<3;k++){const p=new T.Mesh(new T.SphereGeometry(.07,8,6),phM);p.position.set(.2+k*.13,.05*k,0);atp.add(p)}atp.scale.setScalar(.001);g.add(atp);
    U.push({g,gate,phs,atp,ang:i*Math.PI/2+.5,d0:new V3((R()-.5)*14,(R()-.5)*3,(R()-.5)*10),r0:R()*6.3,pocket:new V3()})}
  // ---------- signalling lanes and nucleus ----------
  const NUC=new V3(WB+8,0,0);
  const nucM=new T.Mesh(new T.SphereGeometry(3.1,36,24),M(0x6a5a9a,{transparent:true,opacity:.35,roughness:.3,depthWrite:false}));nucM.position.copy(NUC);scene.add(nucM);
  const chrM=M(0x8a78c8,{emissive:0x000000,roughness:.5}),chr=new T.Mesh(new T.IcosahedronGeometry(1.7,3),chrM);{const p=chr.geometry.attributes.position;for(let i=0;i<p.count;i++){const v=new V3().fromBufferAttribute(p,i),k=1+.18*Math.sin(v.x*3.1+v.y*2.3)*Math.cos(v.z*2.7);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}chr.geometry.computeVertexNormals()}chr.position.copy(NUC);scene.add(chr);
  const halo=new T.Mesh(new T.TorusGeometry(3.8,.07,8,60),new T.MeshBasicMaterial({color:0xffd24a,transparent:true,opacity:0}));halo.position.copy(NUC);halo.rotation.x=Math.PI/2;scene.add(halo);
  const LN=[{c:0x5be07a,z:5,y:2.2,n:'RAS · MEK · ERK',nm:['RAS','RAF','MEK','ERK']},{c:0x6aa8ff,z:0,y:-3.6,n:'PI3K · AKT',nm:['PI3K','AKT','mTOR']},{c:0xff5fd0,z:-5,y:3,n:'JAK · STAT5',nm:['JAK2','STAT5']}];
  const start=CX.clone().add(new V3(1.5,.4,0));
  LN.forEach((l,i)=>{const e=NUC.clone().add(new V3(-3.1,0,0).applyAxisAngle(new V3(0,1,0),(i-1)*.45));l.curve=new T.CatmullRomCurve3([start,new V3(CX.x+5,l.y*.55,l.z*.45),new V3(CX.x+10,l.y,l.z*.8),new V3(e.x-1.2,l.y*.35,l.z*.45),e]);
    l.mat=M(l.c,{emissive:l.c,emissiveIntensity:.15,transparent:true,opacity:.85});l.tube=new T.Mesh(new T.TubeGeometry(l.curve,60,.07,8),l.mat);scene.add(l.tube);
    l.nodes=l.nm.slice(0,-1).map((_,k)=>{const u=(k+1)/l.nm.length*.78+.06,m=new T.Mesh(new T.OctahedronGeometry(.3),M(l.c,{emissive:l.c,emissiveIntensity:.5}));m.position.copy(l.curve.getPoint(u));scene.add(m);return m})});
  const NP=30,pI=new T.InstancedMesh(new T.SphereGeometry(.13,10,8),new T.MeshBasicMaterial({color:0xffffff}),NP);pI.frustumCulled=false;scene.add(pI);
  const PL=[];for(let i=0;i<NP;i++)PL.push({l:i%3,ph:R()});
  const NDU=110,dI=new T.InstancedMesh(new T.SphereGeometry(.07,6,5),new T.MeshBasicMaterial({color:0x9fb4ff,transparent:true,opacity:.5}),NDU);dI.frustumCulled=false;scene.add(dI);
  const DU=[];for(let i=0;i<NDU;i++)DU.push({p:new V3(WB+(R()-.3)*34,(R()-.5)*14,(R()-.5)*22),ph:R()*6,s:R()*.6+.5});
  // ---------- drugs ----------
  const imaM=M(0xf0fbff,{emissive:0x1fa8a0,emissiveIntensity:.55,roughness:.3}),ponM=M(0xc18bff,{emissive:0x6a2bd0,emissiveIntensity:.6,roughness:.3});
  const drugGeo=new T.CapsuleGeometry(.11,.34,4,10);
  const mkDrug=m=>{const d=new T.Mesh(drugGeo,m);scene.add(d);return d};
  const IM=[],PO=[];for(let i=0;i<10;i++){IM.push({m:mkDrug(imaM),ph:R()*6,off:new V3((R()-.5)*7,5+R()*4,(R()-.5)*7),u:i<4?i:-1})}
  for(let i=0;i<4;i++)PO.push({m:mkDrug(ponM),off:new V3((R()-.5)*6,6+R()*2,(R()-.5)*6),u:i});
  // ---------- story ----------
  let mode='ima';const ST=[['Two chromosomes',0,.17],['Translocation',.17,.36],['Fusion kinase',.36,.56],['Signalling',.56,.78],['TKI action',.78,1]];
  const MODES={ima:{name:'Imatinib (TKI)',caps:[CML_C0,CML_C1,CML_C2,CML_C3,CML_C4]},
    res:{name:'T315I resistance',title:'T315I gatekeeper mutation',info:'T315I replaces threonine with a bulky isoleucine at the gatekeeper position of the ABL1 kinase domain. Imatinib, nilotinib, dasatinib and bosutinib can no longer bind. Ponatinib was designed to bind despite T315I. Find the mutation by kinase domain sequencing when response is lost.',caps:[CML_C0,CML_C1,CML_C2,CML_C3,CML_C4R]}};
  const VIEWS=[{tx:new V3(0,.9,0),r:12.5,ph:1.4,th:.05},{tx:new V3(0,.4,0),r:12.5,ph:1.4,th:.05},{tx:CX.clone().add(new V3(1.2,0,0)),r:11,ph:.95,th:.1},{tx:new V3(WB+3,0,0),r:23,ph:1.0,th:.1},{tx:CX.clone().add(new V3(1.5,0,0)),r:11,ph:.85,th:.2}];
  const UI=storyUI(api,{dur:48,stages:ST,modes:MODES,modeLabel:'Compare',onMode:m=>{mode=m}});let lastSt=-1,fitA=0;
  const L=(title,text,fn,r,st)=>({title,text,r:r||3.5,pos:()=>st.includes(UI.stage())?fn():null,kicker:'CML'});
  const v=(x,y,z)=>new V3(x,y,z);
  api.labels=[
    L('Chromosome 9','Normal chromosome 9, with ABL1 at 9q34 near the end of the long arm.',()=>v(X9,BY+4.8,0),3.4,[0]),
    L('ABL1 (9q34)','Encodes a non-receptor tyrosine kinase. In the normal cell its activity is autoinhibited and tightly controlled.',()=>tip9.position.clone().add(v(0,-.9,0)),3.2,[0]),
    L('Chromosome 22','A small acrocentric chromosome. BCR lies at 22q11.',()=>v(X22,BY+3.4,0),3.4,[0]),
    L('BCR (22q11)','BCR contributes a coiled-coil oligomerisation domain and the Y177 docking site for GRB2 to the fusion protein.',()=>body22.position.clone().add(v(0,.7,0)),3.2,[0]),
    L('Philadelphia chromosome','Derivative chromosome 22, der(22): the shortened chromosome 22 that carries BCR::ABL1. Seen by karyotype in about 90–95% of CML, or by FISH or PCR when the translocation is cryptic.',()=>body22.position.clone().add(v(0,2.9,0)),3.6,[1]),
    L('BCR::ABL1 fusion','The breakpoint in BCR (M-bcr) gives e13a2 or e14a2 transcripts and the p210 protein. The ABL1 kinase domain is always retained.',()=>v(X22,BY-.5,0),3.4,[1]),
    L('Reciprocal ABL1-BCR','The reciprocal derivative, der(9), carries the opposite junction. It has no oncogenic role of its own.',()=>v(X9,BY+3.3,0),3.2,[1]),
    L('Coiled-coil domain','Tetramerisation through the BCR coiled-coil domain brings the kinase domains together, so they transphosphorylate.',()=>CX.clone().add(v(0,.7,0)),3.6,[2]),
    L('ABL1 kinase domain','Contains the ATP pocket. In BCR-ABL1 the SH3 and SH2 autoinhibition and the myristoyl brake are lost.',()=>U[0].g.localToWorld(v(2.1,.7,0)),3.4,[2]),
    L('ATP pocket','Kinase sites bind ATP and transfer its terminal phosphate to tyrosine. This pocket is the target of imatinib and the other ATP-competitive TKIs.',()=>U[0].g.localToWorld(v(2.72,.5,0)),3.2,[2,4]),
    L('Autophosphorylation','Phosphotyrosines (yellow, such as Y177 and Y412) create docking sites for GRB2, CRKL, STAT5 and PI3K.',()=>U[2].g.localToWorld(v(2.4,.9,.1)),3.4,[2]),
    L('RAS · MEK · ERK','GRB2/SOS recruits RAS: proliferation.',()=>LN[0].curve.getPoint(.55),4,[3]),
    L('PI3K · AKT','Survival signals: BAD is inhibited and BCL-XL is raised, so cells resist apoptosis.',()=>LN[1].curve.getPoint(.55),4,[3]),
    L('JAK · STAT5','STAT5 drives cytokine-independent growth and survival.',()=>LN[2].curve.getPoint(.55),4,[3]),
    L('Proliferating nucleus','A clone with unchecked division and impaired apoptosis expands in the marrow and spills immature granulocytes into the blood.',()=>NUC.clone().add(v(0,3.3,0)),4,[3]),
    L('Imatinib','The first TKI (STI571). It binds the inactive conformation of the ABL1 kinase and blocks ATP. About 70–90% reach a complete cytogenetic response.',()=>IM[0].m.position.clone(),3.6,[4]),
    L('T315I gatekeeper','The large isoleucine blocks access to the back of the pocket and removes a hydrogen bond used by imatinib, nilotinib, dasatinib and bosutinib.',()=>U[0].g.localToWorld(v(2.62,.55,0)),3.2,[4]),
    L('Ponatinib','A third-generation TKI with a slim alkyne linker that passes the isoleucine. Active against T315I, with cardiovascular toxicity to weigh.',()=>PO[0].m.position.clone(),3.6,[4])];
  api.labels.forEach(l=>{const o=l.pos;if(/Imatinib$/.test(l.title)||l.title==='Ponatinib'||l.title==='T315I gatekeeper')l.pos=()=>{const r=o();if(!r)return null;if(l.title==='Imatinib'&&mode==='res'&&UI.t<.8)return null;if(l.title==='Ponatinib'&&(mode!=='res'||UI.t<.9))return null;if(l.title==='T315I gatekeeper'&&mode!=='res')return null;return r}});
  const sigAt=t=>mode==='res'?1-ease(seg(t,.945,.99)):1-ease(seg(t,.86,.93));
  return{focus:()=>api.orbit.st.r,fx:p=>{p.range=1.2;p.bloom=.06},tick(dt,now){UI.update(dt);const t=UI.t,res=mode==='res';
    const si=UI.stage();if(si!==lastSt){lastSt=si;if(UI.playing)api.orbit.flyTo(VIEWS[si],1.5)}
    {const a=api.stage.clientWidth/Math.max(1,api.stage.clientHeight);if(Math.abs(a-fitA)>.01){fitA=a;api.cam.fov=a<1.25?2*Math.atan(Math.tan(20*Math.PI/180)*1.25/a)*180/Math.PI:40;api.cam.updateProjectionMatrix()}}
    // --- chromosomes ---
    const cut=ease(seg(t,.17,.19)),mv=ease(seg(t,.2,.28)),jn=ease(seg(t,.27,.33)),s=Math.sin(Math.PI*mv);
    tip9.position.set(lerp(X9,X22,mv),BY-.22*cut-1.3*s,-1.5*s);tip22.position.set(lerp(X22,X9,mv),BY-.22*cut,1.5*s);
    const g1=1+.5*Math.sin(now*3)*jn;abl.material.emissiveIntensity=.9+.8*jn*g1;bcr.material.emissiveIntensity=.9+.8*jn*g1;
    fuse.position.set(X22,BY-.35,0);fuse.scale.setScalar(.01+jn*1.1*(1-seg(t,.33,.36)*.6));fuse.material.opacity=.22*Math.sin(Math.PI*jn)*(t<.36?1:0)+0;
    const vis=t<.372;[body9,body22,tip9,tip22,fuse].forEach(o=>o.visible=vis);
    // --- protein ---
    const gather=ease(seg(t,.38,.47)),act=ease(seg(t,.47,.55)),sig=sigAt(t)*ease(seg(t,.5,.58));
    const act2=Math.min(1,act)*(res?1:1-ease(seg(t,.84,.9)));
    const ph=act2*(res?1-ease(seg(t,.95,.99)):1),atpS=(res?(1-ease(seg(t,.95,.99))):(1-ease(seg(t,.82,.88))))*act;
    kinM.color.lerpColors(new T.Color(0x6b7aa0),new T.Color(0x34d4ff),Math.min(1,ph));kinM.emissive.setRGB(0,.12*ph,.18*ph);
    U.forEach((u,i)=>{const a=u.ang,rr=gather;const pos=CX.clone().add(u.d0.clone().multiplyScalar(1-rr)).add(v(0,Math.sin(now*.8+i)*.12,0));u.g.position.copy(pos);u.g.rotation.set(0,lerp(u.r0,-a,rr),0);
      u.gate.visible=res&&t>.34;u.phs.forEach((p,k)=>p.scale.setScalar(Math.max(.001,ph*(.9+.1*Math.sin(now*4+k+i)))));
      const bob=Math.sin(now*3+i)*.05;u.atp.scale.setScalar(Math.max(.001,atpS));u.atp.position.set(2.72+bob+(1-atpS)*.9,.3+(1-atpS)*.7,0);
      u.pocket.copy(u.g.localToWorld(v(2.72,.3,0)))});
    // --- lanes ---
    LN.forEach((l,i)=>{l.mat.emissiveIntensity=.12+.8*sig;l.nodes.forEach((n,k)=>{n.material.emissiveIntensity=.2+1.2*sig*(.6+.4*Math.sin(now*4+k));n.rotation.y=now*(.8+k*.2)})});
    PL.forEach((p,i)=>{const l=LN[p.l],u=(p.ph+now*.16*(1+p.l*.1))%1;if(sig<.03){dum.position.set(0,-99,0);dum.scale.setScalar(0)}else{dum.position.copy(l.curve.getPoint(u));dum.scale.setScalar(sig*(.7+.5*Math.sin(Math.PI*u)))}dum.rotation.set(0,0,0);dum.updateMatrix();pI.setMatrixAt(i,dum.matrix);});
    pI.instanceMatrix.needsUpdate=true;
    DU.forEach((d,i)=>{dum.position.set(d.p.x+Math.sin(now*.3*d.s+d.ph)*.8,d.p.y+Math.cos(now*.25*d.s+d.ph)*.6,d.p.z+Math.sin(now*.2*d.s+d.ph*2)*.7);dum.scale.setScalar(1);dum.rotation.set(0,0,0);dum.updateMatrix();dI.setMatrixAt(i,dum.matrix)});dI.instanceMatrix.needsUpdate=true;
    chrM.emissive.setRGB(.55*sig,.4*sig,.05*sig);chrM.color.setRGB(.54+.2*sig,.47+.1*sig,.78-.35*sig);
    const nsc=1+.04*sig*Math.sin(now*4);nucM.scale.setScalar(nsc);chr.scale.setScalar(1+.05*sig*Math.sin(now*4+1));halo.material.opacity=.55*sig*(.5+.5*Math.sin(now*3));halo.scale.setScalar(1+.12*(.5+.5*Math.sin(now*3)));
    // --- drugs ---
    IM.forEach((d,i)=>{const hv=d.off.clone().add(CX).add(v(Math.sin(now*.7+d.ph)*.4,Math.sin(now*.9+d.ph)*.4,0));let p;
      if(d.u>=0){const pk=U[d.u].pocket,up=v(0,0,0);
        if(!res){const a=ease(seg(t,.79+d.u*.012,.86+d.u*.012));p=hv.clone().lerp(pk.clone().add(v(0,.05,0)),a);d.m.rotation.set(0,0,lerp(.4,Math.PI/2,a))}
        else{const stop=pk.clone().add(v(.6,1.1,0)),a=ease(seg(t,.79+d.u*.012,.86)),r=ease(seg(t,.87,.93));p=hv.clone().lerp(stop,a).lerp(hv.clone().add(v(3,3,0)),r);if(a>.95&&r<.1)p.x+=Math.sin(now*30)*.06;d.m.rotation.set(0,0,.5)}}
      else{p=hv;d.m.rotation.set(now*.5+d.ph,0,now*.3)}
      d.m.position.copy(p);d.m.visible=t>.77});
    PO.forEach((d,i)=>{const hv=d.off.clone().add(CX);const pk=U[d.u].pocket;const a=ease(seg(t,.91+i*.01,.965));d.m.position.copy(hv.lerp(pk.clone().add(v(0,.05,0)),a));d.m.rotation.set(0,0,lerp(.3,Math.PI/2,a));d.m.visible=res&&t>.9});
  }}}

/* ================= FLOWEDU "START HERE": a 10-step guided tour of the cytometer =================
   Driven from flowedu.html: api.S.setStep(i). Timing follows the FlowEdu voice clip t<i> that is playing
   (English or Egyptian Arabic, window.__fea), or a built-in clock when the voice is off. */
/* Narration sync: for each step, points where the voice says a key phrase. [tour position (0-1), English second, Egyptian second].
   Times come from word-level speech recognition of the FlowEdu clips t0-t9 (English and the Egyptian Arabic voice). */
const FE_SYNC=[
 [[.17,6.7,7.9],[.2,7.7,8.7],[.3,10.6,11.7],[.46,17.4,19.9],[.68,31.6,30.2],[.9,34.6,34.2]],
 [[.1,2.4,2.6],[.32,5.9,5.4],[.5,9.9,7.9],[.58,12.6,10],[.68,17.7,14.8],[.97,24.8,20.9]],
 [[.03,1.4,1.4],[.22,4.9,5.2],[.4,11.9,12.8],[.7,20.1,19.8],[.85,25.8,24.5],[.95,32.1,28.6]],
 [[.06,2.3,2.3],[.1,2.8,2.8],[.2,9.5,7.9],[.24,11.9,10.3],[.26,14.5,12.9],[.28,18.3,17.1],[.5,23.9,22.4],[.58,26.3,24.8],[.72,29.2,26.6],[.86,30.5,27.2],[.93,32.7,29.5]],
 [[.12,2.6,2.4],[.28,12.4,11.5],[.31,13.2,12],[.34,13.9,12.6],[.4,15.9,14.7],[.56,21.5,20.6],[.97,28.7,26.5]],
 [[.05,1.5,.9],[.12,10.4,8.5],[.32,15.2,11.6],[.56,21.6,18.7],[.62,25.7,23],[.66,27.6,27.3],[.7,30,28.6],[.84,32.6,30.7]],
 [[.13,8.2,8.4],[.3,14.6,14.3],[.38,15.7,15.9],[.52,19.7,19.3],[.66,23.3,22.6],[.78,28.8,27.7]],
 [[.12,4,2.7],[.3,7.1,7.2],[.45,15.1,14.7],[.74,20.8,19.6]],
 [[.1,3.5,2.3],[.18,10.7,9.2],[.36,19.1,16.8],[.52,22.1,20.2],[.72,33.1,29.9],[.84,37.6,34.3]],
 [[.03,2.1,1.8],[.1,2.6,2.3],[.167,3.9,3.7],[.333,6.6,6.9],[.5,9.7,11],[.667,14.3,14.7],[.733,17.3,17.4],[.92,29.3,28.9]]];
function feSyncU(step,lang,t,dur){const C=FE_SYNC[step]||[],j=lang==='eg'?2:1,P=[[0,0]];C.forEach(c=>{if(c[j]>P[P.length-1][0]&&c[j]<dur)P.push([c[j],c[0]])});P.push([dur,1]);
  for(let i=1;i<P.length;i++)if(t<=P[i][0]){const a=P[i-1],b=P[i];return lerp(a[1],b[1],(t-a[0])/Math.max(1e-3,b[0]-a[0]))}return 1}
function buildFeStart(api){
  const{scene,ren,cam}=api;const BG=0x060912;ren.setClearColor(BG);scene.fog=new T.Fog(BG,34,84);scene.environment=envMap(ren);
  scene.add(new T.HemisphereLight(0xdfe8ff,0x0c0e18,.66));const k1=new T.DirectionalLight(0xffffff,2.0);k1.position.set(6,12,9);scene.add(k1);const k2=new T.DirectionalLight(0x7fa0ff,1.05);k2.position.set(-9,4,-6);scene.add(k2);
  const pBlue=new T.PointLight(0x3aa0ff,0,9,1.8);scene.add(pBlue);
  const dum=new T.Object3D(),frac=x=>x-Math.floor(x),hash=(i,c)=>frac(Math.sin(i*127.1+c*311.7)*43758.5453),R=rng(808),DOT=dot();
  const glass=(g,op,c)=>new T.Mesh(g,new T.MeshPhysicalMaterial({color:c||0xbfe6ff,transparent:true,opacity:op,roughness:.08,metalness:0,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.2}));
  const metal=c=>new T.MeshStandardMaterial({color:c,roughness:.35,metalness:.8,envMapIntensity:.9});
  const light=(c,op)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const add=(m,x,y,z,p)=>{m.position.set(x||0,y||0,z||0);(p||scene).add(m);return m};
  const tube=(pts,r,mat)=>{const c=new T.CatmullRomCurve3(pts);add(new T.Mesh(new T.TubeGeometry(c,64,r,10,false),mat));return c};
  const gs=()=>{let s=0;for(let i=0;i<4;i++)s+=R();return(s-2)*.9};
  // ---- floor: dark bench with a fine grid that fades into the fog ----
  {const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),g=x.createRadialGradient(512,512,0,512,512,512);g.addColorStop(0,'#1a2440');g.addColorStop(.6,'#0b1122');g.addColorStop(1,'#060912');x.fillStyle=g;x.fillRect(0,0,1024,1024);
   x.strokeStyle='rgba(120,160,230,.13)';x.lineWidth=1.5;for(let i=0;i<=32;i++){const p=i*32;x.beginPath();x.moveTo(p,0);x.lineTo(p,1024);x.moveTo(0,p);x.lineTo(1024,p);x.stroke()}
   const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
   add(new T.Mesh(new T.CircleGeometry(34,72).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:tx,roughness:.85,metalness:.2,envMapIntensity:.35})),2,-6.2,2)}
  // ---- fluidics: nozzle, flow cell, needle, core ----
  add(glass(new T.CylinderGeometry(2.3,1,3,48,1,true),.2),0,5.5,0);
  add(glass(new T.CylinderGeometry(1,1,9.5,48,1,true),.13),0,-.75,0);
  add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.5,4.4,2.5)),new T.LineBasicMaterial({color:0x9fd0ff,transparent:true,opacity:.55})),0,0,0);
  add(glass(new T.BoxGeometry(2.5,4.4,2.5),.05),0,0,0);
  add(new T.Mesh(new T.CylinderGeometry(2.4,2.4,.35,48),metal(0x2a3550)),0,7.15,0);
  add(new T.Mesh(new T.CylinderGeometry(1.25,1.25,.5,40),metal(0x2a3550)),0,-5.7,0);
  add(new T.Mesh(new T.CylinderGeometry(.93,.93,9.5,32),new T.MeshBasicMaterial({color:0x3f86d8,transparent:true,opacity:.1,depthWrite:false})),0,-.75,0);
  add(new T.Mesh(new T.CylinderGeometry(.3,.2,3.6,20,1,true),Object.assign(metal(0xb9c2cf),{side:T.DoubleSide})),0,6.7,0);
  const core=add(new T.Mesh(new T.CylinderGeometry(1,1,10.4,24),new T.MeshBasicMaterial({color:0xffc98a,transparent:true,opacity:.16,depthWrite:false})),0,-.3,0);
  const NP=110,spI=new T.InstancedMesh(new T.SphereGeometry(.035,6,4),new T.MeshBasicMaterial({color:0x9fd4ff,transparent:true,opacity:.7}),NP);spI.frustumCulled=false;scene.add(spI);
  const SPp=[];for(let i=0;i<NP;i++)SPp.push({a:R()*6.28,r:.42+R()*.45,ph:R(),v:.8+R()*.4});
  // ---- sample tube on the left, sheath reservoir on the right, with flowing lines ----
  const TB=new V3(-4.2,10.4,-1.2);
  add(glass(new T.CylinderGeometry(.62,.62,3.2,40,1,true),.28,0xdff2ff),TB.x,TB.y,TB.z);
  add(glass(new T.SphereGeometry(.62,32,16,0,6.283,Math.PI/2,Math.PI/2),.28,0xdff2ff),TB.x,TB.y-1.6,TB.z);
  const liq=add(new T.Mesh(new T.CylinderGeometry(.56,.56,2.2,36),new T.MeshPhysicalMaterial({color:0xff9a8a,transparent:true,opacity:.42,roughness:.2,transmission:0,depthWrite:false})),TB.x,TB.y-.5,TB.z);
  add(new T.Mesh(new T.SphereGeometry(.56,32,16,0,6.283,Math.PI/2,Math.PI/2),liq.material),TB.x,TB.y-1.6,TB.z);
  add(new T.Mesh(new T.CylinderGeometry(.7,.7,.55,36),new T.MeshStandardMaterial({color:0x9b1236,roughness:.45,metalness:.1})),TB.x,TB.y+1.85,TB.z);
  const lbl=document.createElement('canvas');lbl.width=256;lbl.height=128;{const x=lbl.getContext('2d');x.fillStyle='#f4f1e8';x.fillRect(0,0,256,128);x.fillStyle='#9b1236';x.fillRect(0,0,256,22);x.fillStyle='#1b2333';x.font='700 30px system-ui,sans-serif';x.fillText('Patient sample',14,62);x.font='500 22px system-ui,sans-serif';x.fillText('stained · CD45 CD19 CD34',14,100)}
  {const t=new T.CanvasTexture(lbl);t.colorSpace=T.SRGBColorSpace;const m=add(new T.Mesh(new T.CylinderGeometry(.635,.635,1.2,40,1,true,-1.0,2.0),new T.MeshStandardMaterial({map:t,roughness:.6,transparent:true})),TB.x,TB.y+.2,TB.z);m.rotation.y=.2}
  const tubeMat=new T.MeshPhysicalMaterial({color:0xcfe6ff,transparent:true,opacity:.35,roughness:.1,depthWrite:false});
  const sCur=tube([new V3(TB.x,TB.y-1.3,TB.z),new V3(TB.x,TB.y+2.4,TB.z),new V3(TB.x+.6,TB.y+3.4,TB.z+.3),new V3(-1.2,TB.y+2.6,-.3),new V3(0,9.9,0),new V3(0,8.5,0)],.09,tubeMat);
  const SR=new V3(3.4,12.4,-6.8);
  add(glass(new T.CylinderGeometry(1.25,1.25,3.4,40,1,true),.2,0xcfe8ff),SR.x,SR.y,SR.z);
  add(new T.Mesh(new T.CylinderGeometry(1.18,1.18,2.6,40),new T.MeshPhysicalMaterial({color:0x4aa8ff,transparent:true,opacity:.28,roughness:.15,depthWrite:false})),SR.x,SR.y-.35,SR.z);
  add(new T.Mesh(new T.CylinderGeometry(1.3,1.3,.3,40),metal(0x2a3550)),SR.x,SR.y+1.8,SR.z);add(new T.Mesh(new T.CylinderGeometry(1.3,1.3,.3,40),metal(0x2a3550)),SR.x,SR.y-1.8,SR.z);
  const shMat=new T.MeshPhysicalMaterial({color:0x8fc8ff,transparent:true,opacity:.35,roughness:.1,depthWrite:false});
  const hA=tube([new V3(SR.x-.5,SR.y-1.9,SR.z),new V3(SR.x-.6,SR.y-3.4,SR.z+1.6),new V3(2.6,8.6,-1.6),new V3(2.1,7.7,-.2),new V3(1.55,7.36,0)],.11,shMat);
  const hB=tube([new V3(SR.x-.9,SR.y-1.9,SR.z),new V3(SR.x-2.6,SR.y-3,SR.z+1),new V3(-1.8,9.2,-2.6),new V3(-2.2,7.8,-.4),new V3(-1.55,7.36,0)],.11,shMat);
  const FLW=[];[[sCur,26,0xff9aa8,.06],[hA,22,0x7fc4ff,.05],[hB,26,0x7fc4ff,.05]].forEach(([c,n,col,r])=>{const m=new T.InstancedMesh(new T.SphereGeometry(r,8,6),new T.MeshBasicMaterial({color:col}),n);m.frustumCulled=false;scene.add(m);FLW.push({c,n,m,o:R()})});
  const tubeCells=new T.InstancedMesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:0xffc0c8}),40);tubeCells.frustumCulled=false;scene.add(tubeCells);
  const TCp=[];for(let i=0;i<40;i++)TCp.push({a:R()*6.28,r:R()*.45,y:-1.5+R()*2.4,s:.3+R()*.6,p:R()*6});
  // ---- laser and forward scatter ----
  add(new T.Mesh(new T.BoxGeometry(3,1.3,1.3),metal(0x2a3550)),-10,0,0);
  add(new T.Mesh(new T.BoxGeometry(.2,.9,.9),new T.MeshStandardMaterial({color:0x0e1424,emissive:0x35a0ff,emissiveIntensity:.6})),-8.45,0,0);
  add(new T.Mesh(new T.CylinderGeometry(.45,.45,.14,28).rotateZ(Math.PI/2),new T.MeshPhysicalMaterial({color:0xcfe8ff,transparent:true,opacity:.45,roughness:.05})),-4.6,0,0);
  const beam1=add(new T.Mesh(new T.CylinderGeometry(.07,.07,8.5,10).rotateZ(Math.PI/2),light(0x35a0ff,.85)),-4.25,0,0);
  const beamG=add(new T.Mesh(new T.CylinderGeometry(.22,.22,8.5,16).rotateZ(Math.PI/2),light(0x35a0ff,.12)),-4.25,0,0);
  const beam2=add(new T.Mesh(new T.CylinderGeometry(.06,.06,6.6,10).rotateZ(Math.PI/2),light(0x35a0ff,.5)),3.3,0,0);
  const fscC=add(new T.Mesh(new T.ConeGeometry(1.05,8.2,28,1,true).translate(0,-4.1,0).rotateZ(Math.PI/2),light(0x4ab0ff,.1)));
  add(new T.Mesh(new T.BoxGeometry(.12,.42,1.6),new T.MeshStandardMaterial({color:0x111318,roughness:.6})),6.6,0,0);
  add(new T.Mesh(new T.BoxGeometry(.6,2.4,2.4),metal(0x2a3550)),8.6,0,0);
  const fscF=add(new T.Mesh(new T.CylinderGeometry(.95,.95,.08,28).rotateZ(Math.PI/2),new T.MeshStandardMaterial({color:0x0a1830,emissive:0x35a0ff,emissiveIntensity:0,roughness:.3})),8.27,0,0);
  // ---- side optics: lens, dichroic mirrors, filters, PMTs ----
  const ZL=2.6,Z1=4.6,Z2=6.8,Z3=9.2,XP=3.3;
  const sideC=add(new T.Mesh(new T.ConeGeometry(.6,ZL,24,1,true).translate(0,-ZL/2,0).rotateX(-Math.PI/2),light(0xbfe0ff,.08)));
  const lens=add(new T.Mesh(new T.SphereGeometry(.66,28,18),new T.MeshPhysicalMaterial({color:0xd8f0ff,transparent:true,opacity:.5,roughness:.03,envMapIntensity:1.5})),0,0,ZL);lens.scale.z=.3;
  const bz=(z0,z1,c)=>add(new T.Mesh(new T.CylinderGeometry(.3,.3,z1-z0,16,1,true).rotateX(Math.PI/2),light(c,.1)),0,0,(z0+z1)/2);
  const bx=(z,c)=>add(new T.Mesh(new T.CylinderGeometry(.3,.3,XP-.5,16,1,true).rotateZ(Math.PI/2),light(c,.1)),(XP-.5)/2,0,z);
  const bA=bz(ZL,Z1,0xdfeaff),bB=bz(Z1,Z2,0xd8ff70),bC=bz(Z2,Z3-.6,0xff9a2e),bS=bx(Z1,0x4ab0ff),bG=bx(Z2,0x4dff7a);
  const leak=add(new T.Mesh(new T.CylinderGeometry(.09,.09,Z3-.6-Z2,10,1,true).rotateX(Math.PI/2),light(0x4dff7a,0)),.16,.12,(Z2+Z3-.6)/2);
  const dich=(z,c)=>{const m=add(new T.Mesh(new T.BoxGeometry(1.25,1.1,.06),new T.MeshPhysicalMaterial({color:c,transparent:true,opacity:.55,roughness:.05,metalness:.3,envMapIntensity:1.6})),0,0,z);m.rotation.y=-Math.PI/4;return m};
  dich(Z1,0x8fc8ff);dich(Z2,0xa8ffb0);
  const PMT=[];const pmt=(x,z,along,c)=>{const g=new T.Group();g.position.set(x,0,z);if(along==='x')g.rotation.z=-Math.PI/2;else g.rotation.x=Math.PI/2;
    const body=new T.Mesh(new T.CylinderGeometry(.55,.55,1.8,28),metal(0x1c2233));body.position.y=1.25;g.add(body);
    const face=new T.Mesh(new T.CylinderGeometry(.5,.5,.06,28),new T.MeshStandardMaterial({color:0x101010,emissive:c,emissiveIntensity:0,roughness:.3}));face.position.y=.34;g.add(face);
    const filt=new T.Mesh(new T.CylinderGeometry(.5,.5,.07,28),new T.MeshPhysicalMaterial({color:c,transparent:true,opacity:.6,roughness:.05}));g.add(filt);scene.add(g);PMT.push({g,face});return g};
  pmt(XP,Z1,'x',0x4ab0ff);pmt(XP,Z2,'x',0x4dff7a);pmt(0,Z3-.4,'z',0xff9a2e);
  // ---- electronics box and pulse display beside the detectors ----
  const EB=new V3(6.6,-3.6,9.4);add(new T.Mesh(new T.BoxGeometry(3.2,1.6,2.2),metal(0x222a3e)),EB.x,EB.y,EB.z);
  const ebLed=add(new T.Mesh(new T.BoxGeometry(2.2,.12,.04),new T.MeshBasicMaterial({color:0x4dff7a})),EB.x-.3,EB.y+.3,EB.z+1.12);
  const cab=new T.MeshStandardMaterial({color:0x30384c,roughness:.6});
  [[XP+2.2,0,Z1],[XP+2.2,0,Z2],[0,0,Z3+1.6],[8.9,0,0]].forEach((p,i)=>{const a=new V3(p[0],p[1],p[2]);tube([a,a.clone().add(new V3(.8,-1.6,.4)),new V3(lerp(a.x,EB.x,.5),-4.6,lerp(a.z,EB.z,.6)),new V3(EB.x-1.2+i*.6,EB.y-.2,EB.z-1.2)],.05,cab)});
  const CS=api.low?1:1.5;const pcv=document.createElement('canvas');pcv.width=1024*CS;pcv.height=512*CS;const px=pcv.getContext('2d'),ptex=new T.CanvasTexture(pcv);ptex.colorSpace=T.SRGBColorSpace;ptex.anisotropy=8;
  const PP=new V3(7.4,1.2,10.4),pan=new T.Group();pan.position.copy(PP);pan.rotation.y=.62;scene.add(pan);
  pan.add(new T.Mesh(new T.BoxGeometry(5.4,2.9,.16),metal(0x1a2030)));{const f=new T.Mesh(new T.PlaneGeometry(5.1,2.55),new T.MeshBasicMaterial({map:ptex,toneMapped:false}));f.position.z=.09;pan.add(f)}
  {const st=new T.Mesh(new T.CylinderGeometry(.08,.08,3.6,10),metal(0x2a3550));st.position.set(0,-3.2,-.1);pan.add(st)}
  // ---- main screen ----
  const cv=document.createElement('canvas');cv.width=1024*CS;cv.height=512*CS;const cx=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const SCR=new V3(8.2,5.6,-3.2),scr=new T.Group();scr.position.copy(SCR);scr.rotation.y=-.38;scene.add(scr);
  scr.add(new T.Mesh(new T.BoxGeometry(8.5,4.4,.25),metal(0x1a2030)));{const f=new T.Mesh(new T.PlaneGeometry(8,4),new T.MeshBasicMaterial({map:tex,toneMapped:false}));f.position.z=.14;scr.add(f)}
  {const st=new T.Mesh(new T.CylinderGeometry(.12,.16,9.6,12),metal(0x2a3550));st.position.set(0,-6.8,-.2);scr.add(st)}
  const scCab=tube([new V3(8.9,-.6,0),new V3(9.6,-4,1),new V3(9.2,-5.6,-2),SCR.clone().add(new V3(.6,-3.2,-1.2)),SCR.clone().add(new V3(.4,-2.2,-.4))],.05,cab);
  const NSG=18,sgI=new T.InstancedMesh(new T.SphereGeometry(.09,10,8),new T.MeshBasicMaterial({color:0x9ff0ff,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false}),NSG);sgI.frustumCulled=false;sgI.count=0;scene.add(sgI);const SG=[];
  const flare=(c,sc)=>{const m=new T.Sprite(new T.SpriteMaterial({map:DOT,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.scale.setScalar(sc);scene.add(m);return m};
  const flA=flare(0x5ab8ff,1.6),flI=flare(0x8fd0ff,1.2);flA.position.set(-8.35,0,0);flI.position.set(0,0,0);
  // ---- magnified cell: CD proteins, antibodies and fluorochromes ----
  const HC=new V3(-7.2,6.4,5.2),hero=new T.Group();hero.position.copy(HC);hero.scale.setScalar(.001);hero.visible=false;scene.add(hero);const RH=1.55;
  {const bump=noiseTex(256,77,1600);const m=new T.Mesh(new T.SphereGeometry(RH,72,48),rimify(new T.MeshPhysicalMaterial({color:0x7d8fd6,emissive:0x2a3170,emissiveIntensity:.35,roughness:.5,sheen:.6,sheenColor:new T.Color(0xc8d4ff),bumpMap:bump,bumpScale:.9,envMapIntensity:.8,transparent:true,opacity:.92}),0xaabbff,.5,2.6));hero.add(m);
   const nu=new T.Mesh(new T.SphereGeometry(RH*.72,48,32),new T.MeshStandardMaterial({color:0x4b2f8c,roughness:.6,emissive:0x1a0e40,emissiveIntensity:.4}));nu.scale.set(1,.9,1);nu.position.set(.12,0,-.05);hero.add(nu)}
  const ring=new T.Mesh(new T.TorusGeometry(RH*1.75,.025,8,96),light(0x7ee8ff,.5));ring.position.copy(HC);scene.add(ring);
  const zl=new T.LineSegments(new T.BufferGeometry(),new T.LineDashedMaterial({color:0x7ee8ff,transparent:true,opacity:.45,dashSize:.25,gapSize:.18}));scene.add(zl);
  // proteins: 0 CD19 (teal), 1 CD34 (pink), 2 other (grey)
  const PT=[];for(let i=0;i<46;i++){const d=fib(46,i,.7),k=i%3===0?0:i%3===1&&i%2?1:2;PT.push({d,k})}
  const pCol=[0x3fd4c8,0xff7ab0,0x8e96a8];const NPT=PT.length;
  const stI=new T.InstancedMesh(new T.CylinderGeometry(.035,.05,.3,8).translate(0,.15,0),new T.MeshStandardMaterial({roughness:.5}),NPT),knI=new T.InstancedMesh(new T.SphereGeometry(.085,12,8),new T.MeshStandardMaterial({roughness:.35,emissiveIntensity:.25}),NPT);
  const q=new T.Quaternion(),col=new T.Color();
  PT.forEach((p,i)=>{q.setFromUnitVectors(UP,p.d);dum.position.copy(p.d).multiplyScalar(RH*.97);dum.quaternion.copy(q);dum.scale.setScalar(1);dum.updateMatrix();stI.setMatrixAt(i,dum.matrix);
    dum.position.copy(p.d).multiplyScalar(RH+.33);dum.updateMatrix();knI.setMatrixAt(i,dum.matrix);col.setHex(pCol[p.k]);stI.setColorAt(i,col);knI.setColorAt(i,col)});
  hero.add(stI,knI);
  const capsB=(a,b,r,c)=>{const d=new V3().subVectors(b,a),l=d.length(),g=new T.CapsuleGeometry(r,l,4,10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);g.userData.col=c;return g};
  const FCOL=[new T.Color(0x4dff7a),new T.Color(0xffa030)];const J=new V3(0,.2,0),W1=[.92,.94,1];
  const abGeo=mergeGeos([capsB(J,new V3(0,.5,0),.05,W1),capsB(J,new V3(-.15,.03,0),.042,W1),capsB(J,new V3(.15,.03,0),.042,W1)]);
  const AB=[];PT.forEach((p,i)=>{if(p.k<2)AB.push({i,d:p.d,k:p.k,t0:.28+R()*.2,from:new V3(R()*2-1,R()*2-1,R()*2-1).normalize().multiplyScalar(5+R()*3),spin:new V3(R(),R(),R()),ph:R()})});
  const NAB=AB.length,abI=new T.InstancedMesh(abGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.1}),NAB);abI.frustumCulled=false;hero.add(abI);
  AB.forEach((a,i)=>{abI.setColorAt(i,col.setHex(a.k?0xffd2a8:0xc8ffd8))});
  const fluI=new T.InstancedMesh(new T.SphereGeometry(.085,12,8),new T.MeshBasicMaterial({color:0xffffff}),NAB);fluI.frustumCulled=false;hero.add(fluI);AB.forEach((a,i)=>fluI.setColorAt(i,col.copy(FCOL[a.k]).multiplyScalar(.22)));
  const gloG=new T.BufferGeometry();gloG.setAttribute('position',new T.BufferAttribute(new Float32Array(NAB*3),3));gloG.setAttribute('color',new T.BufferAttribute(new Float32Array(NAB*3),3));
  const glo=new T.Points(gloG,new T.PointsMaterial({map:DOT,size:.9,sizeAttenuation:true,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));glo.frustumCulled=false;hero.add(glo);
  const sweep=add(new T.Mesh(new T.CylinderGeometry(2.9,2.9,.04,64,1,true),light(0x35a0ff,0)),HC.x,HC.y,HC.z);const sweepG=add(new T.Mesh(new T.CylinderGeometry(2.9,2.9,.03,64),light(0x35a0ff,0)),HC.x,HC.y,HC.z);
  const abQ=new T.Quaternion(),abQ2=new T.Quaternion(),tmp=new V3(),tmp2=new V3();
  // ---- atmosphere: slow dust ----
  const NDu=260,duG=new T.BufferGeometry(),duP=new Float32Array(NDu*3);for(let i=0;i<NDu;i++){duP[i*3]=-16+R()*34;duP[i*3+1]=-5+R()*20;duP[i*3+2]=-12+R()*26}duG.setAttribute('position',new T.BufferAttribute(duP,3));
  const dust=new T.Points(duG,new T.PointsMaterial({map:DOT,size:.12,color:0x8fb4ff,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending}));scene.add(dust);
  // ---- streaming cells (as in the flow cytometer scene) ----
  const TY={lym:{n:'Lymphocytes',c:'#5aa0ff',h:0x6f9fe8,r:.2,fsc:.3,ssc:.12,cd45:.84,g:6,o:0},mono:{n:'Monocytes',c:'#58d68d',h:0x79c79a,r:.27,fsc:.52,ssc:.3,cd45:.7,g:5,o:0},
    neu:{n:'Neutrophils',c:'#f5a742',h:0xe2a56a,r:.3,fsc:.62,ssc:.7,cd45:.56,g:4,o:0},bla:{n:'Blasts',c:'#ff5a6e',h:0xd9647a,r:.26,fsc:.46,ssc:.16,cd45:.36,g:2,o:4}};
  const typeFor=(m,h)=>m==='blasts'?(h<.72?'bla':h<.85?'lym':h<.96?'neu':'mono'):m==='scatter'?(h<.5?'lym':'neu'):(h<.6?'neu':h<.9?'lym':'mono');
  let mode='normal',EV=[],nEv=0,ROWS=[];
  const addEv=(k,dbl)=>{if(SG.length<NSG)SG.push({t:0});const t=TY[k],w=(mode==='high'?.17:.1)*(k==='neu'?1.25:1);const e={k,fx:clamp(t.fsc*(dbl?1.75:1)+gs()*w,.03,.97),fy:clamp(t.ssc*(dbl?1.25:1)+gs()*w*1.2,.03,.97),cx:clamp(t.cd45+gs()*w,.03,.97),age:0,dbl};EV.push(e);if(EV.length>460)EV.shift();nEv++;
    ROWS.push([nEv,Math.round(e.fx*262143),Math.round(e.fy*262143),Math.round(Math.pow(10,e.cx*4.6)),Math.round(Math.pow(10,(t.o?.82:.18+R()*.12)*4.6)),k]);if(ROWS.length>40)ROWS.shift()};
  const seed=()=>{EV=[];for(let i=0;i<120;i++)addEv(typeFor(mode,R()),mode==='high'&&R()<.15);EV.forEach(e=>e.age=9)};seed();
  const NSL=10,CAP=NSL*2,bumpN=noiseTex(128,31,900);
  const cI={};for(const k in TY){const m=new T.InstancedMesh(new T.SphereGeometry(1,28,18),rimify(new T.MeshPhysicalMaterial({color:TY[k].h,emissive:TY[k].h,emissiveIntensity:.35,roughness:.45,sheen:.4,sheenColor:new T.Color(0xffffff),bumpMap:k==='neu'?bumpN:null,bumpScale:k==='neu'?1.6:0,envMapIntensity:.7}),0xffffff,.25,3),CAP);m.frustumCulled=false;scene.add(m);cI[k]=m}
  const gI=new T.InstancedMesh(new T.SphereGeometry(.06,8,6),new T.MeshBasicMaterial({color:0x58ff8a}),CAP*6);gI.frustumCulled=false;scene.add(gI);
  const oI=new T.InstancedMesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:0xffa030}),CAP*4);oI.frustumCulled=false;scene.add(oI);
  const GD=[],OD=[];for(let j=0;j<6;j++)GD.push(fib(6,j,.4));for(let j=0;j<4;j++)OD.push(fib(4,j,1.7));
  const done=new Array(NSL).fill(-1);
  // ---- plot data for the screen ----
  const cloud=(n,x,y,sx,sy,c,rot)=>{const a=[];const cr=Math.cos(rot||0),sr=Math.sin(rot||0);for(let i=0;i<n;i++){const u=gs()*sx,v=gs()*sy;a.push({x:clamp(x+u*cr-v*sr,.01,.99),y:clamp(y+u*sr+v*cr,.01,.99),c,o:R()})}return a};
  const P5=[].concat(cloud(170,.8,.15,.045,.035,'#5aa0ff'),cloud(70,.68,.37,.04,.05,'#58d68d'),cloud(210,.6,.7,.06,.075,'#f5a742'),cloud(60,.42,.18,.045,.04,'#ff5a6e'),cloud(50,.1,.07,.05,.04,'#6b7894')).sort((a,b)=>a.o-b.o);
  const SNG=cloud(330,.5,.5,.18,.02,'#9fb4dc',Math.PI/4).concat(cloud(50,.72,.5,.05,.035,'#6b7894')).sort((a,b)=>a.o-b.o);
  const G2=[].concat(cloud(150,.8,.15,.045,.035,'#5aa0ff'),cloud(60,.68,.37,.04,.05,'#58d68d'),cloud(160,.6,.7,.06,.075,'#f5a742')).sort((a,b)=>a.o-b.o);
  const G3=[].concat(cloud(90,.78,.16,.05,.05,'#5aa0ff'),cloud(38,.17,.78,.05,.05,'#ff8ad0'),cloud(22,.16,.15,.05,.05,'#c9d6f5')).sort((a,b)=>a.o-b.o);
  const CP=[].concat(cloud(90,.15,.15,.05,.05,'#8e96a8'),cloud(90,.76,.17,.05,.04,'#4dff7a'),cloud(90,.16,.76,.04,.05,'#ffa030')).sort((a,b)=>a.o-b.o);
  const E1=[].concat(cloud(230,.43,.17,.05,.045,'#ff5a6e'),cloud(50,.8,.15,.04,.03,'#5aa0ff'),cloud(70,.62,.68,.05,.07,'#f5a742'),cloud(30,.1,.06,.04,.03,'#6b7894')).sort((a,b)=>a.o-b.o);
  const E2=[].concat(cloud(220,.76,.78,.06,.06,'#ff5a6e'),cloud(10,.2,.2,.06,.06,'#ff5a6e')).sort((a,b)=>a.o-b.o);
  const SUP='⁰¹²³⁴⁵';
  function frame(X,Y,W,H,xl,yl,log,hiLog){cx.fillStyle='#070b16';cx.fillRect(X,Y,W,H);cx.strokeStyle='#5d6c8f';cx.lineWidth=2;cx.strokeRect(X,Y,W,H);
    cx.lineWidth=1;const n=log?5:4;for(let i=1;i<n;i++){cx.strokeStyle='rgba(120,140,180,.14)';cx.beginPath();cx.moveTo(X+W*i/n,Y);cx.lineTo(X+W*i/n,Y+H);cx.moveTo(X,Y+H*i/n);cx.lineTo(X+W,Y+H*i/n);cx.stroke()}
    cx.fillStyle='#c9d6f5';cx.font='600 19px system-ui,sans-serif';cx.textAlign='center';cx.fillText(xl,X+W/2,Y+H+(log?50:32));cx.save();cx.translate(X-(log?44:20),Y+H/2);cx.rotate(-Math.PI/2);cx.fillText(yl,0,0);cx.restore();
    if(log){cx.font='600 14px system-ui,sans-serif';for(let i=0;i<=5;i++){const g=hiLog>0;cx.fillStyle=g?'rgba(126,232,255,'+(.5+.5*hiLog)+')':'#8da2c4';cx.textAlign='center';cx.fillText('10'+SUP[i],X+W*i/5,Y+H+20);cx.textAlign='right';cx.fillText('10'+SUP[i],X-6,Y+H-H*i/5+5)}}}
  function pts(X,Y,W,H,list,n,s,fx,fy,alpha){const m=Math.min(list.length,n|0);for(let i=0;i<m;i++){const p=list[i],a=alpha?alpha(p):1;if(a<=0)continue;cx.globalAlpha=a;cx.fillStyle=p.c;cx.fillRect(X+(fx?fx(p):p.x)*W-s/2,Y+H-(fy?fy(p):p.y)*H-s/2,s,s)}cx.globalAlpha=1}
  function tag(t,x,y,c,al,sz){cx.font='700 '+(sz||17)+'px system-ui,sans-serif';cx.textAlign=al||'left';cx.fillStyle='rgba(7,11,22,.75)';const w=cx.measureText(t).width;const x0=al==='center'?x-w/2:al==='right'?x-w:x;cx.fillRect(x0-6,y-17,w+12,24);cx.fillStyle=c;cx.fillText(t,x,y)}
  function head(t,r,rc){cx.fillStyle='#0b1328';cx.fillRect(0,0,1024,44);cx.fillStyle='#ff8aa6';cx.font='700 15px system-ui,sans-serif';cx.textAlign='left';cx.fillText('FLOWEDU',22,28);cx.fillStyle='#eaf0fa';cx.font='600 18px system-ui,sans-serif';cx.fillText(t,112,29);if(r){cx.textAlign='right';cx.fillStyle=rc||'#8da2c4';cx.fillText(r,1004,29)}}
  function gatePath(pts,u,c){if(u<=0)return;const L=[];let tot=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];const l=Math.hypot(b[0]-a[0],b[1]-a[1]);L.push(l);tot+=l}
    let left=tot*c01(u);cx.strokeStyle=c||'#ffd36b';cx.lineWidth=3;cx.setLineDash([9,5]);cx.beginPath();cx.moveTo(pts[0][0],pts[0][1]);for(let i=0;i<pts.length&&left>0;i++){const a=pts[i],b=pts[(i+1)%pts.length],f=Math.min(1,left/L[i]);cx.lineTo(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);left-=L[i]}cx.stroke();cx.setLineDash([])}
  function arrowR(x,y,w,t,a){cx.globalAlpha=a;cx.strokeStyle='#ffd36b';cx.fillStyle='#ffd36b';cx.lineWidth=3;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+w,y);cx.stroke();cx.beginPath();cx.moveTo(x+w+10,y);cx.lineTo(x+w-4,y-8);cx.lineTo(x+w-4,y+8);cx.fill();if(t){cx.font='600 14px system-ui,sans-serif';cx.textAlign='center';cx.fillText(t,x+w/2,y-12)}cx.globalAlpha=1}
  function cursor(x,y,a){cx.globalAlpha=a;cx.fillStyle='#fff';cx.strokeStyle='#000';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x,y+26);cx.lineTo(x+7,y+19);cx.lineTo(x+13,y+31);cx.lineTo(x+17,y+29);cx.lineTo(x+11,y+17);cx.lineTo(x+20,y+17);cx.closePath();cx.fill();cx.stroke();cx.globalAlpha=1}
  function livePlots(u,hdr,hc){head(hdr,(nEv*83+12000).toLocaleString('en-US')+' events',hc);
    [['Forward scatter (FSC) →','fx'],['CD45 FITC →','cx']].forEach(([lab,key],p)=>{const X=p*512+80,Y=74,W=400,H=370;frame(X,Y,W,H,lab,'Side scatter (SSC) →');
      for(const e of EV){cx.fillStyle=TY[e.k].c;cx.globalAlpha=e.age<.6?1:.8;const s=e.age<.6?12:6;cx.fillRect(X+e[key]*W-s/2,Y+H-e.fy*H-s/2,s,s)}cx.globalAlpha=1;
      const seen={};EV.forEach(e=>seen[e.k]=1);for(const k in seen){const t=TY[k];tag(t.n,X+clamp((key==='fx'?t.fsc:t.cd45)*W+24,6,W-130),Y+H-t.ssc*H-20,t.c,'left',15)}})}
  // on-screen pointer: [tour position, x, y] in screen pixels, timed to the narration
  const FOC={5:[[.05,370,235],[.32,370,412],[.62,526,350],[.66,464,278],[.7,422,169],[.84,328,341]],6:[[.13,189,221],[.3,525,221],[.38,600,306],[.52,861,221],[.78,189,221]],
    7:[[.12,300,250],[.3,828,262],[.45,750,440],[.74,750,440]],8:[[.18,223,337],[.36,210,300],[.52,836,148],[.72,215,456]],4:[[.56,512,140]]};let fx0=-1,fy0=0,fa=0;
  function focusRing(u){const F=FOC[stp];let tg=null;if(F)F.forEach(f=>{if(u>=f[0]&&u-f[0]<.14)tg=f});fa=lerp(fa,tg?1:0,.3);if(fa<.03){fx0=-1;return}
    if(tg){if(fx0<0){fx0=tg[1];fy0=tg[2]}fx0=lerp(fx0,tg[1],.3);fy0=lerp(fy0,tg[2],.3)}const ph=performance.now()/1000,r=30+5*Math.sin(ph*6);
    cx.save();cx.globalAlpha=fa;cx.strokeStyle='#7ee8ff';cx.shadowColor='#7ee8ff';cx.shadowBlur=16;cx.lineWidth=3.5;cx.beginPath();cx.arc(fx0,fy0,r,0,7);cx.stroke();cx.lineWidth=2;cx.globalAlpha=fa*.5;cx.beginPath();cx.arc(fx0,fy0,r+12+6*Math.sin(ph*6+1),0,7);cx.stroke();cx.restore()}
  let stp=0;
  function draw(u){cx.setTransform(CS,0,0,CS,0,0);cx.fillStyle='#101a33';cx.fillRect(0,0,1024,512);
    if(stp===0)livePlots(u,'Acquiring: one dot per cell');
    else if(stp===1)livePlots(u,mode==='high'?'Flow rate HIGH: core widens, cells pass together':'Flow rate LOW: cells in single file',mode==='high'?'#ff8a8a':'#7ee8ff');
    else if(stp===2){head('Light scatter: size and inside','FSC · SSC');const X=80,Y=74,W=400,H=370;frame(X,Y,W,H,'FSC: size →','SSC: granularity →');
      for(const e of EV){cx.fillStyle=TY[e.k].c;cx.globalAlpha=e.age<.6?1:.75;const s=e.age<.6?13:7;cx.fillRect(X+e.fx*W-s/2,Y+H-e.fy*H-s/2,s,s)}cx.globalAlpha=1;
      tag('Lymphocytes: small, smooth',X+TY.lym.fsc*W-30,Y+H-TY.lym.ssc*H+44,TY.lym.c,'left',15);tag('Neutrophils: big, granular',X+TY.neu.fsc*W-150,Y+H-TY.neu.ssc*H-36,TY.neu.c,'left',15);
      const e=EV[EV.length-1];if(e){const t=TY[e.k];cx.fillStyle='#c9d6f5';cx.font='600 18px system-ui,sans-serif';cx.textAlign='left';cx.fillText('Last cell',570,104);tag(t.n.replace(/s$/,''),570,140,t.c,'left',22);
        [['FSC',e.fx,'#4ab0ff'],['SSC',e.fy,'#7ee8ff']].forEach(([n,v,c],i)=>{const y=180+i*110;cx.fillStyle='#c9d6f5';cx.font='700 20px system-ui,sans-serif';cx.fillText(n,570,y+10);cx.fillStyle='#1a2540';cx.fillRect(640,y-14,330,34);cx.fillStyle=c;cx.fillRect(640,y-14,330*v,34);cx.fillStyle='#c9d6f5';cx.font='500 15px system-ui,sans-serif';cx.fillText(i?'how granular inside':'how big',640,y+46)})}}
    else if(stp===3){head('Brighter glow = more protein on the cell','FITC · PE');
      [['CD19 FITC',0,'#4dff7a'],['CD34 PE',1,'#ffa030']].forEach(([n,i,c])=>{const X=80+i*480,Y=80,W=400,H=340;frame(X,Y,W,H,n+' (brightness) →','Number of cells →');
        const g=c01((u-.6)/.3);cx.beginPath();cx.moveTo(X,Y+H);for(let s=0;s<=100;s++){const x=s/100,neg=Math.exp(-Math.pow((x-.15)/.06,2))*.55,pos=Math.exp(-Math.pow((x-(i?.7:.75))/.07,2))*(i?.75:.85)*g;cx.lineTo(X+x*W,Y+H-(neg*(1-g*.35)+pos)*H*.95)}cx.lineTo(X+W,Y+H);cx.closePath();
        cx.fillStyle=c+'55';cx.fill();cx.strokeStyle=c;cx.lineWidth=2.5;cx.stroke();tag('negative',X+.15*W,Y+H-.6*H,'#8e96a8','center',14);if(g>.3)tag('positive',X+(i?.7:.75)*W,Y+H-.92*H*g+10,c,'center',14)})}
    else if(stp===4){head('One cell = one event = one row','Data file');cx.font='700 16px ui-monospace,Consolas,monospace';const C=[70,200,360,520,700,860],hd=['Event','FSC-A','SSC-A','CD45 FITC-A','CD34 PE-A','Cell'];
      cx.fillStyle='#1a2540';cx.fillRect(40,64,944,36);cx.fillStyle='#ff8aa6';cx.textAlign='left';hd.forEach((h,i)=>cx.fillText(h,C[i]-20,88));
      const rows=ROWS.slice(-10);rows.forEach((r,j)=>{const y=126+j*36,last=j===rows.length-1;cx.fillStyle=last?'rgba(126,232,255,.16)':j%2?'#0d1530':'#0a1124';cx.fillRect(40,y-22,944,34);cx.fillStyle=last?'#fff':'#c9d6f5';
        for(let i=0;i<5;i++)cx.fillText(r[i].toLocaleString('en-US'),C[i]-20,y);cx.fillStyle=TY[r[5]].c;cx.fillText(TY[r[5]].n.replace(/s$/,''),C[5]-20,y)});
      cx.fillStyle='#8da2c4';cx.font='600 16px system-ui,sans-serif';cx.textAlign='right';cx.fillText('10,000 cells = 10,000 rows · one column per measurement',984,496)}
    else if(stp===5){const hl=Math.sin(c01((u-.32)/.24)*Math.PI);head('Reading a dot plot: CD45 against SSC','log scale');const X=110,Y=70,W=520,H=330;frame(X,Y,W,H,'CD45 →','SSC →',true,hl);
      pts(X,Y,W,H,P5,P5.length*c01(u/.3+.05),7);
      if(hl>0){cx.globalAlpha=hl;for(let i=0;i<5;i++)arrowR(X+W*i/5+8,Y+H+66,W/5-26,i===2?'×10':'',hl);cx.globalAlpha=1}
      const la=c01((u-.6)/.08);if(la>0){cx.globalAlpha=la;tag('Lymphocytes',X+.8*W+28,Y+H-.15*H+6,'#5aa0ff');tag('Monocytes',X+.68*W+40,Y+H-.37*H,'#58d68d');tag('Granulocytes',X+.6*W+50,Y+H-.72*H,'#f5a742');cx.globalAlpha=1}
      const lb=c01((u-.84)/.08);if(lb>0){cx.globalAlpha=lb;cx.strokeStyle='#ff5a6e';cx.lineWidth=3;cx.beginPath();cx.ellipse(X+.42*W,Y+H-.18*H,44,30,0,0,7);cx.stroke();tag('Blasts: dim CD45',X+.42*W-60,Y+H-.18*H-44,'#ff8a9a');cx.globalAlpha=1}
      cx.fillStyle='#c9d6f5';cx.font='600 17px system-ui,sans-serif';cx.textAlign='left';const tx=[['Each dot = one cell',0],['Similar cells form a cluster',.12],['Axes are logarithmic',.32],['Lymphocytes: bright, low',.6],['Granulocytes: bright, high',.68],['Blasts: dimmer CD45',.84]];
      tx.forEach(([t,a],i)=>{const al=c01((u-a)/.05);if(al>0){cx.globalAlpha=al;cx.fillStyle=i===tx.filter(z=>u>=z[1]).length-1?'#fff':'#8da2c4';cx.fillText('• '+t,690,110+i*44)}});cx.globalAlpha=1}
    else if(stp===6){head('Gating: choose which cells to look at',u>.78?'Back-gating':'');const Y=96,S=250,xs=[64,400,736];
      const bk=c01((u-.78)/.06),sg=c01((u-.13)/.13),a2=c01((u-.3)/.05),g2=c01((u-.38)/.12),a3=c01((u-.52)/.05);
      frame(xs[0],Y,S,S,'FSC-A →','FSC-H →');pts(xs[0],Y,S,S,SNG,SNG.length,5,p=>p.x,p=>p.c==='#6b7894'?p.y*.78:p.y,p=>bk>0&&!(p.o<.4&&p.c!=='#6b7894')?1-.7*bk:1);
      gatePath([[xs[0]+.15*S,Y+S-.08*S],[xs[0]+.94*S,Y+S-.86*S],[xs[0]+.82*S,Y+S-.97*S],[xs[0]+.06*S,Y+S-.2*S]],sg);if(sg>.95)tag('Single cells',xs[0]+8,Y+22,'#ffd36b','left',14);if(sg>.5)tag('Doublets',xs[0]+S*.75,Y+S-.25*S,'#8da2c4','center',13);
      arrowR(xs[0]+S+14,Y+S/2,44,'',a2);
      if(a2>0){cx.globalAlpha=a2;frame(xs[1],Y,S,S,'CD45 →','SSC →');pts(xs[1],Y,S,S,G2,G2.length*a2,5,0,0,p=>p.c==='#5aa0ff'?1:1-.7*bk);cx.globalAlpha=1;
        const L=[[.68,.06],[.93,.06],[.93,.27],[.68,.27]].map(p=>[xs[1]+p[0]*S,Y+S-p[1]*S]);gatePath(L,g2);if(g2>.95)tag('Lymphocytes',xs[1]+.62*S,Y+S-.32*S,'#ffd36b','left',14)}
      arrowR(xs[1]+S+14,Y+S/2,44,'',a3);
      if(a3>0){cx.globalAlpha=a3;frame(xs[2],Y,S,S,'CD3 →','CD19 →');pts(xs[2],Y,S,S,G3,G3.length*a3,6);tag('T cells',xs[2]+.78*S,Y+S-.3*S,'#5aa0ff','center',14);tag('B cells',xs[2]+.17*S+20,Y+S-.92*S,'#ff8ad0','center',14);tag('NK',xs[2]+.16*S,Y+S-.3*S,'#c9d6f5','center',13);cx.globalAlpha=1}
      cx.fillStyle='#c9d6f5';cx.font='600 17px system-ui,sans-serif';cx.textAlign='center';['1. keep single cells','2. pick the family','3. read its markers'].forEach((t,i)=>{const a=[sg,g2,a3][i];if(a>0){cx.globalAlpha=Math.min(1,a*2);cx.fillText(t,xs[i]+S/2,Y+S+76)}});cx.globalAlpha=1;
      if(bk>0){cx.globalAlpha=bk;tag('Where do my gated cells sit on the earlier plots?',512,496,'#7ee8ff','center',16);cx.globalAlpha=1}}
    else if(stp===7){const c=u<.45?0:u<.68?ease(c01((u-.45)/.23)):1+.45*Math.sin(c01((u-.74)/.22)*Math.PI*2)*(u<.96?1:0);
      head('Compensation: when colours overlap',c>1.05?'over-compensated':'FITC light left in PE: '+Math.round(18*Math.max(0,1-c))+'%',c>1.05?'#ffd36b':c>.95?'#7ee8ff':'#ff8a9a');
      const X=60,Y=80,W=420,H=300;cx.fillStyle='#070b16';cx.fillRect(X,Y,W,H);cx.strokeStyle='#5d6c8f';cx.lineWidth=2;cx.strokeRect(X,Y,W,H);
      const wl=l=>X+(l-470)/(680-470)*W,bd=(l0,w,col,n)=>{cx.fillStyle=col;cx.fillRect(wl(l0-w/2),Y,wl(l0+w/2)-wl(l0-w/2),H);cx.fillStyle='#c9d6f5';cx.font='600 14px system-ui,sans-serif';cx.textAlign='center';cx.fillText(n,wl(l0),Y+20)};
      bd(530,30,'rgba(77,255,122,.13)','FITC detector');bd(585,42,'rgba(255,160,48,.13)','PE detector');
      const sp=(pk,w2,cl,amp)=>{cx.beginPath();cx.moveTo(X,Y+H);for(let l=470;l<=680;l+=2){const d=l-pk,v=Math.exp(-d*d/(2*(d<0?14:w2)*(d<0?14:w2)))*amp;cx.lineTo(wl(l),Y+H-v*H*.82)}cx.lineTo(X+W,Y+H);cx.closePath();cx.fillStyle=cl+'40';cx.fill();cx.strokeStyle=cl;cx.lineWidth=2.5;cx.stroke()};
      sp(520,30,'#4dff7a',1);sp(578,26,'#ffa030',.9);const lk=c01((u-.12)/.1);if(lk>0){cx.globalAlpha=lk*(.6+.4*Math.sin(u*90));cx.fillStyle='rgba(255,90,110,.45)';cx.beginPath();cx.moveTo(wl(564),Y+H);for(let l=564;l<=606;l+=2){const d=l-520;cx.lineTo(wl(l),Y+H-Math.exp(-d*d/1800)*H*.82)}cx.lineTo(wl(606),Y+H);cx.fill();cx.globalAlpha=1;tag('green light leaking into PE',wl(600),Y+H-90,'#ff8a9a','center',14)}
      cx.fillStyle='#c9d6f5';cx.font='600 16px system-ui,sans-serif';cx.textAlign='center';cx.fillText('Wavelength (nm) →',X+W/2,Y+H+28);
      const X2=600,Y2=80,S2=300;frame(X2,Y2,S2,S2,'CD19 FITC →','CD34 PE →');const lift=.24*(1-c);pts(X2,Y2,S2,S2,CP,CP.length*c01(u/.1+.2),6,0,p=>p.c==='#4dff7a'?clamp(p.y+lift*((p.x-.15)/.6),.01,.99):p.y);
      if(u>.2&&c<.5){tag('false double positive?',X2+.74*S2,Y2+S2-(.17+lift)*S2-26,'#ff8a9a','center',14)}if(c>.95&&c<1.05&&u>.6)tag('compensated',X2+.74*S2,Y2+S2-.17*S2-26,'#7ee8ff','center',14);if(c>1.15)tag('over-compensated',X2+.74*S2,Y2+S2-.17*S2+40,'#ffd36b','center',14);
      const sy=Y2+S2+60;cx.fillStyle='#1a2540';cx.fillRect(X2,sy-4,S2,8);const kx=X2+S2*clamp(c/1.5,0,1);cx.fillStyle='#ff5a82';cx.beginPath();cx.arc(kx,sy,11,0,7);cx.fill();cx.fillStyle='#c9d6f5';cx.font='600 14px system-ui,sans-serif';cx.textAlign='left';cx.fillText('Compensation',X2,sy+30)}
    else if(stp===8){head('Your first exercise: sample #1, common B-ALL','Gating Lab');const Y=80,S=310,x1=90,x2=600;const gr=c01((u-.36)/.12),a2=c01((u-.52)/.05),bk=c01((u-.72)/.06);
      frame(x1,Y,S,S,'CD45 →','SSC-A →');pts(x1,Y,S,S,E1,E1.length*c01(u/.12+.1),6,0,0,p=>bk>0&&p.c!=='#ff5a6e'?1-.75*bk:1);
      if(u>.18&&u<.36){cx.strokeStyle='#ff5a6e';cx.lineWidth=3;cx.globalAlpha=.6+.4*Math.sin(u*120);cx.beginPath();cx.ellipse(x1+.43*S,Y+S-.17*S,48,34,0,0,7);cx.stroke();cx.globalAlpha=1;tag('the red cluster: dim CD45, low SSC',x1+.43*S,Y+S-.17*S-48,'#ff8a9a','center',14)}
      const g0=[x1+.3*S,Y+S-.3*S],g1=[x1+.56*S,Y+S-.05*S];if(gr>0){const ex=lerp(g0[0],g1[0],gr),ey=lerp(g0[1],g1[1],gr);cx.strokeStyle='#ffd36b';cx.lineWidth=3;cx.setLineDash([9,5]);cx.strokeRect(g0[0],g0[1],ex-g0[0],ey-g0[1]);cx.setLineDash([]);if(gr<1)cursor(ex,ey,1);else tag('Rectangle gate',g0[0],g0[1]-12,'#ffd36b','left',14)}
      else if(u>.3)cursor(g0[0],g0[1],c01((u-.3)/.04));
      arrowR(x1+S+40,Y+S/2,100,'gated cells',a2);
      if(a2>0){cx.globalAlpha=a2;frame(x2,Y,S,S,'CD19 →','CD10 →');cx.strokeStyle='rgba(200,214,245,.35)';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(x2+S*.45,Y);cx.lineTo(x2+S*.45,Y+S);cx.moveTo(x2,Y+S*.55);cx.lineTo(x2+S,Y+S*.55);cx.stroke();
        pts(x2,Y,S,S,E2,E2.length*c01((u-.52)/.1),6);if(u>.6)tag('CD19+ CD10+: B-lymphoblasts',x2+S*.72,Y+28,'#ff8a9a','center',14);cx.globalAlpha=1}
      if(bk>0){cx.globalAlpha=bk;cx.fillStyle='#16233a';cx.fillRect(x1,Y+S+48,250,36);cx.strokeStyle='#ff5a82';cx.strokeRect(x1,Y+S+48,250,36);cx.fillStyle='#fff';cx.font='600 15px system-ui,sans-serif';cx.textAlign='center';cx.fillText('Back-gate abnormal cells',x1+125,Y+S+71);cx.globalAlpha=1}
      if(u>.84){cx.globalAlpha=c01((u-.84)/.05);cx.fillStyle='#8da2c4';cx.font='600 15px system-ui,sans-serif';cx.textAlign='right';cx.fillText('Teaching simulator · not a clinical report',984,500);cx.globalAlpha=1}}
    else{head('Your learning path','Start here → practise');const N=[['Gating Lab','CD45 against SSC','#4f9bff'],['Singlet Gating','remove doublets','#7ee8ff'],['Compensation','spill-over','#4dff7a'],['Marker Glossary','what each CD means','#ffd36b'],['Clinical Cases','17 cases, 3 levels','#ff5a82']];
      const P=[[120,150],[340,260],[560,150],[780,260],[900,400]];const pr=u*6;cx.lineWidth=4;
      for(let i=0;i<4;i++){const a=P[i],b=P[i+1],f=c01(pr-i-.4);cx.strokeStyle='#26364f';cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke();if(f>0){cx.strokeStyle='#ff5a82';cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(lerp(a[0],b[0],f),lerp(a[1],b[1],f));cx.stroke()}}
      N.forEach((n,i)=>{const[x,y]=P[i],on=pr>i,pul=on&&pr<i+1.2?1+.08*Math.sin(u*80):1;cx.save();cx.translate(x,y);cx.scale(pul,pul);cx.fillStyle=on?'#16233a':'#0d1530';cx.strokeStyle=on?n[2]:'#38496a';cx.lineWidth=3;cx.beginPath();cx.arc(0,0,44,0,7);cx.fill();cx.stroke();
        cx.fillStyle=on?n[2]:'#5d6c8f';cx.font='800 30px system-ui,sans-serif';cx.textAlign='center';cx.fillText(i+1,0,11);cx.restore();cx.fillStyle=on?'#fff':'#5d6c8f';cx.font='700 19px system-ui,sans-serif';cx.textAlign='center';cx.fillText(n[0],x,y+(i%2?-62:72));cx.font='500 14px system-ui,sans-serif';cx.fillStyle=on?'#c9d6f5':'#5d6c8f';cx.fillText(n[1],x,y+(i%2?-42:92))});
      if(pr>4.4){cx.globalAlpha=c01(pr-4.4);[['Beginner','1 · 3 · 16','#46e08a'],['Intermediate','2 4 5 6 11 15 17','#ffb020'],['Advanced','7 8 9 10 12 13 14','#ff5a5a']].forEach((l,i)=>{const y=330+i*44;cx.fillStyle='#16233a';cx.fillRect(470,y,330,34);cx.fillStyle=l[2];cx.fillRect(470,y,6,34);cx.font='700 15px system-ui,sans-serif';cx.textAlign='left';cx.fillText(l[0],486,y+23);cx.fillStyle='#c9d6f5';cx.font='500 15px system-ui,sans-serif';cx.fillText('cases '+l[1],600,y+23)});cx.globalAlpha=1}}
    focusRing(u);tex.needsUpdate=true}
  // pulse display: live traces of the detector signals, with height, width and area marked on the latest pulse
  const PB=[];let pT=0,lastPk=-1;
  function drawPulse(u){const c=px;c.setTransform(CS,0,0,CS,0,0);c.fillStyle='#0b1226';c.fillRect(0,0,1024,512);c.fillStyle='#0b1328';c.fillRect(0,0,1024,44);c.fillStyle='#ff8aa6';c.font='700 15px system-ui,sans-serif';c.textAlign='left';c.fillText('DETECTOR',22,28);c.fillStyle='#eaf0fa';c.font='600 18px system-ui,sans-serif';c.fillText('Each flash of light becomes an electrical pulse',122,29);
    const X=60,Y=70,W=900,H=340,WIN=4.2;c.fillStyle='#050913';c.fillRect(X,Y,W,H);c.strokeStyle='rgba(120,140,180,.16)';c.lineWidth=1;for(let i=1;i<6;i++){c.beginPath();c.moveTo(X+W*i/6,Y);c.lineTo(X+W*i/6,Y+H);c.stroke()}for(let i=1;i<4;i++){c.beginPath();c.moveTo(X,Y+H*i/4);c.lineTo(X+W,Y+H*i/4);c.stroke()}
    const tx=t=>X+W-(pT-t)/WIN*W,ty=(v,s)=>Y+H-8-v*(H-40)*s;
    [['f','#4ab0ff',.42],['g','#4dff7a',1]].forEach(([k,col,s])=>{c.setLineDash(k==='f'?[6,6]:[]);c.beginPath();let st=0;for(const p of PB){const x=tx(p.t);if(x<X)continue;if(!st){c.moveTo(x,ty(p[k],s));st=1}else c.lineTo(x,ty(p[k],s))}c.strokeStyle=col;c.lineWidth=k==='g'?3.5:2;c.globalAlpha=k==='g'?1:.5;c.stroke();c.globalAlpha=1;c.setLineDash([])});
    // find the latest complete green pulse
    let pk=-1,pv=0;for(let i=PB.length-1;i>=0;i--){const p=PB[i];if(pT-p.t>WIN*.92)break;if(p.g>pv&&pT-p.t>.25){pv=p.g;pk=i}else if(pk>=0&&p.g<pv*.15)break}
    let fell=false;for(let j=pk+1;j<PB.length;j++)if(PB[j].g<pv*.4){fell=true;break}if(pk>=0&&fell&&pv>.12)lastPk=PB[pk].t;else{pk=PB.findIndex(q=>q.t===lastPk);pv=pk>=0?PB[pk].g:0}
    if(pk>=0&&pv>.12){const p=PB[pk],half=pv/2;let a=pk,b=pk;while(a>0&&PB[a].g>half)a--;while(b<PB.length-1&&PB[b].g>half)b++;let a0=pk,b0=pk;while(a0>0&&PB[a0].g>pv*.05)a0--;while(b0<PB.length-1&&PB[b0].g>pv*.05)b0++;
      const sh=c01((u-.27)/.03),sa=c01((u-.305)/.03),sw=c01((u-.335)/.03);
      if(sa>0){c.globalAlpha=sa;c.beginPath();c.moveTo(tx(PB[a0].t),ty(0,1));for(let i=a0;i<=b0;i++)c.lineTo(tx(PB[i].t),ty(PB[i].g,1));c.lineTo(tx(PB[b0].t),ty(0,1));c.closePath();c.fillStyle='rgba(77,255,122,.28)';c.fill();c.font='800 26px system-ui,sans-serif';c.fillStyle='#b8ffcc';c.textAlign='center';c.fillText('A',tx(p.t),ty(pv*.35,1));c.globalAlpha=1}
      if(sh>0){c.globalAlpha=sh;const x=tx(p.t)+0;c.strokeStyle='#ffd36b';c.lineWidth=2.5;c.beginPath();c.moveTo(x,ty(0,1));c.lineTo(x,ty(pv,1));c.stroke();c.fillStyle='#ffd36b';c.font='800 24px system-ui,sans-serif';c.textAlign='left';c.fillText('H',x+10,ty(pv,1)+18);c.globalAlpha=1}
      if(sw>0){c.globalAlpha=sw;c.strokeStyle='#7ee8ff';c.lineWidth=2.5;const xa=tx(PB[a].t),xb=tx(PB[b].t),y=ty(half,1);c.beginPath();c.moveTo(xa,y);c.lineTo(xb,y);c.moveTo(xa,y-8);c.lineTo(xa,y+8);c.moveTo(xb,y-8);c.lineTo(xb,y+8);c.stroke();c.fillStyle='#7ee8ff';c.font='800 24px system-ui,sans-serif';c.textAlign='right';c.fillText('W',xa-8,y+8);c.globalAlpha=1}}
    c.font='600 16px system-ui,sans-serif';c.textAlign='left';c.fillStyle='#4dff7a';c.fillText('■ CD45 FITC (green PMT)',X,Y+H+40);c.fillStyle='#4ab0ff';c.fillText('■ forward scatter',X+250,Y+H+40);c.fillStyle='#8da2c4';c.textAlign='right';c.fillText('time →',X+W,Y+H+40);
    ptex.needsUpdate=true}
  // ---- labels shown per step ----
  const LBL=[
    {s:[0],at:.68,title:'Patient sample',r:7,p:()=>TB.clone().add(new V3(0,2.4,0)),text:'A tube of blood or marrow cells, already mixed with antibodies that carry fluorescent dyes.'},
    {s:[0,9],at:.17,title:'Flow cell',r:8,p:()=>new V3(0,2.4,0),text:'The cells stream through this glass channel in single file and cross the laser one by one.'},
    {s:[0,9],at:.2,title:'Laser',r:8,p:()=>new V3(-9.4,.8,0),text:'A 488 nm blue laser. Clinical instruments add red (633 nm) and violet (405 nm) lasers for more colours.'},
    {s:[0,9],at:.3,title:'Detectors',r:8,p:()=>new V3(XP+1.4,.8,Z2),text:'Photomultiplier tubes, one for side scatter and one for each colour.'},
    {s:[0,9],at:.32,title:'Screen: dot plots',r:9,p:()=>SCR.clone().add(new V3(0,2.35,0)),text:'Each dot is one cell. Clusters of dots are populations of similar cells.'},
    {s:[1],at:.1,title:'Sheath fluid',r:7,p:()=>new V3(1.7,6.5,.3),text:'Saline that flows faster than the sample and squeezes it into a thin core, without mixing (laminar flow).'},
    {s:[1],at:.03,title:'Sample needle',r:7,p:()=>new V3(.25,7.9,0),text:'Injects the stained cells into the centre of the sheath stream.'},
    {s:[1],at:.33,title:'Single file',r:5,p:()=>new V3(0,2.3,.2),text:'Hydrodynamic focusing: the core is about one cell wide, so each cell reaches the laser alone.'},
    {s:[2],at:.22,title:'Forward scatter: size',r:7,p:()=>new V3(8.4,1.3,0),text:'Light going straight on. Roughly proportional to cell size.'},
    {s:[2],at:.4,title:'Side scatter: granularity',r:7,p:()=>new V3(XP+1.2,.9,Z1),text:'Light bounced out sideways, collected at 90 degrees. Rises with granules and nuclear complexity.'},
    {s:[2],at:.03,title:'Laser meets cell',r:5,p:()=>new V3(0,0,.4),text:'The interrogation point. Light is scattered only while a cell is inside the beam.'},
    {s:[3],at:.24,title:'CD19',r:5,p:()=>hero.localToWorld(PT[0].d.clone().multiplyScalar(RH+.4)),text:'A B-cell protein. The green antibody (anti-CD19, labelled with FITC) sticks only to it.'},
    {s:[3],at:.26,title:'CD34',r:5,p:()=>hero.localToWorld(PT[7].d.clone().multiplyScalar(RH+.4)),text:'A stem cell and blast protein. The orange antibody (anti-CD34, labelled with PE) sticks only to it.'},
    {s:[3],at:.5,title:'Antibody + dye',r:5,p:()=>hero.localToWorld(PT[3].d.clone().multiplyScalar(RH+.95)),text:'Y-shaped antibody: the two arms grab one CD protein; the stem carries the fluorochrome.'},
    {s:[3,7],at:.86,title:'Dichroic mirrors',r:6,p:()=>new V3(0,.7,Z1),text:'Each mirror reflects one colour and lets the rest pass, so every colour reaches its own detector.'},
    {s:[3,7],at:.88,title:'Green detector (FITC)',r:6,p:()=>new V3(XP+1.4,.7,Z2),text:'Bandpass filter 530/30 nm, then a photomultiplier tube.'},
    {s:[3,7],at:.9,title:'Orange detector (PE)',r:6,p:()=>new V3(0,.7,Z3+.8),text:'Bandpass filter 585/42 nm, then a photomultiplier tube.'},
    {s:[7],at:.12,title:'Spill-over',r:5,p:()=>new V3(.2,.5,(Z2+Z3)/2),text:'Part of the green FITC light passes the orange filter. Compensation subtracts it.'},
    {s:[4],at:0,title:'Electronics',r:6,p:()=>EB.clone().add(new V3(0,1,0)),text:'Turn every pulse into numbers: height, area and width for each detector.'}];
  const labOn=L=>L.s.indexOf(stp)>=0&&(L.at===undefined||uNow>=(stp===7&&L.s.length>1?0:L.at));
  api.labels=LBL.map(L=>({title:L.title,r:L.r,kicker:'Start here',text:L.text,pos:()=>labOn(L)?L.p():null}));
  // pointer: a glowing ring that flies to whatever the voice is naming
  const ringTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.strokeStyle='#fff';x.lineWidth=7;x.shadowColor='#7ee8ff';x.shadowBlur=14;x.beginPath();x.arc(64,64,44,0,7);x.stroke();x.lineWidth=3;x.beginPath();x.arc(64,64,30,0,7);x.stroke();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
  const ptr=new T.Sprite(new T.SpriteMaterial({map:ringTex,color:0x9ff0ff,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,opacity:0}));ptr.renderOrder=10;scene.add(ptr);let ptrT=null;const ptrP=new V3();
  let uNow=0;
  // ---- camera: one or more views per step; fit = width and height that must stay on screen ----
  const VIEWS=[
    [{at:0,tx:new V3(1.4,3.4,1.2),fit:[27,22],th:.78,ph:1.2,orb:.05},{at:.68,tx:TB.clone().add(new V3(.6,.4,0)),fit:[6.5,6],th:.35,ph:1.3}],
    [{at:0,tx:new V3(0,6.2,0),fit:[11,9],th:.5,ph:1.02},{at:.32,tx:new V3(0,1.6,0),fit:[5,6.4],th:.6,ph:1.32},{at:.66,tx:new V3(0,.8,0),fit:[5.4,6],th:.2,ph:1.38}],
    [{at:0,tx:new V3(.5,.2,2.4),fit:[21,11],th:.62,ph:.9},{at:.22,tx:new V3(4.6,0,0),fit:[11,5],th:.3,ph:1.05},{at:.4,tx:new V3(1.8,0,3),fit:[8,5],th:1.15,ph:1},{at:.7,tx:SCR.clone(),fit:[9.4,5.2],th:-.38,ph:1.5}],
    [{at:0,tx:new V3(0,.15,0),fit:[1.4,1.4],th:.5,ph:1.32},{at:.06,tx:HC.clone(),fit:[7,7],th:.4,ph:1.3},{at:.55,tx:HC.clone(),fit:[7.4,7.4],th:1.05,ph:1.15},{at:.86,tx:new V3(1.2,0,6),fit:[10,7],th:.85,ph:.75}],
    [{at:0,tx:new V3(4,-1.2,7),fit:[14,10],th:.9,ph:1.05},{at:.12,tx:PP.clone(),fit:[6,3.3],th:.62,ph:1.5},{at:.56,tx:SCR.clone(),fit:[9.4,5.2],th:-.38,ph:1.5}],
    [{at:0,tx:SCR.clone(),fit:[9.4,5.2],th:-.38,ph:1.5}],
    [{at:0,tx:SCR.clone(),fit:[9.4,5.2],th:-.38,ph:1.5}],
    [{at:0,tx:new V3(.6,0,6.8),fit:[8.5,6],th:.95,ph:.8},{at:.3,tx:SCR.clone(),fit:[9.4,5.2],th:-.38,ph:1.5}],
    [{at:0,tx:SCR.clone(),fit:[9.4,5.2],th:-.38,ph:1.5}],
    [{at:0,tx:new V3(1.4,3.4,1.2),fit:[27,22],th:-.2,ph:1.15},{at:.1,tx:SCR.clone(),fit:[9.4,5.2],th:-.38,ph:1.5},{at:.92,tx:new V3(1.4,3.4,1.2),fit:[27,22],th:.5,ph:1.15,orb:.06}]];
  // on narrow screens (phones held upright) the camera moves across the monitor so its text stays readable
  const PAN={2:[[.7,-1.8,4.6],[.8,-1.8,4.6],[.86,2,4.6]],4:[[.56,-1.6,5.2],[.72,-1.6,5.2],[.84,1.6,5.2]],5:[[0,-1,5.6],[.72,-1,5.6],[.78,1.7,4.8],[.92,-1,5.6]],
    6:[[0,-2.5,3.9],[.3,-2.5,3.9],[.37,.1,3.9],[.51,.1,3.9],[.57,2.7,3.9],[.76,2.7,3.9],[.82,0,8.4]],7:[[.3,-1.9,4.5],[.44,-1.9,4.5],[.5,1.9,4.5]],
    8:[[0,-2.1,4.4],[.49,-2.1,4.4],[.56,1.9,4.4],[.71,1.9,4.4],[.75,-2.1,4.4],[.86,0,8.4]],9:[[.1,-2.6,4.8],[.3,-1,4.8],[.5,1,4.8],[.68,2.4,4.8],[.8,0,8.4]]};
  const RV=new V3(Math.cos(-.38),0,-Math.sin(-.38));let touched=false;
  const panAt=(k,u)=>{const P=PAN[k];if(!P||u<P[0][0])return null;let i=0;while(i<P.length-1&&u>=P[i+1][0])i++;const a=P[i],b=P[Math.min(i+1,P.length-1)];if(a===b)return[a[1],a[2]];const f=ease(c01((u-a[0])/Math.max(.001,b[0]-a[0])));return[lerp(a[1],b[1],f),lerp(a[2],b[2],f)]};
  const tanH=Math.tan(cam.fov*Math.PI/360);
  const rFor=v=>Math.max(v.fit[1]/(2*tanH),v.fit[0]/(2*tanH*Math.max(.3,cam.aspect)))*1.04;
  let vi=-1,tl=0,DUR=32,lastNow=null,F=0,drawT=0,orbSpin=0;
  const goView=(i,d)=>{const v=VIEWS[stp][i];vi=i;orbSpin=v.orb||0;touched=false;const pn=v.tx.equals(SCR)&&cam.aspect<1.25?panAt(stp,Math.max(v.at,tl/DUR)):null;
    const dist=api.orbit.st.tx.distanceTo(v.tx);api.orbit.flyTo(pn?{tx:SCR.clone().addScaledVector(RV,pn[0]),r:pn[1]/(2*tanH*cam.aspect)*1.06,th:v.th,ph:v.ph}:{tx:v.tx,r:rFor(v),th:v.th,ph:v.ph},d===undefined?(dist>8?2.4:1.8):d,d===0||dist<6?0:Math.min(9,dist*.32))};
  api.orbit.reset=()=>goView(Math.max(0,vi));
  const ctl={setStep(i){stp=clamp(i|0,0,9);tl=0;vi=-1;mode='normal';seed();PB.length=0},step:()=>stp,seek(u){tl=c01(u)*DUR}};
  api.S=ctl;let lastAspect=0;
  return{ctl,prep(){hero.visible=ring.visible=zl.visible=pan.visible=true;sweep.material.opacity=.01},focus:()=>api.orbit.st.r,fx:P=>{P.range=stp===3||stp===1?.9:stp===2?1.2:1.6;P.bloom=stp===3?.45:.34},tick(dt,now){
    const A=window.__fea;let u;
    if(A&&A.au&&A.key==='t'+stp&&A.au.duration>0&&!isNaN(A.au.duration)){u=c01(feSyncU(stp,A.lang,A.au.currentTime,A.au.duration));tl=u*DUR}else{tl+=dt;if(tl>DUR+8)tl=0;u=c01(tl/DUR)}
    let want=0;VIEWS[stp].forEach((v,i)=>{if(u>=v.at)want=i});if(want!==vi)goView(want,vi<0&&lastNow===null?0:undefined);
    if(Math.abs(cam.aspect-lastAspect)>.02){lastAspect=cam.aspect;if(vi>=0)goView(vi,.4)}
    if(orbSpin&&!api.orbit.busy)api.orbit.st.th+=dt*orbSpin;
    if(api.orbit.busy)touched=true;
    if(!touched&&vi>=0&&cam.aspect<1.25&&VIEWS[stp][vi].tx.equals(SCR)){const pn=panAt(stp,u);if(pn){const st=api.orbit.st,k=Math.min(1,dt*2.4);st.tx.lerp(tmp.copy(SCR).addScaledVector(RV,pn[0]),k);st.r=lerp(st.r,pn[1]/(2*tanH*cam.aspect)*1.06,k)}}
    // flow mode for the stream
    const nm=stp===1&&u>.68&&u<.97?'high':stp===2?'scatter':stp===3||stp===8?'blasts':'normal';if(nm!==mode){mode=nm;if(nm!=='scatter'&&nm!=='high')seed()}
    const hi=mode==='high';const rc=core.scale.x,rt=hi?.55:.2;const rcn=lerp(rc,rt,Math.min(1,dt*3));core.scale.set(rcn,1,rcn);
    const dn=lastNow===null?0:Math.max(0,Math.min(.2,now-lastNow));lastNow=now;const spd=stp===4?.055:stp===2?.09:hi?.26:.15;F+=dn*spd;
    let fsc=0,ssc=0,gr=0,or=0;for(const k in cI)cI[k].count=0;let ng=0,no=0;const cnt={lym:0,mono:0,neu:0,bla:0};
    for(let i=0;i<NSL;i++){const q=F+i/NSL,uu=frac(q),cyc=Math.floor(q),h=hash(i,cyc),k=typeFor(mode,h),dbl=hi&&hash(i+50,cyc)<.24;
      const y=8-uu*13.5,a=hash(i+9,cyc)*6.28,rr=hi?rcn*.75*hash(i+20,cyc):.03;
      for(let d=0;d<(dbl?2:1);d++){const kk=d?typeFor(mode,hash(i+70,cyc)):k,t=TY[kk],yy=y+d*(t.r+TY[k].r+.03),x=Math.cos(a+d*2)*rr,z=Math.sin(a+d*2)*rr,M=cI[kk],idx=cnt[kk]++;
        const vis=yy<4.9;dum.position.set(x,yy,z);dum.rotation.set(now*.6+i,now*.4,i);dum.scale.setScalar(vis?t.r*Math.min(1,(4.9-yy)*4+.3):0);dum.updateMatrix();M.setMatrixAt(idx,dum.matrix);
        const rot=dum.rotation.clone();
        for(let j=0;j<t.g;j++){if(vis){dum.position.copy(GD[j]).multiplyScalar(t.r*1.02).applyEuler(rot).add(tmp.set(x,yy,z));dum.scale.setScalar(1);dum.updateMatrix();gI.setMatrixAt(ng++,dum.matrix)}}
        for(let j=0;j<t.o;j++){if(vis){dum.position.copy(OD[j]).multiplyScalar(t.r*1.02).applyEuler(rot).add(tmp.set(x,yy,z));dum.scale.setScalar(1);dum.updateMatrix();oI.setMatrixAt(no++,dum.matrix)}}
        const g=Math.exp(-(yy/.24)*(yy/.24))*(hi?Math.exp(-rr*rr*2):1);fsc+=g*t.fsc*1.6;ssc+=g*t.ssc*1.5;gr+=g*t.cd45*t.g/5;or+=g*(t.o?1:0)}
      if(y<=0&&done[i]!==cyc){if(done[i]!==-1||uu<.7)addEv(k,dbl);done[i]=cyc}}
    for(const k in cI){cI[k].count=cnt[k];cI[k].instanceMatrix.needsUpdate=true}gI.count=ng;oI.count=no;gI.instanceMatrix.needsUpdate=true;oI.instanceMatrix.needsUpdate=true;
    SPp.forEach((s,i)=>{const v=frac(F*s.v*1.6+s.ph),y=7-v*12.4,k=y>4?1+(y-4)/3*1.15:1;dum.position.set(Math.cos(s.a)*s.r*k,y,Math.sin(s.a)*s.r*k);dum.rotation.set(0,0,0);dum.scale.setScalar(1);dum.updateMatrix();spI.setMatrixAt(i,dum.matrix)});spI.instanceMatrix.needsUpdate=true;
    FLW.forEach(f=>{for(let i=0;i<f.n;i++){f.c.getPointAt(frac(i/f.n+F*2.2+f.o),tmp);dum.position.copy(tmp);dum.scale.setScalar(1);dum.updateMatrix();f.m.setMatrixAt(i,dum.matrix)}f.m.instanceMatrix.needsUpdate=true});
    TCp.forEach((p,i)=>{dum.position.set(TB.x+Math.cos(p.a+now*p.s*.3)*p.r,TB.y-.5+p.y+Math.sin(now*p.s+p.p)*.08,TB.z+Math.sin(p.a+now*p.s*.3)*p.r);dum.scale.setScalar(1);dum.updateMatrix();tubeCells.setMatrixAt(i,dum.matrix)});tubeCells.instanceMatrix.needsUpdate=true;
    fsc=Math.min(1,fsc);ssc=Math.min(1,ssc);gr=Math.min(1,gr);or=Math.min(1,or);const any=Math.max(ssc,gr,or);
    const emph2=stp===2;beam2.material.opacity=.5-.3*Math.min(1,fsc+ssc);fscC.material.opacity=.05+(emph2?.75:.5)*fsc;fscF.material.emissiveIntensity=.2+2.2*fsc;
    sideC.material.opacity=.04+.4*any;bA.material.opacity=.05+.5*any;bS.material.opacity=.015+(emph2?1:.75)*ssc;bB.material.opacity=.015+.55*Math.max(gr,or);bG.material.opacity=.015+.75*gr;bC.material.opacity=.012+.8*or;
    PMT[0].face.material.emissiveIntensity=.15+2.5*ssc;PMT[1].face.material.emissiveIntensity=.15+2.5*gr;PMT[2].face.material.emissiveIntensity=.15+2.5*or;
    leak.material.opacity=stp===7&&u>.08&&u<.72?.25+.5*gr+.15*Math.sin(now*6):0;
    beamG.material.opacity=.1+.25*any;pBlue.position.set(0,0,.3);pBlue.intensity=6*any;ebLed.material.color.setHex(gr>.2?0x7dffa0:0x2a6a40);
    PB.push({t:pT+=dn,g:gr,f:fsc});while(PB.length&&pT-PB[0].t>4.6)PB.shift();
    flA.scale.setScalar(1.3+.5*Math.sin(now*7)*.2+any*.8);flI.scale.setScalar(.4+any*2.2);flI.material.opacity=.25+.75*any;
    for(let i=SG.length-1;i>=0;i--){SG[i].t+=dn/.75;if(SG[i].t>=1)SG.splice(i,1)}sgI.count=SG.length;SG.forEach((g,i)=>{scCab.getPointAt(g.t,tmp);dum.position.copy(tmp);dum.scale.setScalar(1-.4*g.t);dum.updateMatrix();sgI.setMatrixAt(i,dum.matrix)});sgI.instanceMatrix.needsUpdate=true;
    // pointer follows the item the voice has just named
    uNow=u;{let tg=null,best=-1;LBL.forEach(L=>{if(L.at!==undefined&&L.s.indexOf(stp)>=0&&u>=L.at&&u-L.at<.1&&L.at>best){best=L.at;tg=L}});
      if(tg!==ptrT){ptrT=tg;if(tg&&ptr.material.opacity<.05)ptrP.copy(tg.p())}const want=tg?1:0;ptr.material.opacity=lerp(ptr.material.opacity,want*.9,Math.min(1,dt*5));
      if(tg){ptrP.lerp(tg.p(),Math.min(1,dt*4));ptr.position.copy(ptrP);const dd=cam.position.distanceTo(ptrP);ptr.scale.setScalar(dd*.085*(1+.12*Math.sin(now*6)))}ptr.visible=ptr.material.opacity>.02}
    // magnified cell (step 3)
    const hv=stp===3&&u>=.05?1:0,hs=lerp(hero.scale.x,hv?1:.001,Math.min(1,dt*4));hero.scale.setScalar(hs);hero.visible=hs>.02;ring.visible=zl.visible=hero.visible;ring.scale.setScalar(hs);
    if(hero.visible){hero.rotation.y+=dt*.12;ring.lookAt(cam.position);
      const zp=[new V3(0,0,0)];for(let k=0;k<4;k++){const an=k/4*6.283+.6;zp.push(tmp2.set(Math.cos(an),Math.sin(an),0).applyQuaternion(ring.quaternion).multiplyScalar(RH*1.75*hs).add(HC).clone())}
      const lp=[];for(let k=1;k<=4;k++)lp.push(zp[0],zp[k]);zl.geometry.setFromPoints(lp);zl.computeLineDistances();
      const sw=c01((u-.58)/.13),swy=HC.y+RH*1.3-sw*RH*2.6,son=sw>0&&sw<1;sweep.position.y=sweepG.position.y=swy;sweep.material.opacity=son?.9:0;sweepG.material.opacity=son?.16:0;
      const gp=gloG.attributes.position,gc=gloG.attributes.color;
      AB.forEach((a,i)=>{const f=ease(c01((u-a.t0)/.12));const home=tmp.copy(a.d).multiplyScalar(RH+.42);
        abQ.setFromUnitVectors(UP,a.d);abQ.multiply(new T.Quaternion().setFromAxisAngle(UP,a.ph*6));
        // antibody: arms point at the protein, stem points away; flies in from far
        const pos=tmp2.copy(a.from).lerp(home,f);if(f<1){abQ2.setFromEuler(new T.Euler(a.spin.x*now*2,a.spin.y*now*2,a.spin.z*now*2));abQ.slerp(abQ2,1-f)}
        const vis=u>a.t0-.06;dum.position.copy(pos);dum.quaternion.copy(abQ);dum.scale.setScalar(vis?1:0);dum.updateMatrix();abI.setMatrixAt(i,dum.matrix);
        const bead=new V3(0,.56,0).applyQuaternion(abQ).add(pos);dum.position.copy(bead);dum.scale.setScalar(vis?1:0);dum.updateMatrix();fluI.setMatrixAt(i,dum.matrix);
        // excitation: glows when the sweeping beam passes, then keeps glowing while lit
        const wb=hero.localToWorld(tmp.copy(bead));const ex=son?Math.exp(-Math.pow((wb.y-swy)/.35,2)):0;const lit=f>=1?Math.max(ex*1.5,u>.7?c01((u-.7)/.04)*(.6+.4*Math.sin(now*3+i)):0):0;
        gp.setXYZ(i,bead.x,bead.y,bead.z);const fc=FCOL[a.k];gc.setXYZ(i,fc.r*lit,fc.g*lit,fc.b*lit);fluI.setColorAt(i,col.copy(fc).multiplyScalar(.22+.9*Math.min(1,lit)))});
      abI.instanceMatrix.needsUpdate=true;fluI.instanceMatrix.needsUpdate=true;if(fluI.instanceColor)fluI.instanceColor.needsUpdate=true;gp.needsUpdate=true;gc.needsUpdate=true;
      const pu=.6+.4*Math.sin(now*4);knI.material.emissive.setRGB(.6*pu*(u<.33?1:.3),.6*pu*(u<.33?1:.3),.6*pu*(u<.33?1:.3))}
    else{sweep.material.opacity=sweepG.material.opacity=0}
    // panels
    pan.visible=stp===4;drawT+=dt;
    if(drawT>(api.low?.09:.05)){for(const e of EV)e.age+=drawT;drawT=0;const onS=(o,v)=>{tmp.copy(v).project(cam);return tmp.z<1&&Math.abs(tmp.x)<1.5&&Math.abs(tmp.y)<1.5};if(onS(scr,SCR))draw(u);if(pan.visible&&onS(pan,PP))drawPulse(stp===4?u:1)}
    if(lastNow!==null&&dust){const p=duG.attributes.position;for(let i=0;i<NDu;i++){let y=p.getY(i)+dt*.12;if(y>15)y=-5;p.setY(i,y)}p.needsUpdate=true}}}}

const SCENES={
  festart:{aria:'3D guided tour of a flow cytometer for beginners: sample, fluidics, laser, scatter, fluorescence, pulses, dot plots, gating and compensation',build:buildFeStart,labels:true,flowedu:true,precompile:true,cam:{target:new V3(1.2,3.2,1.5),r:30,th:.78,ph:1.16,phMin:.1,phMax:1.75,rMin:2.5,rMax:60}},
  thal:{aria:'3D model of thalassaemia: globin chain imbalance, precipitation of excess chains, ineffective erythropoiesis in the marrow and red cell clearance in the spleen and liver',build:buildThal,labels:true,cam:{target:new V3(0,1.6,0),r:17.5,th:.12,ph:1.36,phMin:.2,phMax:1.9,rMin:3,rMax:40}},
  cml:{aria:'3D model of chronic myeloid leukaemia: the Philadelphia chromosome, the BCR-ABL1 fusion kinase, its signalling and tyrosine kinase inhibitor action',build:buildCml,labels:true,cam:{target:new V3(0,.9,0),r:12.5,th:.05,ph:1.4,phMin:.1,phMax:2.2,rMin:3,rMax:50}},
  ttp:{aria:'3D model of thrombotic thrombocytopenic purpura: ADAMTS13 deficiency, ultra-large VWF, platelet-rich microthrombi and schistocytes',build:buildTTP,labels:true,cam:{target:new V3(9.5,-1,0),r:10,th:.35,ph:1.25,phMin:.2,phMax:1.9,rMin:2.5,rMax:40}},
  sickle:{aria:'3D model of sickle cell anaemia: HbS polymerisation, red cell sickling and blockage of a small vessel',build:buildSickle,labels:true,cam:{target:new V3(0,0,0),r:6.5,th:.35,ph:1.1,phMin:.2,phMax:1.9,rMin:2.5,rMax:34}},
  haemo:{aria:'3D model of haematopoiesis: a stem cell in the bone marrow niche giving rise to red cells, platelets, white cells and lymphocytes',build:buildHaemo,labels:true,cam:{target:new V3(0,5,0),r:20,th:.12,ph:1.42,phMin:.3,phMax:1.8,rMin:4,rMax:44}},
  flowcyt:{aria:'3D model of a flow cytometer',build:buildFlow,labels:true,cam:{target:new V3(1.5,1.2,2.5),r:23,th:.7,ph:1.12,phMin:.1,phMax:1.6,rMin:3,rMax:45}},
  spleen:{aria:'3D model of red cell filtration in the red pulp of the spleen',build:buildSpleen,labels:true,cam:{target:new V3(-2,1.2,0),r:24,th:.35,ph:1.1,phMin:.15,phMax:1.6,rMin:3,rMax:40}},
  endo:{aria:'3D model of the roles of endothelium in haemostasis',build:a=>buildEndo(a,'full'),labels:true,cam:{target:new V3(0,.8,-.5),r:21,th:.3,ph:1.12,phMin:.15,phMax:1.5,rMin:3,rMax:34}},
  endoac:{aria:'3D model of the natural anticoagulants on endothelium',build:a=>buildEndo(a,'ac'),labels:true,cam:{target:new V3(-7.8,.9,-2.2),r:8.5,th:.3,ph:1.2,phMin:.15,phMax:1.5,rMin:2.5,rMax:30}},
  endovwf:{aria:'3D model of von Willebrand factor release and ADAMTS13',build:a=>buildEndo(a,'vwf'),labels:true,cam:{target:new V3(-4,.2,-1.6),r:8.5,th:.3,ph:1.0,phMin:.15,phMax:1.5,rMin:2.5,rMax:30}},
  pnh:{aria:'3D model of complement attack in PNH',build:buildPnh,labels:true,cam:{target:new V3(0,.6,0),r:12,th:.4,ph:1.05,phMin:.1,phMax:1.45,rMin:2.5,rMax:26}},
  fib:{aria:'3D model of fibrinolysis',build:buildFib,labels:true,cam:{target:new V3(0,0,0),r:14,th:.5,ph:1.2,phMin:.15,phMax:1.6,rMin:3,rMax:28}},
  iron:{aria:'3D model of iron absorption and hepcidin',build:buildIron,labels:true,cam:{target:new V3(0,-.8,0),r:15,th:.45,ph:1.35,phMin:.1,phMax:2.6,rMin:3,rMax:28}},
  coag:{aria:'3D model of the cell-based model of coagulation',build:buildCoag,labels:true,cam:{target:new V3(0,1.4,0),r:19,th:0,ph:1.18,phMin:.2,phMax:1.5,rMin:4,rMax:28}},
  hb:{aria:'3D model of the haemoglobin molecule',build:buildHb,labels:true,cam:{target:new V3(0,0,0),r:9,th:.4,ph:1.2,phMin:.1,phMax:3,rMin:3.5,rMax:24}},
  membrane:{aria:'3D model of the red cell membrane skeleton',build:buildMembrane,labels:true,cam:{target:new V3(0,-.2,0),r:10.5,th:.45,ph:1.95,phMin:.2,phMax:2.95,rMin:3,rMax:20}},
  platelet:{aria:'3D model of platelet adhesion, activation and aggregation',build:buildPlatelet,labels:true,cam:{target:new V3(0,1,0),r:8.2,th:.55,ph:1.2,phMin:.2,phMax:1.25,rMin:3,rMax:16}},
  rbc:{aria:'3D model of red cell shapes',build:buildRBC,labels:false,cam:{target:new V3(0,0,0),r:13.5,th:.55,ph:1.08,phMin:.02,phMax:Math.PI-.02,rMin:6,rMax:28,auto:true}}};
window.Lab3D={mount};
})();
