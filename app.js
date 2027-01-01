/* Well Abandonment form - app logic (Environmental Services by Larsen & Associates, Inc.)
   Several chats edit this file. Start from the copy on the live site, never a saved one. The window.FF part near the end,
   and the scripts and liveTop/liveCard boxes in index.html, save jobs to SharePoint: keep them. */
{
/* ---------- storage ---------- */
const KEY='wa.jobs.v1';
let jobs={}, cur=null, saveTimer=null;
function load(){try{jobs=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){jobs={}}}
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify(jobs));setSave('Saved on iPad ✓')}
  catch(e){setSave('⚠ Not saved: storage full or blocked')}
}
function touch(){if(!cur)return;cur.updated=Date.now();setSave('Saving…');clearTimeout(saveTimer);saveTimer=setTimeout(persist,300)}
function setSave(t){document.getElementById('saveState').textContent=t}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}

/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(v);return isNaN(n)?null:n};
const fmt=n=>n==null?'':(Math.round(n*100)/100).toString();
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const nowTime=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const COVERS=[['S','Soil'],['G','Gravel'],['C','Concrete'],['A','Asphalt']];
function coverFromSurface(s){s=(s||'').toLowerCase();if(/concrete/.test(s))return'C';if(/asphalt/.test(s))return'A';if(/gravel/.test(s))return'G';if(/grass|soil|dirt/.test(s))return'S';return''}
function iv(a,b){a=num(a);b=num(b);if(a==null&&b==null)return'';if(b==null||a===b)return fmt(a);return fmt(a)+'–'+fmt(b)}
function fmtDate(s){if(!s)return'';const[y,m,d]=s.split('-');return m+'.'+d+'.'+y.slice(2)}
function fmtTime(t){if(!t)return'';let[h,m]=t.split(':').map(Number);const ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+String(m).padStart(2,'0')+' '+ap}

const CASING_MATS=['Schedule 40 PVC','Galvanized Steel','Stainless Steel','Wrought Iron','Thermal Plastic (PVC)','Rock/Brick','Concrete','Other'];
const WELL_USES=['Environmental Remediation / Monitoring','Domestic','Irrigation','Feedlot','Industrial','PWS/Municipal','Recharge','Dewatering','Geothermal','Other'];
const casingMat=w=>w.casingMat||CASING_MATS[0], wellUse=w=>w.wellUse||WELL_USES[0];
const matText=w=>casingMat(w)==='Other'?('Other'+(w.casingOther?': '+w.casingOther:'')):casingMat(w);
const useText=w=>wellUse(w)==='Other'?('Other'+(w.useOther?': '+w.useOther:'')):wellUse(w);
function newWell(w={}){return Object.assign({id:'',lock:'',surface:'',tdPlan:null,diam:'2',casingMat:CASING_MATS[0],casingOther:'',wellUse:WELL_USES[0],useOther:'',holeDiam:'',swl:'',td:'',casing:'',cover:'',coverFrom:'',coverTo:'',soilNone:false,soilFrom:'',soilTo:'',bentFrom:'',bentTo:'',grout:'Bentonite chips',amount:'',time:'',lockOk:false,lockActual:'',notes:''},w)}
function newJob(info={}){
  const j=Object.assign({id:uid(),site:'',address:'',siteCode:'',due:'',state:'KS',pm:'',footage:null,siteNotes:'',gmd2:false,chipDensity:70,date:today(),staff:'',wells:[],obs:'',equip:{jackhammer:false,generator:false,hand:false},eqOther:'',sig:'',created:Date.now(),updated:Date.now()},info);
  j.wells=(info.wells||[]).map(w=>newWell({id:w.id||w.well||'',lock:String(w.lock??''),surface:w.surface||'',tdPlan:num(w.td??w.tdPlan)}));
  return j;
}

/* ---------- well status ---------- */
function wellIssues(w){
  const out=[], td=num(w.td), swl=num(w.swl), bt=num(w.bentTo), bf=num(w.bentFrom);
  if(td!=null&&w.tdPlan!=null&&Math.abs(td-w.tdPlan)>1)out.push(`Measured depth ${fmt(td)} ft is more than 1 ft off the work order (${fmt(w.tdPlan)} ft). Re-check, or note why.`);
  if(td!=null&&swl!=null&&swl>td)out.push('Water level is deeper than total depth. Check the numbers.');
  if(w.lock&&!w.lockOk&&w.lockActual&&w.lockActual.trim()!==w.lock)out.push(`Lock on the well (${w.lockActual}) doesn't match the work order (${w.lock}). Note it.`);
  return out;
}
/* ---------- KDHE plugging rules (K.A.R. 28-30-7, statewide) ---------- */
function layers(w){
  const L=[], add=(k,a,b,name)=>{a=num(a);b=num(b);if(a!=null&&b!=null&&b>a)L.push({k,a,b,name})};
  const cn={S:'Soil',G:'Gravel',C:'Concrete',A:'Asphalt'}[w.cover]||'Surface';
  add('cover',w.coverFrom,w.coverTo,cn+' patch');
  if(!w.soilNone)add('soil',w.soilFrom,w.soilTo,'Soil');
  add('bent',w.bentFrom,w.bentTo,(w.grout||'Bentonite'));
  return L;
}
function gapsOverlaps(w,td){
  const L=layers(w).slice().sort((x,y)=>x.a-y.a), gaps=[], over=[];
  if(td==null)return {gaps,over};
  let pos=0;
  L.forEach(l=>{ if(l.a>pos+0.05)gaps.push([pos,Math.min(l.a,td)]); else if(l.a<pos-0.05)over.push([l.a,Math.min(pos,l.b)]); pos=Math.max(pos,l.b)});
  if(pos<td-0.05)gaps.push([pos,td]);
  return {gaps:gaps.filter(g=>g[1]>g[0]+0.05),over};
}
function regChecks(w){
  const td=num(w.td), cas=num(w.casing), bf=num(w.bentFrom), bt=num(w.bentTo), st=w.soilNone?null:num(w.soilTo), ct=num(w.coverTo);
  const R=[];
  R.push({ok:cas==null?null:cas>=3-0.01, t:cas==null?'Casing removed to at least 3 ft below ground':`Casing removed to ${fmt(cas)} ft below ground`+(cas<3?' (needs 3 ft)':''), c:'K.A.R. 28-30-7(a)(1): cut off 3 ft below ground and removed'});
  R.push({ok:(bt==null||td==null)?null:Math.abs(bt-td)<=0.05, t:(bt==null||td==null)?'Grout reaches the bottom of the well':(Math.abs(bt-td)<=0.05?'Grout reaches the bottom of the well':`Grout stops at ${fmt(bt)} ft, well is ${fmt(td)} ft`), c:'28-30-7(a)(2): plug from bottom to top'});
  R.push({ok:bf==null?null:bf<=3+0.01, t:bf==null?'Grout comes up to at least 3 ft below ground':(bf<=3+0.01?`Grout up to ${fmt(bf)} ft below ground`:`Grout only comes up to ${fmt(bf)} ft (needs 3 ft or shallower)`), c:'28-30-7(a)(3)(A),(6): grout plug 6 to 3 ft; clay or grout from water level to 6 ft'});
  const deep=[st!=null&&st>3+0.01?`soil to ${fmt(st)} ft`:'',ct!=null&&ct>3+0.01?`surface patch to ${fmt(ct)} ft`:''].filter(Boolean);
  R.push({ok:(st==null&&ct==null)?null:!deep.length, t:deep.length?`Non-grout fill below 3 ft: ${deep.join(', ')}`:'Only soil or surface patch in the top 3 ft', c:'28-30-7(a)(5): compacted surface soil from 3 ft to surface'});
  const g=gapsOverlaps(w,td), anyL=layers(w).length;
  R.push({ok:(td==null||!anyL)?null:!g.gaps.length&&!g.over.length, t:(td==null||!anyL)?'Filled from bottom to surface with no gaps':(g.gaps.length?'Unfilled: '+g.gaps.map(x=>fmt(x[0])+'–'+fmt(x[1])+' ft').join(', '):(g.over.length?'Overlapping intervals: '+g.over.map(x=>fmt(x[0])+'–'+fmt(x[1])+' ft').join(', '):'Filled from bottom to surface, no gaps')), c:'28-30-7(a)(2): no voids or bridging'});
  return R;
}
/* ---------- bentonite chip estimate ----------
   Volume = pi/4 x D^2 x L, casing ID below the cut-off, hole diameter above it.
   Weight = volume x chip bulk density (job setting, 3/8" chips ~68-74 lb/ft3).
   Displacement: chip bed porosity n = 1 - bulk density / (2.5 x 62.4) (bentonite SG ~2.5).
   Water below the static level is pushed up and held in the chip bed's pore space;
   whatever the bed cannot hold must be bailed (K.A.R. 28-30-7(a)(4)). */
