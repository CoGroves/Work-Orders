/* Quick reference for the field forms: short rules, search, the PDFs themselves, and the field instructions. Works offline.
   Each form calls REF.start({base, button, hint, note, groups:[[title,[[heading,text,section,page,doc id]...]]...], docs:[{id,name,short,url}], help:{section}}).
   Section and page point into the document named by its id, or the first document if there is no id. base is the path to the site's top folder.
   help.section is this form's heading in ../reference/field-guide.md, a copy of the "Field Apps: Field Instructions" doc. Refresh that copy with every update.
   Anything on the form with data-ref="doc id:page" opens that page. */
const REF={};
{
const {esc}=FF,$=s=>document.querySelector(s);
document.head.insertAdjacentHTML('beforeend',`<style>
#dRef{width:100vw;max-width:100vw;height:100vh;height:100dvh;max-height:none;border-radius:0;margin:0;overflow:hidden}#dRef[open]{display:flex;flex-direction:column}
#dRef .rb{background:#3C4B23;color:#fff;display:flex;gap:10px;align-items:center;padding:calc(env(safe-area-inset-top) + 10px) 14px 10px}
#dRef .rb button{background:rgba(255,255,255,.16);border:0;color:#fff;border-radius:10px;min-height:44px;min-width:44px;padding:0 14px;font-weight:600}
#dRef .rb b{flex:1;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dRef .rs{padding:12px 14px;border-bottom:1px solid var(--line)}#dRef .rs input{width:100%}
#rScroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:14px;background:var(--bg,#f5f6f0)}
#rScroll .in{max-width:860px;margin:0 auto}#rScroll h3{font-size:17px;margin:20px 0 8px}
.rr{display:block;width:100%;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:8px;font-size:16px;line-height:1.4}
.rr b{display:block;margin-bottom:2px}.rr i{font-style:normal;font-size:14px;color:var(--mute);display:block;margin-top:4px}.rr mark,.rp mark{background:#ffe28a;color:inherit}
.rd{display:flex;gap:8px;align-items:stretch}.rd .rr{flex:1}.rd .x{margin-bottom:8px}
#dRef .x{min-width:44px;height:44px;border-radius:10px;border:1.5px solid var(--line);background:var(--card);font-size:20px;color:var(--bad)}
.hg h2{font-size:21px;margin:26px 0 8px;scroll-margin-top:8px}.hg h3{margin:18px 0 6px!important}.hg p{margin:8px 0}.hg ol,.hg ul{margin:8px 0;padding-left:26px}.hg li{margin:6px 0}.hg a{color:inherit}.hg mark{background:#ffe28a;color:#1f2617}
.hg .tw{overflow-x:auto;margin:10px 0}.hg table{border-collapse:collapse;width:100%;font-size:16px;background:var(--card)}.hg th,.hg td{border:1px solid var(--line);padding:9px 11px;text-align:left;vertical-align:top}.hg th{background:var(--chip)}.hg td:first-child{min-width:120px;font-weight:600}
.hj{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 4px}
.rl{background:none;border:0;padding:0 2px;color:var(--mute);text-decoration:underline;text-underline-offset:3px;min-height:32px}
@media(max-width:640px){header.top{flex-wrap:wrap}header.top::after{content:'';order:1;flex:0 0 100%;margin-top:-12px}header.top .refb{order:2;flex:1 1 0}}
.rp{position:relative;margin:0 auto 12px;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.25)}.rp canvas{width:100%;height:100%;display:block}
.rp u{position:absolute;background:rgba(255,205,60,.42);border-radius:2px}</style>`);

/* PDFs added on this iPad stay on this iPad */
const db=()=>new Promise((y,n)=>{const r=indexedDB.open('ff-guides',1);r.onupgradeneeded=()=>r.result.createObjectStore('d',{keyPath:'id'});r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const tx=async(m,f)=>{const d=await db();return new Promise((y,n)=>{const t=d.transaction('d',m),r=f(t.objectStore('d'));t.oncomplete=()=>{d.close();y(r.result)};t.onerror=t.onabort=()=>{d.close();n(t.error)}})};

let A,V,root,mode='ref',mine=[],view=null,run=0,lib=null;const open=new Map();
const pdfjs=()=>lib||(lib=new Promise((y,n)=>{const s=document.createElement('script');s.src=V+'pdf.min.js';s.onload=()=>{pdfjsLib.GlobalWorkerOptions.workerSrc=V+'pdf.worker.min.js';y(pdfjsLib)};s.onerror=()=>{lib=null;s.remove();n(new Error('viewer'))};document.head.appendChild(s)}));
const docs=()=>[...A.docs,...mine];
/* an opened document: the pdf plus the words on each page */
function get(d){
  if(!open.has(d.id)){const p=(async()=>{
    const L=await pdfjs();let data;
    if(d.url){const r=await fetch(d.url);if(!r.ok)throw new Error('missing');data=await r.arrayBuffer()}else data=(await tx('readonly',s=>s.get(d.id))).data.slice(0);
    const pdf=await L.getDocument({data,useSystemFonts:true,isEvalSupported:false}).promise,o={pdf,text:null};
    o.words=()=>o.text||(o.text=(async()=>{const T=[];for(let i=1;i<=pdf.numPages;i++){const c=await(await pdf.getPage(i)).getTextContent();T.push({items:c.items.filter(x=>x.str),s:c.items.map(x=>x.str+(x.hasEOL?' ':'')).join('').replace(/\s+/g,' ')})}return T})());return o})();
    p.catch(()=>open.delete(d.id));open.set(d.id,p)}
  return open.get(d.id);
}
const words=q=>q.toLowerCase().split(/\s+/).filter(x=>x.length>1||/\d/.test(x));
const rx=w=>new RegExp('('+w.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
const hit=(t,w)=>{const s=t.toLowerCase();return w.every(x=>s.includes(x))};
const mark=(t,w)=>w.length?t.split(rx(w)).map((x,i)=>i%2?`<mark>${esc(x)}</mark>`:esc(x)).join(''):esc(t);
/* the stretch of the page where the searched words sit closest together */
function snip(s,w){const l=s.toLowerCase();let best=0,n=-1;for(let k=l.indexOf(w[0]);k>=0;k=l.indexOf(w[0],k+1)){const c=l.slice(Math.max(0,k-110),k+190),v=w.filter(x=>c.includes(x)).length;if(v>n){n=v;best=k}}
  const a=Math.max(0,best-90),b=Math.min(s.length,best+170);return(a?'…':'')+s.slice(a,b).replace(/^\S*\s/,a?'':'$&').trim()+(b<s.length?'…':'')}
const docOf=r=>A.docs.find(d=>d.id===r[4])||A.docs[0];
const rule=(r,w=[])=>`<button type="button" class="rr" data-doc="${esc(docOf(r).id)}" data-at="${r[3]}"><b>${mark(r[0],w)}</b>${mark(r[1],w)}<i>${esc(docOf(r).short)} ${esc(r[2])}, page ${r[3]} ›</i></button>`;
const box=()=>$('#rScroll');
function bar(title,back){$('#rTitle').textContent=title;$('#rBack').hidden=!back;$('#rTools').hidden=!back;$('#rFind').hidden=!!back}
function stop(){run++;if(view){view.io.disconnect();view=null}}

function home(){
  if(mode==='help')return help();
  stop();bar(A.button);box().scrollTop=0;
  box().innerHTML=`<div class="in"><p class="mute small" style="margin:0">${esc(A.note)}</p>
  <h3>Documents</h3>${docs().map(d=>`<div class="rd"><button type="button" class="rr" data-doc="${esc(d.id)}"><b>${esc(d.name)}</b><i>Open the PDF ›</i></button>${d.url?'':`<button type="button" class="x" data-drop="${esc(d.id)}" aria-label="Remove ${esc(d.name)}">×</button>`}</div>`).join('')}
  <label class="btn sm" style="display:inline-flex;align-items:center">+ Add a PDF to this iPad<input type="file" id="rAdd" accept="application/pdf,.pdf" multiple hidden></label>
  ${A.groups.map(g=>`<h3>${esc(g[0])}</h3>${g[1].map(r=>rule(r)).join('')}`).join('')}</div>`;
}
async function search(){
  const q=$('#rq').value.trim(),w=words(q);if(!w.length)return home();if(mode==='help')return help(w);
  stop();const me=run;bar(A.button);box().scrollTop=0;
  const R=A.groups.flatMap(g=>g[1]).filter(r=>hit(r.slice(0,3).join(' '),w));
  box().innerHTML=`<div class="in">${R.length?`<h3>Field rules</h3>${R.map(r=>rule(r,w)).join('')}`:''}<div id="rHits"></div><p class="mute" id="rMsg">Searching the documents…</p></div>`;
  let n=0;const bad=[];
  for(const d of docs()){
    try{const T=await(await get(d)).words();if(me!==run)return;const P=T.map((t,i)=>[t.s,i+1]).filter(x=>hit(x[0],w));n+=P.length;
      if(P.length)$('#rHits').insertAdjacentHTML('beforeend',`<h3>${esc(d.name)}</h3>${P.map(([s,p])=>`<button type="button" class="rr" data-doc="${esc(d.id)}" data-at="${p}"><b>Page ${p}</b>${mark(snip(s,w),w)}</button>`).join('')}`);
      else if(!T.some(t=>t.s.trim()))bad.push(`${d.name} is a scan, so it can't be searched.`)}
    catch(e){if(me!==run)return;bad.push(`${d.name} could not be opened. Try again with signal.`)}
  }
  $('#rMsg').textContent=[!n&&!R.length&&'Nothing found. Try fewer words, or just the start of a word.',...bad].filter(Boolean).join(' ');
}
/* ---------- field instructions: a small reader for the markdown copy of the doc ---------- */
const inl=t=>esc(t).replace(/\\([\\`*_{}\[\]()#+\-.!|&gt;])/g,'$1').replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function blocks(md){
  const L=md.split(/\r?\n/),O=[];let i=0;
  while(i<L.length){const t=L[i];let m;
    if(!t.trim()){i++;continue}
    if(m=t.match(/^(#{1,4})\s+(.*)/)){O.push({h:m[1].length,t:m[2]});i++;continue}
    if(/^\|/.test(t)){const R=[];while(i<L.length&&/^\|/.test(L[i])){if(!/^\|[\s:|-]+$/.test(L[i]))R.push(L[i].replace(/^\||\|\s*$/g,'').split(/(?<!\\)\|/).map(x=>x.trim()));i++}
      O.push({html:`<div class="tw"><table><thead><tr>${R[0].map(x=>`<th>${inl(x)}</th>`).join('')}</tr></thead><tbody>${R.slice(1).map(r=>`<tr>${r.map(x=>`<td>${inl(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`});continue}
    if(m=t.match(/^(\d+\.|[-*])\s+/)){const ol=/\d/.test(m[1]),I=[];while(i<L.length){if(/^(\d+\.|[-*])\s+/.test(L[i]))I.push(L[i].replace(/^(\d+\.|[-*])\s+/,''));else if(/^\s+\S/.test(L[i])&&I.length)I[I.length-1]+=' '+L[i].trim().replace(/^[-*]\s+/,'');else break;i++}
      const g=ol?'ol':'ul';O.push({html:`<${g}>${I.map(x=>`<li>${inl(x)}</li>`).join('')}</${g}>`});continue}
    O.push({html:`<p>${inl(t)}</p>`});i++}
  return O;
}
/* this form's own section first, then what applies to every form; the other forms' sections are left out */
const FORMS=['Well Plug','GW Sampling','Drilling Log'];
async function guide(){
  const r=await fetch(root+'reference/field-guide.md');if(!r.ok)throw new Error('missing');
  const S=[];let top=[];for(const b of blocks(await r.text())){if(b.h===1)continue;if(b.h===2)S.push({t:b.t,b:[]});else(S.length?S[S.length-1].b:top).push(b)}
  const own=S.filter(s=>s.t===A.help.section);return{top,S:[...own,...S.filter(s=>!FORMS.includes(s.t))]};
}
async function help(w=[]){
  stop();const me=run;bar(A.help.button);box().scrollTop=0;
  let G;try{G=await guide()}catch(e){if(me===run)box().innerHTML='<div class="in"><p>The instructions are not on this iPad yet. Open the form once with signal, then try again.</p></div>';return}
  if(me!==run)return;
  const h=b=>b.h?`<h3>${inl(b.t)}</h3>`:b.html,sec=(s,i)=>`<section><h2 id="hs${i}">${inl(s.t)}</h2>${s.b.map(h).join('')}</section>`;
  box().innerHTML=`<div class="in hg">${w.length?'':G.top.map(h).join('')+`<div class="hj">${G.S.map((s,i)=>`<button type="button" class="btn sm" data-jump="hs${i}">${esc(s.t)}</button>`).join('')}</div>`}${G.S.map(sec).join('')}<p class="mute" id="rMsg"></p></div>`;
  if(!w.length)return;
  /* keep only the steps, rows and paragraphs that hold every searched word */
  let n=0;box().querySelectorAll('section').forEach(s=>{
    const all=hit(s.querySelector('h2').textContent,w);let any=all;
    if(!all)s.querySelectorAll('li,tbody tr,p').forEach(x=>{if(hit(x.textContent,w)){any=true;n++}else x.remove()});else n++;
    s.querySelectorAll('ol,ul,.tw').forEach(x=>{if(!x.querySelector('li,tbody tr'))x.remove()});
    s.querySelectorAll('h3').forEach(x=>{if(!x.nextElementSibling||x.nextElementSibling.tagName==='H3')x.remove()});
    if(!any)s.remove()});
  const T=document.createTreeWalker(box(),NodeFilter.SHOW_TEXT),N=[];while(T.nextNode())N.push(T.currentNode);
  N.forEach(x=>{if(rx(w).test(x.data)){const e=document.createElement('span');e.innerHTML=mark(x.data,w);x.replaceWith(e)}});
  box().querySelectorAll('ol').forEach(x=>x.style.listStyle='disc');
  $('#rMsg').textContent=n?'':'Nothing found. Try fewer words, or just the start of a word.';
}
async function show(d,at=1,w=[]){
  stop();const me=run,keep=box().scrollTop;bar(d.name,true);back=()=>{const q=$('#rq').value.trim();(q?search():home());box().scrollTop=q?0:keep};
  box().innerHTML='<p class="mute" style="text-align:center">Opening…</p>';$('#rPg').textContent='';
  try{
    const o=await get(d),pdf=o.pdf,f=(await pdf.getPage(1)).getViewport({scale:1});if(me!==run)return;
    box().innerHTML=Array.from({length:pdf.numPages},(_,i)=>`<div class="rp" data-p="${i+1}"></div>`).join('');
    const E=[...box().children],S=view={zoom:1,dims:E.map(()=>f),busy:new Set()};
    S.size=()=>{const W=Math.min(box().clientWidth-28,900)*S.zoom;E.forEach((e,i)=>{e.style.width=W+'px';e.style.height=W*S.dims[i].height/S.dims[i].width+'px'})};
    S.draw=async i=>{
      const e=E[i],k=e.style.width;if(e.dataset.w===k||S.busy.has(i))return;S.busy.add(i);
      try{const p=await pdf.getPage(i+1);if(view!==S)return;const v1=p.getViewport({scale:1});if(Math.abs(v1.height/v1.width-S.dims[i].height/S.dims[i].width)>.01){S.dims[i]=v1;S.size()}
        const v=p.getViewport({scale:Math.min(parseFloat(k)/v1.width*Math.min(devicePixelRatio||1,2),3)}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;if(view!==S)return;
        const u=w.length?(await o.words())[i].items.filter(t=>w.some(x=>t.str.toLowerCase().includes(x))).map(t=>{const[x,y]=v1.convertToViewportPoint(t.transform[4],t.transform[5]),h=t.height||10;return`<u style="left:${x/v1.width*100}%;top:${(y-h)/v1.height*100}%;width:${t.width/v1.width*100}%;height:${h*1.25/v1.height*100}%"></u>`}).join(''):'';
        e.replaceChildren(c);e.insertAdjacentHTML('beforeend',u);e.dataset.w=k;
      }catch(x){console.error(x)}finally{S.busy.delete(i)}
      if(view===S&&e.style.width!==k&&S.near.has(i))S.draw(i);
    };
    S.near=new Set();S.io=new IntersectionObserver(L=>L.forEach(x=>{const i=+x.target.dataset.p-1;if(x.isIntersecting){S.near.add(i);S.draw(i)}else{S.near.delete(i);x.target.replaceChildren();delete x.target.dataset.w}}),{root:box(),rootMargin:'120% 0px'});
    S.go=n=>{const e=E[Math.max(0,Math.min(E.length-1,n-1))];box().scrollTop=e.offsetTop-box().offsetTop-8};
    S.at=()=>{const m=box().scrollTop+box().offsetTop+box().clientHeight*.35;let n=1;for(const e of E)if(e.offsetTop<=m)n=+e.dataset.p;return n};
    S.size();S.go(at);E.forEach(e=>S.io.observe(e));S.count=E.length;S.label=()=>$('#rPg').textContent=`${S.at()} / ${E.length}`;S.label();
  }catch(e){if(me===run)box().innerHTML='<div class="in"><p>This document is not on the iPad yet. Open the form once with signal, then try again.</p></div>'}
}
let back=home;
async function add(files){
  const bad=[];for(const f of files){try{const data=await f.arrayBuffer(),L=await pdfjs();(await L.getDocument({data:data.slice(0)}).promise).destroy();await tx('readwrite',s=>s.put({id:'p'+Date.now()+Math.random().toString(36).slice(2,6),name:f.name.replace(/\.pdf$/i,''),data}))}catch(e){bad.push(f.name)}}
  await load();home();if(bad.length)box().querySelector('h3').insertAdjacentHTML('afterend',`<div class="warn" style="margin-bottom:8px">Could not add ${esc(bad.join(', '))}. It may not be a PDF, may need a password, or the iPad may be out of space.</div>`);
}
const load=async()=>{try{mine=(await tx('readonly',s=>s.getAll())).map(({id,name})=>({id,name}))}catch(e){mine=[]}};

REF.start=a=>{
  A=a;root=A.base||'../';V=root+'shared/viewer/';if(A.help)A.help.button=A.help.button||'How to Use';
  const btn=(id,text,m)=>{const b=document.createElement('button');b.type='button';b.id=id;b.className='refb';b.textContent=text;b.onclick=()=>launch(m);$('header.top').insertBefore(b,$('#saveState'))};
  btn('refBtn',A.button,'ref');if(A.help)btn('helpBtn',A.help.button,'help');
  document.body.insertAdjacentHTML('beforeend',`<dialog id="dRef" aria-label="${esc(A.button)}"><div class="rb"><button type="button" id="rBack" hidden>‹ Back</button><b id="rTitle"></b><span id="rTools" hidden style="display:flex;gap:8px;align-items:center"><span id="rPg" style="white-space:nowrap"></span><button type="button" data-z="-1" aria-label="Smaller">−</button><button type="button" data-z="1" aria-label="Larger">+</button></span><button type="button" id="rClose">Close</button></div>
  <div class="rs" id="rFind"><input type="text" id="rq" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off"></div><div id="rScroll" tabindex="-1"></div></dialog><style>#rTools[hidden]{display:none!important}</style>`);
  const launch=async m=>{mode=m;await load();$('#dRef').setAttribute('aria-label',m==='help'?A.help.button:A.button);$('#rq').value='';$('#rq').placeholder=m==='help'?'Search the instructions, e.g. photo':`Search the rules and documents, e.g. ${A.hint||'trip blank'}`;home();if(!$('#dRef').open)$('#dRef').showModal();box().focus()};
  document.addEventListener('click',async e=>{const x=e.target.closest('[data-ref]');if(!x)return;e.preventDefault();const[id,p]=x.dataset.ref.split(':'),d=A.docs.find(z=>z.id===id);if(!d)return;await launch('ref');show(d,+p||1)});
  $('#rClose').onclick=()=>$('#dRef').close();$('#dRef').addEventListener('close',()=>{stop();box().innerHTML=''});
  $('#rBack').onclick=()=>back();
  let t;$('#rq').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(search,300)});$('#rq').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(t);search();e.target.blur()}});
  box().addEventListener('scroll',()=>view&&view.label&&view.label(),{passive:true});
  addEventListener('resize',()=>{if(view&&view.go){const n=view.at();view.size();view.go(n);view.near.forEach(view.draw)}});
  $('#dRef').addEventListener('change',e=>{if(e.target.id==='rAdd'&&e.target.files.length)add([...e.target.files])});
  $('#dRef').addEventListener('click',async e=>{const x=e.target.closest('button');if(!x)return;const d=x.dataset;
    if(d.z&&view){const n=view.at();view.zoom=Math.max(1,Math.min(3,view.zoom+ +d.z*.5));view.size();view.go(n);view.near.forEach(view.draw)}
    else if(d.jump)$('#'+d.jump).scrollIntoView();
    else if(d.drop){if(x.dataset.sure){await tx('readwrite',s=>s.delete(d.drop));open.delete(d.drop);await load();home()}else{x.dataset.sure=1;x.textContent='Remove?'}}
    else if(d.doc)show(docs().find(z=>z.id===d.doc),+d.at||1,d.at&&!x.querySelector('i')?words($('#rq').value):[])});
};
}
