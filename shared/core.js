/* Shared engine for the Larsen field forms (sampling, drilling). Works offline, saves on the iPad as you type.
   Each form's app.js calls FF.start({...}) with its fields, checks, printouts and exports. */
const FF={};
{
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(v);return isNaN(n)?null:n};
const fmt=n=>n==null?'':(Math.round(n*100)/100).toString();
const p2=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const nowTime=()=>{const d=new Date();return p2(d.getHours())+':'+p2(d.getMinutes())};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const fmtDate=s=>{if(!s)return'';const[y,m,d]=s.split('-');return `${+m}/${+d}/${y.slice(2)}`};
const mins=t=>{if(!t)return null;const[h,m]=t.split(':').map(Number);return h*60+m};
const filled=v=>v!==undefined&&v!==null&&v!==''&&v!==false&&v!==0&&!(Array.isArray(v)&&!v.length);
const lockKey=s=>String(s??'').trim().toUpperCase().replace(/^0+/,'');
const getp=(o,path)=>path.split('.').reduce((a,k)=>a==null?a:a[k],o);
const setp=(o,path,v)=>{const ks=path.split('.'),last=ks.pop();const t=ks.reduce((a,k)=>a[k],o);if(t)t[last]=v};
Object.assign(FF,{$,esc,num,fmt,today,nowTime,uid,fmtDate,mins,filled,lockKey,getp});

/* ---------- small field builders ---------- */
FF.f=(label,k,v,o={})=>`<label class="f"><span>${label}${o.ref?` <span class="ref">${esc(o.ref)}</span>`:''}</span><input ${o.t==='date'?'type="date"':o.t==='text'?'type="text" autocomplete="off"':'type="number" inputmode="decimal" step="any"'} data-${o.job?'j':'k'}="${k}" value="${esc(v)}" ${o.ph?`placeholder="${esc(o.ph)}"`:''}></label>`;
FF.time=(label,k,v,job)=>`<label class="f">${label}<span class="row" style="flex-wrap:nowrap;gap:6px"><input type="time" data-${job?'j':'k'}="${k}" value="${esc(v)}"><button type="button" class="btn sm" style="flex:none" data-now="${k}"${job?' data-nowjob':''}>Now</button></span></label>`;
FF.seg=(k,opts,v,cls='',job)=>`<div class="seg ${cls}">${opts.map(([a,n,s])=>`<button type="button" data-seg="${k}" data-v="${esc(a)}"${job?' data-segjob':''} class="${String(v)===String(a)?'on':''}">${esc(n)}${s?`<small>${esc(s)}</small>`:''}</button>`).join('')}</div>`;
FF.ctr=(label,k,v)=>`<div class="ctr"><span>${label}</span><button type="button" data-inc="${k}" data-by="-1" aria-label="Fewer: ${label}">−</button><b data-ctr="${k}">${+v||0}</b><button type="button" data-inc="${k}" data-by="1" aria-label="More: ${label}">+</button></div>`;
FF.chk=(label,k,v)=>`<label class="chk"><input type="checkbox" data-c="${k}" ${v?'checked':''}> ${label}</label>`;
FF.cam=(label,kind)=>`<label class="btn sm camBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>${esc(label)}<input type="file" accept="image/*" capture="environment" data-photo="${esc(kind)}" hidden></label>`;
/* One photo of one kind, with its own box. Taking it again replaces it. o.geo stamps the GPS location, o.opt makes it optional. */
FF.shot=(title,hint,kind,o={})=>`<div class="shot" data-shot="${esc(kind)}"${o.opt?' data-opt':''}><b>${esc(title)}</b><small>${esc(hint)}</small><div class="pic" data-pic></div><div class="small" data-pnote></div>${FF.cam('Take photo',kind).replace('data-photo=',`data-one${o.geo?' data-geo':''} data-photo=`).replace('Take photo','<span data-plabel>Take photo</span>')}</div>`;
/* latest photo of a kind. Photos became required for work dated on or after PHOTO_RULE, so finished older jobs stay finished. */
FF.shotOf=(w,kind)=>(w.photos||[]).filter(p=>p.kind===kind).pop();
const PHOTO_RULE='2027-01-01';FF.shotDue=(w,j)=>(w.date||j.date||today())>=PHOTO_RULE;
/* Best GPS fix within a few seconds: stops early at 20 ft or better. Accuracy is in feet. */
FF.locate=()=>new Promise((res,rej)=>{
  const G=navigator.geolocation;if(!G)return rej({code:2});let best=null,id=null,over=false;const t0=Date.now();
  const end=e=>{if(over)return;over=true;clearInterval(t);if(id!=null)G.clearWatch(id);best?res(best):rej(e||{code:3})};
  const t=setInterval(()=>{const s=Date.now()-t0;if(s>25000||(best&&s>12000))end()},500);
  id=G.watchPosition(p=>{const c=p.coords,acc=Math.max(1,Math.round(c.accuracy*3.281));if(!best||acc<best.acc)best={lat:c.latitude.toFixed(6),lon:c.longitude.toFixed(6),acc};if(best.acc<=20)end()},e=>{if(e.code===1)end(e)},{enableHighAccuracy:true,maximumAge:0,timeout:25000});
});
/* Writes the location into the photo file too, so maps and photo apps can read it */
async function geotag(blob,g){
  const b=new Uint8Array(await blob.arrayBuffer());if(b[0]!==0xFF||b[1]!==0xD8)return blob;
  const T=new Uint8Array(140),v=new DataView(T.buffer),e=(o,tag,type,n)=>{v.setUint16(o,tag);v.setUint16(o+2,type);v.setUint32(o+4,n)};
  const dms=(o,x)=>{x=Math.abs(+x);const d=Math.floor(x),m=Math.floor((x-d)*60),s=Math.round(((x-d)*60-m)*60*10000);[d,1,m,1,s,10000].forEach((q,i)=>v.setUint32(o+i*4,q))};
  v.setUint32(0,0x4D4D002A);v.setUint32(4,8);v.setUint16(8,1);e(10,0x8825,4,1);v.setUint32(18,26);
  v.setUint16(26,5);e(28,0,1,4);T.set([2,3,0,0],36);e(40,1,2,2);T[48]=(+g.lat<0?'S':'N').charCodeAt(0);e(52,2,5,3);v.setUint32(60,92);e(64,3,2,2);T[72]=(+g.lon<0?'W':'E').charCodeAt(0);e(76,4,5,3);v.setUint32(84,116);dms(92,g.lat);dms(116,g.lon);
  const h=new Uint8Array([0xFF,0xD8,0xFF,0xE1,0,148,69,120,105,102,0,0]);return new Blob([h,T,b.subarray(2)],{type:'image/jpeg'});
}
FF.checks=R=>`<ul class="rc">${R.map(c=>`<li class="${c.ok===true?'ok':c.ok===false?'bad':'na'}"><span class="i">${c.ok===true?'✓':c.ok===false?'!':'○'}</span><span>${esc(c.t)}${c.c?`<cite>${esc(c.c)}</cite>`:''}</span></li>`).join('')}</ul>`;
FF.chunk=(a,n)=>{const o=[];for(let i=0;i<Math.max(a.length,1);i+=n)o.push(a.slice(i,i+n));return o};

