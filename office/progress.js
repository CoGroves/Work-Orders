/* Watch progress: a view-only list of the jobs crews are saving to SharePoint. Reads the small status files the iPad
   forms keep in Projects-Environmental > 0-Field Forms, as the person signed in. This page never writes anything. */
{
const DRIVE='b!GyacqwovJ0mcxb4XhpjhwoJnwDJldP1LtiDmWFNYCzNiJwJYnutpQqW0SDglMkOW',ROOT='01LPKKA5IBELNAQSC2ZFD34TEON633YDIY',DAYS=45,EVERY=60e3;
const $=(s,r=document)=>r.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pl=(n,w)=>n+' '+w+(n===1?'':'s'),link=u=>/^https:\/\//.test(u||'')?esc(u):'';
const day=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?`${+m[2]}/${+m[3]}/${m[1]}`:esc(s)};
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/60e3));return m<1?'just now':m<60?m+' min ago':m<1440?pl(Math.round(m/60),'hour')+' ago':pl(Math.round(m/1440),'day')+' ago'};
const when=t=>{const d=new Date(t),td=d.toDateString()===new Date().toDateString();return (td?'':d.toLocaleDateString()+' ')+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
const cache=new Map(),pics=new Map(),openIds=new Set();let on=false,busy=false,older=false,hidden=0,unread=0,at=0,note='',need=false,q='',shown='';
$('#progress').innerHTML=`<section class="card"><div class="pbar"><div role="status" id="pmsg"></div><div class="row"><button class="btn" id="pref">Refresh</button><button class="btn" id="pout">Sign out</button><button class="btn pri" id="pin">Sign in with Microsoft</button></div></div>
<input type="search" id="pq" placeholder="Find a site, crew member or KDHE ID" aria-label="Find a job" autocomplete="off"></section><div id="plist"></div>`;

async function kids(path){const o=[];let u=path;while(u){const r=await SP.g('GET',u);o.push(...(r.value||[]));u=r['@odata.nextLink']}return o}
async function load(){
  if(busy||!SP.who()){draw();return}busy=true;draw();
  try{let L=[];try{L=await kids(`/drives/${DRIVE}/items/${ROOT}:/${encodeURIComponent('0-Field Forms')}:/children?$top=200`)}catch(e){if(e.kind!=='missing')throw e}
    L=L.filter(x=>x.file!==undefined?/\.json$/i.test(x.name):false);const cut=Date.now()-DAYS*864e5,all=L.length;
    if(!older)L=L.filter(x=>!(Date.parse(x.lastModifiedDateTime)<cut));hidden=all-L.length;unread=0;
    const keep=new Set(L.map(x=>x.id));[...cache.keys()].forEach(k=>keep.has(k)||cache.delete(k));
    const todo=L.filter(x=>(cache.get(x.id)||{}).tag!==(x.cTag||x.eTag));
    for(let i=0;i<todo.length;i+=8)await Promise.all(todo.slice(i,i+8).map(async x=>{
      try{const r=await fetch(x['@microsoft.graph.downloadUrl'],{cache:'no-store'});if(!r.ok)throw 0;const s=await r.json();if(!Array.isArray(s.items))throw 0;cache.set(x.id,{tag:x.cTag||x.eTag,s})}catch(e){unread++}}));
    at=Date.now();note='';need=false}
  catch(e){need=e.kind==='signin';note=need?'Your sign-in ran out. Sign in again.':e.kind==='offline'?'No connection. Trying again shortly.':e.kind==='denied'?'This account can\'t open Projects-Environmental. Ask Colin for access.':e.kind==='busy'?'SharePoint is busy. Trying again shortly.':'SharePoint had a problem: '+e.message}
  busy=false;draw();openIds.forEach(photos)}

const fin=s=>s.total>0&&s.done>=s.total;
async function photos(id){const c=cache.get(id),s=c&&c.s;if(!s||!s.photos||!s.dir)return;const p=pics.get(id);if(p&&p.n===s.photos)return;pics.set(id,{n:s.photos,L:p&&p.L});
  try{const L=await kids(`/drives/${DRIVE}/items/${encodeURIComponent(s.dir)}:/Photos:/children?$expand=thumbnails&$top=200`);
    pics.set(id,{n:s.photos,L:L.map(x=>({name:x.name,url:x.webUrl,t:(((x.thumbnails||[])[0]||{}).medium||{}).url}))})}
  catch(e){pics.set(id,{n:-1,L:[],bad:true})}draw()}
function job(id,s){const o=openIds.has(id),pct=s.total?Math.round(s.done/s.total*100):0,bad=s.items.filter(x=>x.check).length,p=pics.get(id);
  const meta=[s.staff,s.date&&day(s.date),s.due&&'due '+(day(s.due)),s.siteCode&&'KDHE '+s.siteCode].filter(Boolean);
  return `<details class="pj" data-id="${esc(id)}" ${o?'open':''}><summary><div class="pt"><b>${esc(s.site||'Untitled job')}</b><span class="tag">${esc(s.form)}</span>${/^0-/.test(s.folder||'')?'<span class="tag t2">Test</span>':''}${bad?`<span class="tag t3">${bad} to check</span>`:''}${fin(s)&&!s.signed?'<span class="tag t3">Not signed</span>':''}</div>
  <div class="mute small">${meta.map(esc).join(' · ')}</div><div class="pp"><span class="bar"><i style="width:${pct}%"></i></span><span>${s.done} of ${s.total} ${esc(s.many)}</span></div>
  <div class="small">Last saved ${esc(when(s.sent))} (${ago(s.sent)})</div></summary>
  ${o?`<div class="pd"><ul>${s.items.map(x=>`<li class="${x.done?'d':''}"><span class="k" aria-hidden="true">${x.done?'✓':''}</span><div><b>${esc(x.id)}</b> <span class="small">${x.done?'Done':'Not finished'}</span>${x.check?' <span class="tag t3">Check</span>':''}<div class="mute small">${esc(x.sum)}</div></div></li>`).join('')}</ul>
  <p class="small"><b>Signature:</b> ${s.signed?'signed':'not signed yet'}${s.photosWaiting?` · <b>${pl(s.photosWaiting,'photo')} still on the iPad</b>`:''}</p>${s.notes?`<div class="nt"><b class="small">Crew notes</b><br>${esc(s.notes)}</div>`:''}
  ${s.photos?`<div class="ph">${p&&p.L?p.L.map(x=>`<a href="${link(x.url)}" target="_blank" rel="noopener" title="${esc(x.name)}">${link(x.t)?`<img src="${link(x.t)}" alt="${esc(x.name)}" loading="lazy">`:''}<span>${esc(x.name.replace(/\.jpg$/i,''))}</span></a>`).join('')+(p.bad?'<span class="mute small">Photos could not be loaded.</span>':''):'<span class="mute small">Loading photos…</span>'}</div>`:'<p class="mute small">No photos saved yet.</p>'}
  ${link(s.url)?`<p><a class="btn" href="${link(s.url)}" target="_blank" rel="noopener">Open the job folder in SharePoint</a></p>`:''}</div>`:''}</details>`}
function draw(){
  const w=SP.who();$('#pin').hidden=!!w&&!need;$('#pout').hidden=!w;$('#pref').hidden=!w||need;$('#pref').disabled=busy;$('#pq').hidden=!w||!cache.size;
  $('#pmsg').innerHTML=!w?`<b>${note?esc(note):'Sign in to see the jobs in the field'}</b><br><span class="mute small">Use your Larsen Microsoft account.</span>`:`<b>${note?esc(note):at?'Updated '+esc(when(at)):'Loading jobs…'}</b><br><span class="mute small">Checks again every minute. iPads save after each finished well or boring and every 15 minutes. ${esc(w.email||w.name||'')}</span>`;
  let h='';if(w&&at){const T=q.toLowerCase().split(/\s+/).filter(Boolean),J=[...cache].map(([id,c])=>[id,c.s]).filter(([,s])=>{const t=[s.site,s.siteCode,s.staff,s.address,s.form,s.folder].join(' ').toLowerCase();return T.every(x=>t.includes(x))}).sort((a,b)=>b[1].sent-a[1].sent);
    const G=[['Working now',J.filter(([,s])=>!fin(s)&&Date.now()-s.sent<12*36e5)],['Not finished',J.filter(([,s])=>!fin(s)&&!(Date.now()-s.sent<12*36e5))],['Finished',J.filter(([,s])=>fin(s))]].filter(g=>g[1].length);
    h=G.map(([t,L])=>`<section class="card"><h2>${t} <span class="mute">(${L.length})</span></h2>${L.map(x=>job(...x)).join('')}</section>`).join('')||`<section class="card"><p class="mute" style="margin:0">${q?'No job matches that search.':'No jobs yet. One shows up here the first time an iPad saves it to SharePoint.'}</p></section>`;
    if(unread)h+=`<p class="mute small">${pl(unread,'job')} could not be read this time.</p>`;
    if(hidden||older)h+=`<p><button class="btn" id="pold">${older?`Only show the last ${DAYS} days`:`Show ${pl(hidden,'older job')}`}</button></p>`}
  if(h===shown)return;shown=h;const f=(document.activeElement&&document.activeElement.closest('.pj')||{dataset:{}}).dataset.id;$('#plist').innerHTML=h;
  if(f){const x=[...document.querySelectorAll('.pj')].find(e=>e.dataset.id===f);if(x)$('summary',x).focus({preventScroll:true})}}
$('#plist').addEventListener('click',e=>{if(e.target.closest('#pold')){older=!older;load();return}const s=e.target.closest('summary');if(!s)return;e.preventDefault();const id=s.parentNode.dataset.id;openIds.has(id)?openIds.delete(id):openIds.add(id);draw();photos(id)});
$('#pq').oninput=e=>{q=e.target.value;draw()};$('#pref').onclick=load;
$('#pin').onclick=()=>SP.signIn().catch(()=>{note='Could not reach Microsoft. Check your connection.';draw()});
$('#pout').onclick=()=>{SP.signOut();cache.clear();pics.clear();openIds.clear();at=0;note='';need=false;draw()};
/* ---------- the two halves of the page ---------- */
function view(p,push){on=p;$('#app').hidden=p;$('#progress').hidden=!p;document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.v==='p')===p));document.title=p?'Field Office: watch progress':'Field Office: send jobs to the crew';if(push)history.replaceState(null,'',p?'#progress':location.pathname);if(p){draw();load()}}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>view(b.dataset.v==='p',true));
setInterval(()=>{if(on&&!document.hidden&&!need)load()},EVERY);document.addEventListener('visibilitychange',()=>{if(on&&!document.hidden&&!need&&Date.now()-at>EVERY)load()});
(async()=>{let p=location.hash==='#progress';try{if(await SP.finish())p=true}catch(e){p=true;note='Sign-in didn\'t finish. '+e.message}view(p,p)})();
}
