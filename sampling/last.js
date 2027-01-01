/* Shows the "10 ft away" photo from the last visit at the top of each well, so the crew can find it.
   Looks in this iPad's other jobs, then in the site's Field Notes folders in SharePoint, and keeps a copy on the iPad
   so it still shows with no signal. Nothing is written to SharePoint here. Needs core.js, sp.js and live.js. */
if(!window.FF_SAMPLE)(()=>{
const KIND='Location',DIR=/^(\d{4}-\d\d-\d\d) Groundwater Sampling(?: \(\d+\))?$/,PHOTO=new RegExp(`^(.+?) (\\d+) ${KIND}\\.jpg$`,'i'),DAY=864e5,BACK=10;
const {esc,fmtDate}=FF,key=s=>SP.clean(String(s||'')).toUpperCase(),live=j=>j.live||(j.live={}),state={};
const ids=j=>[...new Set(j.wells.map(w=>key(w.id)).filter(Boolean))],when=j=>j.date||FF.today();
const same=(a,b)=>a.siteCode&&b.siteCode?key(a.siteCode)===key(b.siteCode):!!a.site&&key(a.site)===key(b.site);
const pages=async u=>{const o=[];while(u){const r=await SP.g('GET',u);o.push(...(r.value||[]));u=r['@odata.nextLink']}return o};
/* Downloads from the short-lived link SharePoint lists with each file. The link already carries the permission, so no sign-in is sent. */
async function file(url){const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw new Error('Download error '+r.status);return await r.blob()}catch(e){if(/^Download/.test(e.message))throw e;throw Object.assign(new Error('No signal'),{kind:'offline'})}finally{clearTimeout(t)}}
const none=e=>{if(e.kind==='missing')return[];throw e};

/* keep one copy per well, and only ever swap it for a newer visit */
async function keep(j,k,date,src,get){
  const L=live(j).visit||(live(j).visit={}),r=L[k];if(r&&r.date>=date&&await FF.pget(r.k).catch(()=>null))return;
  const b=await get();if(!b||!FF.jobs()[j.id])return;const id=`last:${j.id}:${k}`;await FF.pdel(id);await FF.pput(id,b);L[k]={k:id,date,src};FF.persist();show(j);
}
async function onPad(j){
  for(const o of Object.values(FF.jobs()))if(o!==j&&same(o,j))for(const w of o.wells){const d=w.date||when(o),p=FF.shotOf(w,KIND),k=key(w.id);
    if(p&&d<when(j)&&ids(j).includes(k))await keep(j,k,d,p.id,()=>FF.pget(p.id))}
}
async function online(j){
  const s=await FF.live.site(j),own=(live(j).dir||{}).id,want=new Set(ids(j));
  const F=(await pages(`${FF.live.at(s.id)}:/Field%20Notes:/children?$select=id,name,folder&$top=200`).catch(none)).map(x=>({id:x.id,d:(DIR.exec(x.name)||[])[1]})).filter(x=>x.d&&x.d<when(j)&&x.id!==own).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,BACK);
  for(const f of F){if(!want.size)break;const best={};
    for(const x of await pages(`${FF.live.at(f.id)}:/Photos:/children?$top=200`).catch(none)){const m=PHOTO.exec(x.name),k=m&&key(m[1]);if(k&&want.has(k)&&(!best[k]||+m[2]>best[k].n))best[k]={n:+m[2],x}}
    for(const k in best){const x=best[k].x;await keep(j,k,f.d,x.id+':'+(x.eTag||''),()=>x['@microsoft.graph.downloadUrl']?file(x['@microsoft.graph.downloadUrl']):null);want.delete(k)}}
}
/* ---------- when to look: a job is opened, a well ID is added, or a day has gone by ---------- */
const sig=j=>ids(j).sort().join('|')+'@'+when(j),fresh=j=>{const a=live(j).looked;return !!a&&a.sig===sig(j)&&Date.now()-a.t<DAY};
let busy=false;
async function tick(){
  if(busy)return;const c=FF.cur(),T=Date.now();
  const j=[c,...Object.values(FF.jobs()).filter(x=>x!==c&&!x.sig)].find(x=>{if(!x||!ids(x).length||T-x.updated<3000&&state[x.id])return false;const s=state[x.id]||{};return s.pad!==sig(x)||(!fresh(x)&&!!SP.who()&&T>=(s.next||0)&&!(s.why==='pick'&&!live(x).site))});
  if(!j)return;busy=true;const s=state[j.id]=state[j.id]||{};
  try{const g=sig(j);if(s.pad!==g){await onPad(j);s.pad=g}
    if(!fresh(j)&&SP.who()&&navigator.onLine!==false){s.why='looking';show(j);await online(j);live(j).looked={t:Date.now(),sig:g};s.why='';FF.persist()}}
  catch(e){s.next=e.kind==='pick'?0:Date.now()+60e3;s.why=e.kind||'other';if(e.kind==='pick'&&FF.cur()===j)FF.live.ask(j,e);if(!e.kind)console.error(e)}
  finally{busy=false;show(j)}
}
/* ---------- the box at the top of each well ---------- */
function paint(w,j,el){
  const box=el.querySelector('[data-last]');if(!box)return;const r=(live(j).visit||{})[key(w.id)],s=state[j.id]||{};
  const say=r?'':!key(w.id)?'Enter the well ID first.':fresh(j)?'No photo from an earlier visit yet.':!SP.who()||s.why==='signin'?'Sign in to SharePoint to see it.':s.why==='pick'?'Pick the site folder at the top of this job to see it.':s.why==='looking'?'Looking…':navigator.onLine===false||s.why==='offline'?'No signal. It loads when signal is back.':s.why&&s.why!=='busy'?'Could not load it. It will try again.':'Looking…';
  const k=r?r.k+r.src:say;if(box.dataset.k===k&&box.firstChild)return;box.dataset.k=k;
  box.innerHTML=`<b>Last visit</b><small>${r?esc(fmtDate(r.date))+'. Tap to enlarge.':'The 10 ft photo from the last trip.'}</small><div class="pic">${r?`<button type="button" class="v" style="all:unset;cursor:pointer;width:100%" data-pview="${esc(r.k)}" aria-label="View the photo from the last visit"><img alt="${esc(w.id)} on the last visit"></button>`:`<span class="mute small">${say}</span>`}</div>`;
  if(r)FF.purl(r.k).then(u=>{const m=box.querySelector('img');if(u){if(m)m.src=u}else{delete live(j).visit[key(w.id)];delete live(j).looked;state[j.id]={};box.dataset.k='';paint(w,j,el)}});
}
const show=j=>{if(FF.cur()===j)j.wells.forEach((w,i)=>{const el=document.querySelector(`.well[data-i="${i}"]`);if(el)paint(w,j,el)})};
FF.last=paint;
const was=FF.shown;FF.shown=v=>{was&&was(v);const s=v==='job'&&state[FF.cur().id];if(s&&s.why==='pick')s.why='';if(s)s.next=0;setTimeout(tick,300)};
addEventListener('online',()=>{for(const k in state)state[k].next=0;setTimeout(tick,1500)});setInterval(tick,3000);
if(FF.cur())show(FF.cur());tick();
})();