/* ---------- message dialog ---------- */
const msg=FF.msg=(title,body,buttons=[['OK','pri']])=>{
  $('#mTitle').textContent=title;$('#mBody').innerHTML=body;
  const f=$('#mFoot');f.innerHTML='';
  buttons.forEach(([t,cls,fn])=>{const b=document.createElement('button');b.type='button';b.className='btn '+(cls||'');b.textContent=t;b.onclick=()=>{$('#dMsg').close();fn&&fn()};f.appendChild(b)});
  if(!$('#dMsg').open)$('#dMsg').showModal();
};

FF.start=A=>{
let jobs={},cur=null,saveTimer=null,editing=null;
FF.cur=()=>cur;FF.renderJob=()=>renderJob();
Object.assign(FF,{A,jobs:()=>jobs,persist:()=>persist(),open:id=>openJob(id),hasEntries:j=>hasEntries(j),name:w=>nm(w),pget:id=>pget(id),pput:(id,b)=>pput(id,b),pdel:id=>pdel(id),purl:id=>purlOf(id)});
/* ---------- page ---------- */
document.body.insertAdjacentHTML('afterbegin',`
<header class="top"><button id="backBtn" hidden aria-label="All jobs">‹ Jobs</button><h1 id="title"></h1><span class="save" id="saveState" role="status"></span></header>
<main id="vJobs" class="wrap" hidden>
  <div id="liveTop"></div>
  <div id="installTip" class="banner" hidden style="margin-bottom:16px"><b>Use it without signal:</b> tap the Share button in Safari, then <b>Add to Home Screen</b>. Open the form from that icon in the field, and bring jobs in there with <b>Paste job link</b>.</div>
  <section class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h2 style="margin:0">Jobs on this iPad</h2><div class="row">
    <button class="btn sm" id="pasteLink">Paste job link</button>
    <label class="btn sm" for="importFile" style="display:inline-flex;align-items:center">Open job or backup file</label><input type="file" id="importFile" accept=".json,application/json" hidden>
    <button class="btn sm pri" id="newJob">+ New job</button></div></div><div id="jobList"></div></section>
  <p class="mute small" style="text-align:center">Everything saves on this iPad as you type. Environmental Services by Larsen &amp; Associates, Inc. · 785-841-8707</p>
</main>
<main id="vJob" class="wrap" hidden>
  <section class="card"><div class="row" style="justify-content:space-between"><div><div class="mute small">Site</div><div style="font-size:24px;font-weight:800" id="hSite"></div><div class="mute" id="hAddr"></div></div><button class="btn sm" id="editJob">Edit job info</button></div>
    <div id="jobTop" style="margin-top:14px"></div>
    <div class="prog"><i id="progBar"></i></div><div class="mute small" id="progTxt" style="margin-top:6px"></div><div class="small" id="bkNote" style="margin-top:4px"></div></section>
  <details class="card" id="siteNotesCard" hidden style="border-left:5px solid var(--brand)"><summary style="font-weight:700;font-size:17px;cursor:pointer">Site notes</summary><div id="siteNotesBody" style="white-space:pre-wrap;margin-top:10px;font-size:16px"></div><div class="small mute" style="margin-top:8px">From the office. Change them under <b>Edit job info</b>.</div></details>
  <div id="liveCard"></div>
  <div id="context"></div>
  <div id="items"></div>
  <button class="btn" id="addItem" style="width:100%;margin-bottom:16px"></button>
  <section class="card"><h2>Totals</h2><div class="tot" id="totals"></div></section>
  <div id="jobBottom"></div>
  <section class="card"><h2>Notes</h2><textarea data-j="obs" placeholder="${esc(A.obsHint)}"></textarea></section>
  <section class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">${esc(A.sigLabel)}</h2><button class="btn sm" id="sigClear">Clear</button></div>
    <canvas id="sig" aria-label="Sign here with your finger or Apple Pencil"></canvas><div class="mute small" id="sigTxt" style="margin-top:6px"></div></section>
  <div class="sticky-foot">${(A.foot||[]).map(([k,l],i)=>`<button class="btn ${i?'':'pri'}" data-job="${k}">${esc(l)}</button>`).join('')}${A.prints.map((p,i)=>`<button class="btn ${i?'':'pri'}" data-print="${i}">${esc(p.label)}</button>`).join('')}
    <button class="btn" id="backupBtn">Back up to Files</button><button class="btn" id="photoBtn">Send photos</button><button class="btn" id="shareBtn">${esc(A.shareLabel)}</button></div>
</main>
<dialog id="dJob"><form method="dialog" id="jobForm"><div class="dh"><h2 style="margin:0" id="dJobTitle">Job info</h2></div><div class="db grid">
  <label class="f" style="grid-column:1/-1">Site name<input type="text" name="site" required autocomplete="off"></label>
  <label class="f" style="grid-column:1/-1">Site address, city<input type="text" name="address" autocomplete="off"></label>
  <label class="f">KDHE site code<input type="text" name="siteCode" autocomplete="off"></label>
  <label class="f">Due date<input type="date" name="due"></label>
  <label class="f" style="grid-column:1/-1">Project manager<input type="text" name="pm" autocomplete="off"></label>
  ${A.info.map(([k,l])=>`<label class="f">${l}<input type="text" name="${k}" autocomplete="off"></label>`).join('')}
  <label class="f" style="grid-column:1/-1">Site notes<textarea name="siteNotes" placeholder="Gate code, site contact, parking, traffic control, utilities…"></textarea></label></div>
  <div class="df"><button type="button" class="btn danger" id="delJob">Delete job</button><span style="flex:1"></span><button type="button" class="btn" id="cancelJob">Cancel</button><button type="submit" class="btn pri">Save</button></div></form></dialog>
<dialog id="dMsg"><div class="dh"><h2 style="margin:0" id="mTitle"></h2></div><div class="db" id="mBody"></div><div class="df" id="mFoot"></div></dialog>
<div id="printOut"></div>`);
$('#addItem').textContent='+ Add a '+A.one;
const L=()=>cur[A.list], INFO=['site','address','siteCode','due','pm','siteNotes',...A.info.map(x=>x[0])];
const nm=w=>w.id||('New '+A.one);

/* ---------- storage ---------- */
const load=()=>{try{jobs=JSON.parse(localStorage.getItem(A.key)||'{}')||{}}catch(e){jobs={}}};
const setSave=t=>$('#saveState').textContent=t;
const persist=()=>{clearTimeout(saveTimer);try{localStorage.setItem(A.key,JSON.stringify(jobs));setSave('Saved on iPad ✓')}catch(e){setSave(window.FF_SAMPLE?'Preview only, not saved':'⚠ Not saved: storage full or blocked')}};
const touch=FF.touch=()=>{if(!cur)return;cur.updated=Date.now();setSave('Saving…');clearTimeout(saveTimer);saveTimer=setTimeout(persist,300)};
window.addEventListener('pagehide',()=>{if(cur)persist()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cur)persist()});
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}