function chipCalc(w){
  const td=num(w.td)??w.tdPlan; if(td==null)return null;
  const casD=num(w.diam)||2, holeD=num(w.holeDiam)||casD, cut=num(w.casing)??3, swl=num(w.swl);
  let top=num(w.bentFrom), bot=num(w.bentTo)??td, assumed='';
  if(top==null){
    const fills=[num(w.coverTo),w.soilNone?null:num(w.soilTo)].filter(v=>v!=null);
    if(fills.length)top=Math.max(...fills);
    else{const paved=['C','A'].includes(w.cover||coverFromSurface(w.surface));top=paved?1:3;assumed=`assumes bentonite from ${top} ft, usual for a ${paved?'paved':'soil'} surface`}
  }
  if(!(bot>top))return null;
  const area=dIn=>Math.PI/4*(dIn/12)**2;
  const vol=(a,b)=>{a=Math.max(a,0);if(b<=a)return 0;const c=Math.min(Math.max(cut,a),b);return area(holeD)*(c-a)+area(casD)*(b-c)};
  const rho=num(cur.chipDensity)||70, n=Math.max(0.3,Math.min(0.7,1-rho/(2.5*62.4)));
  const ft3=vol(top,bot), lb=ft3*rho;
  const out={top,bot,assumed,ft3,lb,bags:lb/50,rho,n,gal:ft3*7.48,swl,td:bot};
  if(swl!=null&&swl<bot){
    const Vw=vol(swl,bot), hold=n*ft3;
    if(Vw>hold){out.bail=(Vw-hold)*7.48;out.rise=top}
    else{let lo=top,hi=bot;for(let k=0;k<40;k++){const m=(lo+hi)/2;if(n*vol(m,bot)>Vw)lo=m;else hi=m}out.rise=(lo+hi)/2;out.dry=out.rise>top+0.05?[top,out.rise]:null}
  }else if(swl!=null)out.dry=[top,bot];
  return out;
}
const BLEACH={1.25:.015,1.5:.023,2:.041,2.5:.064,3:.094,3.5:.127,4:.165,5:.259,6:.381,8:.66,10:1.036,12:1.49};
function wellDone(w){return !!(num(w.swl)!=null&&num(w.td)!=null&&w.casing!==''&&w.cover&&w.coverTo!==''&&(w.soilNone||w.soilTo!=='')&&w.bentTo!==''&&w.time&&(w.lockOk||w.lockActual)&&(w.photos||[]).length>0)}
function lockValue(w){return w.lockOk?w.lock:(w.lockActual||'')}

/* ---------- views ---------- */
function show(view){
  $('#vJobs').hidden=view!=='jobs';$('#vJob').hidden=view!=='job';
  $('#backBtn').hidden=view!=='job';
  $('#title').textContent=view==='job'?(cur.site||'Untitled job'):'Well Abandonment';
  window.scrollTo(0,0);window.FF&&FF.shown&&FF.shown(view);
}
function renderJobs(){
  const list=Object.values(jobs).sort((a,b)=>b.updated-a.updated);
  $('#jobList').innerHTML=list.length?list.map(j=>{
    const done=j.wells.filter(wellDone).length;
    return `<div class="job"><div class="meta"><b>${esc(j.site||'Untitled job')}</b><span class="mute small">${esc(j.address)}${j.date?' · '+esc(fmtDate(j.date)):''}</span></div>
      ${hasEntries(j)&&!(j.backedUp>=j.updated)?'<span class="pill" style="background:color-mix(in srgb,var(--warn) 16%,transparent);color:var(--warn)">Not backed up</span>':''}
      <span class="pill ${done&&done===j.wells.length?'done':''}">${done} of ${j.wells.length} wells</span>
      <button class="btn sm pri" data-open="${esc(j.id)}">Open</button></div>`}).join('')
    :`<div class="empty mute">No jobs yet. Open the job file or link from the office, or tap <b>+ New job</b>.</div>`;
  const standalone=window.navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  $('#installTip').hidden=standalone||!/iPad|iPhone|Macintosh/.test(navigator.userAgent);
  show('jobs');
}
function openJob(id){cur=jobs[id];if(!cur)return;show('job');renderJob()}

function renderJob(){
  const j=cur;
  $('#hSite').textContent=j.site||'Untitled job';
  $('#hAddr').textContent=[j.address,j.siteCode&&('KDHE '+j.siteCode),j.pm&&('PM: '+j.pm)].filter(Boolean).join(' · ');
  $('#fDate').value=j.date||'';$('#fStaff').value=j.staff||'';
  $('#fObs').value=j.obs||'';$('#fEqOther').value=j.eqOther||'';
  document.querySelectorAll('[data-eq]').forEach(c=>c.checked=!!j.equip[c.dataset.eq]);
  $('#moCard').hidden=j.state!=='MO';
  const sn=(j.siteNotes||'').trim(), snc=$('#siteNotesCard');snc.hidden=!sn;$('#siteNotesBody').textContent=sn;if(sn&&snc.dataset.seen!==j.id){snc.open=true}snc.dataset.seen=j.id;
  $('#wells').innerHTML=j.wells.map((w,i)=>wellHTML(w,i)).join('');
  j.wells.forEach((w,i)=>{refreshWell(i);renderPhotos(i)});
  refreshTotals();sigLoad();
}

