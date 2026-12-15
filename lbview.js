/* Image page layout: 4 zones (image stage, audio/explain bar, My images, compare image). Restructures the shared lightbox #lb without touching its call sites. */
(function(){
const lb=document.getElementById('lb'),img=document.getElementById('lbImg');if(!lb||!img)return;
const fig=img.closest('figure');fig.classList.add('lbfig');
const stage=document.createElement('div');stage.className='lbstage lbbox';img.before(stage);stage.appendChild(img);
const fs=document.createElement('button');fs.type='button';fs.className='lbfs';fs.setAttribute('aria-label','Full screen image');fs.textContent='⤢';stage.appendChild(fs);
fs.onclick=()=>{const on=!stage.classList.contains('full');stage.classList.toggle('full',on);document.documentElement.classList.toggle('lbfull',on);fs.textContent=on?'✕':'⤢';fs.setAttribute('aria-label',on?'Exit full screen':'Full screen image');window.dispatchEvent(new Event('resize'))};
addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('full')){e.stopPropagation();fs.click()}},true);
/* zone 4: compare image */
const xv=document.createElement('div');xv.className='lbxv lbbox';xv.innerHTML='<div class="lbxe">Pick a second image to compare</div><img alt="" hidden>';
const xc=document.createElement('div');xc.className='lbxc';
xc.innerHTML='<label>Compare with <select aria-label="Second image"><option value="">— none —</option></select></label><button type="button" class="btn lbsw" hidden>⇄ Swap with main</button>';
fig.append(xv,xc);
const sel=xc.querySelector('select'),sw=xc.querySelector('.lbsw'),xi=xv.querySelector('img'),xe=xv.querySelector('.lbxe');
let ATL=null,built=false;
function build(){const own=[...fig.querySelectorAll('.mi-list img,.mi-pub img')].map((im,i)=>[im.currentSrc||im.src,'My image '+(i+1)]);
  const keep=sel.value;sel.length=1;
  if(own.length){const g=document.createElement('optgroup');g.label='My images (this item)';own.forEach(o=>g.append(new Option(o[1],o[0])));sel.append(g)}
  if(ATL){const g=document.createElement('optgroup');g.label='Atlas images';ATL.forEach(a=>g.append(new Option(a.name,a.src)));sel.append(g)}
  sel.value=[...sel.options].some(o=>o.value===keep)?keep:''}
function loadAtlas(){if(ATL||built)return;built=true;fetch('atlas.json').then(r=>r.json()).then(d=>{ATL=d.filter(a=>a&&a.src&&a.name);build()}).catch(()=>{})}
sel.addEventListener('focus',()=>{loadAtlas();build()});sel.addEventListener('mousedown',()=>{loadAtlas();build()});
sel.addEventListener('change',()=>{const v=sel.value;if(!v){xi.hidden=true;xe.hidden=false;sw.hidden=true;fig.classList.remove('swap');return}
  xi.src=v;xi.hidden=false;xe.hidden=true;sw.hidden=false});
sw.onclick=()=>{fig.classList.toggle('swap');window.dispatchEvent(new Event('resize'))};
new MutationObserver(()=>{if(lb.hidden){sel.value='';xi.hidden=true;xe.hidden=false;sw.hidden=true;fig.classList.remove('swap');if(stage.classList.contains('full'))fs.click()}}).observe(lb,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(()=>{sel.value='';xi.hidden=true;xe.hidden=false;sw.hidden=true;fig.classList.remove('swap')}).observe(img,{attributes:true,attributeFilter:['src']});
if(window.ResizeObserver){new ResizeObserver(()=>window.dispatchEvent(new Event('resize'))).observe(stage)}
})();
