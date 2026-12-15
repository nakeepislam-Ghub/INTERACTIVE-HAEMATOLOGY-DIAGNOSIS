/* Egypt Flow animated cover: opening splash of the FlowEdu simulator. Offline (system fonts only). */
(function(){
var CSS=`.fsp{position:fixed;left:0;right:0;bottom:0;top:var(--hdr,3.4rem);z-index:2000;background:#06141f;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;color:#f4fbff;--cyan:#6fe7e0;--amber:#ffbf3f;--coral:#ff6b6b;--grey:#9aa7ad;font-family:"Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif}
.fsp .fs-stage{position:relative;width:100%;max-width:min(1280px,calc((100vh - var(--hdr,3.4rem) - 90px)*16/9));aspect-ratio:16/9;container-type:inline-size;border-radius:14px;overflow:hidden;background:radial-gradient(120% 130% at 18% 45%,#0d3140 0%,#06141f 72%)}
.fsp canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.fsp .fs-copy{position:absolute;left:5.2%;top:50%;transform:translateY(-52%);width:44%}
.fsp h1{margin:0;font-size:7.6cqw;line-height:1;font-weight:700;letter-spacing:-.02em;color:#f4fbff;font-family:inherit}
.fsp .fs-ar{margin:2cqw 0 0;font-family:"Segoe UI","Noto Naskh Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif;font-size:3.3cqw;line-height:1.35;font-weight:600;color:var(--cyan);direction:rtl;text-align:left}
.fsp .fs-en{text-decoration:none;border:0;margin:2cqw 0 0;font-size:1.9cqw;font-weight:300;letter-spacing:.07em;opacity:.8}
.fsp .fs-bar{display:flex;gap:10px}
.fsp button{font:inherit;font-size:15px;min-height:40px;color:#f4fbff;background:rgba(255,255,255,.08) none;box-shadow:none;border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:.5em 1.2em;cursor:pointer}
.fsp button:hover{background:rgba(255,255,255,.18) none}
.fsp button:focus-visible{outline:2px solid var(--cyan);outline-offset:3px}
.fsp .fs-prog{position:absolute;left:0;bottom:0;z-index:2;height:3px;background:var(--cyan);width:0}
.fsp.out{opacity:0;transition:opacity .35s}
@media (max-width:600px){.fsp .fs-copy{left:4%;width:46%}}`;
function mount(onDone,ms){
 ms=ms||6000;
 var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 var root=document.createElement('div');root.className='fsp';root.setAttribute('role','dialog');root.setAttribute('aria-label','Egypt Flow');
 root.innerHTML='<div class="fs-stage"><canvas aria-hidden="true"></canvas><div class="fs-copy"><h1>Egypt Flow</h1><p class="fs-ar" lang="ar" dir="rtl">محاكي الفلو سيتومتري التعليمي</p><p class="fs-en">Educational Simulator</p></div><div class="fs-prog"></div></div><div class="fs-bar"><button type="button" class="fs-sk">Skip ›</button><button type="button" class="fs-pp" aria-pressed="false">Pause</button></div>';
 document.body.appendChild(root);
 var stage=root.querySelector('.fs-stage'),cv=root.querySelector('canvas'),ctx=cv.getContext('2d'),pp=root.querySelector('.fs-pp'),sk=root.querySelector('.fs-sk'),prog=root.querySelector('.fs-prog');
 var W=1600,H=900,CX=950,NECK=450,ROT=-0.35,V0=120,FONT='"Segoe UI",system-ui,Arial,sans-serif';
 var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 var T=[{w:.45,col:'#6fe7e0',r:6.5,x:1270,y:560,rx:36,ry:32,name:'Lymphocytes',lx:1318,ly:588},{w:.15,col:'#ffbf3f',r:9,x:1365,y:465,rx:40,ry:36,name:'Monocytes',lx:1412,ly:490},{w:.30,col:'#ff6b6b',r:8,x:1435,y:365,rx:50,ry:42,name:'Granulocytes',lx:1452,ly:432},{w:.10,col:'#9aa7ad',r:3.5,x:1185,y:650,rx:26,ry:22,name:'Debris',lx:1218,ly:664}];
 var rnd=Math.random;
 function randn(){var u=0;while(!u)u=rnd();var v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
 function hw(y){return 20+36*Math.pow(Math.abs(y-NECK)/NECK,1.6)}
 function pick(){var r=rnd(),a=0;for(var i=0;i<T.length;i++){a+=T[i].w;if(r<=a)return T[i]}return T[0]}
 var cells=[],dots=[],flashes=[],acc=0,pulse=0,scale=1,dpr=1;
 function fit(){dpr=Math.min(window.devicePixelRatio||1,2);var r=stage.getBoundingClientRect();cv.width=Math.max(2,Math.round(r.width*dpr));cv.height=Math.max(2,Math.round(r.height*dpr));scale=cv.width/W}
 function newDot(t){var ex=randn()*t.rx*.4,ey=randn()*t.ry*.4,q=Math.pow(ex/t.rx,2)+Math.pow(ey/t.ry,2);if(q>.8){var s=Math.sqrt(.8/q);ex*=s;ey*=s}var c=Math.cos(ROT),s2=Math.sin(ROT);return{x:t.x+ex*c-ey*s2,y:t.y+ex*s2+ey*c,col:t.col,t:0}}
 function step(dt){acc+=dt*9;while(acc>=1){acc--;cells.push({t:pick(),y:-15,u:(rnd()*2-1)*.55,sp:.9+rnd()*.2})}
  cells.forEach(function(c){var p=c.y;c.y+=V0*(56/hw(c.y))*c.sp*dt;if(p<NECK&&c.y>=NECK){flashes.push({t:0,col:c.t.col});dots.push(newDot(c.t));if(dots.length>900)dots.shift();pulse=1}});
  cells=cells.filter(function(c){return c.y<H+20});flashes.forEach(function(f){f.t+=dt});flashes=flashes.filter(function(f){return f.t<.45});dots.forEach(function(d){d.t+=dt});pulse=Math.max(0,pulse-dt*3)}
 function chan(){ctx.beginPath();ctx.moveTo(CX-hw(0),0);var y;for(y=0;y<=H;y+=10)ctx.lineTo(CX-hw(y),y);for(y=H;y>=0;y-=10)ctx.lineTo(CX+hw(y),y);ctx.closePath()}
 function draw(now){ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,W,H);var x,y;
  ctx.lineWidth=1;ctx.strokeStyle='rgba(160,220,235,.07)';
  for(x=1140;x<=1540;x+=80){ctx.beginPath();ctx.moveTo(x,290);ctx.lineTo(x,700);ctx.stroke()}
  for(y=300;y<=700;y+=80){ctx.beginPath();ctx.moveTo(1140,y);ctx.lineTo(1540,y);ctx.stroke()}
  ctx.strokeStyle='rgba(200,235,245,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(1140,290);ctx.lineTo(1140,700);ctx.lineTo(1540,700);ctx.stroke();
  ctx.fillStyle='rgba(215,240,248,.75)';ctx.font='500 20px '+FONT;ctx.textAlign='center';ctx.fillText('FSC-A',1340,742);
  ctx.save();ctx.translate(1100,495);ctx.rotate(-Math.PI/2);ctx.fillText('SSC-A',0,0);ctx.restore();
  T.forEach(function(t){ctx.save();ctx.shadowColor=t.col;ctx.shadowBlur=14*scale;ctx.strokeStyle=t.col;ctx.globalAlpha=.75;ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(t.x,t.y,t.rx*1.22,t.ry*1.22,ROT,0,Math.PI*2);ctx.stroke();ctx.restore();
   ctx.fillStyle=t.col;ctx.globalAlpha=.95;ctx.font='500 20px '+FONT;ctx.textAlign='left';ctx.fillText(t.name,t.lx,t.ly);ctx.globalAlpha=1});
  ctx.save();ctx.globalCompositeOperation='lighter';dots.forEach(function(d){var p=Math.min(1,d.t/.25);ctx.globalAlpha=.5+.4*p;ctx.fillStyle=d.col;ctx.beginPath();ctx.arc(d.x,d.y,2.5*(.4+.6*p)+(1-p)*3.5,0,Math.PI*2);ctx.fill()});ctx.restore();ctx.globalAlpha=1;
  ctx.strokeStyle='rgba(190,235,255,'+(.16+.5*pulse)+')';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(CX+16,NECK);ctx.bezierCurveTo(1020,NECK,1040,380,1108,360);ctx.stroke();
  ctx.beginPath();ctx.moveTo(CX+16,NECK);ctx.bezierCurveTo(1020,NECK,1040,520,1108,545);ctx.stroke();
  chan();var gg=ctx.createLinearGradient(CX-56,0,CX+56,0);gg.addColorStop(0,'rgba(180,230,255,.14)');gg.addColorStop(.5,'rgba(180,230,255,.04)');gg.addColorStop(1,'rgba(180,230,255,.14)');ctx.fillStyle=gg;ctx.fill();ctx.strokeStyle='rgba(190,235,255,.42)';ctx.lineWidth=2.5;ctx.stroke();
  cells.forEach(function(c){var cx=CX+c.u*hw(c.y),r=c.t.r;ctx.fillStyle=c.t.col;ctx.globalAlpha=.88;ctx.beginPath();ctx.arc(cx,c.y,r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.55;ctx.strokeStyle='#fff';ctx.lineWidth=1.2;ctx.stroke();ctx.globalAlpha=.7;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx-r*.3,c.y-r*.3,r*.22,0,Math.PI*2);ctx.fill()});
  ctx.globalAlpha=1;ctx.save();ctx.globalCompositeOperation='lighter';var fl=.88+.12*Math.sin(now*.02);
  var lg=ctx.createLinearGradient(780,0,CX,0);lg.addColorStop(0,'rgba(143,140,255,0)');lg.addColorStop(.5,'rgba(170,165,255,'+.7*fl+')');lg.addColorStop(1,'rgba(240,240,255,'+fl+')');
  ctx.strokeStyle=lg;ctx.lineWidth=3;ctx.shadowColor='#8f8cff';ctx.shadowBlur=22*scale;ctx.beginPath();ctx.moveTo(780,NECK);ctx.lineTo(CX,NECK);ctx.stroke();ctx.shadowBlur=0;
  var rg=ctx.createRadialGradient(CX,NECK,0,CX,NECK,46);rg.addColorStop(0,'rgba(255,255,255,'+.9*fl+')');rg.addColorStop(.35,'rgba(160,155,255,.35)');rg.addColorStop(1,'rgba(160,155,255,0)');ctx.fillStyle=rg;ctx.beginPath();ctx.arc(CX,NECK,46,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(220,220,255,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(CX-72,NECK);ctx.lineTo(CX+72,NECK);ctx.stroke();
  flashes.forEach(function(f){var k=f.t/.45,r=22+50*k,fg=ctx.createRadialGradient(CX,NECK,0,CX,NECK,r);fg.addColorStop(0,f.col);fg.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha=(1-k)*.75;ctx.fillStyle=fg;ctx.beginPath();ctx.arc(CX,NECK,r,0,Math.PI*2);ctx.fill()});
  ctx.restore();ctx.globalAlpha=1}
 var running=!reduce,last=0,raf=0,left=ms,closed=false,onResize=function(){fit();if(!running)draw(0)};
 function frame(t){if(!running||closed)return;var dt=Math.min(.05,(t-last)/1000||0);last=t;step(dt);draw(t);left-=dt*1000;prog.style.width=(100*(1-left/ms))+'%';if(left<=0){close();return}raf=requestAnimationFrame(frame)}
 function close(){if(closed)return;closed=true;cancelAnimationFrame(raf);window.removeEventListener('resize',onResize);document.removeEventListener('keydown',onKey);root.classList.add('out');setTimeout(function(){root.remove();st.remove();onDone&&onDone()},reduce?0:350)}
 function onKey(e){if(e.key==='Escape')close()}
 sk.onclick=close;document.addEventListener('keydown',onKey);window.addEventListener('resize',onResize);
 pp.onclick=function(){running=!running;pp.textContent=running?'Pause':'Play';pp.setAttribute('aria-pressed',String(!running));if(running){last=performance.now();raf=requestAnimationFrame(frame)}};
 fit();for(var i=0;i<900;i++)step(1/30);draw(0);
 if(reduce){pp.hidden=true;setTimeout(close,Math.min(ms,3500))}else{last=performance.now();raf=requestAnimationFrame(frame)}
 sk.focus({preventScroll:true});
}
window.FlowSplash={show:mount};
})();