function wellHTML(w,i){
  const sug=coverFromSurface(w.surface);const seg=COVERS.map(([k,n])=>`<button type="button" data-cover="${k}" class="${w.cover===k?'on':''} ${sug===k?'sug':''}">${k}<small>${n}${sug===k?' · WO':''}</small></button>`).join('');
  return `<article class="well" data-i="${i}">
  <button type="button" class="wh" data-toggle="${i}" aria-expanded="false">
    <span class="id">${esc(w.id||'New')}</span><span class="sum" data-sum></span><span class="st" data-st></span><span class="chev">›</span>
  </button>
  <div class="wb"><div class="wf">
    <div class="two sec">
      <label class="f">Well #<input type="text" data-k="id" value="${esc(w.id)}" autocomplete="off"></label>
      <label class="f">Time plugged
        <span class="row" style="flex-wrap:nowrap"><input type="time" data-k="time" value="${esc(w.time)}"><button type="button" class="btn sm" data-now>Now</button></span></label>
    </div>
    <div class="three sec">
      <label class="f">Static water level (ft)<input type="number" inputmode="decimal" step="any" data-k="swl" value="${esc(w.swl)}"></label>
      <label class="f"><span>Well total depth (ft) ${w.tdPlan!=null?`<span class="ref">WO ${esc(fmt(w.tdPlan))}</span>`:''}</span><input type="number" inputmode="decimal" step="any" data-k="td" value="${esc(w.td)}"></label>
      <label class="f">Casing pulled (ft)<input type="number" inputmode="decimal" step="any" data-k="casing" value="${esc(w.casing)}"></label>
      <label class="f">Casing inside dia. (in)<input type="number" inputmode="decimal" step="any" data-k="diam" value="${esc(w.diam??'2')}"></label>
      <label class="f">Hole dia. above cut-off (in)<input type="number" inputmode="decimal" step="any" data-k="holeDiam" value="${esc(w.holeDiam??'')}" placeholder="= casing"></label>
    </div>
    <div class="two sec">
      <label class="f">Casing material<select data-k="casingMat">${CASING_MATS.map(o=>`<option${casingMat(w)===o?' selected':''}>${esc(o)}</option>`).join('')}</select>
        <input type="text" data-k="casingOther" data-other="casingMat" value="${esc(w.casingOther??'')}" placeholder="Describe the casing material" autocomplete="off" style="margin-top:6px" ${casingMat(w)==='Other'?'':'hidden'}></label>
      <label class="f">Water well use<select data-k="wellUse">${WELL_USES.map(o=>`<option${wellUse(w)===o?' selected':''}>${esc(o)}</option>`).join('')}</select>
        <input type="text" data-k="useOther" data-other="wellUse" value="${esc(w.useOther??'')}" placeholder="Describe the well use" autocomplete="off" style="margin-top:6px" ${wellUse(w)==='Other'?'':'hidden'}></label>
    </div>
    <div class="sec"><div class="lab">Surface cover type ${w.surface?`<span class="ref">WO: ${esc(w.surface)}</span>`:''}</div><div class="seg">${seg}</div></div>
    <div class="sec"><div class="lab">Surface cover interval, filled (ft)</div>
      <div class="iv"><input type="number" inputmode="decimal" step="any" data-k="coverFrom" value="${esc(w.coverFrom)}" placeholder="from"><span class="dash">to</span><input type="number" inputmode="decimal" step="any" data-k="coverTo" value="${esc(w.coverTo)}" placeholder="to"><span></span></div>
      <div class="quick"><button type="button" data-set="coverFrom:0,coverTo:0.5">0 – 0.5</button><button type="button" data-set="coverFrom:0,coverTo:1">0 – 1</button><button type="button" data-set="coverFrom:0,coverTo:2">0 – 2</button></div></div>
    <div class="sec"><div class="lab">Interval plugged with soil (ft)</div>
      <div class="iv"><input type="number" inputmode="decimal" step="any" data-k="soilFrom" value="${esc(w.soilFrom)}" placeholder="from" ${w.soilNone?'disabled':''}><span class="dash">to</span><input type="number" inputmode="decimal" step="any" data-k="soilTo" value="${esc(w.soilTo)}" placeholder="to" ${w.soilNone?'disabled':''}><span></span></div>
      <div class="quick"><button type="button" data-soilnone class="${w.soilNone?'on':''}">No soil</button><button type="button" data-set="soilFrom:0,soilTo:3">0 – 3</button><button type="button" data-set="soilFrom:1,soilTo:3">1 – 3</button></div></div>
    <div class="sec"><div class="lab">Interval plugged with bentonite (ft)</div>
      <div class="iv"><input type="number" inputmode="decimal" step="any" data-k="bentFrom" value="${esc(w.bentFrom)}" placeholder="from"><span class="dash">to</span><input type="number" inputmode="decimal" step="any" data-k="bentTo" value="${esc(w.bentTo)}" placeholder="to"><span></span></div>
      <div class="quick"><button type="button" data-bentfill>Fill to total depth</button></div>
      <div class="two" style="margin-top:10px">
        <label class="f">Grout material<select data-k="grout">${['Bentonite chips','Bentonite pellets','Granular bentonite','Bentonite grout (slurry)','Neat cement grout','Cement grout'].map(o=>`<option${(w.grout||'Bentonite chips')===o?' selected':''}>${o}</option>`).join('')}</select></label>
        <label class="f">Amount used<input type="text" data-k="amount" value="${esc(w.amount??'')}" placeholder="e.g. 1 bag (50 lb)" autocomplete="off"></label>
      </div></div>
    <div class="sec"><div class="lab">KDHE well lock (old)</div>
      ${w.lock?`<div class="quick" style="margin-top:0"><button type="button" data-lockok class="${w.lockOk?'on':''}">Matches ${esc(w.lock)}</button></div>`:''}
      <input type="text" inputmode="numeric" data-k="lockActual" value="${esc(w.lockActual)}" placeholder="${w.lock?'Different number? Type it here':'Lock number'}" style="margin-top:8px" ${w.lockOk?'disabled':''} autocomplete="off"></div>
    <div class="sec"><label class="f">Notes<input type="text" data-k="notes" value="${esc(w.notes)}" autocomplete="off"></label></div>
    <div class="sec"><div class="lab">Photo after plugging <span class="need" data-pneed></span></div>
      <label class="btn camBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span data-plabel>Take photo</span><input type="file" accept="image/*" capture="environment" data-photo hidden></label>
      <div class="ph-row" data-photos></div></div>
    <div class="warn" data-warn></div>
    <div class="row" style="justify-content:space-between;margin-top:14px">
      <button type="button" class="btn sm danger" data-del>Remove well</button>
      <button type="button" class="btn sm pri" data-next>Done, next well ›</button>
    </div>
  </div><aside class="diag" data-diag aria-label="Well plugging diagram"></aside></div></article>`;
}

function refreshWell(i){
  const w=cur.wells[i], el=document.querySelector(`.well[data-i="${i}"]`); if(!el)return;
  const done=wellDone(w), checks=regChecks(w), issues=wellIssues(w).concat(checks.filter(c=>c.ok===false).map(c=>c.t));
  el.classList.toggle('complete',done);
  el.querySelector('.wh .id').textContent=w.id||'New';
  const np=(w.photos||[]).length;const bits=[w.swl!==''&&('SWL '+w.swl),w.td!==''&&('TD '+w.td),w.time&&fmtTime(w.time),np&&(np+' photo'+(np>1?'s':''))].filter(Boolean);
  const pn=el.querySelector('[data-pneed]');if(pn)pn.textContent=np?'':'Required';const pl=el.querySelector('[data-plabel]');if(pl)pl.textContent=np?'Retake photo':'Take photo';
  el.querySelector('[data-sum]').textContent=bits.join(' · ')||(w.tdPlan!=null?`WO depth ${fmt(w.tdPlan)} ft · lock ${w.lock}`:'');
  const st=el.querySelector('[data-st]');
  st.textContent=done?(issues.length?'⚠ Check':'✓ Done'):'To do';
  st.style.color=done?(issues.length?'var(--warn)':'var(--ok)'):'var(--mute)';
  el.querySelectorAll('[data-other]').forEach(x=>{x.hidden=(w[x.dataset.other]||'')!=='Other'});
  el.querySelector('[data-warn]').innerHTML=wellIssues(w).map(esc).join('<br>');
  el.querySelector('[data-diag]').innerHTML=diagramHTML(w,checks);
}

