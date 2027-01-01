/* Copies each job to SharePoint while the crew works: Projects-Environmental > site > Field Notes > job folder.
   Goes up when an item is finished and every 15 minutes if anything changed. The iPad copy is always saved first,
   so no signal or an expired sign-in never stops the crew. Needs core.js (FF.start already called) and sp.js. */
if(!window.FF_SAMPLE)(()=>{
const {A,esc}=FF,$=s=>document.querySelector(s),EVERY=15*60e3,RETRY=60e3,SETTLE=20e3,CODE=/[A-Z]\d-\d{3}-\d{5}/g,HUB='0-Field Forms';
/* where Projects-Environmental is */
const DRIVE='b!GyacqwovJ0mcxb4XhpjhwoJnwDJldP1LtiDmWFNYCzNiJwJYnutpQqW0SDglMkOW',ROOT='01LPKKA5IBELNAQSC2ZFD34TEON633YDIY';
const live=j=>j.live||(j.live={}),t12=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),plural=(n,w)=>n+' '+w+(n===1?'':'s');
const HOLD='larsen-hold-photos:'+A.tag,held=()=>{try{return localStorage.getItem(HOLD)==='1'}catch(e){return false}};
const pics=j=>j[A.list].flatMap(w=>(w.photos||[]).map(p=>({w,p}))),unsent=j=>pics(j).filter(x=>!(live(j).ph||{})[x.p.id]);
/* Saved PDF names by key. They stay the same for the whole job, even if the date or site name is corrected later. */
const names=l=>l.fn||(l.fn=l.fp?{'':l.fp}:{}),signs=j=>(j.sig?1:0)+(A.signs?A.signs(j):0);
const doneIds=j=>j[A.list].filter(w=>A.done(w,j)).map(w=>w.id||'?');
const changed=j=>!(live(j).sent>=j.updated),pending=j=>changed(j)||(!held()&&unsent(j).length>0)||(live(j).pdf||[]).length>0;
let sending=null,step='',needSign=false,offline=false,problem={},nextTry=0,first={},urgent=new Set();

/* ---------- finding the site's folder ---------- */
async function site(j){const l=live(j);if(l.site)return l.site;
  const codes=(String(j.siteCode||'').toUpperCase().match(CODE))||[],S=await SP.sites();
  const hit=S.filter(x=>codes.some(c=>x.name.toUpperCase().includes(c)));
  if(hit.length===1)return l.site={id:hit[0].id,name:hit[0].name};
  throw Object.assign(new Error('pick'),{kind:'pick',list:hit.length?hit:S,why:hit.length?`${hit.length} site folders have this KDHE ID. Pick the right one.`:codes.length?`No site folder has KDHE ID ${codes.join(' or ')}. Pick the site's folder.`:'This job has no KDHE site code. Pick the site\'s folder.'})}
/* One folder per job. If another iPad already made one with this name, use the next number so nothing is overwritten. */
async function dir(j){const l=live(j);if(l.dir)return l.dir;const s=await site(j),fn=await SP.folder(s.id,'Field Notes'),tag=`Job data ${j.id}.json`,nameOf=`${j.date||FF.today()} ${A.title}`;
  for(let n=1;n<30;n++){const d=await SP.folder(fn.id,nameOf+(n>1?` (${n})`:'')),k=(await SP.g('GET',`/drives/${DRIVE}/items/${d.id}/children?$select=name&$top=200`)).value||[];
    if(!k.some(x=>/^Job data .+\.json$/.test(x.name))||k.some(x=>x.name===tag)){await SP.put(d.id,tag,json({id:j.id}));l.dir={id:d.id,url:d.webUrl||''};FF.persist();return l.dir}}
  throw new Error('Too many folders for this job today.')}
const json=o=>new Blob([JSON.stringify(o)],{type:'application/json'});
const copy=j=>{const c={...j};delete c.live;return c};
const status=(j,l,left)=>({v:1,app:A.tag,form:A.title,id:j.id,site:j.site,siteCode:j.siteCode,address:j.address,date:j.date,staff:j.staff,due:j.due,event:j.event||'',one:A.one,many:A.many,done:doneIds(j).length,total:j[A.list].length,signed:!!j.sig,
  items:j[A.list].map(w=>({id:FF.name(w),done:!!A.done(w,j),check:A.checks(w,j).some(c=>c.ok===false),sum:A.sum(w,j)})),notes:j.obs||'',photos:Object.keys(l.ph||{}).length,photosWaiting:left,folder:l.site.name,url:l.dir.url,dir:l.dir.id,by:(SP.who()||{}).email,started:j.created,updated:j.updated,sent:Date.now()});

/* ---------- sending ---------- */
/* Highest photo number already in the folder for each item, so a restored job never writes over earlier photos. */
async function used(pd){const o={};let u=`/drives/${DRIVE}/items/${pd}/children?$select=name&$top=200`;while(u){const r=await SP.g('GET',u);(r.value||[]).forEach(x=>{const m=/^(.+?) (\d+)(?: [^\d]*)?\.jpg$/.exec(x.name);if(m)o[m[1]]=Math.max(o[m[1]]||0,+m[2])});u=r['@odata.nextLink']}return o}
async function send(j){
  const l=live(j),stamp=j.updated,ids=doneIds(j),signed=signs(j);let busyFile='';
  step='Saving entries';paint();const d=await dir(j);
  await SP.put(d.id,`Job data ${j.id}.json`,json({app:A.tag,kind:'backup',savedAt:new Date().toISOString(),job:copy(j),photos:{}}));
  for(const f of A.files(j)){l.xl=l.xl||f.name;try{await SP.put(d.id,l.xl,f,f.type)}catch(e){if(e.kind!=='locked')throw e;busyFile=l.xl}}
  /* PDFs the crew made by hand go first, so an automatic one made from newer entries is never replaced by an older one. */
  for(const n of [...(l.pdf||[])]){const b=await FF.pget('pdf:'+j.id+':'+n).catch(()=>null);if(b)await SP.put(d.id,n,b,'application/pdf');l.pdf=l.pdf.filter(x=>x!==n);FF.persist();FF.pdel('pdf:'+j.id+':'+n)}
  /* The forms make their PDFs by themselves once signed, and again when something changes. A PDF made by hand before
     signing is kept up to date too. A.pdfs lists [key, label, ready, make]. One that fails never stops the others. */
  const T=A.pdfs?A.pdfs(j,!held()):A.auto?[['','Signed PDF',true,()=>A.auto(j,!held())]]:[],fn=names(l),fk=l.fk=l.fk||{},key=[stamp,held()].join(),bad=[];
  for(const[k,label,ready,make]of T){if(!(fn[k]||(j.sig&&ready))||fk[k]===key)continue;
    step='Making the PDFs';paint();let f=null;try{f=await make()}catch(e){console.error(e)}
    if(!f){bad.push(label);continue}
    fn[k]=fn[k]||f.name;step='Saving the PDFs';paint();await SP.put(d.id,fn[k],f,f.type);fk[k]=key;FF.persist()}
  l.bad=bad;
  const hub=await SP.folder(ROOT,HUB),tell=()=>SP.put(hub.id,`${j.id}.json`,json(status(j,l,unsent(j).length)));
  await tell();
  if(!busyFile){l.sent=stamp;l.done=ids;l.sg=signed}l.last=Date.now();FF.persist();
  const U=held()?[]:unsent(j);let k=0;
  if(U.length){const pd=l.pics||(l.pics=(await SP.folder(d.id,'Photos')).id);l.ph=l.ph||{};if(!l.pn)l.pn=await used(pd);
    for(const{w,p}of U){step=`Sending photo ${++k} of ${U.length}`;paint();const b=await FF.pget(p.id).catch(()=>null);if(!b){l.ph[p.id]='missing';continue}
      const n=SP.clean(FF.name(w)),old=(p.was||[]).find(x=>String(l.ph[x]||'').startsWith(n+' ')),i=(l.pn[n]||0)+1,name=old?l.ph[old]:SP.clean(`${n} ${i}${p.kind?' '+p.kind:''}`)+'.jpg';await SP.put(pd,name,b,'image/jpeg');
      /* a retake writes over the photo it replaced */
      if(old)delete l.ph[old];else l.pn[n]=i;l.ph[p.id]=name;FF.persist()}
    await tell()}
  if(busyFile)throw Object.assign(new Error('locked'),{kind:'locked'});
}
async function run(j){
  if(sending||!SP.who())return;sending=j.id;delete problem[j.id];paint();
  try{await send(j);needSign=offline=false;urgent.delete(j.id);nextTry=0}
  catch(e){const k=e.kind;nextTry=Date.now()+RETRY;if(k==='offline'||k==='busy')offline=true;else if(k==='signin')needSign=true;else problem[j.id]=k==='pick'?e:k==='locked'?{text:'Someone has the Excel copy open. It will update after they close it.'}:k==='denied'?{text:'SharePoint would not let this account save to that folder. Tell the office.'}:{text:'SharePoint had a problem: '+e.message};if(!k)console.error(e)}
  finally{sending=null;step='';paint()}
}
/* Decide what is due. Checked every few seconds, and when signal or the app comes back. */
function due(j){const l=live(j);if(l.off||!FF.hasEntries(j)||!pending(j)||(problem[j.id]&&problem[j.id].kind==='pick'))return false;if(urgent.has(j.id))return true;
  const old=l.done||[],fresh=doneIds(j).some(i=>!old.includes(i));if(fresh&&changed(j)&&Date.now()-j.updated>SETTLE)return true;
  if(signs(j)>+(l.sg||0)&&changed(j)&&Date.now()-j.updated>SETTLE)return true;
  const from=l.last||(first[j.id]=first[j.id]||Date.now());return Date.now()-from>=EVERY}
function tick(){if(!sending&&SP.who()&&!needSign&&Date.now()>=nextTry){const j=Object.values(FF.jobs()).find(due);if(j){run(j);return}}paint()}
const now=j=>{urgent.add(j.id);nextTry=0;if(problem[j.id]&&problem[j.id].kind!=='pick')delete problem[j.id];tick()};

/* ---------- what the crew sees ---------- */
const css=document.createElement('style');css.textContent='.lv{display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;margin-bottom:16px}.lv>div{flex:1 1 260px;min-width:0}.lv b{font-size:16px}.lv p{margin:2px 0 0;font-size:15px;overflow-wrap:anywhere}.lv .g{color:var(--ok)}.lv .w{color:var(--warn)}.lvl{display:grid;gap:8px;max-height:46vh;overflow:auto;margin-top:10px}.lvl button{text-align:left;min-height:48px;white-space:normal;line-height:1.25;padding:8px 14px}';document.head.appendChild(css);
let shown='';
function say(j){const l=live(j),w=unsent(j).length,ph=w?` ${plural(w,'photo')} waiting${held()?' (photos are on hold)':''}.`:'';
  if(l.off)return['Not saving this job to SharePoint','It is only on this iPad.','w'];
  if(sending===j.id)return[step+'…','Keep the form open.',''];
  if(!SP.who())return['Not signed in to SharePoint','Everything still saves on this iPad. Sign in so the office gets a copy.','w'];
  if(needSign)return['Sign in again','Your sign-in ran out. Nothing is lost: it will go up after you sign in.','w'];
  const p=problem[j.id];if(p)return p.kind==='pick'?['Pick the site folder',p.why,'w']:['Not saved to SharePoint yet',p.text+ph,'w'];
  if(!FF.hasEntries(j))return['Ready to save to SharePoint','It starts after the first entry.',''];
  if(offline&&pending(j))return['No signal','Kept on this iPad. It will go up by itself when signal is back and the form is open.'+ph,'w'];
  if(!pending(j))return[`Saved to SharePoint at ${t12(l.last)}`,(l.site?l.site.name:'')+(w?'.'+ph:'')+((l.bad||[]).length?`. Could not make: ${l.bad.join(', ')}. Use ${A.pdfs?'Make PDFs':'Print / Save PDF'}.`:''),'g'];
  return[l.last?`Last saved to SharePoint at ${t12(l.last)}`:'Not in SharePoint yet',(changed(j)?`New entries go up when you finish a ${A.one}, or by ${t12((l.last||first[j.id]||Date.now())+EVERY)}.`:'')+ph,'']}
function paint(){const j=FF.cur(),inJob=!!j&&!$('#vJob').hidden,o=inJob?say(j):null,wh=SP.who(),wait=Object.values(FF.jobs()).filter(x=>!live(x).off&&FF.hasEntries(x)&&pending(x)).length;
  const key=JSON.stringify([inJob&&j.id,o,wh,needSign,wait,sending,held()]);if(key===shown)return;shown=key;
  if(inJob){const p=problem[j.id],pick=p&&p.kind==='pick'&&!live(j).off,sg=(!wh||needSign)&&!live(j).off;
    $('#liveCard').innerHTML=`<section class="card lv"><div role="status"><b class="${o[2]}">${esc(o[0])}</b><p class="mute">${esc(o[1])}</p></div>${sg?'<button type="button" class="btn sm pri" data-lv="in">Sign in</button>':pick?'<button type="button" class="btn sm pri" data-lv="pick">Pick folder</button>':live(j).off?'<button type="button" class="btn sm" data-lv="on">Turn on</button>':`<button type="button" class="btn sm" data-lv="now" ${sending||!FF.hasEntries(j)?'disabled':''}>Save now</button>`}<button type="button" class="btn sm" data-lv="more" aria-label="SharePoint options">Options</button></section>`}
  $('#liveTop').innerHTML=`<section class="card lv"><div role="status"><b class="${wh&&!needSign?'g':'w'}">${wh?needSign?'Sign in to SharePoint again':'Signed in to SharePoint':'Not signed in to SharePoint'}</b><p class="mute">${wh?esc(wh.email||wh.name):'Everything still saves on this iPad. Sign in so jobs also go to the office.'}${wait?` · ${plural(wait,'job')} with changes to send`:''}</p></div>${wh&&!needSign?'<button type="button" class="btn sm" data-lv="out">Sign out</button>':'<button type="button" class="btn sm pri" data-lv="in">Sign in</button>'}</section>`}
function pick(j){const p=problem[j.id];if(!p||p.kind!=='pick')return;
  FF.msg('Pick the site folder',`<p style="margin:0">${esc(p.why)}</p>${p.list.length>8?'<input type="text" id="lvq" placeholder="Search by site name or KDHE ID" autocomplete="off" style="margin-top:10px">':''}<div class="lvl" id="lvl"></div>`,[['Cancel','']]);
  const draw=()=>{const q=(($('#lvq')||{}).value||'').toLowerCase().split(/\s+/).filter(Boolean),L=p.list.filter(x=>q.every(t=>x.name.toLowerCase().includes(t)));$('#lvl').innerHTML=L.slice(0,60).map(x=>`<button type="button" class="btn" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')||'<span class="mute">No folder matches.</span>';
    $('#lvl').querySelectorAll('button').forEach(b=>b.onclick=()=>{const x=p.list.find(y=>y.id===b.dataset.id);live(j).site={id:x.id,name:x.name};delete problem[j.id];FF.persist();$('#dMsg').close();now(j)})};
  if($('#lvq'))$('#lvq').oninput=draw;draw()}
function options(j){const l=live(j);FF.msg('SharePoint options',`<div style="display:grid;gap:10px">
  <label class="chk"><input type="checkbox" id="lvh" ${held()?'checked':''}> Hold photos on this iPad (saves cellular data)</label>
  <label class="chk"><input type="checkbox" id="lvo" ${l.off?'checked':''}> Practice job: don't save it to SharePoint</label></div>
  <p class="small mute" style="margin:12px 0 0">${l.site?`Saves to <b>${esc(l.site.name)}</b> &gt; Field Notes.`:'Saves to the site\'s Field Notes folder.'} ${plural(Object.keys(l.ph||{}).length,'photo')} sent, ${unsent(j).length} waiting.</p>`,[['Done','pri']]);
  $('#lvh').onchange=e=>{try{localStorage.setItem(HOLD,e.target.checked?'1':'0')}catch(x){}paint()};$('#lvo').onchange=e=>{l.off=e.target.checked;FF.persist();paint()}}
const signin=j=>{FF.persist();try{sessionStorage.setItem('larsen-back',j?j.id:'')}catch(x){}SP.signIn().catch(()=>FF.msg('No signal','Signing in needs signal. Everything still saves on this iPad.'))};
/* Opening a job while signed out: say so, because the office sees nothing until someone signs in. Skipped with no signal
   (signing in can't work then) and for practice jobs. Waits for any other message to be closed first. */
let asked=0;
async function remind(){const j=FF.cur(),n=++asked,still=()=>n===asked&&FF.cur()===j&&!$('#vJob').hidden;if(!j||live(j).off||navigator.onLine===false)return;
  if(SP.who()&&!needSign){try{await SP.token()}catch(e){if(e.kind!=='signin')return;needSign=true;paint()}}
  if(SP.who()&&!needSign)return;
  const show=()=>{if(!still()||live(j).off||(SP.who()&&!needSign))return;if(document.querySelector('dialog[open]')){setTimeout(show,500);return}
    FF.msg('You\'re not signed in',`<p style="margin:0">${needSign?'Your SharePoint sign-in ran out.':'This form isn\'t signed in to SharePoint.'} The office can't see this job until you sign in.</p><p class="mute" style="margin:10px 0 0">You can still fill it out. Everything saves on this iPad and goes up after you sign in.</p>`,[['Not now',''],['Sign in','pri',()=>signin(j)]])};
  setTimeout(show,500)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lv],[data-next]');if(!b)return;const j=FF.cur(),d=b.dataset.lv;
  if(b.dataset.next!=null){if(j&&changed(j)){const old=live(j).done||[];if(doneIds(j).some(i=>!old.includes(i)))setTimeout(()=>now(j),400)}return}
  if(d==='in')signin(j);
  else if(d==='out')FF.msg('Sign out of SharePoint?','Jobs stay on this iPad, but new entries won\'t go to the office until someone signs in.',[['Cancel',''],['Sign out','danger',()=>{SP.signOut();paint()}]]);
  else if(d==='now')now(j);else if(d==='pick')pick(j);else if(d==='more')options(j);else if(d==='on'){live(j).off=false;FF.persist();now(j)}});
FF.live={now,site,at:id=>`/drives/${DRIVE}/items/${id}`,ask:(j,e)=>{if(!live(j).off){problem[j.id]=e;paint()}},pdfs:async(j,F)=>{const l=live(j);if(l.off)return;const fn=names(l),fk=l.fk=l.fk||{};for(const f of F){try{const n=fn[f.key]||f.name;await FF.pput('pdf:'+j.id+':'+n,new Blob([await f.arrayBuffer()],{type:'application/pdf'}));l.pdf=[...new Set([...(l.pdf||[]),n])];if(f.key){fn[f.key]=n;fk[f.key]=[j.updated,held()].join()}}catch(e){}}FF.persist();now(j)}};
FF.shown=v=>{shown='';paint();v==='job'?remind():asked++};
const wake=()=>setTimeout(()=>{nextTry=0;tick()},1200);
addEventListener('online',wake);addEventListener('pageshow',wake);document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});setInterval(tick,5000);
(async()=>{paint();try{if(await SP.finish()){needSign=false;let id='';try{id=sessionStorage.getItem('larsen-back');sessionStorage.removeItem('larsen-back')}catch(e){}if(id&&FF.jobs()[id])FF.open(id)}}
  catch(e){FF.msg('Sign-in didn\'t finish',esc(e.message)+' Everything is still saved on this iPad.')}shown='';paint();tick();if(!$('#vJob').hidden)remind()})();
})();