const mkItem=(j,x={})=>Object.assign(A.newItem(j),x);
function mkJob(info={}){
  const j={id:uid(),site:'',address:'',siteCode:'',due:'',pm:'',siteNotes:'',date:today(),staff:'',obs:'',sig:'',created:Date.now(),updated:Date.now(),...A.newJob()};
  for(const k of [...INFO,...A.officeJob])if(info[k]!=null)j[k]=info[k];
  j[A.list]=(info[A.list]||[]).map(x=>mkItem(j,x));return j;
}
const blankItem=(w)=>{const b=A.newItem(cur||A.newJob());return !(w.photos||[]).length&&!A.entered.some(k=>filled(w[k])&&JSON.stringify(w[k])!==JSON.stringify(b[k]))};
const hasEntries=j=>[j.staff,j.sig,j.obs,...A.enteredJob.map(k=>j[k])].some(filled)||j[A.list].some(w=>!blankItem(w));

/* ---------- views ---------- */
function show(v){$('#vJobs').hidden=v!=='jobs';$('#vJob').hidden=v!=='job';$('#backBtn').hidden=v!=='job';$('#title').textContent=v==='job'?(cur.site||'Untitled job'):A.title;window.scrollTo(0,0);FF.shown&&FF.shown(v)}
function renderJobs(){
  const list=Object.values(jobs).sort((a,b)=>b.updated-a.updated);
  $('#jobList').innerHTML=list.length?list.map(j=>{const n=j[A.list].length,d=j[A.list].filter(w=>A.done(w,j)).length;
    return `<div class="job"><div class="meta"><b>${esc(j.site||'Untitled job')}</b><span class="mute small">${esc([j.address,A.jobLine(j),fmtDate(j.date)].filter(Boolean).join(' · '))}</span></div>
    ${hasEntries(j)&&!(j.backedUp>=j.updated)?'<span class="pill" style="background:color-mix(in srgb,var(--warn) 16%,transparent);color:var(--warn)">Not backed up</span>':''}
    <span class="pill ${d&&d===n?'done':''}">${d} of ${n} ${A.many}</span><button class="btn sm pri" data-open="${esc(j.id)}">Open</button></div>`}).join('')
    :`<div class="empty mute">No jobs yet. Open the link or job file from the office, or tap <b>+ New job</b>.</div>`;
  const alone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  $('#installTip').hidden=alone||!/iPad|iPhone|Macintosh/.test(navigator.userAgent);show('jobs');
}
function openJob(id){cur=jobs[id];if(!cur)return;show('job');renderJob()}
function renderJob(){
  const j=cur;$('#hSite').textContent=j.site||'Untitled job';
  $('#hAddr').textContent=[j.address,j.siteCode&&'KDHE '+j.siteCode,j.pm&&'PM: '+j.pm].filter(Boolean).join(' · ');
  $('#jobTop').innerHTML=A.top(j);$('#context').innerHTML=A.context(j);$('#jobBottom').innerHTML=A.bottom?A.bottom(j):'';
  document.querySelector('[data-j="obs"]').value=j.obs||'';
  const sn=(j.siteNotes||'').trim(),c=$('#siteNotesCard');c.hidden=!sn;$('#siteNotesBody').textContent=sn;if(sn&&c.dataset.seen!==j.id)c.open=true;c.dataset.seen=j.id;
  $('#items').innerHTML=L().map((w,i)=>cardHTML(w,i)).join('');L().forEach((w,i)=>{refresh(i);photosUI(i)});totals();sigLoad();
}
const cardHTML=(w,i)=>`<article class="well" data-i="${i}"><button type="button" class="wh" data-toggle aria-expanded="false"><span class="id">${esc(nm(w))}</span><span class="sum" data-sum></span><span class="st" data-st></span><span class="chev">›</span></button>
  <div class="wb"><div class="wf"><div data-body>${A.card(w,cur,i)}</div>
  <div class="ph-row" data-photos></div>
  <div class="row" style="justify-content:space-between;margin-top:16px"><span class="row" style="gap:8px"><button type="button" class="btn sm danger" data-del>Remove</button><button type="button" class="btn sm" data-mv="-1" aria-label="Move up">↑</button><button type="button" class="btn sm" data-mv="1" aria-label="Move down">↓</button></span><button type="button" class="btn sm pri" data-next>Done, next ${A.one} ›</button></div>
  </div><aside class="diag" data-diag></aside></div></article>`;
const cardEl=i=>document.querySelector(`.well[data-i="${i}"]`);
function refresh(i){
  const w=L()[i],el=cardEl(i);if(!el)return;const d=A.done(w,cur),R=A.checks(w,cur),bad=R.some(c=>c.ok===false);
  el.classList.toggle('complete',d);el.querySelector('.wh .id').textContent=nm(w);el.querySelector('[data-sum]').textContent=A.sum(w,cur);
  const st=el.querySelector('[data-st]');st.textContent=d?(bad?'⚠ Check':'✓ Done'):'To do';st.style.color=d?(bad?'var(--warn)':'var(--ok)'):'var(--mute)';
  el.querySelector('[data-diag]').innerHTML=A.side(w,cur,R);if(!w.date){const x=el.querySelector('[data-k="date"]');if(x&&x.value!==cur.date)x.value=cur.date}A.after&&A.after(w,cur,el);
}
const refreshAll=()=>L().forEach((w,i)=>refresh(i));
FF.redraw=i=>{cardEl(i).querySelector('[data-body]').innerHTML=A.card(L()[i],cur,i);photosUI(i);refresh(i)};
function totals(){
  const ws=L(),d=ws.filter(w=>A.done(w,cur)).length;$('#progBar').style.width=(ws.length?d/ws.length*100:0)+'%';$('#progTxt').textContent=`${d} of ${ws.length} ${A.many} complete`;
  A.afterTotals&&A.afterTotals(cur);$('#totals').innerHTML=A.totals(cur).map(([v,t])=>`<div><b>${esc(v)}</b><span class="mute">${esc(t)}</span></div>`).join('');backupNote();
}
function backupNote(){
  const el=$('#bkNote');if(!cur)return;const all=L().length&&L().every(w=>A.done(w,cur));
  if(cur.backedUp&&cur.backedUp>=cur.updated)el.innerHTML=`<span style="color:var(--ok);font-weight:600">✓ Backed up ${esc(new Date(cur.backedUp).toLocaleString([],{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}))}</span>`;
  else if(!hasEntries(cur))el.textContent='';
  else el.innerHTML=`<span style="color:var(--warn);font-weight:600">${cur.backedUp?'Changed since the last backup.':'Not backed up yet.'}</span> ${all?`<b>All ${A.many} are done.</b> `:''}Tap <b>Back up to Files</b> to save a copy.`;
}