/* ---------- live cross-section ---------- */
const FILL={C:'#b9b9b0',A:'#3e3e3a',G:'#b9a988',S:'#8d6b45'};
function diagramHTML(w,checks){
  const td=num(w.td), plan=w.tdPlan, swl=num(w.swl), cas=num(w.casing), d=num(w.diam)||2;
  const L=layers(w), g=gapsOverlaps(w,td), cc=chipCalc(w);
  const maxD=Math.max(td??0,plan??0,...L.map(l=>l.b),4)*1.06;
  const W=300,H=430,y0=34,y1=H-22,y=v=>y0+(v/maxD)*(y1-y0);
  const bx=118,bw=54,cx1=bx+7,cx2=bx+bw-7,u='p'+Math.random().toString(36).slice(2,8);
  let o=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Cross-section of ${esc(w.id||'well')}">
  <defs><pattern id="${u}b" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#8ea7bd"/><circle cx="2" cy="2" r="1.1" fill="#5f7d98"/><circle cx="6" cy="6" r="1.1" fill="#5f7d98"/></pattern>
  <pattern id="${u}g" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fff"/><line x1="0" y1="0" x2="0" y2="7" stroke="#d92d20" stroke-width="2"/></pattern>
  <pattern id="${u}d" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#efe5d2"/><circle cx="3" cy="4" r=".8" fill="#cdbb98"/><circle cx="8" cy="8" r=".8" fill="#cdbb98"/></pattern></defs>
  <rect x="0" y="${y0}" width="${W}" height="${y1-y0+8}" fill="url(#${u}d)"/>
  <rect x="0" y="${y0-5}" width="${W}" height="6" fill="${FILL[w.cover]||'#8d6b45'}"/>
  <text x="6" y="${y0-10}" class="m">Ground · ${esc({S:'soil',G:'gravel',C:'concrete',A:'asphalt'}[w.cover]||'surface not set')}</text>`;
  // depth ticks
  const step=maxD>30?5:2;
  for(let v=0;v<=maxD;v+=step)o+=`<line x1="34" x2="40" y1="${y(v)}" y2="${y(v)}" stroke="#9aa389"/><text x="30" y="${y(v)+4}" text-anchor="end" class="m">${v}</text>`;
  o+=`<line x1="40" x2="40" y1="${y0}" y2="${y1}" stroke="#9aa389"/><text x="8" y="${y1+16}" class="m">ft below ground</text>`;
  // borehole
  if(td!=null)o+=`<rect x="${bx}" y="${y0}" width="${bw}" height="${y(td)-y0}" fill="url(#${u}g)" stroke="#6b5a3e"/>`;
  else o+=`<rect x="${bx}" y="${y0}" width="${bw}" height="${y1-y0}" fill="#fff" stroke="#c9bfa8" stroke-dasharray="4 4"/><text x="${bx+bw/2}" y="${(y0+y1)/2}" text-anchor="middle" class="m">enter</text><text x="${bx+bw/2}" y="${(y0+y1)/2+14}" text-anchor="middle" class="m">total depth</text>`;
  // layers
  L.forEach(l=>{const top=y(l.a),bot=y(Math.min(l.b,maxD));
    const f=l.k==='bent'?`url(#${u}b)`:(l.k==='soil'?'#9c7a4f':(FILL[w.cover]||'#b9b9b0'));
    o+=`<rect x="${bx}" y="${top}" width="${bw}" height="${Math.max(1,bot-top)}" fill="${f}" stroke="#4a4a40" stroke-width=".6" opacity="${l.k==='bent'?1:.95}"/>`});
  g.over.forEach(x=>o+=`<rect x="${bx-4}" y="${y(x[0])}" width="${bw+8}" height="${Math.max(2,y(x[1])-y(x[0]))}" fill="none" stroke="#d92d20" stroke-width="2" stroke-dasharray="3 2"/>`);
  // casing left in place (solid) and removed (dashed)
  if(td!=null){const ct=Math.min(cas??0,td);
    if(ct>0)o+=`<line x1="${cx1}" x2="${cx1}" y1="${y0}" y2="${y(ct)}" stroke="#6b7280" stroke-width="2" stroke-dasharray="4 3"/><line x1="${cx2}" x2="${cx2}" y1="${y0}" y2="${y(ct)}" stroke="#6b7280" stroke-width="2" stroke-dasharray="4 3"/>`;
    o+=`<line x1="${cx1}" x2="${cx1}" y1="${y(ct)}" y2="${y(td)}" stroke="#ececec" stroke-width="3"/><line x1="${cx2}" x2="${cx2}" y1="${y(ct)}" y2="${y(td)}" stroke="#ececec" stroke-width="3"/>
    <line x1="${cx1}" x2="${cx1}" y1="${y(ct)}" y2="${y(td)}" stroke="#1f2617" stroke-width="1.2"/><line x1="${cx2}" x2="${cx2}" y1="${y(ct)}" y2="${y(td)}" stroke="#1f2617" stroke-width="1.2"/>`;
    o+=`<line x1="${bx-8}" x2="${bx+bw+8}" y1="${y(td)}" y2="${y(td)}" stroke="#1f2617" stroke-width="2.5"/>`}
  // 3 ft regulation line
  o+=`<line x1="40" x2="${W}" y1="${y(3)}" y2="${y(3)}" stroke="#c2560c" stroke-width="1.3" stroke-dasharray="6 4"/><text x="46" y="${y(3)-4}" fill="#c2560c" style="fill:#c2560c">3 ft</text>`;
  // water level
  if(swl!=null&&swl<=maxD){const yy=y(swl);o+=`<line x1="${bx-22}" x2="${bx+bw+22}" y1="${yy}" y2="${yy}" stroke="#1d6fb8" stroke-width="2"/><path d="M${bx-16} ${yy-9} l8 0 l-4 7 z" fill="#1d6fb8"/>`}
  if(cc&&cc.rise!=null&&cc.swl!=null&&cc.rise<cc.swl-0.1&&/chips|pellets|granular/i.test(w.grout||'Bentonite chips')){const yy=y(Math.max(cc.rise,0));o+=`<line x1="${bx-18}" x2="${bx+bw+18}" y1="${yy}" y2="${yy}" stroke="#1d6fb8" stroke-width="1.4" stroke-dasharray="3 3"/><text x="${bx-20}" y="${yy+4}" text-anchor="end" style="fill:#1d6fb8">rises</text>`}
  // right-side labels with collision avoidance
  const lab=[];
  L.forEach(l=>lab.push({y:(y(l.a)+y(Math.min(l.b,maxD)))/2,t:l.name,s:`${fmt(l.a)}–${fmt(l.b)} ft`}));
  g.gaps.forEach(x=>lab.push({y:(y(x[0])+y(x[1]))/2,t:'UNFILLED',s:`${fmt(x[0])}–${fmt(x[1])} ft`,bad:1}));
  if(swl!=null&&swl<=maxD)lab.push({y:y(swl),t:'Water level',s:fmt(swl)+' ft',blue:1});
  if(td!=null)lab.push({y:y(td),t:'Total depth',s:fmt(td)+' ft'});
  if(td!=null&&cas!=null&&cas>0)lab.push({y:y(Math.min(cas,td)),t:'Top of casing left',s:fmt(Math.min(cas,td))+' ft below ground'});
  lab.sort((a,b)=>a.y-b.y);let last=-99;
  lab.forEach(l=>{let ly=Math.max(l.y,last+30);ly=Math.min(ly,H-10);last=ly;
    const col=l.bad?'#d92d20':(l.blue?'#1d6fb8':'');
    o+=`<line x1="${bx+bw+2}" x2="${bx+bw+12}" y1="${l.y}" y2="${ly-4}" stroke="#9aa389"/><text x="${bx+bw+14}" y="${ly-2}"${col?` style="fill:${col}"`:''}>${esc(l.t)}</text><text x="${bx+bw+14}" y="${ly+11}" class="m">${esc(l.s)}</text>`});
  if(plan!=null&&(td==null||Math.abs(plan-td)>0.05))o+=`<line x1="${bx-26}" x2="${bx}" y1="${y(plan)}" y2="${y(plan)}" stroke="#6b7280" stroke-dasharray="2 2"/><text x="${bx-28}" y="${y(plan)+4}" text-anchor="end" class="m">WO ${fmt(plan)}</text>`;
  o+='</svg>';
  // calculations
  const calc=[];
  if(cc){
    const chips=/chips|pellets|granular/i.test(w.grout||'Bentonite chips');
    let t=chips?`<b>${esc(w.grout||'Bentonite chips')} needed: ${cc.lb.toFixed(0)} lb</b> (${cc.ft3.toFixed(2)} ft³) ≈ <b>${cc.bags.toFixed(2)} bag${cc.bags>1?'s':''}</b> of 50 lb, so bring ${Math.max(1,Math.ceil(cc.bags))}. ${fmt(cc.top)}–${fmt(cc.bot)} ft at ${cc.rho} lb/ft³.`
      :`<b>${esc(w.grout)} needed: ${cc.gal.toFixed(1)} gal</b> (${cc.ft3.toFixed(2)} ft³) of mixed grout, ${fmt(cc.top)}–${fmt(cc.bot)} ft.`;
    if(cc.assumed)t+=` <span class="mute">(${cc.assumed})</span>`;
    if(chips&&cc.swl!=null&&cc.swl<cc.bot){
      if(cc.bail!=null)t+=`<br><b>Displacement:</b> the chips can't hold all the water. Bail about <b>${cc.bail.toFixed(1)} gal</b> as it rises (28-30-7(a)(4)).`;
      else t+=`<br><b>Displacement:</b> water will rise from ${fmt(cc.swl)} ft to about <b>${fmt(Math.round(cc.rise*10)/10)} ft</b> as chips go in. The chip bed holds it, so no bailing.`;
    }
    if(chips&&cc.swl==null)t+=`<br><span class="mute">Enter the water level to see displacement.</span>`;
    if(chips&&cc.dry)t+=`<br><b>Dry chips</b> ${fmt(cc.dry[0])}–${fmt(Math.round(cc.dry[1]*10)/10)} ft: add water every 2 ft to hydrate.`;
    calc.push(t);
  }
  if(cur.gmd2&&td!=null&&swl!=null&&td>swl){const k=Object.keys(BLEACH).map(Number).reduce((a,b)=>Math.abs(b-d)<Math.abs(a-d)?b:a);calc.push(`Equus Beds GMD 2: disinfect first with <b>${(BLEACH[k]*(td-swl)).toFixed(2)} fl oz</b> of 5.25–6% bleach (${fmt(td-swl)} ft of water, K.A.R. 28-30-205).`)}
  const rc=checks.map(c=>`<li class="${c.ok===true?'ok':c.ok===false?'bad':'na'}"><span class="i">${c.ok===true?'✓':c.ok===false?'!':'○'}</span><span>${esc(c.t)}<cite>${esc(c.c)}</cite></span></li>`).join('');
  return `<h3>${esc(w.id||'Well')} as entered</h3>${o}${calc.map(c=>`<div class="calc">${c}</div>`).join('')}<ul class="rc">${rc}</ul>`;
}
function backupNote(){
  const el=document.getElementById('bkNote');if(!el||!cur)return;
  const all=cur.wells.length&&cur.wells.every(wellDone);
  if(cur.backedUp&&cur.backedUp>=cur.updated){el.innerHTML=`<span style="color:var(--ok);font-weight:600">✓ Backed up ${esc(new Date(cur.backedUp).toLocaleString([],{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}))}</span>`}
  else if(!hasEntries(cur))el.textContent='';
  else el.innerHTML=`<span style="color:var(--warn);font-weight:600">${cur.backedUp?'Changed since the last backup.':'Not backed up yet.'}</span> ${all?'<b>All wells are done.</b> ':''}Tap <b>Back up to Files</b> to save a copy.`;
}
function refreshTotals(){backupNote();
  const ws=cur.wells, done=ws.filter(wellDone).length;
  $('#progBar').style.width=(ws.length?done/ws.length*100:0)+'%';
  $('#progTxt').textContent=`${done} of ${ws.length} wells complete`;
  const plugged=ws.reduce((s,w)=>s+(num(w.td)??0),0), casing=ws.reduce((s,w)=>s+(num(w.casing)??0),0), plan=ws.reduce((s,w)=>s+(w.tdPlan??0),0);
  $('#totals').innerHTML=`<div><b>${fmt(plugged)} ft</b><span class="mute">footage plugged (measured)</span></div>
   <div><b>${cur.footage!=null?fmt(cur.footage):fmt(plan)} ft</b><span class="mute">footage on the work order</span></div>
   <div><b>${fmt(casing)} ft</b><span class="mute">casing pulled</span></div>
   ${(()=>{const lb=ws.reduce((t,w)=>{const c=/chips|pellets|granular/i.test(w.grout||'Bentonite chips')?chipCalc(w):null;return t+(c?c.lb:0)},0);return lb?`<div><b>${Math.ceil(lb/50)} bags</b><span class="mute">chips for the job (${lb.toFixed(0)} lb at ${num(cur.chipDensity)||70} lb/ft³)</span></div>`:''})()}
   ${cur.date?`<div><b>${(()=>{const [Y,M,D]=cur.date.split('-').map(Number);const x=new Date(Y,M-1,D+30);return (x.getMonth()+1)+'/'+x.getDate()+'/'+x.getFullYear()})()}</b><span class="mute">WWC-5 due in KOLAR (30 days, K.S.A. 82a-1212)</span></div>`:''}`;
}

