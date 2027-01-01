/* Groundwater Sampling form: wells, purge volumes, locks, repairs, KDHE event summary. */
{
const {esc,num,fmt,f,time,seg,ctr,chk,cam,mins,filled,lockKey,fmtDate}=FF;
/* gal per ft for ONE well volume. 1", 2" and 4" match the formulas in the current Sampling Form.xlsx; 5" and 6" are the printed 3-volume table / 3.
   Three volumes, rounded up to the next 0.25 gal, same as the spreadsheet. */
const GPF={1:.0449,2:.163,4:.66,5:3.25/3,6:1.5};
/* Well diameter or type. D and G are not monitoring wells: no gauging, purge volume, lock or bailer. C is a typed diameter. */
const DIAM=[['1','1"'],['2','2"'],['4','4"'],['D','Domestic / spigot','run 5 min'],['G','Grab sample','surface water'],['C','Custom','type the size']],RUN=5;
const isType=w=>w.diam==='D'||w.diam==='G',typ=w=>w.status==='sampled'&&isType(w)?w.diam:'';
const dia=w=>w.diam==='C'?num(w.dcustom):num(w.diam);
/* sizes on the purge table use its numbers; any other size is worked out from the inside diameter (0.0408 x inches squared) */
const gpf=w=>{const d=dia(w);return d>0?GPF[d]||.0408*d*d:null};
/* minutes the tap ran before the sample */
const ran=w=>{const a=mins(w.start),b=mins(w.time);return a==null||b==null?null:b-a};
const hhmm=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const typTxt=w=>typ(w)==='G'?'Grab sample, surface water':typ(w)==='D'?'Domestic/spigot'+(ran(w)>=0&&ran(w)!=null?`, water ran ${ran(w)} min before sampling`:''):'';
const ST=[['sampled','Sampled'],['set','HydraSleeve set'],['gauged','Gauged only'],['noaccess','Not accessed']];
/* A well where a HydraSleeve was only set today is a gauged well on the KDHE form and the spreadsheet, with a note saying so. */
const gauged=w=>w.status==='gauged'||w.status==='set',setTxt=w=>w.status==='set'&&'HydraSleeve set';
const setOnly=j=>j.wells.some(w=>w.status==='set')&&!j.wells.some(w=>w.status==='sampled');
const FREQ=[['Annual','Annual'],['Semi-Annual','Semi-Annual'],['Quarterly','Quarterly'],['Monthly','Monthly']];
const col=w=>{const t=num(w.td),s=num(w.swl);return t!=null&&s!=null&&t>=s?t-s:null};
const calc=w=>{const h=col(w),g=gpf(w);return h==null||!g||typ(w)?null:Math.ceil(h*g*3/.25-1e-9)*.25};
const thick=w=>{const p=num(w.product),s=num(w.swl);return p!=null&&s!=null&&s>p?s-p:null};
const hasProduct=w=>num(w.product)!=null&&!typ(w);
/* HydraSleeve wells are gauged and sampled but never purged. The event button sets every well; a well can differ (w.hs = Y or N). */
const np=(w,j)=>typ(w)?false:w.hs?w.hs==='Y':!!j.noPurge;
const dry=(w,j)=>{if(np(w,j)||typ(w))return'';if(w.dry)return w.dry;if(w.status!=='sampled')return'';const a=num(w.actual),c=calc(w);return a==null||c==null?'':(a+1e-9>=c?'N':'Y')};
/* Recharge before sampling. Larsen's target is 90% of the water column; the RFP only says as close as possible to static.
   A well bailed dry is not held to a recharge level, only to the 2 hour wait (KDHE SOP BER-01, 2 to 24 hours). */
const BACK=90,WAIT=120;
const backTo=w=>{const h=col(w);return h>0?Math.floor((num(w.swl)+h*(1-BACK/100))*100+1e-6)/100:null};
const back=(w,j)=>{const h=col(w),b=np(w,j)||typ(w)||w.status!=='sampled'||dry(w,j)==='Y'?null:num(w.swl2);return h>0&&b!=null?Math.min(100,Math.max(0,(num(w.td)-b)/h*100)):null};
const isBack=p=>p+1e-6>=BACK;
/* minutes from the end of purging to the sample. A sample time earlier than the purge end is read as the next day. */
const waited=w=>{const e=mins(w.end),t=mins(w.time);return e==null||t==null?null:t<e?{m:t+1440-e,next:true}:{m:t-e}};
const early=(w,j)=>{const g=dry(w,j)==='Y'?waited(w):null;return !!g&&g.m<WAIT};
const hm=m=>(m>=60?Math.floor(m/60)+' hr':'')+(m%60||m<60?(m>=60?' ':'')+m%60+' min':'');
/* Pulled one sleeve, sampled it, and set the next one on the same visit */
const ns=(w,j)=>w.status==='sampled'&&np(w,j)&&!!w.newSleeve,nsTxt=(w,j)=>ns(w,j)&&'New HydraSleeve set';
const lastEvent=j=>{const m=/^(\d+)\s*of\s*(\d+)/i.exec(j.event||'');return !!m&&+m[1]>=+m[2]};
/* event 1, or no event number yet */
const firstEvent=j=>{const m=/^(\d+)/.exec(String(j.event||'').trim());return !m||+m[1]<=1};
const lockOld=w=>w.lockOk?w.lock:(w.lockActual||'');
const lockShown=w=>lockOld(w)||w.lock;
const t12=t=>t||''; /* 24-hour, like the paper form and the spreadsheet */
const n1=(n,s)=>n+' '+s+(n===1?'':'s');
const REP=[['bolts','Bolts replaced','bolt replaced'],['tap','Threads tapped','thread tapped'],['earBroken','Vault ears broken','vault ear broken'],['earStripped','Vault ears stripped','vault ear stripped']];
const FLG=[['lid','Replaced lid','New lid'],['gasket','Replaced gasket','New gasket'],['jplug','Replaced J-plug','New J-plug'],['padLoose','Vault pad loose','Vault pad loose'],['padBroken','Vault pad broken','Vault pad broken']];
const repairs=w=>[...REP.filter(r=>w[r[0]]>0).map(r=>w[r[0]]+' '+(w[r[0]]===1?r[2]:r[2].replace(/^(bolt|vault ear|thread)/,'$1s'))),...FLG.filter(r=>w[r[0]]).map(r=>r[2])];
const reasonTxt=w=>w.status==='noaccess'?(w.reason||'Not accessed'):'';
const lnapl=w=>{if(!hasProduct(w))return'';const t=thick(w);return t==null?'LNAPL present':`LNAPL ${fmt(t)} ft (${(t*12).toFixed(1)} in)`};

function checks(w,j){
  const R=[],add=(ok,t,c)=>R.push({ok,t,c});
  if(pics(w)){const a=!!FF.shotOf(w,LOC),b=!!FF.shotOf(w,COND);add(a&&b?true:null,a&&b?'Both photos taken':`Photo${a||b?'':'s'} still needed: ${[!a&&'from 10 ft away',!b&&'close-up'].filter(Boolean).join(' and ')}`)}
  if(w.status==='noaccess'){add(w.reason?true:null,'Reason recorded for no access');add(null,'Call the office for instructions');return R}
  const T=typ(w);
  if(T){
    if(T==='D'){const r=ran(w);add(w.start?true:null,'Time the water was turned on');add(r==null?null:r>=RUN,r==null?`Water ran at least ${RUN} minutes`:r<0?`Sample time ${w.time} is before the water was turned on (${w.start})`:`Water ran ${r} minute${r===1?'':'s'} before sampling`,r!=null&&r<RUN?`Run it at least ${RUN} minutes before sampling`:'')}
    add(w.time?true:null,'Sample time recorded');
    if(T==='D')add(null,firstEvent(j)?'Domestic Well Contact Form: get the details for this report':'Domestic Well Contact Form: update it if the contact or well use changed','KDHE wants it with the first report, a renewed scope of work, and any change');
  }else{
  const swl=num(w.swl),td=num(w.td),pr=num(w.product);
  if(w.diam==='C'&&w.status==='sampled'&&!np(w,j))add(dia(w)>0?true:null,dia(w)>0?`Custom diameter ${fmt(dia(w))}"`:'Type the custom diameter');
  add(swl==null||td==null?null:swl<=td,swl!=null&&td!=null&&swl>td?`Water level (${fmt(swl)}) is deeper than the well (${fmt(td)})`:'Water level is above the well bottom');
  if(pr!=null)add(swl==null?null:pr<=swl,swl!=null&&pr>swl?`Product depth (${fmt(pr)}) is below the water level (${fmt(swl)}). Enter the depth down to the product, not its thickness.`:'Product sits on top of the water','Product depth is measured down from the top of casing, in feet');
  if(w.status==='sampled'){
    if(!np(w,j)){
      const c=calc(w),a=num(w.actual),d=dry(w,j);
      add(c==null||a==null?null:a+1e-9>=c||w.dry==='Y',c==null||a==null?'Purged 3 well volumes, or bailed dry':a+1e-9>=c?`Purged ${fmt(a)} of ${fmt(c)} gal`:d==='Y'&&w.dry==='Y'?`Bailed dry at ${fmt(a)} of ${fmt(c)} gal`:`Purged ${fmt(a)} of ${fmt(c)} gal. Tap Bailed dry: Y if it went dry.`,GPF[dia(w)]?'3 well volumes, from the form\'s purge table':'3 well volumes, worked out from the diameter');
      const s=mins(w.start),e=mins(w.end),t=mins(w.time);
      add(s==null||e==null?null:e>=s,s!=null&&e!=null&&e<s?'Purge end is before purge start':'Purge end is after purge start');
      if(d==='Y'){const g=waited(w);
        add(g==null||(g.next&&g.m>=WAIT)?null:g.m>=WAIT,g==null?'Bailed dry: wait 2 to 24 hours before sampling':g.next?(g.m>=WAIT?`Sample time is earlier than the purge end. If it was sampled the next day, that is ${hm(g.m)} after purging.`:`Sample time ${t12(w.time)} doesn't fit with purging ended at ${t12(w.end)}`):`Bailed dry, sampled ${hm(g.m)} after purging`,g&&g.next&&g.m>=WAIT?'Set the date at the top of this well to the day it was sampled':g&&g.m<WAIT?'KDHE SOP: no sooner than 2 hours after purging a well dry':'KDHE SOP BER-01, for a well purged dry')}
      else add(e==null||t==null?null:t>=e,e!=null&&t!=null&&t<e?`Sample time ${t12(w.time)} is before purging ended (${t12(w.end)})`:'Sampled after purging ended');
    }else{add(w.time?true:null,'Sample time recorded');if(w.newSleeve||!lastEvent(j))add(w.newSleeve?true:null,'New sleeve set for the next event')}
    if(!np(w,j)){const s2=num(w.swl2),p=back(w,j),dy=dry(w,j)==='Y';
      if(s2!=null&&td!=null&&s2>td)add(false,'Water level before sampling is deeper than the well');
      else if(dy)add(s2==null?null:true,s2==null?'Record the water level before sampling':'Water level before sampling recorded','No recharge level to meet on a well bailed dry');
      else add(p==null?null:isBack(p),p==null?`Water back to at least ${BACK}% before sampling`:`Water was ${Math.floor(p+1e-6)}% back before sampling`,p!=null&&!isBack(p)?'Wait longer if you can. If not, write the recharge rate in the notes and contact the KDHE project manager.':'RFP: as close as possible to static')}
  }
  add(w.lockOk?true:(w.lock&&w.lockActual?lockKey(w.lockActual)===lockKey(w.lock):(w.lockActual?true:null)),w.lock&&w.lockActual&&!w.lockOk&&lockKey(w.lockActual)!==lockKey(w.lock)?`Lock on the well (${w.lockActual}) doesn't match the work order (${w.lock})`:'Old KDHE lock checked');
  const k=lockKey(w.newLock),dup=k&&j.wells.find(x=>x!==w&&lockKey(x.newLock)===k),same=k&&j.wells.find(x=>k===lockKey(lockShown(x)));
  add(!k?null:!dup&&!same,dup?`New lock ${w.newLock} is also entered for ${dup.id}`:same?`New lock ${w.newLock} is the old lock on ${same.id}`:k?`New lock ${w.newLock} recorded`:'New KDHE lock, if it was replaced');
  }
  if(w.ms||w.msd)add(!!(w.ms&&w.msd),w.ms&&w.msd?'MS and MSD both from this well':'MS and MSD must come from the same well. Mark both.','Label the bottles with the well ID and time');
  if(w.dup)add(true,'Label the duplicate bottles Dup. No well ID or time.','Blind sample for the lab');
  return R;
}
/* Two photos at every well that is gauged or sampled. Optional for taps, surface water and wells the crew couldn't get to.
   LOC is also the file name that last.js looks for on the next visit. No digits in these names: live.js numbers the files. */
const LOC='Location',COND='Well condition',pics=w=>w.status!=='noaccess'&&!typ(w);
const noPics=(w,j)=>pics(w)&&FF.shotDue(w,j)?[[LOC,'10 ft photo'],[COND,'close-up']].filter(([k])=>!FF.shotOf(w,k)).map(x=>x[1]):[];
const done=(w,j)=>{
  if(noPics(w,j).length)return false;
  if(w.status==='noaccess')return !!w.reason;
  if(typ(w))return !!w.time&&(typ(w)==='G'||!!w.start);
  const lock=!w.lock||!!(w.lockOk||w.lockActual),g=num(w.swl)!=null&&num(w.td)!=null;
  if(gauged(w))return g&&lock;
  return w.status==='sampled'&&g&&lock&&!!w.time&&(np(w,j)||(num(w.actual)!=null&&!!w.start&&!!w.end));
};

/* ---------- live well picture ---------- */
function picture(w,j){
  const td=num(w.td),swl=num(w.swl),pr=num(w.product),s2=np(w,j)?null:num(w.swl2),max=Math.max(td||0,swl||0,s2||0,10)*1.06,W=300,H=330,y0=30,y1=H-20,y=v=>y0+v/max*(y1-y0),bx=112,bw=46;
  let o=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Water level in ${esc(w.id||'well')}"><rect y="${y0}" width="${W}" height="${y1-y0+8}" fill="#efe5d2"/><rect y="${y0-5}" width="${W}" height="6" fill="#628233"/><text x="6" y="${y0-10}" class="m">Top of casing</text>`;
  const st=max>60?10:max>30?5:2;for(let v=0;v<=max;v+=st)o+=`<text x="30" y="${y(v)+4}" text-anchor="end" style="fill:#5d6652">${v}</text><line x1="34" x2="40" y1="${y(v)}" y2="${y(v)}" stroke="#9aa389"/>`;
  o+=`<rect x="${bx}" y="${y0-8}" width="${bw}" height="${y(td??max)-y0+8}" fill="#fff" stroke="#1f2617" stroke-width="1.6"${td==null?' stroke-dasharray="4 4"':''}/>`;
  const lab=[],bot=td??max;
  if(swl!=null&&swl<bot){o+=`<rect x="${bx+1.5}" y="${y(swl)}" width="${bw-3}" height="${y(bot)-y(swl)-1}" fill="#8CC0E8"/>`;lab.push([y(swl),'Water level',fmt(swl)+' ft'])}
  if(pr!=null&&swl!=null&&pr<swl){o+=`<rect x="${bx+1.5}" y="${y(pr)}" width="${bw-3}" height="${Math.max(3,y(swl)-y(pr))}" fill="#8a4b12"/>`;lab.push([y(pr),'Product',fmt(swl-pr)+' ft thick'])}
  if(s2!=null&&swl!=null&&Math.abs(s2-swl)>.005){o+=`<line x1="${bx-14}" x2="${bx+bw+14}" y1="${y(s2)}" y2="${y(s2)}" stroke="#1d6fb8" stroke-width="1.6" stroke-dasharray="4 3"/>`;lab.push([y(s2),'Before sampling',fmt(s2)+' ft'])}
  if(td!=null)lab.push([y(td),'Total depth',fmt(td)+' ft']);
  lab.sort((a,b)=>a[0]-b[0]);const pos=[];lab.forEach((l,i)=>pos[i]=Math.max(l[0],i?pos[i-1]+28:y0+6));for(let i=lab.length-1,lim=H-14;i>=0;i--){pos[i]=Math.min(pos[i],lim);lim=pos[i]-28}
  lab.forEach(([ly,t,s],i)=>{const p=pos[i];o+=`<line x1="${bx+bw+2}" x2="${bx+bw+12}" y1="${ly}" y2="${p-4}" stroke="#7c856f"/><text x="${bx+bw+15}" y="${p-2}" style="fill:#1f2617">${esc(t)}</text><text x="${bx+bw+15}" y="${p+11}" style="fill:#5d6652">${esc(s)}</text>`});
  return o+'</svg>';
}
function side(w,j,R){
  if(w.status==='noaccess')return `<h3>${esc(w.id||'Well')}</h3>${FF.checks(R)}`;
  const T=typ(w);
  if(T){const r=ran(w),a=mins(w.start);return `<h3>${esc(w.id||'Sample')}</h3><div class="calc">${T==='G'?'<b>Grab sample</b><br>Surface water. No gauging or purging.':a==null?`<b>Run the water ${RUN} minutes</b><br>Tap Now when you turn it on.`:r==null?`<b>Sample at ${hhmm(a+RUN)} or later</b><br>Water on at ${esc(w.start)}, plus ${RUN} minutes.`:`<b>Water ran ${r} min</b><br>On at ${esc(w.start)}, sampled at ${esc(w.time)}.`}</div>${FF.checks(R)}`}
  const h=col(w),c=calc(w),x=[];
  if(!np(w,j)&&w.status==='sampled'){
    x.push(c==null?`<span class="mute">Enter ${h==null?'water level and total depth':'the well diameter'} to see the purge volume.</span>`:`<b>Purge ${fmt(c)} gal</b><br>${fmt(h)} ft of water in a ${fmt(dia(w))}" well, 3 volumes, rounded up to the next ¼ gal.`);
  }else if(h!=null)x.push(`${fmt(h)} ft of water in the well.${np(w,j)&&w.status==='sampled'?' HydraSleeve: no purging needed.':''}`);
  const s=num(w.swl),s2=np(w,j)?null:num(w.swl2);if(!np(w,j)&&w.status==='sampled'&&s2==null&&backTo(w)!=null){const e=mins(w.end),d=dry(w,j)==='Y';
    x.push(!d?`<b>Sample when water is at ${fmt(backTo(w))} ft or higher</b><br>That is ${BACK}% of the water back.`:e!=null?`<b>Sample at ${hhmm(e+WAIT)} or later</b><br>Bailed dry at ${esc(w.end)}, plus 2 hours. Sample within 24 hours.`:'<b>Bailed dry: wait at least 2 hours</b><br>Enter the purge end time to see when.')}
  if(s!=null&&s2!=null&&s2-s>.005)x.push(`Water is ${fmt(s2-s)} ft lower than before purging.`);
  return `<h3>${esc(w.id||'Well')} as entered</h3>${picture(w,j)}${x.map(t=>`<div class="calc">${t}</div>`).join('')}${FF.checks(R)}`;
}
const methodBtns=(at,hs)=>`<div class="seg s2"><button type="button" ${at}="N" class="${hs?'':'on'}" aria-pressed="${!hs}">Purge and sample</button><button type="button" ${at}="Y" class="${hs?'on':''}" aria-pressed="${hs}">HydraSleeve<small>no purge</small></button></div>`;
const jobMethod=j=>{const s=setOnly(j),v=s?'S':j.noPurge?'Y':'N';return `<div class="seg s3">${[['N','Purge and sample',''],['Y','HydraSleeve','no purge'],['S','Set HydraSleeves','sample later']].map(([k,t,h])=>`<button type="button" data-jm="${k}" class="${v===k?'on':''}" aria-pressed="${v===k}">${t}${h?`<small>${h}</small>`:''}</button>`).join('')}</div>`};
function card(w,j){
  const acc=w.status!=='noaccess',smp=w.status==='sampled',T=typ(w),well=acc&&!T,pg=smp&&!np(w,j)&&!T;
  if(w.diam==='5'||w.diam==='6'){w.dcustom=w.diam;w.diam='C'} /* jobs saved before Custom replaced these buttons */
  return `<div class="two sec">${f('Well ID','id',w.id,{t:'text'})}${f('Date','date',w.date||j.date,{t:'date'})}</div>
  <div class="sec">${seg('status',ST.filter(s=>!isType(w)||s[0]==='sampled'||s[0]==='noaccess'||s[0]===w.status),w.status,'s2')}</div>
  <div class="sec"><div class="lab">Photos</div><div class="shots"><div class="shot last" data-last></div>${FF.shot('1. From about 10 ft away','Show a building, pole or curb that helps find the well.',LOC,{opt:!pics(w)})}${FF.shot('2. Close-up','Show the condition of the well.',COND,{opt:!pics(w)})}</div></div>
  ${acc?'':`<div class="sec"><div class="lab">Why? <span class="mute">Call the office for instructions.</span></div>${seg('reason',[['Not located','Not located'],['Covered','Covered'],['No permission','No permission'],['Damaged','Damaged']],w.reason)}<div style="margin-top:8px">${f('Or type the reason','reason',w.reason,{t:'text'})}</div></div>`}
  ${smp?`<div class="sec"><div class="lab">Well diameter or type</div>${seg('diam',DIAM,w.diam,'s3')}${w.diam==='C'?`<div style="margin-top:10px">${f('Inside diameter (in)','dcustom',w.dcustom,{ph:'e.g. 3'})}</div>`:''}</div>`:''}
  ${smp&&!T?`<div class="sec">${methodBtns('data-wm',!pg)}</div>`:''}
  ${well?`<div class="three sec">${f('Product depth (ft)','product',w.product,{ph:'none'})}${f('Static water level (ft)','swl',w.swl)}${f('Total depth (ft)','td',w.td,{ref:w.tdPlan?'WO ~'+w.tdPlan:''})}</div>
  <div class="alert" data-lnapl></div>`:''}
  ${pg?`<div class="sec"><div class="lab">Purge <span class="ref" data-calc></span></div><div class="two">${time('Start','start',w.start)}${time('End','end',w.end)}</div><div class="two" style="margin-top:12px;align-items:end">${f('Gallons purged','actual',w.actual)}<div class="quick" style="margin:0 0 4px"><button type="button" data-full>Purged full amount</button></div></div>
    <div class="lab" style="margin-top:12px;font-size:14px;font-weight:700;color:var(--mute)">Bailed dry? <span data-dry></span></div>${seg('dry',[['Y','Yes'],['N','No']],w.dry,'s2')}</div>`:''}
  ${smp?`<div class="two sec">${T==='D'?time('Water turned on','start',w.start):''}${pg?f('Water level before sampling (ft)','swl2',w.swl2):''}${time('Sample time','time',w.time)}</div>`:''}
  ${well?`<div class="sec"><div class="lab">KDHE lock, old</div>${w.lock?`<div class="quick" style="margin-top:0"><button type="button" data-lockok class="${w.lockOk?'on':''}">Matches ${esc(w.lock)}</button></div>`:''}
    <input type="text" inputmode="numeric" data-k="lockActual" value="${esc(w.lockActual)}" aria-label="Old lock number" placeholder="${w.lock?'Different number? Type it here':'Lock number'}" style="margin-top:8px" ${w.lockOk?'disabled':''} autocomplete="off"></div>
  <div class="sec"><label class="f">KDHE lock, new<input type="text" inputmode="numeric" data-k="newLock" value="${esc(w.newLock)}" autocomplete="off"></label></div>`:''}
  ${acc?`<div class="sec two">${smp&&np(w,j)?chk('New sleeve set','newSleeve',w.newSleeve):''}${well||w.newBailer?chk('New bailer','newBailer',w.newBailer):''}${smp?chk('Dup taken here','dup',w.dup)+chk('MS','ms',w.ms)+chk('MSD','msd',w.msd):''}</div>`:''}
  ${T&&!repairs(w).length?'':`<details class="more sec" ${repairs(w).length?'open':''}><summary>Well repairs and parts</summary><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))">${REP.map(r=>ctr(r[1],r[0],w[r[0]])).join('')}${FLG.map(r=>chk(r[1],r[0],w[r[0]])).join('')}</div></details>`}
  <div class="sec">${f('Notes','notes',w.notes,{t:'text',ph:'Odor, sheen, color, damage…'})}</div>
  <div class="sec">${cam('Add another photo','')}</div>`;
}
/* ---------- chain of custody ---------- */
const split=t=>String(t||'').split(';').map(x=>x.trim()).filter(Boolean);
const analyses=j=>split(j.an);
const idx=(t,n)=>/^all$/i.test(String(t??'').trim())?Array.from({length:n},(_,i)=>i):String(t??'').split(/[^\d]+/).filter(Boolean).map(x=>+x-1).filter((x,i,a)=>x>=0&&x<n&&a.indexOf(x)===i).sort((p,q)=>p-q);
const marks=(w,j)=>idx(w.ax??w.a,analyses(j).length),tbMarks=j=>idx(j.tb,analyses(j).length);
/* rows on the COC: timed wells in form order, then duplicates (blind: no time and no well ID), then the trip blank */
function samples(j){
  const S=j.wells.filter(w=>w.status==='sampled'&&w.time),D=S.filter(w=>w.dup);
  return[...S.map(w=>({id:w.id,mx:typ(w)==='G'?'SW':'',date:w.date||j.date,time:w.time,a:marks(w,j),nc:w.nc,ms:w.ms,msd:w.msd,note:[w.ms&&'MS',w.msd&&'MSD'].filter(Boolean).join('/')})),
    ...D.map((w,i)=>({mx:typ(w)==='G'?'SW':'',id:D.length>1?'Dup '+(i+1):'Dup',a:marks(w,j),nc:w.dupNc,note:''})),...(tbMarks(j).length?[{id:'TB',a:tbMarks(j),nc:j.tbNc,note:''}]:[])];
}
const cocKey=j=>JSON.stringify([j.an,samples(j)]);
function cocIssues(j){
  if(setOnly(j))return[];
  const o=[],A=analyses(j),S=j.wells.filter(w=>w.status==='sampled'),un=S.filter(w=>!w.time).map(w=>w.id),na=S.filter(w=>w.time&&!marks(w,j).length).map(w=>w.id),max=10;
  if(!A.length)o.push('No analyses are listed. Add them under Edit job info.');else if(A.length>max)o.push(`This form has room for ${max} analyses.`);
  if(un.length)o.push(`Left off until they have a sample time: ${un.join(', ')}.`);if(A.length&&na.length)o.push(`No analysis marked for ${na.join(', ')}.`);
  if(j.trip&&!tbMarks(j).length)o.push('The work order asks for a trip blank, but none is marked.');
  const h=(j.hands||[])[0];if(h&&h.rs&&j.signedKey&&j.signedKey!==cocKey(j))o.push('Samples changed after custody was signed. Check the COC and sign again.');
  return o;
}
const stampNow=()=>FF.today()+'T'+FF.nowTime(),showDT=s=>s?fmtDate(s.split('T')[0])+' '+s.split('T')[1]:'';
const markBtns=(k,on,j)=>analyses(j).map((a,i)=>`<button type="button" data-mark="${k}" data-n="${i}" class="${on.includes(i)?'on':''}" aria-label="${esc(a)}" aria-pressed="${on.includes(i)}">${i+1}</button>`).join('');
function cocHTML(j){
  if(setOnly(j))return '<section class="card" id="coc"><h2>Chain of custody (Pace)</h2><p class="mute" style="margin:10px 0 0">HydraSleeves were set and no wells are marked Sampled, so there is no COC for this trip.</p></section>';
  const A=analyses(j),S=j.wells.map((w,i)=>[w,i]).filter(([w])=>w.status==='sampled'),I=cocIssues(j),H=j.hands&&j.hands.length?j.hands:[{}],max=4;
  const nc=(k,v,l)=>`<input type="number" inputmode="numeric" data-nc="${k}" value="${esc(v)}" placeholder="#" aria-label="Containers for ${esc(l)}" style="min-height:44px;font-size:16px;padding:6px 8px">`;
  const row=(id,sub,m,n)=>`<div class="cocr"><b>${esc(id)}</b><span class="mute small">${sub}</span><div class="quick" style="margin:0">${m}</div>${n}</div>`;
  const side=(h,i,k,l)=>`<div class="sub" style="margin:0"><div class="small mute" style="font-weight:700">${l}</div>${h[k+'s']?`<img src="${h[k+'s']}" alt="Signature" style="height:54px;max-width:100%;object-fit:contain;background:#fff;border-radius:6px"><div class="small">${esc(h[k+'c'])}<br><b>${esc(showDT(h[k+'t']))}</b></div><button type="button" class="btn sm danger" data-unsign="${k}" data-n="${i}" style="margin-top:6px">Clear</button>`:`<button type="button" class="btn sm" data-sign="${k}" data-n="${i}" style="margin-top:6px">Sign</button>`}</div>`;
  return `<section class="card" id="coc"><h2>Chain of custody (Pace)</h2>
  ${A.length?`<ol class="small" style="margin:12px 0;padding-left:22px">${A.map(a=>`<li>${esc(a)}</li>`).join('')}</ol>`:''}
  <div class="cocr mute small" style="border:0"><b>Sample</b><span>Collected</span><span>Analyses</span><span>Bottles</span></div>
  ${S.map(([w,i])=>row(w.id,w.time?`${esc(fmtDate(w.date||j.date))} ${esc(w.time)}${w.ms||w.msd?'<br>'+[w.ms&&'MS',w.msd&&'MSD'].filter(Boolean).join('/'):''}`:'not sampled yet',markBtns(i,marks(w,j),j),nc(i,w.nc,w.id))).join('')}
  ${S.filter(([w])=>w.dup).map(([w,i])=>row('Dup',`no time or well ID on the COC<br>(from ${esc(w.id)})`,'<span class="small mute">same as '+esc(w.id)+'</span>',nc('d'+i,w.dupNc,'Dup'))).join('')}
  ${A.length?row('TB','trip blank',markBtns('tb',tbMarks(j),j),nc('tb',j.tbNc,'trip blank')):''}
  <label class="f" style="margin-top:12px">Remarks for the lab<input type="text" data-j="remarks" value="${esc(j.remarks)}" autocomplete="off"></label>
  <h3 style="margin:18px 0 8px;font-size:16px">Custody</h3>${H.map((h,i)=>`<div class="two" style="margin-bottom:10px">${side(h,i,'r','Relinquished by')}${side(h,i,'c','Received by')}</div>`).join('')}
  ${H.length<max&&H[H.length-1].rs?'<button type="button" class="btn sm" data-addhand>+ Add a handoff</button>':''}
  ${I.length?`<div class="warn" role="status">${I.map(esc).join('<br>')}</div>`:''}</section>`;
}
/* ---------- PDFs ---------- */
const dates=j=>{const d=[...new Set(j.wells.filter(w=>w.status!=='noaccess'&&(w.time||w.swl!=='')).map(w=>w.date||j.date))].sort();return d.length>1?fmtDate(d[0])+' - '+fmtDate(d[d.length-1]):fmtDate(d[0]||j.date)};
const other=(w,j)=>[reasonTxt(w),typTxt(w),setTxt(w),nsTxt(w,j),lnapl(w),dry(w,j)==='Y'&&'Bailed dry',...repairs(w),w.notes].filter(Boolean).join(', ');
const cnt=(j,s)=>j.wells.filter(w=>s==='gauged'?gauged(w):w.status===s).length;
const custTxt=(w,j)=>w.status==='sampled'&&w.diam==='C'&&dia(w)>0&&!np(w,j)&&`${fmt(dia(w))}" well`;
const X={np,typ,typTxt,custTxt,ns,gauged,calc,dry,lockOld,lnapl,other,samples,analyses,dates,dt:(d,t)=>t?fmtDate(d)+' '+t:'',hasNote:w=>w.diam==='C'&&w.status==='sampled'||repairs(w).length||w.notes||hasProduct(w)||w.ms||w.msd||w.dup};
const MAKE={form:['Sampling form',async(j,ph=true)=>PDFS.form(j,X,ph?await FF.photos(j):[])],kdhe:['KDHE event summary',j=>PDFS.kdhe(j,X)],coc:['Chain of custody',j=>PDFS.coc(j,X)]};
/* What ../shared/live.js saves by itself once the form is signed. The COC waits for the crew to sign it over. If samples change
   after that, the signed COC is left alone until the crew signs again or makes a new one. */