/* ---------- job list and job info ---------- */
$('#jobList').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)openJob(b.dataset.open)});
$('#backBtn').addEventListener('click',()=>{persist();cur=null;renderJobs()});
$('#newJob').addEventListener('click',()=>jobDialog(null));$('#editJob').addEventListener('click',()=>jobDialog(cur));
function jobDialog(j){editing=j;const f=$('#jobForm');$('#dJobTitle').textContent=j?'Job info':'New job';$('#delJob').hidden=!j;INFO.forEach(k=>f.elements[k].value=(j||A.newJob())[k]??'');$('#dJob').showModal()}
$('#cancelJob').addEventListener('click',()=>$('#dJob').close());
$('#jobForm').addEventListener('submit',e=>{
  e.preventDefault();const v={};INFO.forEach(k=>v[k]=e.target.elements[k].value.trim());if(!v.site)return;
  if(editing){Object.assign(editing,v);touch();persist();show('job');renderJob()}
  else{const j=mkJob(v);j[A.list]=[mkItem(j,{id:A.firstId})];jobs[j.id]=j;persist();openJob(j.id)}
  $('#dJob').close();
});
$('#delJob').addEventListener('click',()=>{$('#dJob').close();msg('Delete this job?','This removes the job and everything entered for it from this iPad. Back it up first if you need it.',[['Cancel',''],['Delete job','danger',()=>{editing[A.list].forEach(w=>(w.photos||[]).forEach(p=>pdel(p.id)));Object.values((editing.live||{}).visit||{}).forEach(r=>pdel(r.k));delete jobs[editing.id];cur=null;persist();renderJobs()}]])});

/* ---------- entry ---------- */
const V=$('#vJob');
const onEdit=(card,all)=>{touch();if(card){if(all)refreshAll();else refresh(+card.dataset.i)}else refreshAll();totals()};
V.addEventListener('input',e=>{
  const t=e.target,card=t.closest('.well');
  if(t.dataset.j){cur[t.dataset.j]=t.value;touch();if(t.dataset.j!=='obs'&&t.dataset.j!=='staff')refreshAll();totals();return}
  if(card&&t.dataset.k){setp(L()[+card.dataset.i],t.dataset.k,t.value);onEdit(card,t.dataset.k==='newLock')}
});
V.addEventListener('change',async e=>{
  const t=e.target,card=t.closest('.well');
  if(!card&&A.jobInput&&A.jobInput(t,cur)){touch();totals();return}
  if(t.dataset.jc){cur[t.dataset.jc]=t.checked;A.jobToggle?renderJob():0;touch();return}
  if(!card)return;const i=+card.dataset.i,w=L()[i];
  if(t.dataset.c){setp(w,t.dataset.c,t.checked);onEdit(card);return}
  if(!t.matches('[data-photo]'))return;
  const j=cur,kind=t.dataset.photo,one=t.dataset.one!=null,geo=t.dataset.geo!=null,files=[...t.files];t.value='';if(!files.length)return;
  const g=geo?await place():null;
  for(const f of files){try{let b=await stamp(f,w,kind,j,g);if(!b)throw 0;if(g)b=await geotag(b,g);const id=uid(),p={id,taken:Date.now(),kind};if(g)p.gps=g;await pput(id,b);
    /* was = the photos this one replaces, so live.js can write over the same file in SharePoint */
    const old=one?(w.photos||[]).filter(x=>x.kind===kind):[];if(old.length)p.was=old.flatMap(x=>[x.id,...(x.was||[])]);
    w.photos=[...(w.photos||[]).filter(x=>!old.includes(x)),p];old.forEach(x=>pdel(x.id));A.onPhoto&&A.onPhoto(w,p)}catch(err){console.error(err);msg('Photo not saved','The photo could not be saved on this iPad. Free up some storage and try again.')}}
  j.updated=Date.now();persist();
  /* the GPS can take a while, so find the card again */
  const n=cur===j?L().indexOf(w):-1;if(n>=0){if(g)for(const k of['lat','lon']){const x=cardEl(n).querySelector(`[data-k="${k}"]`);if(x)x.value=w[k]}photosUI(n);refresh(n);totals()}
});
V.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const card=b.closest('.well'),d=b.dataset;
  if(!card){
    if(A.jobClick&&A.jobClick(b,cur)){touch();totals();return}
    if(d.nowjob!=null){cur[d.now]=nowTime();A.onJobNow&&A.onJobNow(cur,d.now);const x=V.querySelector(`[data-j="${d.now}"]`);if(x)x.value=cur[d.now];touch();return}
    if(d.segjob!=null){cur[d.seg]=cur[d.seg]===d.v?'':d.v;b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===cur[d.seg]));touch();refreshAll();totals()}
    return;
  }
  const i=+card.dataset.i,w=L()[i];
  const put=(k,v)=>{setp(w,k,v);const x=card.querySelector(`[data-k="${k}"]`);if(x)x.value=v};
  if(d.toggle!=null){const o=!card.classList.contains('open');card.classList.toggle('open',o);b.setAttribute('aria-expanded',o);return}
  if(d.now){put(d.now,nowTime());A.onNow&&A.onNow(w,cur,put,d.now)}
  else if(d.seg){const v=getp(w,d.seg)===d.v?'':d.v;setp(w,d.seg,v);if(A.reseg.includes(d.seg))FF.redraw(i);else b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===v))}
  else if(d.inc){const v=Math.max(0,(+w[d.inc]||0)+ +d.by);w[d.inc]=v;card.querySelector(`[data-ctr="${d.inc}"]`).textContent=v}
  else if(d.flag){const v=!getp(w,d.flag);setp(w,d.flag,v);b.classList.toggle('on',v)}
  else if(d.lockok!=null){w.lockOk=!w.lockOk;b.classList.toggle('on',w.lockOk);const x=card.querySelector('[data-k="lockActual"]');x.disabled=w.lockOk;if(w.lockOk)put('lockActual','')}
  else if(d.next!=null){card.classList.remove('open');card.querySelector('.wh').setAttribute('aria-expanded',false);const n=cardEl(i+1);if(n){n.classList.add('open');n.querySelector('.wh').setAttribute('aria-expanded',true);n.scrollIntoView({behavior:'smooth',block:'start'})}else $('#addItem').scrollIntoView({behavior:'smooth',block:'center'});return}
  else if(d.mv){const k=i+ +d.mv;if(k<0||k>=L().length)return;const a=L();[a[i],a[k]]=[a[k],a[i]];touch();renderJob();cardEl(k).classList.add('open');cardEl(k).scrollIntoView({block:'start'});return}
  else if(d.pview){purlOf(d.pview).then(u=>msg(`${esc(nm(w))} photo`,u?`<img src="${u}" alt="" style="width:100%;max-height:70vh;object-fit:contain;border-radius:10px">`:'Photo not found on this iPad.'));return}
  else if(d.pdel){msg('Delete this photo?','It will be removed from this iPad.',[['Cancel',''],['Delete','danger',()=>{w.photos=w.photos.filter(p=>p.id!==d.pdel);pdel(d.pdel);touch();persist();photosUI(i);refresh(i);totals()}]]);return}
  else if(d.del!=null){msg(`Remove ${esc(nm(w))}?`,'Everything entered for it, including photos, will be removed.',[['Cancel',''],['Remove','danger',()=>{(w.photos||[]).forEach(p=>pdel(p.id));L().splice(i,1);touch();renderJob()}]]);return}
  else if(A.act&&A.act(b,w,cur,put,i,card)){}
  else return;
  onEdit(card);
});
$('#addItem').addEventListener('click',()=>{L().push(mkItem(cur));touch();renderJob();const el=cardEl(L().length-1);el.classList.add('open');el.scrollIntoView({behavior:'smooth',block:'start'});const x=el.querySelector('[data-k="id"]');x&&x.focus({preventScroll:true})});