/* ---------- events: job list ---------- */
$('#jobList').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)openJob(b.dataset.open)});
$('#backBtn').addEventListener('click',()=>{persist();cur=null;renderJobs()});
$('#newJob').addEventListener('click',()=>jobDialog(null));
$('#editJob').addEventListener('click',()=>jobDialog(cur));
$('#importFile').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{importJob(JSON.parse(await f.text()))}catch(err){msg('Could not open that file','It doesn\'t look like a job file from the office.')}
});

function importJob(data){
  if(data&&data.app==='well-abandonment'&&data.job){ // backup or saved-job file
    const j=data.job, ex=jobs[j.id], photos=data.photos||{}, n=Object.keys(photos).length;
    const go=async()=>{
      let bad=0;
      for(const [id,u] of Object.entries(photos)){try{await pput(id,await (await fetch(u)).blob())}catch(e){bad++}}
      jobs[j.id]=j; persist(); openJob(j.id);
      msg('Backup restored',`${esc(j.site)}: ${j.wells.length} wells${n?`, ${n-bad} photo${n-bad===1?'':'s'}`:''}.${bad?` ${bad} photo${bad>1?'s':''} could not be restored.`:''}`);
    };
    if(ex&&hasEntries(ex))msg('Replace this job?',`This iPad already has <b>${esc(j.site)}</b> (last changed ${esc(new Date(ex.updated).toLocaleString())}). The backup was saved ${esc(data.savedAt?new Date(data.savedAt).toLocaleString():'earlier')}. Replacing it puts the backup's entries and photos on this iPad.`,[['Cancel',''],['Replace with backup','danger',go]]);
    else go();
    return;
  }
  const existing=Object.values(jobs).find(j=>j.site===data.site&&(j.siteCode||'')===(data.siteCode||'')&&(j.due||'')===(data.due||''));
  if(existing&&!hasEntries(existing)){
    const j=newJob(data); j.id=existing.id; j.created=existing.created; jobs[j.id]=j; persist(); openJob(j.id);
    msg('Job updated','Nothing had been entered for this job yet, so it now matches the latest work order from the office.'); return;
  }
  if(existing){
    const notes=mergeJob(existing,data); existing.updated=Date.now(); persist(); openJob(existing.id);
    msg('Job updated',notes.length?'<b>All field entries were kept.</b> Changes from the office:<ul style="margin:8px 0 0;padding-left:20px">'+notes.map(n=>'<li>'+n+'</li>').join('')+'</ul>':'This job is already up to date. Field entries were not changed.'); return;
  }
  const j=newJob(data); jobs[j.id]=j; persist(); openJob(j.id);
}
const filled=v=>v!==undefined&&v!==null&&v!==''&&v!==false;
const FIELD_KEYS=['swl','td','casing','cover','coverFrom','coverTo','soilNone','soilFrom','soilTo','bentFrom','bentTo','amount','time','lockOk','lockActual','notes'];
function hasEntries(j){
  return [j.staff,j.sig,j.obs,j.eqOther].some(filled)||Object.values(j.equip||{}).some(Boolean)||(j.wells||[]).some(w=>FIELD_KEYS.some(k=>filled(w[k]))||(w.photos||[]).length);
}
/* Office data only (site info, WO depth, lock, surface). Never touches what the crew entered. */
function mergeJob(j,data){
  const notes=[];
  if(data.siteNotes!=null&&String(data.siteNotes).trim()!==String(j.siteNotes||'').trim()&&String(data.siteNotes).trim()){j.siteNotes=String(data.siteNotes).trim();notes.push('Site notes updated. Open <b>Site notes</b> to read them.')}
  const labels={address:'Address',siteCode:'KDHE site code',due:'Due date',state:'State',pm:'Project manager',footage:'Plugging footage'};
  for(const k in labels){const v=k==='footage'?num(data[k]):(data[k]??'');if(v!==''&&v!=null&&String(v)!==String(j[k]??'')){notes.push(`${labels[k]}: ${esc(j[k]??'')||'(blank)'} → ${esc(v)}`);j[k]=v}}
  const key=s=>String(s||'').trim().toUpperCase(), byId={};
  j.wells.forEach(w=>byId[key(w.id)]=w);
  const incoming=(data.wells||[]).map(w=>({id:w.id||w.well||'',lock:String(w.lock??''),surface:w.surface||'',tdPlan:num(w.td??w.tdPlan)}));
  incoming.forEach(n=>{
    const w=byId[key(n.id)];
    if(!w){j.wells.push(newWell(n));notes.push(`Added well <b>${esc(n.id)}</b>`);return}
    if(n.tdPlan!=null&&n.tdPlan!==w.tdPlan){notes.push(`${esc(w.id)} work-order depth: ${esc(fmt(w.tdPlan))||'(blank)'} → ${esc(fmt(n.tdPlan))}`);w.tdPlan=n.tdPlan}
    if(n.surface&&n.surface!==w.surface){notes.push(`${esc(w.id)} work-order surface: ${esc(w.surface)||'(blank)'} → ${esc(n.surface)}`);w.surface=n.surface}
    if(n.lock&&n.lock!==w.lock){
      if(w.lockOk){w.lockActual=w.lock;w.lockOk=false;notes.push(`${esc(w.id)} work-order lock changed to ${esc(n.lock)}. The crew had confirmed ${esc(w.lock)}, so that number is kept as the lock on the well.`)}
      else notes.push(`${esc(w.id)} work-order lock: ${esc(w.lock)||'(blank)'} → ${esc(n.lock)}`);
      w.lock=n.lock;
    }
  });
  const inc=new Set(incoming.map(n=>key(n.id)));
  j.wells.filter(w=>w.id&&!inc.has(key(w.id))&&incoming.length).forEach(w=>notes.push(`${esc(w.id)} is no longer on the work order. It was left on this iPad so nothing entered is lost.`));
  return notes;
}

/* ---------- job dialog ---------- */
let editing=null;
function jobDialog(j){
  editing=j; const f=$('#jobForm');
  $('#dJobTitle').textContent=j?'Job info':'New job';
  $('#delJob').hidden=!j;
  const v=j||{state:'KS'};
  ['site','address','siteCode','due','state','pm','footage','siteNotes'].forEach(k=>f.elements[k].value=v[k]??'');
  if(!f.elements.state.value)f.elements.state.value='KS';
  f.elements.gmd2.checked=!!v.gmd2; f.elements.chipDensity.value=v.chipDensity??70;
  $('#dJob').showModal();
}
$('#cancelJob').addEventListener('click',()=>$('#dJob').close());
$('#jobForm').addEventListener('submit',e=>{
  e.preventDefault(); const f=e.target, v={};
  ['site','address','siteCode','due','state','pm','siteNotes'].forEach(k=>v[k]=f.elements[k].value.trim());
  v.footage=num(f.elements.footage.value); v.gmd2=f.elements.gmd2.checked; v.chipDensity=num(f.elements.chipDensity.value)??70;
  if(!v.site)return;
  if(editing){Object.assign(editing,v);touch();persist();show('job');renderJob()}
  else{const j=newJob(v);j.wells=[newWell({id:'MW1'})];jobs[j.id]=j;persist();openJob(j.id)}
  $('#dJob').close();
});
$('#delJob').addEventListener('click',()=>{
  msg('Delete this job?','This removes the job and everything entered for it from this iPad. Send the data file first if you need it.',
    [['Cancel',''],['Delete job','danger',()=>{editing.wells.forEach(w=>(w.photos||[]).forEach(p=>pdel(p.id)));delete jobs[editing.id];persist();$('#dJob').close();cur=null;renderJobs()}]]);
});

