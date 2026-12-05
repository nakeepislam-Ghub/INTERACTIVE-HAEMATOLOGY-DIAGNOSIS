/* Documentary player: narrated episodes built from the app's own 3D scenes and diagrams. Works offline. */
(function(){
const EPS=[{"id":"ep1","title":"The journey of a blood cell","sub":"From marrow to blood","shots":[{"v":"vid","src":"media/doc/ep1-veo1.mp4","h":"Episode 1","t":"Every second, your bone marrow releases about two million new red cells. Each one began as a single, quiet stem cell, hidden deep inside the bone. In the next few minutes, we will follow that cell on its journey, from the marrow to the bloodstream.","at":0},{"v":"vid","h":"The niche","t":"Our story begins in the niche, a small protected space in the marrow. The stem cell sits close to bone-forming cells and to the wall of a sinusoid. Its neighbours hold it in place with chemical signals such as CXCL12, and they feed it stem cell factor. Here the stem cell rests, and divides only now and then. This calm protects it for a whole lifetime.","src":"media/doc/ep1-veo1.mp4","at":18.32},{"v":"vid","h":"A choice is made","t":"When the body needs more cells, the stem cell divides. One daughter stays behind, so the supply of stem cells never runs out. The other daughter moves on as a progenitor, and with each division its options narrow. It becomes either a common myeloid progenitor, or a common lymphoid progenitor. The fork in the road has been taken.","src":"media/doc/ep1-veo1.mp4","at":43.88},{"v":"vid","h":"Red cells and platelets","t":"On the myeloid side, one path leads to red cells. A hormone from the kidney, erythropoietin, tells the erythroblast to keep dividing and to fill itself with haemoglobin. As it matures, the cell becomes smaller, and then it pushes out its nucleus altogether. What remains is a reticulocyte, almost ready to carry oxygen. Nearby, thrombopoietin from the liver builds the megakaryocyte, a giant cell that will break into thousands of platelets.","src":"media/doc/ep1-veo1.mp4","at":68.46},{"v":"img","src":"img/megakaryopoiesis.svg","fit":"contain","h":"Platelets in close-up","t":"Here is that process in more detail. The megakaryocyte copies its DNA again and again without dividing, so it grows larger and larger. Then it pushes long arms into the sinusoid, and the blood flow cuts them into platelets."},{"v":"3d","st":3,"h":"The defenders","t":"A second myeloid path produces the defenders. Granulocyte colony stimulating factor drives the neutrophils, which carry a nucleus with several lobes. Monocytes follow a separate signal, and have a nucleus shaped like a kidney. Smaller numbers of eosinophils and basophils complete the family."},{"v":"3d","st":4,"h":"The lymphoid family","t":"On the other side of the fork, the lymphoid progenitor depends on interleukin seven. Its B cell children grow up here in the marrow. The young T cells leave early and finish their training in the thymus. Natural killer cells complete this family."},{"v":"3d","st":5,"h":"Into the blood","t":"Finally, the mature cells squeeze through the thin wall of the sinusoid and enter the circulation. Red cells, white cells and platelets now begin their working lives. If this system fails at any step, the result is disease: an empty marrow in aplastic anaemia, or a single abnormal clone that takes over, as in leukaemia."},{"v":"end","src":"img/3d-haemo.jpg","h":"Remember","pts":["The stem cell lives in a protected niche and divides rarely.","It chooses a myeloid or a lymphoid path.","Erythropoietin builds red cells; thrombopoietin builds platelets.","A block or a rogue clone at any step causes disease."],"t":"So remember: a protected stem cell, a fork into two families, growth factors that steer each branch, and disease when any step goes wrong. You can explore the full three D model yourself in the Foundations chapter on haematopoiesis."}]}];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sents=t=>t.match(/[^.!?]+[.!?]+(\s|$)/g).map(s=>s.trim());
function mount(view,epId,load3d){
  const ep=EPS.find(e=>e.id===epId)||EPS[0],N=ep.shots.length;
  const box=document.createElement('div');box.className='dc';
  box.innerHTML='<div class="dc-stage"><div class="dc-img"></div><div class="dc-3d" hidden></div><video class="dc-vid" muted playsinline preload="auto" hidden></video><div class="dc-end" hidden></div>'+
    '<div class="dc-h" aria-hidden="true"></div><div class="dc-cc" aria-live="polite"></div>'+
    '<button class="dc-big" type="button" aria-label="Play episode"><span>▶</span><b>Play episode</b><small>'+esc(ep.title)+' · about 3 minutes</small></button></div>'+
    '<div class="dc-bar"><button data-a="play" type="button" aria-label="Play">▶</button><button data-a="prev" type="button" aria-label="Previous scene">⏮</button><button data-a="next" type="button" aria-label="Next scene">⏭</button>'+
    '<div class="dc-seg" role="group" aria-label="Scenes">'+ep.shots.map((s,i)=>'<button type="button" data-i="'+i+'" title="'+esc((i+1)+'. '+s.h)+'"><i></i></button>').join('')+'</div>'+
    '<span class="dc-t">1/'+N+'</span><button data-a="cc" type="button" aria-pressed="true" title="Captions">CC</button><button data-a="fs" type="button" aria-label="Full screen">⤢</button></div>'+
    '<ol class="dc-list">'+ep.shots.map((s,i)=>'<li><button type="button" data-i="'+i+'"><b>'+(i+1)+'</b> '+esc(s.h)+'</button></li>').join('')+'</ol>';
  view.appendChild(box);
  const q=s=>box.querySelector(s),stage=q('.dc-stage'),img=q('.dc-img'),d3=q('.dc-3d'),end=q('.dc-end'),vid=q('.dc-vid'),hd=q('.dc-h'),cc=q('.dc-cc'),big=q('.dc-big'),playB=q('[data-a="play"]'),tl=q('.dc-t');
  const segs=[...box.querySelectorAll('.dc-seg button')],items=[...box.querySelectorAll('.dc-list button')];
  const au=new Audio();au.preload='auto';
  let cur=-1,playing=false,l3=null,l3p=null,nx=0,ccOn=true,sv=null,parts=[];
  const narr=on=>{const n=window.__narr;if(!n)return;if(on){if(sv===null){sv=n.on;n.on=false;n.stop()}}else if(sv!==null){n.on=sv;sv=null}};
  function want3d(){if(!l3p)l3p=load3d().then(()=>{if(playing)narr(true);l3=window.Lab3D.mount(d3,'haemo');return l3}).catch(()=>null);return l3p}
  function stageTo(i){if(!l3)return;const b=l3.ctrl.querySelector('[data-k="stage"] button[data-i="'+i+'"]');if(b)b.click()}
  function show(i){const s=ep.shots[i];
    hd.innerHTML='<span>'+(i+1)+' / '+N+'</span>'+esc(s.h);hd.hidden=s.v==='end'||s.fit==='contain';hd.classList.remove('in');void hd.offsetWidth;hd.classList.add('in');
    end.hidden=s.v!=='end';vid.hidden=s.v!=='vid';if(s.v==='vid'){if(!vid.src.endsWith(s.src))vid.src=s.src;try{vid.currentTime=s.at}catch(_){}if(playing)vid.play().catch(()=>{})}else vid.pause();box.classList.toggle('s-end',s.v==='end');d3.hidden=s.v!=='3d';img.hidden=s.v==='3d'||s.v==='vid';
    if(s.v!=='3d'&&s.v!=='vid'){img.innerHTML='<img src="'+esc(s.src)+'" alt="" class="'+(s.fit==='contain'?'fit':'kb')+'">'}
    if(s.v==='end')end.innerHTML='<h3>'+esc(s.h)+'</h3><ul>'+s.pts.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul><a href="#ch44/model3d-haemo">Explore the 3D model yourself →</a>';
    if(s.v==='3d'){want3d().then(a=>{if(!a||d3.querySelector('.l3-err')){d3.hidden=true;img.hidden=false;img.innerHTML='<img src="img/3d-haemo.jpg" alt="" class="kb">';return}if(cur===i)stageTo(s.st)})}
    segs.forEach((b,j)=>{b.classList.toggle('done',j<i);b.classList.toggle('on',j===i)});items.forEach((b,j)=>b.setAttribute('aria-current',j===i));tl.textContent=(i+1)+'/'+N;
    const ss=sents(s.t),L=ss.reduce((a,x)=>a+x.length,0);let acc=0;parts=ss.map(x=>{const p={t:x,a:acc/L};acc+=x.length;return p});cc.textContent=ccOn?parts[0].t:'';
  }
  function go(i,auto){if(i<0||i>=N)return;clearTimeout(nx);cur=i;show(i);au.src='media/doc/'+ep.id+'-'+i+'.mp3';au.currentTime=0;if(playing||auto)setPlay(true)}
  function setPlay(on){playing=on;playB.textContent=on?'❚❚':'▶';playB.setAttribute('aria-label',on?'Pause':'Play');big.hidden=true;box.classList.toggle('playing',on);
    if(on){narr(true);if(cur<0){go(0,true);return}if(ep.shots[cur].v==='vid')vid.play().catch(()=>{});au.play().catch(()=>{playing=false;playB.textContent='▶';big.hidden=false})}else{au.pause();vid.pause();clearTimeout(nx)}}
  au.ontimeupdate=()=>{if(!au.duration||!parts.length)return;const f=au.currentTime/Math.max(.1,au.duration-.6);let k=0;parts.forEach((p,j)=>{if(f>=p.a)k=j});const t=ccOn?parts[k].t:'';if(cc.textContent!==t)cc.textContent=t;
    const seg=segs[cur]&&segs[cur].querySelector('i');if(seg)seg.style.width=Math.min(100,au.currentTime/au.duration*100)+'%'};
  au.onended=()=>{if(cur<N-1)nx=setTimeout(()=>go(cur+1,true),700);else{setPlay(false);big.hidden=false;big.querySelector('b').textContent='Watch again';cur=-1;cc.textContent=''}};
  big.onclick=()=>setPlay(true);
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b===big||b.closest('.dc-3d'))return;
    if(b.dataset.i!==undefined){go(+b.dataset.i,true);if(b.closest('.dc-list'))stage.scrollIntoView({block:'center',behavior:'smooth'});return}
    const a=b.dataset.a;if(a==='play')setPlay(!playing);else if(a==='prev')go(Math.max(0,cur-1),playing);else if(a==='next')go(Math.min(N-1,cur+1),playing);
    else if(a==='cc'){ccOn=!ccOn;b.setAttribute('aria-pressed',ccOn);cc.hidden=!ccOn}
    else if(a==='fs'){const on=!box.classList.contains('max');box.classList.toggle('max',on);document.documentElement.classList.toggle('l3-lock',on);b.textContent=on?'✕':'⤢'}});
  document.addEventListener('keydown',function k(e){if(!box.isConnected){document.removeEventListener('keydown',k);return}if(e.key==='Escape'&&box.classList.contains('max'))q('[data-a="fs"]').click()});
  addEventListener('hashchange',function h(){au.pause();vid.pause();clearTimeout(nx);narr(false);document.documentElement.classList.remove('l3-lock');removeEventListener('hashchange',h)});
  img.innerHTML='<img src="img/3d-haemo.jpg" alt="" class="kb">';
  return{ep}}
window.DocPlayer={mount,EPS};
})();