/* ---------- photos: kept in IndexedDB, stamped with site / well / time ---------- */
let dbp=null;const purl=new Map();
const pdb=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open(A.db,1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
const ptx=(mode,fn)=>pdb().then(d=>new Promise((res,rej)=>{const t=d.transaction('p',mode),r=fn(t.objectStore('p'));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)}));
const pput=(id,b)=>ptx('readwrite',s=>s.put(b,id)),pget=id=>ptx('readonly',s=>s.get(id));
const pdel=id=>{if(purl.has(id)){URL.revokeObjectURL(purl.get(id));purl.delete(id)}return ptx('readwrite',s=>s.delete(id)).catch(()=>{})};
async function purlOf(id){if(purl.has(id))return purl.get(id);try{const b=await pget(id);if(!b)return null;const u=URL.createObjectURL(b);purl.set(id,u);return u}catch(e){return null}}
/* Location for a photo. Never loses the photo: if there is no fix, the crew can try again or save it without one. */
async function place(){
  for(;;){
    msg('Getting the GPS location…','Stay at the well. This can take up to 25 seconds.',[]);
    try{const g=await FF.locate();$('#dMsg').close();return g}
    catch(e){const again=await new Promise(r=>{const d=$('#dMsg');d.addEventListener('close',()=>setTimeout(()=>r(false),50),{once:true});
      msg('No GPS location',e.code===1?'Location is turned off for this form. Turn it on in the iPad\'s <b>Settings &gt; Privacy &amp; Security &gt; Location Services</b> (Safari Websites), then tap <b>Try again</b>.':'The iPad could not find its location. Move clear of buildings and trees, then tap <b>Try again</b>.',[['Save without GPS','',()=>r(false)],['Try again','pri',()=>r(true)]])});
      if(!again)return null}
  }
}
async function stamp(file,w,kind,j,g){
  const src=URL.createObjectURL(file),img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=src});
  const sc=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),X=Math.round(img.naturalWidth*sc),Y=Math.round(img.naturalHeight*sc),c=document.createElement('canvas');c.width=X;c.height=Y;const x=c.getContext('2d');x.drawImage(img,0,0,X,Y);URL.revokeObjectURL(src);
  const fs=Math.max(16,Math.round(X/48)),bar=Math.round(fs*(g?3.5:2.1)),d=new Date();x.fillStyle='rgba(31,38,23,.8)';x.fillRect(0,Y-bar,X,bar);x.fillStyle='#fff';x.textBaseline='middle';x.font=`600 ${fs}px -apple-system,"Segoe UI",Arial,sans-serif`;
  x.fillText([j.site||'Site',nm(w),kind,d.toLocaleDateString()+' '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})].filter(Boolean).join(' · '),Math.round(fs*.8),g?Y-bar+fs*1.1:Y-bar/2,X-fs*1.6);
  if(g)x.fillText(`GPS ${g.lat}, ${g.lon} (within about ${g.acc} ft)`,Math.round(fs*.8),Y-fs*1.05,X-fs*1.6);
  return new Promise(r=>c.toBlob(r,'image/jpeg',.82));
}
function photosUI(i){
  const w=L()[i],el=cardEl(i),box=el&&el.querySelector('[data-photos]');if(!box)return;const all=w.photos||[],inBox=[];
  const tile=(p,k)=>`<div class="ph"><button type="button" class="v" data-pview="${esc(p.id)}" aria-label="View photo ${k+1}"><img data-pimg="${esc(p.id)}" alt=""></button><button type="button" class="x" style="min-width:0" data-pdel="${esc(p.id)}" aria-label="Delete photo ${k+1}">×</button></div>`;
  el.querySelectorAll('[data-shot]').forEach(s=>{const p=FF.shotOf(w,s.dataset.shot),q=x=>s.querySelector(x);if(p)inBox.push(p);
    q('[data-pic]').innerHTML=p?tile(p,all.indexOf(p)):s.dataset.opt!=null?'<span class="mute small">Optional</span>':'<span class="need">Required</span>';q('[data-plabel]').textContent=p?'Retake':'Take photo';s.classList.toggle('got',!!p);
    q('[data-pnote]').textContent=!p||!s.querySelector('[data-geo]')?'':p.gps?`GPS ${p.gps.lat}, ${p.gps.lon}, within about ${p.gps.acc} ft`:'No GPS on this photo. Retake it if you can.'});
  box.innerHTML=all.filter(p=>!inBox.includes(p)).map(p=>tile(p,all.indexOf(p))).join('');
  all.forEach(p=>purlOf(p.id).then(u=>{const im=el.querySelector(`[data-pimg="${CSS.escape(p.id)}"]`);if(im&&u)im.src=u}));
}
const base=FF.base=(j=cur)=>(((j&&j.date)||today())+' '+((j&&j.site)||'Job')).replace(/[^\w .-]+/g,'').trim();
async function send(files,title){
  try{if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files,title});return true}}catch(e){if(e.name==='AbortError')return false}
  files.forEach((f,k)=>setTimeout(()=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)},k*400));return true;
}
$('#photoBtn').addEventListener('click',async()=>{
  const out=[];for(const w of L()){let k=0;for(const p of w.photos||[]){k++;const b=await pget(p.id).catch(()=>null);if(b)out.push(new File([b],`${base()} ${nm(w)} ${k}${p.kind?' '+p.kind:''}.jpg`.replace(/[^\w .-]+/g,''),{type:'image/jpeg'}))}}
  if(!out.length)return msg('No photos yet',`Take a photo on a ${A.one} card first.`);out.length>1?FF.sendList('Send photos',out):send(out,base()+' photos');
});