/* ---------- header fields ---------- */
$('#fDate').addEventListener('input',e=>{cur.date=e.target.value;touch()});
$('#fStaff').addEventListener('input',e=>{cur.staff=e.target.value;touch()});
$('#fObs').addEventListener('input',e=>{cur.obs=e.target.value;touch()});
$('#fEqOther').addEventListener('input',e=>{cur.eqOther=e.target.value;touch()});
document.querySelectorAll('[data-eq]').forEach(c=>c.addEventListener('change',()=>{cur.equip[c.dataset.eq]=c.checked;touch()}));

/* ---------- well events ---------- */
const W=$('#wells');
W.addEventListener('input',e=>{
  const t=e.target, card=t.closest('.well'); if(!card||!t.dataset.k)return;
  const i=+card.dataset.i; cur.wells[i][t.dataset.k]=t.value; touch(); refreshWell(i); refreshTotals();
});
W.addEventListener('click',e=>{
  const card=e.target.closest('.well'); if(!card)return;
  const i=+card.dataset.i, w=cur.wells[i], b=e.target.closest('button'); if(!b)return;
  const setField=(k,v)=>{w[k]=v;const inp=card.querySelector(`[data-k="${k}"]`);if(inp)inp.value=v};
  if(b.dataset.toggle!=null){const open=!card.classList.contains('open');card.classList.toggle('open',open);b.setAttribute('aria-expanded',open);return}
  if(b.dataset.cover){w.cover=b.dataset.cover;card.querySelectorAll('[data-cover]').forEach(x=>x.classList.toggle('on',x===b))}
  else if(b.hasAttribute('data-now'))setField('time',nowTime());
  else if(b.dataset.set){b.dataset.set.split(',').forEach(p=>{const[k,v]=p.split(':');setField(k,v)});if(b.dataset.set.startsWith('soil')){w.soilNone=false;card.querySelectorAll('[data-k^="soil"]').forEach(x=>x.disabled=false);card.querySelector('[data-soilnone]').classList.remove('on')}}
  else if(b.hasAttribute('data-soilnone')){w.soilNone=!w.soilNone;b.classList.toggle('on',w.soilNone);if(w.soilNone){setField('soilFrom','');setField('soilTo','')}card.querySelectorAll('[data-k^="soil"]').forEach(x=>x.disabled=w.soilNone)}
  else if(b.hasAttribute('data-bentfill')){
    const td=num(w.td)??w.tdPlan; if(td==null){msg('Enter total depth first','Measure the well\'s total depth, then tap Fill to total depth.');return}
    const top=Math.max(num(w.coverTo)??0,w.soilNone?0:(num(w.soilTo)??0));
    setField('bentFrom',fmt(top));setField('bentTo',fmt(td));
  }
  else if(b.hasAttribute('data-lockok')){w.lockOk=!w.lockOk;b.classList.toggle('on',w.lockOk);const inp=card.querySelector('[data-k="lockActual"]');inp.disabled=w.lockOk;if(w.lockOk){w.lockActual='';inp.value=''}}
  else if(b.hasAttribute('data-next')){
    card.classList.remove('open');const nx=document.querySelector(`.well[data-i="${i+1}"]`);
    if(nx){nx.classList.add('open');nx.scrollIntoView({behavior:'smooth',block:'start'})}
    else $('#addWell').scrollIntoView({behavior:'smooth',block:'center'});
  }
  else if(b.dataset.pview){photoURL(b.dataset.pview).then(u=>msg(`${w.id||'Well'} photo`,u?`<img src="${u}" alt="" style="width:100%;max-height:70vh;object-fit:contain;border-radius:10px">`:'Photo not found on this iPad.'));return}
  else if(b.dataset.pdel){const id=b.dataset.pdel;msg('Delete this photo?','It will be removed from this iPad.',[['Cancel',''],['Delete','danger',()=>{w.photos=(w.photos||[]).filter(p=>p.id!==id);pdel(id);touch();persist();renderPhotos(i);refreshWell(i);refreshTotals()}]]);return}
  else if(b.hasAttribute('data-del')){
    msg(`Remove ${w.id||'this well'}?`,'Everything entered for this well, including its photos, will be removed.',[['Cancel',''],['Remove','danger',()=>{(w.photos||[]).forEach(p=>pdel(p.id));cur.wells.splice(i,1);touch();renderJob()}]]);return;
  }
  else return;
  touch(); refreshWell(i); refreshTotals();
});
$('#addWell').addEventListener('click',()=>{
  cur.wells.push(newWell({id:''}));touch();renderJob();
  const el=document.querySelector(`.well[data-i="${cur.wells.length-1}"]`);el.classList.add('open');el.scrollIntoView({behavior:'smooth',block:'start'});
  el.querySelector('[data-k="id"]').focus();
});

/* ---------- photos: kept in IndexedDB on the iPad, stamped with site/well/time ---------- */
let dbp=null;const purl=new Map();
function pdb(){return dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open('wa-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))}
function ptx(mode,fn){return pdb().then(d=>new Promise((res,rej)=>{const t=d.transaction('p',mode),st=t.objectStore('p'),r=fn(st);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)}))}
const pput=(id,b)=>ptx('readwrite',st=>st.put(b,id));
const pget=id=>ptx('readonly',st=>st.get(id));
function pdel(id){if(purl.has(id)){URL.revokeObjectURL(purl.get(id));purl.delete(id)}return ptx('readwrite',st=>st.delete(id)).catch(()=>{})}
async function photoURL(id){if(purl.has(id))return purl.get(id);try{const b=await pget(id);if(!b)return null;const u=URL.createObjectURL(b);purl.set(id,u);return u}catch(e){return null}}
async function stampPhoto(file,w){
  const src=URL.createObjectURL(file), img=new Image();
  await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=src});
  const sc=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)), W=Math.round(img.naturalWidth*sc), H=Math.round(img.naturalHeight*sc);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(img,0,0,W,H);URL.revokeObjectURL(src);
  const fs=Math.max(16,Math.round(W/48)), bar=Math.round(fs*2.1), d=new Date();
  x.fillStyle='rgba(31,38,23,.8)';x.fillRect(0,H-bar,W,bar);x.fillStyle='#fff';x.textBaseline='middle';x.font=`600 ${fs}px -apple-system,"Segoe UI",Arial,sans-serif`;
  x.fillText(`${cur.site||'Site'} · ${w.id||'Well'} · after plugging · ${d.toLocaleDateString()} ${d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`,Math.round(fs*.8),H-bar/2,W-fs*1.6);
  return await new Promise(res=>c.toBlob(res,'image/jpeg',0.82));
}
function renderPhotos(i){
  const w=cur.wells[i], box=document.querySelector(`.well[data-i="${i}"] [data-photos]`); if(!box)return;
  const list=w.photos||[];
  box.innerHTML=list.map((p,k)=>`<div class="ph"><button type="button" class="v" data-pview="${esc(p.id)}" aria-label="View photo ${k+1}"><img data-pimg="${esc(p.id)}" alt=""></button><button type="button" class="x" data-pdel="${esc(p.id)}" aria-label="Delete photo ${k+1}">×</button></div>`).join('');
  list.forEach(p=>photoURL(p.id).then(u=>{const im=box.querySelector(`[data-pimg="${CSS.escape(p.id)}"]`);if(im&&u)im.src=u}));
}
W.addEventListener('change',async e=>{
  const t=e.target;if(!t.matches('[data-photo]'))return;
  const card=t.closest('.well'),i=+card.dataset.i,w=cur.wells[i],files=[...t.files];t.value='';
  for(const f of files){
    try{const blob=await stampPhoto(f,w);if(!blob)throw 0;const id=uid(),p={id,taken:Date.now()};await pput(id,blob);
      /* One photo per well: a new one replaces the last. was = what it replaces, so the same SharePoint file is written over. */
      const old=(w.photos||[]).slice(-1)[0];if(old)p.was=[old.id,...(old.was||[])];w.photos=[...(w.photos||[]).slice(0,-1),p];if(old)pdel(old.id)}
    catch(err){msg('Photo not saved','The photo could not be saved on this iPad. Free up some storage and try again.')}
  }
  touch();persist();renderPhotos(i);refreshWell(i);refreshTotals();
});
async function photoFiles(){
  const out=[];
  for(const w of cur.wells){const ps=w.photos||[];for(let k=0;k<ps.length;k++){const b=await pget(ps[k].id).catch(()=>null);if(b)out.push(new File([b],`${baseName()} ${w.id||'Well'}${ps.length>1?' '+(k+1):''}.jpg`.replace(/[^\w .-]+/g,''),{type:'image/jpeg'}))}}
  return out;
}
$('#photoBtn').addEventListener('click',async()=>{
  const files=await photoFiles();
  if(!files.length){msg('No photos yet','Take a photo on each well card first.');return}
  try{if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files,title:baseName()+' photos'});return}}catch(e){if(e.name==='AbortError')return}
  files.forEach((f,k)=>setTimeout(()=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)},k*400));
});