const custody=j=>((j.hands||[])[0]||{}).rs,autoPDFs=(j,ph)=>Object.entries(MAKE).filter(([k])=>k!=='coc'||(!setOnly(j)&&!(custody(j)&&j.signedKey&&j.signedKey!==cocKey(j)))).map(([k,v])=>[k,v[0],k!=='coc'||!!custody(j),()=>v[1](j,ph)]);
async function makePDF(keys){
  const j=FF.cur();FF.msg('Making the PDF…','This takes a few seconds.',[]);
  try{const F=[];for(const k of keys)F.push(await MAKE[k][1](j));F.forEach((f,i)=>{f.label=MAKE[keys[i]][0];f.key=keys[i]});FF.live&&FF.live.pdfs(j,F);
    if(F.length===1)FF.sendList('PDF is ready',F);else FF.sendList('PDFs are ready',F,{label:'Save all as one PDF',file:await PDFS.join(F,FF.base()+' MON.pdf')})}
  catch(e){console.error(e);FF.msg('Could not make the PDF',/room for/.test(e.message)?esc(e.message)+' Remove some, or split them between two jobs.':'Open the form once with signal so it can store the blank forms, then try again.')}
}
function pdfMenu(){
  const j=FF.cur(),so=setOnly(j),M=Object.entries(MAKE).filter(([k])=>k!=='coc'||!so),open=j.wells.filter(w=>!done(w,j)).map(w=>w.id||'new well'),h=(j.hands||[])[0]||{},nn=lastEvent(j)?[]:j.wells.filter(w=>w.status==='sampled'&&np(w,j)&&!w.newSleeve).map(w=>w.id),short=j.wells.filter(w=>typ(w)==='D'&&ran(w)!=null&&ran(w)<RUN).map(w=>w.id),lowW=j.wells.filter(w=>{const p=back(w,j);return p!=null&&!isBack(p)}).map(w=>w.id),soon=j.wells.filter(w=>early(w,j)).map(w=>w.id),dom=firstEvent(j)?j.wells.filter(w=>typ(w)==='D').map(w=>w.id):[],I=[dom.length&&`Reminder: KDHE needs a Domestic Well Contact Form with this report for ${dom.join(', ')}.`,lowW.length&&`Water less than ${BACK}% back before sampling: ${lowW.join(', ')}. Put the recharge rate in the notes and contact the KDHE project manager.`,soon.length&&`Bailed dry and sampled less than 2 hours later: ${soon.join(', ')}.`,short.length&&`Water ran less than ${RUN} minutes: ${short.join(', ')}.`,nn.length&&`New sleeve not marked: ${nn.join(', ')}.`,j.wells.some(w=>noPics(w,j).length)&&`Photos missing: ${j.wells.filter(w=>noPics(w,j).length).map(w=>`${w.id||'new well'} (${noPics(w,j).join(', ')})`).join(', ')}.`,open.length&&`Not finished: ${open.join(', ')}.`,!j.staff&&'Field staff name is blank.',!j.sig&&'The field staff signature is missing.',!j.freq&&'KDHE summary: event frequency is not picked.',!so&&!h.rs&&'COC: not signed as relinquished yet.',...cocIssues(j).map(x=>'COC: '+x)].filter(Boolean);
  FF.msg('Make PDFs',`${I.length?`<div class="warn" style="margin:0 0 14px">${I.map(esc).join('<br>')}</div>`:''}<div style="display:grid;gap:10px">${M.map(([k,v])=>`<button type="button" class="btn" data-mk="${k}">${v[0]}</button>`).join('')}<button type="button" class="btn pri" data-mk="${M.map(m=>m[0]).join()}">${so?'Both':'All three'}</button></div>`,[['Close','']]);
  document.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>makePDF(b.dataset.mk.split(',')));
}
/* ---------- Excel copy, same layout as the current "Sampling Form.xlsx" so the monitoring report step can read it ---------- */
function excel(j){
  const R={},S=FF.serial,n=v=>num(v)??'';
  R[1]={A:['GROUNDWATER SAMPLING FORM',1]};
  R[3]={B:['Site Name:',6],C:[j.site],H:['Field Staff (first/last name):',6],I:[j.staff]};R[4]={B:['Site Address:',6],C:[j.address]};
  R[5]={B:['KDHE ID:',6],C:[j.siteCode],H:['Arrival Time:',6],I:[S(j.date,j.arrive),4],J:['Departure Time',6],K:[j.depart?S(j.departDate||j.date,j.depart):'',4]};R[6]={B:['Date:',6],C:[S(j.date),3]};
  const hd=(r,o)=>{R[r]={};for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWX')R[r][c]=[o[c]||'',2]};
  hd(8,{A:'Well ID',B:'DEPTHS (ft) (prior to purging)',E:'PURGE VOLUMES (gal)*',G:'PURGE TIME',I:'SAMPLING',K:'KDHE LOCK',N:'Bailed Dry Y/N',O:'New Bailer',P:'New Lid',Q:'New Gasket',R:'J-Plug',S:'Thread Tap',T:'MS',U:'MSD',V:'Gauged',W:'Not Accessed',X:'Comments/Notes'});
  hd(9,{B:'Product',C:'SWL',D:'Total',E:'Calculated',F:'Actual',G:'Start',H:'End',I:'SWL (prior to sampling)',J:'Sample Time',K:'Old',L:'New'});
  j.wells.forEach((w,i)=>{const d=w.date||j.date,ok=w.status!=='noaccess'&&!typ(w),na=w.status==='noaccess',s=w.status==='sampled',p=s&&!np(w,j)&&!typ(w),t=v=>v?S(d,v):'';
    R[10+i]={A:[w.id,5],B:[ok?n(w.product):'',5],C:[ok?n(w.swl):'',5],D:[ok?n(w.td):'',5],E:[p?calc(w)??'':'',5],F:[p?n(w.actual):'',5],G:[p||typ(w)==='D'?t(w.start):'',4],H:[p?t(w.end):'',4],I:[p?n(w.swl2):'',5],J:[s?t(w.time):'',4],K:[ok?lockOld(w):'',5],L:[ok?w.newLock:'',5],N:[dry(w,j),5],O:[!!w.newBailer,5],P:[!!w.lid,5],Q:[!!w.gasket,5],R:[!!w.jplug,5],S:[!!w.tap,5],T:[!!w.ms,5],U:[!!w.msd,5],V:[gauged(w),5],W:[na,5],X:[[reasonTxt(w),typTxt(w),custTxt(w,j),setTxt(w),s&&np(w,j)&&'HydraSleeve, not purged',nsTxt(w,j),lnapl(w),w.dup&&'Dup taken here',...repairs(w),w.notes].filter(Boolean).join('; '),5]}});
  const e=Math.max(33,11+j.wells.length);R[e]={A:['Current property use: '+(j.use||'')]};R[e+1]={A:['Notes: '+(j.obs||'')]};
  const K={2:{A:['Kansas Petroleum Storage Tank Release Trust Fund',1]},3:{A:['Monitoring / OM&M Event Summary Form',1]},4:{A:['Site Name:',6],B:[j.site],F:['Vendor:',6],G:['Larsen & Associates, Inc.']},5:{A:['KDHE ID:',6],B:[j.siteCode],F:['Sampling Tech:',6],H:[j.staff]},6:{A:['Date Sampled:',6],B:[S(j.date),3],F:['Event #:',6],G:[j.event]},8:{A:['Event Frequency: '+(j.freq||''),6]},10:{A:['WELL #',2],B:['SAMPLED (X)',2],C:['GAUGED (X)',2],D:['NOT ACCESSED (X)',2],F:['OTHER*',2],I:['BAILERS** (X)',2]}};
  j.wells.forEach((w,i)=>K[13+i]={A:[w.id,5],B:[w.status==='sampled'?'x':'',5],C:[gauged(w)?'x':'',5],D:[w.status==='noaccess'?'x':'',5],F:[other(w,j),0],I:[w.newBailer?'x':'',5]});
  const k=Math.max(35,14+j.wells.length);K[k]={A:['Total No.',6],B:[cnt(j,'sampled'),5],C:[cnt(j,'gauged'),5],D:[cnt(j,'noaccess'),5],I:[j.wells.filter(w=>w.newBailer).length,5]};
  return FF.xlsx([{name:'GW Sampling Form',cols:[11,13,11,11,11,11,14,14,14,14,14,14,3,10,8,8,8,8,8,6,6,8,10,40],merges:['A1:O1','A8:A9','B8:D8','E8:F8','G8:H8','I8:J8','K8:L8'],rows:R},{name:'KDHE Invoice Form',orient:'portrait',cols:[14,13,13,16,3,16,14,20,14],merges:['A2:I2','A3:I3'],rows:K}],`${FF.base(j)} Sampling Form.xlsx`);
}

FF.start({
  tag:'gw-sampling',key:'gs.jobs.v1',db:'gs-photos',title:'Groundwater Sampling',list:'wells',one:'well',many:'wells',firstId:'MW1',fileTag:'GW Sampling',
  obsHint:'Site conditions, wells out of order, calls to the office…',sigLabel:'Field staff signature',staffLabel:'Field staff',shareLabel:'Send Excel copy',
  info:[['event','Event # (e.g. 1 of 4)'],['water','Water analytical'],['trip','Trip blank analytical'],['bailers','New bailers?'],['an','COC analyses, separated by ;'],['cName','COC contact'],['cPhone','Contact phone'],['cEmail','Contact email'],['cCc','Cc email'],['invTo','Invoice to'],['invEmail','Invoice email'],['po','Purchase order #'],['matrix','COC matrix code'],['labPM','Lab project manager'],['profile','Lab profile / template'],['prelog','Lab prelog / bottle order']],
  officeJob:['freq','noPurge','use','tb','crew','cState'],officeLabels:{event:'Event #',water:'Water analytical',trip:'Trip blank analytical',bailers:'New bailers',an:'COC analyses',cName:'COC contact',cPhone:'Contact phone',cEmail:'Contact email',cCc:'Cc email',invTo:'Invoice to',invEmail:'Invoice email',profile:'Lab profile',prelog:'Lab bottle order',labPM:'Lab project manager'},officeItem:{lock:'work-order lock',tdPlan:'work-order depth',a:'COC analyses'},
  match:['site','siteCode','due','event'],enteredJob:['arrive','depart','hands','remarks','tbNc'],
  entered:['swl','td','product','actual','start','end','swl2','time','dcustom','lockOk','lockActual','newLock','dry','newBailer','newSleeve','bolts','tap','lid','gasket','jplug','earBroken','earStripped','padLoose','padBroken','ms','msd','dup','nc','ax','notes','reason'],
  reseg:['status','reason','diam'],
  newJob:()=>({event:'',freq:'',water:'',trip:'',bailers:'',noPurge:false,use:'',arrive:'',depart:'',departDate:'',crew:'',an:'',tb:'',tbNc:'',matrix:'WT',cName:'',cPhone:'',cEmail:'',cCc:'',invTo:'',invEmail:'',po:'',cState:'Kansas',labPM:'',profile:'',prelog:'',remarks:'',hands:[]}),
  newItem:()=>({id:'',lock:'',date:'',status:'sampled',hs:'',reason:'',product:'',swl:'',td:'',diam:'2',dcustom:'',actual:'',start:'',end:'',dry:'',swl2:'',time:'',lockOk:false,lockActual:'',newLock:'',tdPlan:'',a:'all',ax:null,nc:'',dup:false,dupNc:'',newBailer:false,newSleeve:false,ms:false,msd:false,bolts:0,tap:0,earBroken:0,earStripped:0,lid:false,gasket:false,jplug:false,padLoose:false,padBroken:false,notes:'',photos:[]}),
  jobLine:j=>j.event&&'Event '+j.event,
  top:j=>`<div class="grid"><label class="f">Date<input type="date" data-j="date" value="${esc(j.date)}"></label><label class="f" style="grid-column:span 2">Field staff<input type="text" data-j="staff" value="${esc(j.staff)}" placeholder="First and last names" list="crew" autocomplete="off"><datalist id="crew">${split(j.crew).map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>${time('Arrival','arrive',j.arrive,1)}<label class="f">Departure date<input type="date" data-j="departDate" value="${esc(j.departDate||j.date)}"></label>${time('Departure','depart',j.depart,1)}</div>
    <div class="sec"><div class="lab">Sampling method, all wells <span class="mute" style="font-weight:500">One well different? Change it on that well.</span></div>${jobMethod(j)}</div>`,
  context:j=>[j.water,j.trip,j.bailers].some(Boolean)?`<section class="card"><h2>What to collect</h2><dl class="kv">${[['Water',j.water],['Trip blank',j.trip],['New bailers',j.bailers]].filter(x=>x[1]).map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl></section>`:'',
  bottom:j=>`<section class="card"><h2>KDHE event summary</h2><div class="two"><label class="f">Event #<input type="text" data-j="event" value="${esc(j.event)}" placeholder="1 of 4" autocomplete="off"></label><label class="f">Current property use<input type="text" data-j="use" value="${esc(j.use)}" autocomplete="off"></label></div><div class="sec"><div class="lab">Event frequency</div>${seg('freq',FREQ,j.freq,'',1)}</div><p class="mute small" style="margin:10px 0 0">The rest of the KDHE form fills in from the wells above.</p></section><div id="cocBox">${cocHTML(j)}</div>`,
  afterTotals(j){const b=document.getElementById('cocBox');if(!b)return;const a=document.activeElement;if(a&&b.contains(a)&&/^(INPUT)$/.test(a.tagName))return;b.innerHTML=cocHTML(j)},
  onJobNow(j,k){if(k==='depart'){j.departDate=FF.today();const x=document.querySelector('[data-j="departDate"]');if(x)x.value=j.departDate}},
  jobInput(t,j){const k=t.dataset.nc;if(k==null)return false;t.blur();if(k==='tb')j.tbNc=t.value;else if(k[0]==='d')j.wells[+k.slice(1)].dupNc=t.value;else j.wells[+k].nc=t.value;return true},
  jobClick(b,j){
    const d=b.dataset;if(d.jm){j.noPurge=d.jm!=='N';j.wells.forEach(w=>{w.hs='';if(d.jm==='S'){if(w.status==='sampled'&&!w.time&&!isType(w))w.status='set'}else if(w.status==='set')w.status='sampled'});FF.renderJob();return true}
    if(d.job==='pdf'){pdfMenu();return false}
    if(d.mark){const n=+d.n,c=d.mark==='tb'?tbMarks(j):marks(j.wells[+d.mark],j),v=(c.includes(n)?c.filter(x=>x!==n):[...c,n]).map(x=>x+1).sort((p,q)=>p-q).join(',');if(d.mark==='tb')j.tb=v;else j.wells[+d.mark].ax=v;return true}
    if(d.addhand!=null){j.hands.push({});return true}
    if(d.unsign){const h=j.hands[+d.n];FF.msg('Clear this signature?','The signature and time will be removed from the COC.',[['Cancel',''],['Clear','danger',()=>{['s','c','t'].forEach(k=>delete h[d.unsign+k]);FF.changed()}]]);return false}
    if(d.sign){const i=+d.n,k=d.sign;if(!j.hands)j.hands=[];if(!j.hands[i])j.hands[i]={};
      const go=()=>FF.askSig(k==='r'?'Relinquished by':'Received by',[{k:'c',l:'Company',v:k==='r'&&i===0?'Larsen & Associates, Inc.':''},{k:'t',l:'Date and time',v:stampNow(),t:'datetime-local'}],(v,s)=>{Object.assign(j.hands[i],{[k+'s']:s,[k+'c']:v.c,[k+'t']:v.t.slice(0,16)});if(i===0&&k==='r')j.signedKey=cocKey(j);FF.changed()},k==='r'&&i===0?j.sig:null);
      const I=k==='r'&&i===0?cocIssues(j).filter(x=>!/after custody/.test(x)):[];I.length?FF.msg('Check the COC first',I.map(esc).join('<br>'),[['Go back',''],['Sign anyway','pri',()=>setTimeout(go,50)]]):go();return false}
    return false;
  },
  sigHint:'Also signs the KDHE summary and "Collected by" on the COC.',foot:[['pdf','Make PDFs']],
  card,checks,done,side,
  sum:(w,j)=>w.status==='noaccess'?`Not accessed${w.reason?': '+w.reason:''}`:[w.status==='gauged'?'Gauged only':setTxt(w)||np(w,j)&&(ns(w,j)?'HydraSleeve, new one set':'HydraSleeve'),typ(w)&&(typ(w)==='G'?'Grab sample':'Domestic/spigot'),!typ(w)&&filled(w.swl)&&'SWL '+w.swl,!typ(w)&&filled(w.td)&&'TD '+w.td,w.status==='sampled'&&w.time&&t12(w.time),(w.photos||[]).length&&n1(w.photos.length,'photo')].filter(Boolean).join(' · ')||(w.lock?'Lock '+w.lock:''),
  after(w,j,el){
    FF.last&&FF.last(w,j,el);
    const c=calc(w),a=el.querySelector('[data-calc]');if(a)a.textContent=c==null?'3 well volumes':`Calculated ${fmt(c)} gal`;
    const d=el.querySelector('[data-dry]');if(d)d.innerHTML=!w.dry&&dry(w,j)?`<span class="ref">${dry(w,j)==='Y'?'Yes':'No'}, from the gallons</span>`:'';
    const p=el.querySelector('[data-lnapl]');if(p)p.textContent=hasProduct(w)?`${lnapl(w)}. Call the project manager. KDHE decides whether to collect a product sample.`:'';
  },
  onNow(w,j,put,k){if(!w.date&&FF.today()!==j.date){w.date=FF.today();put('date',w.date)}},
  act(b,w,j,put,i){if(b.dataset.wm){w.hs=(b.dataset.wm==='Y')===!!j.noPurge?'':b.dataset.wm;FF.redraw(i);return true}if(b.dataset.full!=null){const c=calc(w);if(c==null)FF.msg('Enter the depths first','The purge volume needs the static water level and total depth.');else put('actual',fmt(c));return true}},
  totals:j=>{const s=j.wells.filter(w=>w.status==='sampled'),g=j.wells.reduce((a,w)=>a+(w.status==='sampled'&&!np(w,j)&&!typ(w)?num(w.actual)||0:0),0),B=j.wells.reduce((a,w)=>a+(+w.bolts||0),0);
    const z=cnt(j,'set');
    return [...(s.length||!z?[[`${s.filter(w=>w.time).length} of ${s.length}`,s.some(typ)?'samples taken':'wells sampled']]:[]),...(z?[[`${j.wells.filter(w=>w.status==='set'&&done(w,j)).length} of ${z}`,'HydraSleeves set']]:[]),...(s.some(w=>np(w,j))&&(!lastEvent(j)||s.some(w=>ns(w,j)))?[[`${s.filter(w=>ns(w,j)).length} of ${s.filter(w=>np(w,j)).length}`,'new sleeves set']]:[]),[cnt(j,'gauged')-z,'gauged only'],[cnt(j,'noaccess'),'not accessed'],...((s.length||z)&&s.every(w=>np(w,j)||typ(w))?[]:[[fmt(g)+' gal','purge water']]),[j.wells.filter(w=>w.newBailer).length,'new bailers'],...(B?[[B,'bolts replaced']]:[])]},
  prints:[],
  pdfs:autoPDFs,signs:j=>(j.hands||[]).reduce((n,h)=>n+!!h.rs+!!h.cs,0),
  files:j=>[excel(j)]
});
}