/* ---------- back up and send ---------- */
/* Photos for the PDFs, made smaller so each saved PDF uses less cellular data */
const small=async b=>{const u=URL.createObjectURL(b),m=new Image();try{await new Promise((a,z)=>{m.onload=a;m.onerror=z;m.src=u})}finally{URL.revokeObjectURL(u)}const k=Math.min(1,1100/Math.max(m.naturalWidth,m.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(m.naturalWidth*k);c.height=Math.round(m.naturalHeight*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.75))};
FF.photos=async(j=cur)=>{const o=[];for(const w of j[A.list])for(const p of w.photos||[]){const b=await pget(p.id).catch(()=>null);if(b)o.push({bytes:await (await small(b).catch(()=>null)||b).arrayBuffer(),cap:[nm(w),p.kind,new Date(p.taken).toLocaleString([],{month:'numeric',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}),p.gps&&`GPS ${p.gps.lat}, ${p.gps.lon}`].filter(Boolean).join(' - ')})}return o};
FF.send=send;
/* Browsers often save only the first file from one tap, so each file gets its own Save button.
   all = {label, make} builds one file holding everything. */
FF.sendList=(title,files,all)=>{
  const share=!all&&navigator.canShare&&navigator.canShare({files});
  msg(title,`<div style="display:grid;gap:10px">${files.map((f,i)=>`<div class="row" style="flex-wrap:nowrap;justify-content:space-between"><span style="overflow-wrap:anywhere">${esc(f.label||f.name)}</span><button type="button" class="btn sm" style="flex:none" data-one="${i}" aria-label="Save ${esc(f.label||f.name)}">Save</button></div>`).join('')}</div><div class="small mute" id="sendNote" role="status" style="margin-top:10px;min-height:20px"></div>`,[['Close','']]);
  const note=t=>{const n=$('#sendNote');if(n)n.textContent=t};
  document.querySelectorAll('[data-one]').forEach(b=>b.onclick=async()=>{const f=files[+b.dataset.one];if(await send([f],f.name)){b.textContent='Saved ✓';note(f.name)}});
  if(all||share){const b=document.createElement('button');b.type='button';b.className='btn pri';b.textContent=all?all.label:'Send all together';
    b.onclick=async()=>{b.disabled=true;try{const F=all?[all.file]:files;if(await send(F,base()))note(all?all.file.name:`${files.length} files sent`)}finally{b.disabled=false}};$('#mFoot').appendChild(b)}
};FF.changed=()=>{touch();totals()};
const toURL=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(b)});
$('#backupBtn').addEventListener('click',async()=>{
  const btn=$('#backupBtn'),t=btn.textContent;btn.disabled=true;btn.textContent='Preparing…';
  try{
    const photos={};for(const w of L())for(const p of w.photos||[]){const b=await pget(p.id).catch(()=>null);if(b)photos[p.id]=await toURL(b)}
    const f=new File([JSON.stringify({app:A.tag,kind:'backup',savedAt:new Date().toISOString(),job:cur,photos})],`${base()} ${A.fileTag} backup.json`,{type:'application/json'});
    if(await send([f],f.name)){cur.backedUp=Date.now();persist();backupNote();msg('Backup saved','If you picked <b>Save to Files</b>, the backup is in the folder you chose. To restore it on any iPad, use <b>Open job or backup file</b> on the Jobs screen.')}
  }catch(e){msg('Backup failed','The backup file could not be made. Free up some storage and try again.')}finally{btn.disabled=false;btn.textContent=t}
});
$('#shareBtn').addEventListener('click',()=>{const F=A.files(cur);F.length>1?FF.sendList('Send files',F):send(F,base())});