/* ---------- back up: one file with entries + photos, saved through the share sheet ---------- */
const toDataURL=b=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(b)});
async function backupFile(){
  const photos={};
  for(const w of cur.wells)for(const p of (w.photos||[])){const b=await pget(p.id).catch(()=>null);if(b)photos[p.id]=await toDataURL(b)}
  const data={app:'well-abandonment',version:2,kind:'backup',savedAt:new Date().toISOString(),job:cur,photos};
  return new File([JSON.stringify(data)],`${baseName()} backup.json`,{type:'application/json'});
}
function markBacked(){cur.backedUp=Date.now();persist();backupNote()}
$('#backupBtn').addEventListener('click',async()=>{
  const btn=$('#backupBtn');btn.disabled=true;const label=btn.textContent;btn.textContent='Preparing…';
  try{
    const f=await backupFile();
    try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:f.name});markBacked();msg('Backup saved','If you picked <b>Save to Files</b>, the backup is in the folder you chose (On My iPad or iCloud Drive). To restore it on any iPad, use <b>Open job or backup file</b> on the Jobs screen.');return}}
    catch(e){if(e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);
    markBacked();
  }catch(e){msg('Backup failed','The backup file could not be made. Free up some storage and try again.')}
  finally{btn.disabled=false;btn.textContent=label}
});

/* ---------- signature ---------- */
const cv=$('#sig'), cx=cv.getContext('2d'); let drawing=false, dirty=false;
function sigSize(){const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;if(!r.width)return;cv.width=r.width*d;cv.height=r.height*d;cx.setTransform(d,0,0,d,0,0);cx.lineWidth=2.4;cx.lineCap='round';cx.lineJoin='round';cx.strokeStyle='#1f2617'}
function sigLoad(){sigSize();cx.clearRect(0,0,cv.width,cv.height);
  if(cur&&cur.sig){const im=new Image();im.onload=()=>{const r=cv.getBoundingClientRect();cx.drawImage(im,0,0,r.width,r.height)};im.src=cur.sig;$('#sigTxt').textContent='Signed.'}
  else $('#sigTxt').textContent='Sign with your finger or Apple Pencil.'}
const pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{drawing=true;dirty=true;cv.setPointerCapture(e.pointerId);const[x,y]=pt(e);cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+.1,y+.1);cx.stroke()});
cv.addEventListener('pointermove',e=>{if(!drawing)return;const[x,y]=pt(e);cx.lineTo(x,y);cx.stroke()});
const endSig=()=>{if(!drawing)return;drawing=false;if(dirty){cur.sig=cv.toDataURL('image/png');$('#sigTxt').textContent='Signed.';touch()}};
cv.addEventListener('pointerup',endSig);cv.addEventListener('pointercancel',endSig);
$('#sigClear').addEventListener('click',()=>{cur.sig='';touch();sigLoad()});
let rsz;window.addEventListener('resize',()=>{clearTimeout(rsz);rsz=setTimeout(()=>{if(cur&&!$('#vJob').hidden)sigLoad()},200)});

/* ---------- print ---------- */
function buildPrint(){
  const j=cur, rows=j.wells.map(w=>`<tr><td><b>${esc(w.id)}</b></td><td>${esc(w.swl)}</td><td>${esc(w.td)}</td><td>${esc(w.casing)}</td>
    <td>${COVERS.map(([k])=>k===w.cover?`<b style="border:1.5px solid #000;border-radius:50%;padding:0 3px">${k}</b>`:k).join(' / ')}</td>
    <td>${esc(iv(w.coverFrom,w.coverTo))}</td><td>${w.soilNone?'0':esc(iv(w.soilFrom,w.soilTo))}</td><td>${esc(iv(w.bentFrom,w.bentTo))}</td>
    <td>${esc(fmtTime(w.time))}</td><td>${esc(lockValue(w))}</td><td class="l">${esc(w.notes)}</td></tr>`);
  const blank=Math.max(0,15-rows.length);
  for(let k=0;k<blank;k++)rows.push('<tr>'+'<td></td>'.repeat(4)+'<td>S / G / C / A</td>'+'<td></td>'.repeat(6)+'</tr>');
  const eq=[j.equip.jackhammer&&'Jackhammer',j.equip.generator&&'Generator',j.equip.hand&&'Hand tools',j.eqOther].filter(Boolean).join(', ');
  $('#printOut').innerHTML=`<h1>Well Abandonment Form</h1>
  <div class="ph"><div><div><b>Site:</b><span class="u">Site Name: ${esc(j.site)}</span></div><div><b>City:</b><span class="u">Site Address ${esc(j.address)}</span></div><div><b>Date:</b><span class="u">${esc(fmtDate(j.date))}</span></div></div>
  <div><b style="width:auto">Field Staff:</b> <span class="u">${esc(j.staff)}</span>${j.siteCode?`<div style="margin-top:4px">KDHE Site Code: ${esc(j.siteCode)}</div>`:''}</div></div>
  <table class="pt"><colgroup><col style="width:6%"><col style="width:6%"><col style="width:7%"><col style="width:7%"><col style="width:10%"><col style="width:8%"><col style="width:8%"><col style="width:9%"><col style="width:7%"><col style="width:9%"><col></colgroup>
  <thead><tr><th>Well # (MW)</th><th>SWL</th><th>Well Total Depth</th><th>Total Casing Footage Pulled</th><th>Surface Cover Type (soil / gravel / concrete / asphalt)</th><th>Surface Cover Interval (Filled)</th><th>Interval Plugged with Soil</th><th>Interval Plugged with Bentonite</th><th>Time</th><th>KDHE Well Lock (old)</th><th>NOTES</th></tr></thead>
  <tbody>${rows.join('')}</tbody></table>
  ${(()=>{const L=j.wells.map(w=>matText(w)+', '+useText(w));if(!L.length)return'';const same=L.every(x=>x===L[0]);
    return `<div class="pmat"><b>Casing material, water well use:</b> ${same?(j.wells.length>1?'All wells: ':'')+esc(L[0]):j.wells.map((w,k)=>`<b>${esc(w.id)}</b> ${esc(L[k])}`).join('; ')}</div>`})()}
  <div class="pfoot"><div>Observations:</div><div class="line">${esc(j.obs)}</div>
  <div class="line">Equipment used: Jackhammer, generator, hand tools (eg: shovel, sledge). Other (specify): <b>${esc(eq)}</b></div>
  <div>Field Staff Signature: ${j.sig?`<img src="${j.sig}" alt="signature">`:'<span style="display:inline-block;width:260px;border-bottom:1px solid #000">&nbsp;</span>'}</div></div>
  <div class="addr">Larsen &amp; Associates, Inc., 1311 E. 25th St., Suite B, Lawrence, Kansas 66046, 785-841-8707</div>`
  +(()=>{const figs=j.wells.flatMap(w=>(w.photos||[]).map(p=>purl.has(p.id)?`<figure><img src="${purl.get(p.id)}" alt=""><figcaption><b>${esc(w.id)}</b> after plugging · ${esc(new Date(p.taken).toLocaleString([],{month:'numeric',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}))}</figcaption></figure>`:''));
    return figs.some(Boolean)?`<div class="plog"><h2>Photo log: ${esc(j.site)}${j.siteCode?' ('+esc(j.siteCode)+')':''}</h2><div class="pg">${figs.join('')}</div></div>`:''})();
}
$('#printBtn').addEventListener('click',()=>{
  const open=cur.wells.filter(w=>!wellDone(w)).map(w=>w.id||'new well');
  const go=async()=>{await Promise.all(cur.wells.flatMap(w=>(w.photos||[]).map(p=>photoURL(p.id))));buildPrint();setTimeout(()=>window.print(),300)};
  if(open.length||!cur.sig||!cur.staff)msg('Print anyway?',[open.length&&`Not finished (check photos too): <b>${esc(open.join(', '))}</b>.`,!cur.staff&&'Field staff names are blank.',!cur.sig&&'Not signed yet.'].filter(Boolean).join('<br>'),[['Go back',''],['Print anyway','pri',go]]);
  else go();
});
window.addEventListener('beforeprint',()=>{if(cur)buildPrint()});