/* ---------- jobs from the office ---------- */
function importJob(data){
  if(!data||typeof data!=='object')throw new Error('format');
  if(data.app&&data.app!==A.tag)return msg('That\'s for a different form',`This file or link was made for another field form, not ${esc(A.title)}.`),false;
  if(data.job){
    const j=data.job,ph=data.photos||{},n=Object.keys(ph).length;
    if(!Array.isArray(j[A.list]))throw new Error('format');
    const go=async()=>{let bad=0;for(const[id,u]of Object.entries(ph)){try{await pput(id,await(await fetch(u)).blob())}catch(e){bad++}}jobs[j.id]=j;persist();openJob(j.id);msg('Backup restored',`${esc(j.site)}: ${j[A.list].length} ${A.many}${n?`, ${n-bad} photo${n-bad===1?'':'s'}`:''}.${bad?` ${bad} photo${bad>1?'s':''} could not be restored.`:''}`)};
    const ex=jobs[j.id];
    if(ex&&hasEntries(ex))msg('Replace this job?',`This iPad already has <b>${esc(j.site)}</b> (last changed ${esc(new Date(ex.updated).toLocaleString())}). Replacing it puts the backup's entries and photos on this iPad.`,[['Cancel',''],['Replace with backup','danger',go]]);else go();
    return true;
  }
  if(!Array.isArray(data[A.list]))throw new Error('format');
  const same=k=>j=>String(j[k]||'')===String(data[k]||'');
  const ex=Object.values(jobs).find(j=>A.match.every(k=>same(k)(j)));
  if(ex&&!hasEntries(ex)){const j=mkJob(data);j.id=ex.id;j.created=ex.created;jobs[j.id]=j;persist();openJob(j.id);msg('Job updated','Nothing had been entered for this job yet, so it now matches the latest work order from the office.');return true}
  if(ex){const N=merge(ex,data);if(N.length)ex.updated=Date.now();persist();openJob(ex.id);msg('Job updated',N.length?'<b>All field entries were kept.</b> Changes from the office:<ul style="margin:8px 0 0;padding-left:20px">'+N.map(n=>`<li>${n}</li>`).join('')+'</ul>':'This job is already up to date. Field entries were not changed.');return true}
  const j=mkJob(data);jobs[j.id]=j;persist();openJob(j.id);return true;
}
/* Office data only. Never touches what the crew entered. */
function merge(j,data){
  const N=[],K=s=>String(s||'').trim().toUpperCase(),lab={address:'Address',due:'Due date',pm:'Project manager',siteNotes:'Site notes',...A.officeLabels};
  for(const k in lab)if(filled(data[k])&&String(data[k])!==String(j[k]??'')){N.push(k==='siteNotes'?'Site notes updated. Open <b>Site notes</b> to read them.':`${lab[k]}: ${esc(j[k])||'(blank)'} → ${esc(data[k])}`);j[k]=data[k]}
  const by={};j[A.list].forEach(w=>by[K(w.id)]=w);const inc=data[A.list]||[];
  inc.forEach(n=>{const w=by[K(n.id)];if(!w){j[A.list].push(mkItem(j,n));N.push(`Added <b>${esc(n.id)}</b>`);return}
    for(const k in A.officeItem)if(filled(n[k])&&String(n[k])!==String(w[k]??'')){N.push(`${esc(w.id)} ${A.officeItem[k]}: ${esc(w[k])||'(blank)'} → ${esc(n[k])}`);if(k==='lock'&&w.lockOk){w.lockActual=w.lock;w.lockOk=false}w[k]=n[k]}});
  const ids=new Set(inc.map(n=>K(n.id)));if(inc.length)j[A.list].filter(w=>w.id&&!ids.has(K(w.id))).forEach(w=>N.push(`${esc(w.id)} is no longer on the work order. It was left on this iPad so nothing entered is lost.`));
  return N;
}
$('#importFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{importJob(JSON.parse(await f.text()))}catch(x){msg('Could not open that file','It doesn\'t look like a job file from the office.')}});
async function fromQuery(q){
  if(!/^z[\w-]+$/.test(q))return false;
  if(typeof DecompressionStream==='undefined'){msg('Update this iPad','This job link needs iPadOS 16.4 or newer. Update the iPad, or ask the office for the job file instead.');return false}
  try{const b=q.slice(1).replace(/-/g,'+').replace(/_/g,'/'),bin=atob(b+'==='.slice((b.length+3)%4)),by=Uint8Array.from(bin,c=>c.charCodeAt(0));
    return importJob(JSON.parse(await new Response(new Blob([by]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()))}
  catch(e){msg('Link didn\'t work','That job link looks incomplete. Ask the office to send it again.');return false}
}
$('#pasteLink').addEventListener('click',()=>{
  msg('Paste job link','<p style="margin-top:0">Copy the job link from the office message, then paste it here.</p><textarea id="plink" aria-label="Job link" style="min-height:96px;font-size:14px;word-break:break-all"></textarea>',[['Cancel',''],['Open job','pri',()=>{const v=$('#plink').value.trim(),m=v.match(/\?(z[\w-]+)/);if(m)setTimeout(()=>fromQuery(m[1]),50);else setTimeout(()=>msg('No job link found','Paste the whole link. It starts with https:// and has a question mark in it.'),50)}]]);
});

/* ---------- signature ---------- */
const cv=$('#sig'),cx=cv.getContext('2d');let drawing=false;
function sigLoad(){const r=cv.getBoundingClientRect(),d=devicePixelRatio||1;if(r.width){cv.width=r.width*d;cv.height=r.height*d;cx.setTransform(d,0,0,d,0,0);cx.lineWidth=2.4;cx.lineCap='round';cx.lineJoin='round';cx.strokeStyle='#1f2617'}
  if(cur&&cur.sig){const im=new Image();im.onload=()=>cx.drawImage(im,0,0,r.width,r.height);im.src=cur.sig}$('#sigTxt').textContent=cur&&cur.sig?'Signed.':'Sign with your finger or Apple Pencil.';if(A.sigHint)$('#sigTxt').textContent+=' '+A.sigHint}
const pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{drawing=true;cv.setPointerCapture(e.pointerId);const[x,y]=pt(e);cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+.1,y+.1);cx.stroke()});
cv.addEventListener('pointermove',e=>{if(!drawing)return;const[x,y]=pt(e);cx.lineTo(x,y);cx.stroke()});
const end=()=>{if(!drawing)return;drawing=false;cur.sig=cv.toDataURL('image/png');$('#sigTxt').textContent='Signed.';touch();totals()};
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
$('#sigClear').addEventListener('click',()=>{cur.sig='';touch();sigLoad()});
let rsz;addEventListener('resize',()=>{clearTimeout(rsz);rsz=setTimeout(()=>{if(cur&&!$('#vJob').hidden)sigLoad()},200)});

/* signature in a pop-up, for custody handoffs. fields: [{k,l,v,t}] */
FF.askSig=(title,fields,ok,reuse)=>{
  msg(title,`${fields.map(x=>`<label class="f" style="margin-bottom:10px">${esc(x.l)}<input type="${x.t||'text'}" data-sf="${x.k}" value="${esc(x.v)}" autocomplete="off"></label>`).join('')}<canvas id="sig2" style="width:100%;height:190px;border:1.5px dashed var(--line);border-radius:12px;background:#fff;touch-action:none;display:block" aria-label="Sign here"></canvas><div class="need" id="sig2t" style="margin-top:6px;min-height:20px"></div>`,[]);
  const c=$('#sig2'),x=c.getContext('2d'),r=c.getBoundingClientRect(),d=devicePixelRatio||1;c.width=r.width*d;c.height=r.height*d;x.setTransform(d,0,0,d,0,0);x.lineWidth=2.4;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#1f2617';let on=false,ink=false;
  const q=e=>{const b=c.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  c.onpointerdown=e=>{on=ink=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...q(e))};c.onpointermove=e=>{if(on){x.lineTo(...q(e));x.stroke()}};c.onpointerup=c.onpointercancel=()=>on=false;
  const f=$('#mFoot'),add=(t,k,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn '+k;b.textContent=t;b.onclick=fn;f.appendChild(b)};
  add('Cancel','',()=>$('#dMsg').close());add('Clear','',()=>{x.clearRect(0,0,r.width,r.height);ink=false});
  if(reuse)add('Use my signature','',()=>{const m=new Image();m.onload=()=>{x.clearRect(0,0,r.width,r.height);const k=Math.min(r.width/m.width,r.height/m.height);x.drawImage(m,0,0,m.width*k,m.height*k);ink=true};m.src=reuse});
  add('Save','pri',()=>{if(!ink){$('#sig2t').textContent='Sign in the box first.';return}const v={};document.querySelectorAll('[data-sf]').forEach(i=>v[i.dataset.sf]=i.value.trim());const s=c.toDataURL('image/png');$('#dMsg').close();ok(v,s)});
};

/* ---------- print ---------- */
const pageCSS=document.head.appendChild(document.createElement('style'));let last=0;
FF.sig=()=>cur.sig?`<img class="sg" src="${cur.sig}" alt="signature">`:'<span style="display:inline-block;width:260px;border-bottom:1px solid #000">&nbsp;</span>';
FF.foot=()=>`<div class="pfoot"><img class="logo" src="../shared/logo.png" alt="Environmental Services by Larsen &amp; Associates, Inc."><span>1311 E. 25th St., Suite B, Lawrence, Kansas 66046 · 785-841-8707</span></div>`;
FF.photoPages=()=>{const F=L().flatMap(w=>(w.photos||[]).filter(p=>purl.has(p.id)).map(p=>`<figure><img src="${purl.get(p.id)}" alt=""><figcaption><b>${esc(nm(w))}</b>${p.kind?' · '+esc(p.kind):''} · ${esc(new Date(p.taken).toLocaleString([],{month:'numeric',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}))}</figcaption></figure>`));
  return F.length?FF.chunk(F,4).map(c=>`<div class="pp"><h1>Photo log: ${esc(cur.site)}${cur.siteCode?` (${esc(cur.siteCode)})`:''}</h1><div class="pg">${c.join('')}</div></div>`).join(''):''};
function build(i){last=i;const p=A.prints[i];pageCSS.textContent=`@page{size:letter ${p.orient};margin:.4in}`;$('#printOut').innerHTML=p.html(cur)}
V.addEventListener('click',e=>{
  const b=e.target.closest('[data-print]');if(!b)return;const i=+b.dataset.print,open=L().filter(w=>!A.done(w,cur)).map(nm);
  const go=async()=>{await Promise.all(L().flatMap(w=>(w.photos||[]).map(p=>purlOf(p.id))));build(i);await Promise.all([...$('#printOut').querySelectorAll('img')].map(m=>m.complete?0:new Promise(r=>{m.onload=m.onerror=r})));setTimeout(()=>window.print(),150)};
  const why=[open.length&&`Not finished: <b>${esc(open.join(', '))}</b>.`,!cur.staff&&`${A.staffLabel} is blank.`,!cur.sig&&'Not signed yet.'].filter(Boolean);
  why.length?msg('Print anyway?',why.join('<br>'),[['Go back',''],['Print anyway','pri',go]]):go();
});
addEventListener('beforeprint',()=>{if(cur)build(last)});

/* ---------- start ---------- */
load();setSave('');const q=location.search.slice(1);
renderJobs();if(window.FF_SAMPLE&&!Object.keys(jobs).length)importJob(window.FF_SAMPLE);if(q){history.replaceState(null,'',location.pathname);fromQuery(q)}
try{if(!window.FF_SAMPLE&&'serviceWorker'in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
};

/* ---------- small .xlsx writer (no library, so it works offline) ----------
   sheets: [{name, cols:[widths], merges:['A1:O1'], rows:{rowNumber:{A:[value,style], ...}}}]
   styles: 0 plain, 1 title, 2 header, 3 date, 4 date+time, 5 centred, 6 bold */
FF.xlsx=(sheets,fname)=>{
  const E=new TextEncoder(),T=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0}
  const crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^(c>>>8);return~c>>>0},x=s=>esc(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
  const colN=s=>[...s].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0);
  const sheet=s=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols>${s.cols.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${Object.keys(s.rows).map(Number).sort((a,b)=>a-b).map(r=>`<row r="${r}">${Object.keys(s.rows[r]).sort((a,b)=>colN(a)-colN(b)).map(c=>{const[v,st=0]=s.rows[r][c];if(v===''||v==null)return st?`<c r="${c}${r}" s="${st}"/>`:'';if(typeof v==='boolean')return`<c r="${c}${r}" s="${st}" t="b"><v>${+v}</v></c>`;return typeof v==='number'?`<c r="${c}${r}" s="${st}"><v>${v}</v></c>`:`<c r="${c}${r}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`}).join('')}</row>`).join('')}</sheetData>${(s.merges||[]).length?`<mergeCells count="${s.merges.length}">${s.merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>`:''}<pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.3" footer="0.3"/><pageSetup orientation="${s.orient||'landscape'}" fitToHeight="0"/></worksheet>`;
  const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',P='http://schemas.openxmlformats.org/package/2006',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',B='<border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border>';
  const F={'[Content_Types].xml':`${H}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
  '_rels/.rels':`${H}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml':`${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map((s,i)=>`<sheet name="${x(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,
  'xl/_rels/workbook.xml.rels':`${H}<Relationships xmlns="${P}/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
  'xl/styles.xml':`${H}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="m/d/yyyy"/><numFmt numFmtId="165" formatCode="m/d/yy\\ h:mm"/></numFmts><fonts count="3"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="14"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDBE1C0"/></patternFill></fill></fills><borders count="2">${B}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`};
  sheets.forEach((s,i)=>F[`xl/worksheets/sheet${i+1}.xml`]=sheet(s));
  const out=[],cd=[];let off=0;const le=(n,b)=>{const a=[];for(let i=0;i<b;i++)a.push(n>>>(8*i)&255);return a};
  for(const[n,t]of Object.entries(F)){const nb=E.encode(n),d=E.encode(t),h=[...le(20,2),...le(0x800,2),0,0,0,0,...le(0x21,2),...le(crc(d),4),...le(d.length,4),...le(d.length,4),...le(nb.length,2),0,0];
    out.push(new Uint8Array([0x50,0x4b,3,4,...h]),nb,d);cd.push(new Uint8Array([0x50,0x4b,1,2,...le(20,2),...h,0,0,0,0,0,0,0,0,0,0,...le(off,4)]),nb);off+=30+nb.length+d.length}
  const cl=cd.reduce((a,b)=>a+b.length,0),n=Object.keys(F).length;
  return new File([...out,...cd,new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...le(n,2),...le(n,2),...le(cl,4),...le(off,4),0,0])],fname,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
};
FF.serial=(date,time)=>{if(!date)return '';const[y,m,d]=date.split('-').map(Number);const n=Math.round(Date.UTC(y,m-1,d)/864e5)+25569;const t=mins(time);return t==null?n:n+t/1440};
}