/* ---------- data file (CSV + JSON) ---------- */
function csv(){
  const h=['Site','Address','KDHE Site Code','Date','Field Staff','Well','SWL','Total Depth','WO Total Depth','Casing Pulled','Well Diameter (in)','Casing Material','Water Well Use','Surface Cover','Cover Interval','Soil Interval','Bentonite Interval','Grout Material','Amount Used','Chips Estimate (lb)','Time','KDHE Lock (old)','Lock Matches WO','Notes','Photos'];
  const q=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const rows=cur.wells.map(w=>[cur.site,cur.address,cur.siteCode,cur.date,cur.staff,w.id,w.swl,w.td,fmt(w.tdPlan),w.casing,w.diam??'2',matText(w),useText(w),w.cover,iv(w.coverFrom,w.coverTo),w.soilNone?'0':iv(w.soilFrom,w.soilTo),iv(w.bentFrom,w.bentTo),w.grout??'',w.amount??'',(()=>{const c=chipCalc(w);return c?c.lb.toFixed(0):''})(),w.time,(v=>/^0\d+$/.test(v)?`="${v}"`:v)(lockValue(w)),w.lockOk?'Y':'N',w.notes,(w.photos||[]).length]);
  return [h,...rows].map(r=>r.map(q).join(',')).join('\r\n');
}
function baseName(){return ((cur.date||today())+' '+(cur.site||'Job')+' Well Plug').replace(/[^\w .-]+/g,'').trim()}
$('#shareBtn').addEventListener('click',async()=>{
  const files=[new File(['\ufeff'+csv()],baseName()+'.csv',{type:'text/csv;charset=utf-8'}),
    new File([JSON.stringify({app:'well-abandonment',version:1,job:cur},null,1)],baseName()+'.json',{type:'application/json'})];
  try{
    if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files,title:baseName()});return}
  }catch(e){if(e.name==='AbortError')return}
  files.forEach(f=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)});
});

/* ---------- message dialog ---------- */
function msg(title,body,buttons=[['OK','pri']]){
  $('#mTitle').textContent=title;$('#mBody').innerHTML=body;
  const f=$('#mFoot');f.innerHTML='';
  buttons.forEach(([t,cls,fn])=>{const b=document.createElement('button');b.className='btn '+(cls||'');b.textContent=t;b.onclick=()=>{$('#dMsg').close();fn&&fn()};f.appendChild(b)});
  $('#dMsg').showModal();
}

/* ---------- job links from the office: ?<base64url JSON> (older links: ?job=<base64url JSON>) ---------- */
function unpackShort(a){
  if(!Array.isArray(a)||a[0]!==2)throw new Error('format');
  const [,site,address,siteCode,due,state,pm,footage,siteNotes,wells]=a;
  return {site,address,siteCode,due,state,pm,footage,siteNotes,wells:(wells||[]).map(([id,lock,surface,td])=>({id,lock,surface,td}))};
}
function fromLink(){
  const q=location.search.slice(1); if(!q)return false;
  history.replaceState(null,'',location.pathname);
  return loadQuery(q);
}
/* q = the part of a job link after "?" (from the address bar or a pasted link) */
function loadQuery(q){
  if(/^z[\w-]+$/.test(q)){
    if(typeof DecompressionStream==='undefined'){msg('Update this iPad','This job link needs iPadOS 16.4 or newer. Update the iPad, or ask the office for the job file instead.');return false}
    return (async()=>{try{
      const b=q.slice(1).replace(/-/g,'+').replace(/_/g,'/'), bin=atob(b+'==='.slice((b.length+3)%4)), bytes=Uint8Array.from(bin,ch=>ch.charCodeAt(0));
      const txt=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      importJob(unpackShort(JSON.parse(txt)));return true;
    }catch(e){msg('Link didn\'t work','That job link looks incomplete. Ask the office to send it again.');return false}})();
  }
  let p=new URLSearchParams(q).get('job');
  if(!p&&/^eyJ[\w-]+$/.test(q))p=q; if(!p)return false;
  try{
    const b=p.replace(/-/g,'+').replace(/_/g,'/'), s=decodeURIComponent(escape(atob(b+'==='.slice((b.length+3)%4))));
    importJob(JSON.parse(s)); return true;
  }catch(e){msg('Link didn\'t work','That job link looks incomplete. Ask the office to send it again.');return false}
}
/* Paste job link: links tapped in email open in Safari, whose jobs are separate from the home-screen app */
function queryFromText(t){const m=String(t||'').trim().match(/\?(z[\w-]{10,}|eyJ[\w-]{10,}|job=[\w-]{10,})/);return m?m[1]:null}
function pasteDialog(prefill){
  msg('Paste job link',`<p style="margin:0 0 8px">Copy the job link from the office email or text (press and hold the link, then <b>Copy</b>), then paste it here.</p><textarea id="pasteBox" style="width:100%;min-height:110px" placeholder="Paste the job link here">${esc(prefill||'')}</textarea>`,
    [['Cancel',''],['Load job','pri',()=>{const q=queryFromText(document.getElementById('pasteBox').value);if(!q){setTimeout(()=>msg('That isn\'t a job link','Copy the whole link from the office email and try again.'),50);return}const r=loadQuery(q);if(r&&r.then)r.then(ok=>{if(!ok)renderJobs()})}]]);
  setTimeout(()=>{const b=document.getElementById('pasteBox');if(b&&!prefill)b.focus()},100);
}
$('#pasteJob').addEventListener('click',async()=>{
  let t='';try{t=await navigator.clipboard.readText()}catch(e){}
  const q=queryFromText(t);
  if(q){const r=loadQuery(q);if(r&&r.then)r.then(ok=>{if(!ok)renderJobs()});}
  else pasteDialog(t&&t.length<4000?'':'');
});
/* In Safari on an iPad/iPhone, say that jobs here are separate from the home-screen app */
{const standalone=window.navigator.standalone||matchMedia('(display-mode: standalone)').matches, apple=/iPad|iPhone/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
 const t=document.getElementById('safariTip'); if(t)t.hidden=standalone||!apple;}

/* ---------- what ../shared/live.js needs to copy jobs to SharePoint ---------- */
/* csv() and the file name read the open job, so point them at the job being sent. */
const withJob=(j,fn)=>{const c=cur;cur=j;try{return fn()}finally{cur=c}};
window.FF={logo:'shared/logo.png',num,fmt,fmtDate,esc,today,msg,persist,pget,pput,pdel,hasEntries,cur:()=>cur,jobs:()=>jobs,open:openJob,name:w=>w.id||'Well',
  A:{tag:'well-abandonment',title:'Well Plugging',list:'wells',one:'well',many:'wells',done:wellDone,
    checks:w=>[...regChecks(w),...wellIssues(w).map(t=>({ok:false,t}))],
    sum:w=>[filled(w.td)?`TD ${w.td} ft`:w.tdPlan!=null&&`WO ${fmt(w.tdPlan)} ft`,filled(w.casing)&&`${w.casing} ft casing pulled`,filled(w.amount)&&w.amount,w.time&&fmtTime(w.time),(w.photos||[]).length&&`${w.photos.length} photo${w.photos.length>1?'s':''}`].filter(Boolean).join(' · '),
    auto:async(j,withPhotos)=>{const P=[];if(withPhotos)for(const w of j.wells)for(const p of w.photos||[]){const blob=await pget(p.id).catch(()=>null);if(blob)P.push({blob,text:`${w.id||'Well'} after plugging, ${new Date(p.taken).toLocaleString([],{month:'numeric',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})}`})}
      return WP.form(j,{matText,useText,fmtDate,fmtTime,iv,lockValue,name:withJob(j,baseName)+'.pdf'},P)},
    files:j=>withJob(j,()=>[new File(['\ufeff'+csv()],baseName()+'.csv',{type:'text/csv'})])}};

load();
{const r=fromLink(); if(r===false)renderJobs(); else if(r&&r.then)r.then(ok=>{if(!ok)renderJobs()});}
setSave('');

/* ---------- offline ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
