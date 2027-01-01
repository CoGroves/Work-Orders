/* Drilling Log form: one log per monitoring well or soil boring. Lithology, PID readings, well completion. */
{
const {esc,num,fmt,f,time,seg,cam,filled,fmtDate,mins}=FF;
const FILLS=[['concrete','Concrete','#b9b9b0'],['asphalt','Asphalt','#3e3e3a'],['gravel','Gravel','#b9a988'],['soil','Soil','#9c7a4f'],['grout','Grout','#cfd3d6'],['bentonite','Bentonite','#8ea7bd'],['sand','Sand','#ecd99a']];
const ODOR=['None','Faint','Moderate','Strong'],MOIST=['Dry','Slightly moist','Moist','Wet'],DRILL=['Yes','Hard','Refusal'];
/* Soil drop-down: group, then [name, soil class, picture color key]. Reference photos can hang off these names later. */
const SOILS=[['Clay',[['Lean clay','CL','clay'],['Fat clay','CH','clay'],['Sandy clay','','clay'],['Silty clay','CL-ML','clay'],['Gravelly clay','','clay'],['Clay','','clay']]],
 ['Silt',[['Silt','ML','silt'],['Sandy silt','','silt'],['Clayey silt','','silt']]],
 ['Sand',[['Sand','SP / SW','sand'],['Silty sand','SM','sand'],['Clayey sand','SC','sand'],['Gravelly sand','','sand']]],
 ['Gravel',[['Gravel','GP / GW','gravel'],['Sandy gravel','','gravel'],['Silty gravel','GM','gravel'],['Clayey gravel','GC','gravel']]],
 ['Surface and fill',[['Topsoil','','soil'],['Fill','','fill'],['Gravel and dirt','','gravel'],['Asphalt','','asphalt'],['Concrete','','concrete']]],
 ['Rock',[['Limestone','','limestone'],['Shale','','shale'],['Sandstone','','sandstone'],['Siltstone','','shale'],['Caliche','','caliche'],['Coal','','coal']]],
 ['Other',[['Other','describe below','']]]];
const SOIL=Object.fromEntries(SOILS.flatMap(g=>g[1].map(x=>[x[0],x])));
const COLORS=['Brown','Light brown','Dark brown','Reddish brown','Tan','Gray','Light gray','Dark gray','Olive','Orange','Red','Yellow','Black','White'];
const GRAIN=['Fine','Medium','Coarse','Fine to medium','Medium to coarse'],FIRM=['Loose','Soft','Firm','Stiff','Hard','Dense'];
const LEAD=['Topsoil','Organics'],MIX=[...LEAD,'Weathered','Sandy','Silty','Clayey','Gravelly','Brick','Coal-like material','Black spots'];
const KIND=[['lab','Lab sample'],['pid','PID only'],['unsat','Geotech, unsaturated'],['sat','Geotech, saturated']],GEO={unsat:'Unsat.',sat:'Sat.'};
const lc=x=>String(x||'').toLowerCase(),cap=x=>x?x[0].toUpperCase()+x.slice(1):'';
const color=l=>[...new Set([l.color,l.color2].filter(Boolean).map(lc))].join(' and ');
/* The written description, built from the picks in the order the crew writes it */
function describe(l){
  const m=l.mix||[],lead=LEAD.filter(x=>m.includes(x)&&x!==l.type).map(lc),t=l.type&&l.type!=='Other'?lc(l.type):'';
  const main=[color(l),m.includes('Weathered')&&'weathered',l.grain&&lc(l.grain)+'-grained',t].filter(Boolean).join(' ');
  const odor=l.odor==='None'?'no odor':l.odor?lc(l.odor)+' petroleum odor':'';
  const a=[...lead,main,...MIX.filter(x=>m.includes(x)&&!LEAD.includes(x)&&x!=='Weathered').map(lc),lc(l.firm),lc(l.moist),odor].filter(Boolean).join(', ');
  return[cap(a),num(l.wet)!=null&&`Wet at ${fmt(num(l.wet))} ft`,cap(String(l.also||'').trim().replace(/\.$/,''))].filter(Boolean).join('. ')+(a||l.also?'.':'');
}
/* Same picks in the order KOLAR lists them: material, weathering, texture, color, moisture, firmness */
const kolar=l=>[l.type&&l.type!=='Other'?lc(l.type):'other',(l.mix||[]).includes('Weathered')&&'weathered',...(l.mix||[]).filter(x=>x!=='Weathered').map(lc),lc(l.grain),color(l),lc(l.moist),lc(l.firm),l.odor&&l.odor!=='None'&&lc(l.odor)+' petroleum odor',num(l.wet)!=null&&`wet at ${fmt(num(l.wet))} ft`,l.also].filter(Boolean).join(', ');
const RIGS=['Simco 2800','Geoprobe 7720DT','Air rotary'],DIAS=['2.25','3','7.25','8.25'];
const OD={1:1.315,2:2.375,4:4.5};
const isMW=w=>w.type==='MW';
const rng=(a,b)=>filled(a)||filled(b)||a==='0'?`${fmt(num(a))}-${fmt(num(b))}`:'';
const lays=w=>w.layers.map(l=>({...l,a:num(l.from),b:num(l.to)})).filter(l=>l.a!=null&&l.b!=null&&l.b>l.a);
const fills=w=>FILLS.map(([k,n,c])=>({k,n,c,a:num(w[k+'From']),b:num(w[k+'To'])})).filter(x=>x.a!=null&&x.b!=null&&x.b>x.a);
const pids=w=>w.pid.map(p=>({...p,a:num(p.from),b:num(p.to),v:num(p.ppm)})).filter(p=>p.a!=null);
const labs=w=>w.pid.filter(p=>p.kind==='lab'),taken=w=>w.pid.filter(p=>p.kind!=='pid');
const hole=w=>num(w.wdia)??num(w.dia);
/* first water: what was typed, or the shallowest layer marked wet */
const water=w=>num(w.gw)??(()=>{const a=w.layers.map(l=>num(l.wet)??(l.moist==='Wet'?num(l.from):null)).filter(x=>x!=null);return a.length?Math.min(...a):null})();
const bottom=w=>num(w.td)??Math.max(0,...lays(w).map(l=>l.b));
const screenTop=w=>num(w.riser),screenBot=w=>{const r=num(w.riser),s=num(w.screen);return r!=null&&s!=null?r+s:null};
/* gaps and overlaps in a stack of intervals from ground surface to depth */
function stack(L,td){const g=[],o=[];let p=0;L.slice().sort((x,y)=>x.a-y.a).forEach(l=>{if(l.a>p+.05)g.push([p,l.a]);else if(l.a<p-.05)o.push([l.a,Math.min(p,l.b)]);p=Math.max(p,l.b)});if(td!=null&&p<td-.05)g.push([p,td]);return{g,o,p}}
const list=a=>a.map(x=>fmt(x[0])+'-'+fmt(x[1])+' ft').join(', ');

function checks(w){
  const R=[],add=(ok,t,c)=>R.push({ok,t,c}),td=num(w.td),L=lays(w),F=fills(w);
  if(L.length&&td!=null){const s=stack(L,td),deep=s.p>td+.05;add(!s.g.length&&!s.o.length&&!deep,s.g.length?`No description for ${list(s.g)}`:s.o.length?`Layers overlap at ${list(s.o)}`:deep?`Layers go to ${fmt(s.p)} ft, total depth is ${fmt(td)} ft`:'Described from surface to total depth')}else add(null,'Described from surface to total depth');
  /* work order checklist: sample the 2 ft interval with the highest reading in each 5 ft interval, until saturation */
  const P=pids(w).filter(p=>p.v!=null),win={};P.forEach(p=>{const k=p.a<1?0:Math.floor(p.a/5)*5||1;(win[k]=win[k]||[]).push(p)});
  const miss=Object.values(win).filter(a=>a.some(p=>p.kind==='lab')).filter(a=>{const m=Math.max(...a.map(p=>p.v));return !a.some(p=>p.kind==='lab'&&p.v===m)}).map(a=>{const m=a.reduce((x,y)=>y.v>x.v?y:x);return `${fmt(m.a)}-${fmt(m.b)} ft read ${fmt(m.v)} ppm but wasn't the lab sample`});
  add(!P.some(p=>p.kind==='lab')?null:!miss.length,miss.length?miss.join('; '):'Lab samples taken at the highest PID readings','Checklist: highest 2 ft interval within each 5 ft');
  const nt=taken(w).filter(p=>!p.time).length;if(taken(w).length)add(!nt,nt?`${nt} sample${nt>1?'s have':' has'} no time`:'Every sample has a time');
  const bare=w.layers.filter(l=>!l.type).length;if(w.layers.length)add(!bare,bare?`${bare} layer${bare>1?'s have':' has'} no soil type`:'Every layer has a soil type');
  const a=mins(w.start),b=mins(w.end);const late=taken(w).filter(p=>b!=null&&mins(p.time)!=null&&mins(p.time)>b&&!(a!=null&&b<a));if(late.length)add(false,`Sample time ${late.map(p=>p.time).join(', ')} is after the end time (${w.end})`);
  if(a!=null&&b!=null&&b<a)add(false,'End time is before start time. Add a note if drilling ran past midnight or into another day.');
  if(isMW(w)){
    const sb=screenBot(w),st=screenTop(w),sand=F.find(x=>x.k==='sand'),bent=F.find(x=>x.k==='bentonite'),od=OD[w.cdiam];
    add(sb==null||td==null?null:Math.abs(sb-td)<=.5,sb==null||td==null?'Riser plus screen equals total depth':Math.abs(sb-td)<=.5?`Screen from ${fmt(st)} to ${fmt(sb)} ft`:`Riser plus screen is ${fmt(sb)} ft, total depth is ${fmt(td)} ft`);
    add(!sand||sb==null?null:sand.a<=st+.01&&sand.b>=Math.min(sb,td??sb)-.05,!sand||sb==null?'Sand covers the whole screen':sand.a<=st+.01&&sand.b>=Math.min(sb,td??sb)-.05?`Sand covers the screen, ${fmt(st-sand.a)} ft above it`:`Sand is ${fmt(sand.a)}-${fmt(sand.b)} ft but the screen is ${fmt(st)}-${fmt(sb)} ft${bent&&bent.b>st+.05?`, so bentonite covers ${fmt(Math.max(st,bent.a))}-${fmt(Math.min(bent.b,sb))} ft of it`:''}`,'Sand should reach above the top of the screen. Check these before the WWC-5 is filed.');
    
    const fits=od&&hole(w)>od,wide=od&&hole(w)>=od+4-.01;if(od&&hole(w)!=null)add(wide,wide?`${fmt(hole(w))}" hole is wide enough for ${w.cdiam}" casing`:fits?`${fmt(hole(w))}" hole is narrow for ${w.cdiam}" casing. KDHE wants about ${(od+4).toFixed(1)}" or wider`:`${w.cdiam}" casing is about ${fmt(od)}" across and won't fit a ${fmt(hole(w))}" hole`,'LSA RFP 3.3.3.2: 4 in larger than the outside of the casing'+(wide?'':'. If the hole was opened up to set the well, enter that size under Completion'));
    const snug=sand&&bent&&Math.abs(bent.b-sand.a)<=.05,thin=snug&&bent.b-bent.a<1.95;add(!sand||!bent?null:snug&&!thin,!sand||!bent?'At least 2 ft of bentonite sits on the sand':thin?`Bentonite seal is only ${fmt(bent.b-bent.a)} ft thick, KDHE wants 2 ft`:snug?`Bentonite seal ${fmt(bent.b-bent.a)} ft thick on top of the sand`:`Bentonite ends at ${fmt(bent.b)} ft, sand starts at ${fmt(sand.a)} ft`,'LSA RFP 3.3.4.4: 2 ft of hydrated bentonite on the sand');
  }
  if(F.length&&td!=null){const s=stack(F,td),deep=s.p>td+.05;add(!s.g.length&&!s.o.length&&!deep,s.g.length?`Nothing entered for ${list(s.g)}`:s.o.length?`Fill overlaps at ${list(s.o)}`:deep?`Fill goes to ${fmt(s.p)} ft, total depth is ${fmt(td)} ft`:'Filled from bottom to surface, no gaps')}else add(null,isMW(w)?'Annulus filled from bottom to surface':'Boring plugged from bottom to surface');
  if(!isMW(w)){const x=F.filter(x=>['soil','sand','gravel'].includes(x.k)&&x.b>3.05);if(F.length)add(!x.length,x.length?`${x.map(y=>y.n).join(' and ')} used below 3 ft. KDHE wants grout or bentonite there`:'Grout or bentonite below 3 ft','LSA RFP 3.3.6.1 and K.A.R. 28-30-7(d)')}
  if(isMW(w)){const p=FF.shotOf(w,FIN),g=p&&p.gps;add(!p?null:!!g&&g.acc<=100,!p?'Photo of the well and pad, with GPS':!g?'The well and pad photo has no GPS location. Retake it.':g.acc>100?`The photo's GPS is only good to about ${g.acc} ft. Retake it in the open.`:`Well and pad photo, GPS within about ${g.acc} ft`);const q=!!FF.shotOf(w,LID);add(q||null,q?'Lid-off photo taken':'Photo with the lid off, showing the tag and J-plug','KRBCA Report Format, Section 5.0')}
  const plan=num(w.tdPlan);if(plan!=null&&td!=null&&Math.abs(plan-td)>1)add(false,`Total depth is ${fmt(td)} ft, work order says ${fmt(plan)} ft. Note why.`);
  return R;
}
/* Two photos of every finished monitoring well: the pad from farther back with GPS stamped on it, and a close-up with the lid off */
const FIN='Finished well',LID='Lid off with tag and J-plug',PICS=[[FIN,'well and pad'],[LID,'lid off']];
const lacks=w=>PICS.filter(([k])=>!FF.shotOf(w,k)).map(x=>x[1]),noPic=(w,j)=>isMW(w)&&FF.shotDue(w,j)&&lacks(w).length>0;
const done=(w,j)=>{const td=num(w.td),L=lays(w);return !noPic(w,j)&&!!(w.id&&w.start&&w.end&&td!=null&&L.length&&stack(L,td).p>=td-.05&&fills(w).length&&(!isMW(w)||(screenBot(w)!=null&&w.cdiam)))};

/* ---------- material estimate: borehole volume minus casing, by interval ---------- */
function bags(w,k){const x=fills(w).find(i=>i.k===k),D=isMW(w)?hole(w):num(w.dia);if(!x||!D||(isMW(w)&&D<=(OD[w.cdiam]||0)))return null;const d=isMW(w)?OD[w.cdiam]||num(w.cdiam)||0:0,sb=isMW(w)?screenBot(w)??Infinity:0;const A=v=>Math.PI/4*(v/12)**2,len=x.b-x.a,cas=Math.max(0,Math.min(x.b,sb)-x.a),v=A(D)*len-A(d)*cas;return v*(k==='sand'?100:70)/50}

/* ---------- live cross-section ---------- */
const ROCK={asphalt:['#3e3e3a','Asphalt'],concrete:['#b9b9b0','Concrete'],limestone:['#cfd6dc','Limestone'],sandstone:['#dcb878','Sandstone'],shale:['#7f8a91','Shale'],coal:['#333333','Coal'],clay:['#a9795a','Clay'],silt:['#c4b08a','Silt'],sand:['#ecd99a','Sand'],gravel:['#b9a988','Gravel'],caliche:['#e8dcc4','Caliche'],soil:['#6f5237','Topsoil'],fill:['#b59f7e','Fill']};
const rock=l=>{const x=SOIL[l.type],q=x&&ROCK[x[2]];return q?[0,q[0],x[0].length>13?q[1]:x[0]]:[0,'#ddd','']};
function side(w,j,R){
  const L=lays(w),F=fills(w),P=pids(w),td=num(w.td),plan=num(w.tdPlan),gw=water(w),sb=screenBot(w),st=screenTop(w);
  const max=Math.max(td||0,plan||0,sb||0,gw||0,...L.map(l=>l.b),...F.map(l=>l.b),...P.map(p=>p.b||p.a),10)*1.05,W=300,H=460,y0=36,y1=H-18,y=v=>y0+v/max*(y1-y0),u='d'+Math.random().toString(36).slice(2,7),bx=176,bw=44,mid=bx+bw/2;
  let o=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Boring log and well construction for ${esc(w.id||'boring')}"><defs><pattern id="${u}" width="6" height="5" patternUnits="userSpaceOnUse"><rect width="6" height="5" fill="#fff"/><line x1="0" x2="6" y1="2" y2="2" stroke="#1f2617" stroke-width="1.2"/></pattern></defs>
  <text x="42" y="14" style="fill:#5d6652">Lithology</text><text x="112" y="14" style="fill:#5d6652">PID</text><text x="${bx-4}" y="14" style="fill:#5d6652">${isMW(w)?'Well':'Plug'}</text>`;
  const step=max>80?20:max>35?10:max>16?5:2;for(let v=0;v<=max;v+=step)o+=`<text x="26" y="${y(v)+4}" text-anchor="end" style="fill:#5d6652">${v}</text><line x1="30" x2="36" y1="${y(v)}" y2="${y(v)}" stroke="#9aa389"/>`;
  o+=`<line x1="36" x2="36" y1="${y0}" y2="${y1}" stroke="#9aa389"/><rect x="38" y="${y0}" width="62" height="${y(td??max)-y0}" fill="none" stroke="#9aa389" stroke-dasharray="3 3"/>`;
  L.forEach(l=>{const r=rock(l),h=y(l.b)-y(l.a);o+=`<rect x="38" y="${y(l.a)}" width="62" height="${h}" fill="${r[1]}" stroke="#4a4a40" stroke-width=".7"/>`;if(h>14&&r[2])o+=`<text x="69" y="${y(l.a)+h/2+4}" text-anchor="middle" style="fill:${/#3e3e3a|#333333|#6f5237/.test(r[1])?'#fff':'#1f2617'}">${r[2]}</text>`});
  const pm=Math.max(10,...P.map(p=>p.v||0));P.forEach(p=>{const b=p.b??p.a+1,h=Math.max(3,y(b)-y(p.a)-1);o+=`<rect x="106" y="${y(p.a)}" width="${Math.max(2,(p.v||0)/pm*40)}" height="${h}" fill="${p.kind!=='pid'?'#c2560c':'#97B06D'}"/>`;if(p.v!=null)o+=`<text x="${110+(p.v/pm*40)}" y="${y(p.a)+Math.min(h/2+4,12)}" style="fill:#1f2617;font-size:9px">${fmt(p.v)}</text>`});
  if(td!=null)o+=`<rect x="${bx}" y="${y0}" width="${bw}" height="${y(td)-y0}" fill="#fff" stroke="#6b5a3e" stroke-dasharray="3 3"/>`;
  F.forEach(x=>o+=`<rect x="${bx}" y="${y(x.a)}" width="${bw}" height="${y(x.b)-y(x.a)}" fill="${x.c}" stroke="#4a4a40" stroke-width=".6"/>`);
  if(isMW(w)&&st!=null){o+=`<rect x="${mid-6}" y="${y0}" width="12" height="${y(st)-y0}" fill="#fff" stroke="#1f2617"/>`;if(sb!=null)o+=`<rect x="${mid-6}" y="${y(st)}" width="12" height="${Math.max(0,y(sb)-y(st))}" fill="url(#${u})" stroke="#1f2617"/>`}
  if(gw!=null)o+=`<line x1="38" x2="${bx+bw+4}" y1="${y(gw)}" y2="${y(gw)}" stroke="#1d6fb8" stroke-width="1.6" stroke-dasharray="5 3"/>`;
  const lab=F.map(x=>[(y(x.a)+y(x.b))/2,x.n,`${fmt(x.a)}-${fmt(x.b)} ft`]);if(isMW(w)&&sb!=null)lab.push([(y(st)+y(sb))/2,'Screen',`${fmt(st)}-${fmt(sb)} ft`]);if(gw!=null)lab.push([y(gw),'Water',fmt(gw)+' ft']);if(td!=null)lab.push([y(td),'Total depth',fmt(td)+' ft']);
  lab.sort((a,b)=>a[0]-b[0]);const pos=[];lab.forEach((l,i)=>pos[i]=Math.max(l[0],i?pos[i-1]+27:y0+6));for(let i=lab.length-1,lim=H-14;i>=0;i--){pos[i]=Math.min(pos[i],lim);lim=pos[i]-27}
  lab.forEach((l,i)=>o+=`<line x1="${bx+bw+2}" x2="${bx+bw+9}" y1="${l[0]}" y2="${pos[i]-3}" stroke="#7c856f"/><text x="${bx+bw+11}" y="${pos[i]}" style="fill:#1f2617">${l[1]}</text><text x="${bx+bw+11}" y="${pos[i]+11}" style="fill:#5d6652;font-size:10px">${l[2]}</text>`);
  const est=[['sand','Sand'],['bentonite','Bentonite chips']].map(([k,n])=>{const b=bags(w,k);return b==null?'':`<b>${n}: about ${b<10?b.toFixed(1):Math.round(b)} bags</b> (50 lb)`}).filter(Boolean);
  return `<h3>${esc(w.id||'Boring')} as entered</h3>${o}</svg>${P.some(p=>p.v!=null&&p.kind!=='pid')?'<div class="small mute">Orange PID bars were sampled.</div>':''}${est.length?`<div class="calc">${est.join('<br>')}<br><span class="mute">Estimated from a ${fmt(isMW(w)?hole(w):num(w.dia))}" hole, sand at 100 and chips at 70 lb/ft³. Add for washout.</span></div>`:''}${FF.checks(R)}`;
}

/* ---------- entry card ---------- */
const sel=(k,label,opts,v,ph)=>`<label class="f">${label}<select data-k="${k}"><option value="">${ph||'Choose…'}</option>${opts.map(o=>o[1]instanceof Array?`<optgroup label="${esc(o[0])}">${o[1].map(x=>`<option value="${esc(x[0])}"${v===x[0]?' selected':''}>${esc(x[0])}${x[1]?` (${esc(x[1])})`:''}</option>`).join('')}</optgroup>`:`<option value="${esc(o)}"${v===o?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
const layer=(l,i)=>{const K=k=>`layers.${i}.${k}`,cap2=t=>`<div class="lab mute small" style="margin-top:10px"><b>${t}</b></div>`;return `<div class="sub"><div class="hd"><span>Layer ${i+1}</span><button type="button" class="x" data-rm="layers" data-n="${i}" aria-label="Remove layer ${i+1}">×</button></div>
  <div class="iv">${['from','to'].map((k,q)=>`${q?'<span class="dash">to</span>':''}<input type="number" inputmode="decimal" step="any" data-k="${K(k)}" value="${esc(l[k])}" placeholder="${k} (ft)" aria-label="Layer ${i+1} ${k}">`).join('')}<span></span></div>
  <div class="two" style="margin-top:10px">${sel(K('type'),'Soil type',SOILS,l.type)}${sel(K('color'),'Color',COLORS,l.color)}${sel(K('color2'),'Second color',COLORS,l.color2,'None')}${sel(K('grain'),'Grain size',GRAIN,l.grain,'Not noted')}${sel(K('firm'),'Firmness',FIRM,l.firm,'Not noted')}${f('Turns wet at (ft)',K('wet'),l.wet,{ph:'if it does'})}</div>
  ${cap2('Also contains')}<div class="quick" style="margin-top:4px">${MIX.map(t=>`<button type="button" data-mix="${i}" data-t="${esc(t)}" class="${(l.mix||[]).includes(t)?'on':''}" aria-pressed="${(l.mix||[]).includes(t)}">${esc(t)}</button>`).join('')}</div>
  ${cap2('Petroleum odor')}${seg(K('odor'),ODOR.map(x=>[x,x]),l.odor)}
  ${cap2('Moisture')}${seg(K('moist'),MOIST.map(x=>[x,x]),l.moist)}
  ${cap2('Drilling')}${seg(K('drill'),DRILL.map(x=>[x,x]),l.drill,'s3')}
  <label class="f" style="margin-top:10px">Anything else<input type="text" data-k="${K('also')}" value="${esc(l.also)}" placeholder="e.g. turns gray at 16 ft" autocomplete="off"></label>
  <div class="calc" style="margin-top:10px"><span class="mute small">On the log:</span><br><span data-desc="${i}">${esc(describe(l))}</span></div></div>`};
const pidRow=(p,i)=>{const n=(k,ph)=>`<input type="number" inputmode="decimal" step="any" data-k="pid.${i}.${k}" value="${esc(p[k])}" placeholder="${ph}" aria-label="Interval ${i+1} ${ph}">`;
  return `<div class="sub" style="padding:10px"><div class="iv" style="grid-template-columns:1fr auto 1fr 1.4fr auto">${n('from','from (ft)')}<span class="dash">to</span>${n('to','to (ft)')}${n('ppm','PID (ppm)')}<button type="button" class="x" data-rm="pid" data-n="${i}" aria-label="Remove interval ${i+1}">×</button></div><div class="two" style="grid-template-columns:1.3fr 1fr;gap:8px;margin-top:8px"><select data-k="pid.${i}.kind" aria-label="Interval ${i+1} sample">${KIND.map(k=>`<option value="${k[0]}"${p.kind===k[0]?' selected':''}>${k[1]}</option>`).join('')}</select><input type="time" data-k="pid.${i}.time" value="${esc(p.time)}" aria-label="Interval ${i+1} sample time"></div></div>`};
const pick=(k,opts,v,ph)=>`<div class="quick" style="margin-top:0">${opts.map(o=>`<button type="button" data-pick="${k}" data-v="${esc(o)}" class="${v===o?'on':''}">${esc(o)}</button>`).join('')}</div><input type="text" data-k="${k}" value="${esc(v)}" placeholder="${ph}" aria-label="${ph}" style="margin-top:8px" autocomplete="off">`;
function card(w,j){
  const mw=isMW(w);
  return `<div class="two sec">${f('ID','id',w.id,{t:'text'})}${f('Date','date',w.date||j.date,{t:'date'})}</div>
  <div class="sec">${seg('type',[['MW','Monitoring well'],['SB','Soil boring']],w.type,'s2')}</div>
  <div class="two sec">${time('Start','start',w.start)}${time('End','end',w.end)}</div>
  <div class="sec"><label class="f">Driller<input type="text" data-k="driller" value="${esc(w.driller)}" list="drillers" autocomplete="off"></label></div>
  <details class="more sec" ${w.rig&&w.stem&&w.dia?'':'open'}><summary data-rig>Rig and tools</summary>
    <div class="lab small mute"><b>Rig</b></div>${pick('rig',RIGS,w.rig,'Other rig')}
    <div class="lab small mute" style="margin-top:10px"><b>Stem</b></div>${seg('stem',[['HS','HS','hollow stem'],['SS','SS','solid stem'],['PR','PR','probe'],['Air','Air','rotary']],w.stem)}
    <div class="lab small mute" style="margin-top:10px"><b>Boring diameter (in)</b></div>${pick('dia',DIAS,w.dia,'Other diameter')}
    <div class="lab small mute" style="margin-top:10px"><b>Sampling equipment</b></div><div class="quick" style="margin-top:0">${[['ss','SS'],['st','ST'],['cont','CONT']].map(([k,n])=>`<button type="button" data-flag="${k}" class="${w[k]?'on':''}">${n}</button>`).join('')}</div>
  </details>
  <div class="sec"><div class="lab">Lithology</div>${w.layers.map(layer).join('')}<button type="button" class="btn sm" data-add="layers">+ Add layer</button></div>
  <div class="sec"><div class="lab">PID readings and samples</div>${w.pid.map(pidRow).join('')}<button type="button" class="btn sm" data-add="pid">+ Add interval</button><div class="small mute" style="margin-top:6px">Each new interval starts as a lab sample with the time now. Change either one if needed.</div></div>
  <div class="sec"><div class="lab">Completion</div><div class="three">${f('Total depth (ft)','td',w.td,{ref:num(w.tdPlan)!=null?'WO '+fmt(num(w.tdPlan)):''})}${f('Water first seen (ft)','gw',w.gw,{ph:'auto'})}${mw?f('Riser length (ft)','riser',w.riser)+f('Screen length (ft)','screen',w.screen):''}</div>
    ${mw?`<div class="lab small mute" style="margin-top:10px"><b>Casing diameter</b></div>${seg('cdiam',[['1','1"'],['2','2"'],['4','4"']],w.cdiam,'s3')}<div style="margin-top:10px">${f('Hole opened up to (in), if larger than the boring','wdia',w.wdia,{ph:'same as the boring'})}</div>`:''}</div>
  <div class="sec"><div class="lab">${mw?'Annulus, from ground surface down (ft)':'Boring plugged with (ft)'}</div>${FILLS.map(([k,n])=>`<div class="fill"><span>${n}</span><input type="number" inputmode="decimal" step="any" data-k="${k}From" value="${esc(w[k+'From'])}" placeholder="from" aria-label="${n} from"><span class="dash">to</span><input type="number" inputmode="decimal" step="any" data-k="${k}To" value="${esc(w[k+'To'])}" placeholder="to" aria-label="${n} to"></div>`).join('')}</div>
  <div class="three sec">${f('Sand used (bags)','sandBags',w.sandBags)}${f('Bentonite used (bags)','bentBags',w.bentBags)}${f('Concrete used (bags)','concBags',w.concBags)}</div>
  <div class="sec"><div class="lab">Location</div><div class="two">${f('Latitude','lat',w.lat)}${f('Longitude','lon',w.lon)}</div><div class="quick"><button type="button" data-gps>Use this iPad's location</button></div><div style="margin-top:10px">${f('Benchmark measurements','bench',w.bench,{t:'text',ph:"e.g. from MW9: 288.6' W, 134.3' N"})}</div></div>
  ${mw?`<details class="more sec"${['swl','csrc','cdist','cdir','stick'].some(k=>filled(w[k]))?' open':''}><summary>For the WWC-5</summary><div class="two" style="margin-top:8px">${f('Static water level (ft)','swl',w.swl)}${f('Date measured','swlDate',w.swlDate,{t:'date'})}${f('Casing above ground (in), 0 = flush','stick',w.stick)}${f('Distance to contamination source (ft)','cdist',w.cdist)}${sel('cdir','Direction from the well',['N','NE','E','SE','S','SW','W','NW'],w.cdir)}</div></details>
  <div class="sec"><label class="f">KDHE lock / well tag<input type="text" inputmode="numeric" data-k="lock" value="${esc(w.lock)}" autocomplete="off"></label></div>`:''}
  <div class="sec">${f('Notes','notes',w.notes,{t:'text',ph:'Refusal, offsets, utilities…'})}</div>
  <div class="sec">${mw?`<div class="lab">Photos, after the well is finished</div><div class="shots">${FF.shot('1. Well and pad','Step back far enough to show the whole pad. The GPS location is stamped on the photo.',FIN,{geo:1})}${FF.shot('2. Lid off','Close-up showing the well tag and the waterproof J-plug.',LID)}</div>`:`<div class="lab">Photos <span class="mute" style="font-weight:500">optional</span></div><div class="row">${['Core or cuttings','Boring plugged'].map(k=>cam(k,k)).join('')}</div>`}</div>`;
}

const used=j=>{const a=j.borings.filter(w=>w.start||filled(w.td)||w.layers.length||w.pid.length);return a.length?a:j.borings};
/* ---------- PDFs ---------- */
const X={used,isMW,describe,kolar,rng,fills,water,screenTop,screenBot,hole,GEO,RIGS,DIAS,FILLS,list:s=>String(s||'').split(/[;,]/).map(x=>x.trim()).filter(Boolean)};
const MAKE={logs:['Drilling logs',async(j,ph=true)=>DP.logs(j,X,ph?await FF.photos(j):[])],wwc:['WWC-5 worksheet',j=>DP.wwc(j,X)]};
/* What ../shared/live.js saves by itself once the form is signed. */
const autoPDFs=(j,ph)=>Object.entries(MAKE).filter(([k])=>k!=='wwc'||used(j).some(isMW)).map(([k,v])=>[k,v[0],true,()=>v[1](j,ph)]);
async function makePDF(keys){
  const j=FF.cur();FF.msg('Making the PDF…','This takes a few seconds.',[]);
  try{const F=[];for(const k of keys){const x=await MAKE[k][1](j);x.label=MAKE[k][0];x.key=k;F.push(x)}
    FF.live&&FF.live.pdfs(j,F);
    if(F.length===1)FF.sendList('PDF is ready',F);else FF.sendList('PDFs are ready',F,{label:'Save both as one PDF',file:await DP.join(F,FF.base()+' Drilling.pdf')})}
  catch(e){console.error(e);FF.msg('Could not make the PDF','Open the form once with signal so it can store everything it needs, then try again.')}
}
function pdfMenu(){
  const j=FF.cur(),open=j.borings.filter(w=>!done(w,j)).map(w=>w.id||'new boring'),bad=j.borings.filter(w=>checks(w).some(c=>c.ok===false)).map(w=>w.id||'new boring'),mw=j.borings.some(isMW),M=Object.entries(MAKE).filter(([k])=>k!=='wwc'||mw);
  const I=[j.borings.some(w=>noPic(w,j))&&`Photos missing: ${j.borings.filter(w=>noPic(w,j)).map(w=>`${w.id||'new boring'} (${lacks(w).join(' and ')})`).join(', ')}.`,open.length&&`Not finished: ${open.join(', ')}.`,bad.length&&`Something to check on: ${bad.join(', ')}. Look for the ! next to the picture.`,!j.staff&&'Geologist is blank.',!j.sig&&'The geologist signature is missing.'].filter(Boolean);
  FF.msg('Make PDFs',`${I.length?`<div class="warn" style="margin:0 0 14px">${I.map(esc).join('<br>')}</div>`:''}<div style="display:grid;gap:10px">${M.map(([k,v])=>`<button type="button" class="btn" data-mk="${k}">${v[0]}</button>`).join('')}${M.length>1?'<button type="button" class="btn pri" data-mk="logs,wwc">Both</button>':''}</div>`,[['Close','']]);
  document.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>makePDF(b.dataset.mk.split(',')));
}
function excel(j){
  const mk=(name,cols,head,rows)=>{const R={1:{}};const c=i=>String.fromCharCode(65+i);head.forEach((h,i)=>R[1][c(i)]=[h,2]);rows.forEach((r,k)=>{R[k+2]={};r.forEach((v,i)=>R[k+2][c(i)]=Array.isArray(v)?v:[v,5])});return{name,cols,rows:R}};
  const n=v=>num(v)??'',d=w=>[FF.serial(w.date||j.date),3],t=(w,x)=>[x?FF.serial(w.date||j.date,x):'',4];
  return FF.xlsx([
    mk('Borings',[22,16,9,16,11,14,14,18,18,18,7,9,9,9,9,9,9,18,18,18,18,18,18,40].slice(0,24),['Site','KDHE ID','ID','Type','Date','Start','End','Geologist','Driller','Rig','Stem','Hole dia (in)','Total depth (ft)','Water first seen (ft)','Riser (ft)','Screen (ft)','Casing dia (in)','KDHE lock / tag','Latitude','Longitude','Benchmark','Bags sand','Bags bentonite','Notes'],
      used(j).map(w=>[j.site,j.siteCode,w.id,isMW(w)?'Monitoring well':'Soil boring',d(w),t(w,w.start),t(w,w.end),j.staff,w.driller,w.rig,w.stem,isMW(w)?hole(w)??'':n(w.dia),n(w.td),water(w)??'',isMW(w)?n(w.riser):'',isMW(w)?n(w.screen):'',isMW(w)?n(w.cdiam):'',isMW(w)?w.lock:'',n(w.lat),n(w.lon),w.bench,n(w.sandBags),n(w.bentBags),w.notes])),
    mk('Lithology',[9,10,10,60,18,10,16,12,16,12,10,60],['ID','From (ft)','To (ft)','Description','Soil type','Soil class','Color','Petroleum odor','Moisture','Drilling','Wet at (ft)','KOLAR order'],j.borings.flatMap(w=>w.layers.map(l=>[w.id,n(l.from),n(l.to),describe(l),l.type,(SOIL[l.type]||[])[1]||'',color(l),l.odor,l.moist,l.drill,n(l.wet),kolar(l)]))),
    mk('PID and lab samples',[9,10,10,10,22,16],['ID','From (ft)','To (ft)','PID (ppm)','Sample','Sample time'],j.borings.flatMap(w=>w.pid.map(p=>[w.id,n(p.from),n(p.to),n(p.ppm),(KIND.find(k=>k[0]===p.kind)||[])[1]||'',t(w,p.time)]))),
    mk('Completion',[9,14,10,10],['ID','Material','From (ft)','To (ft)'],j.borings.flatMap(w=>fills(w).map(x=>[w.id,x.n,x.a,x.b])))
  ],`${FF.base(j)} Drilling Log.xlsx`);
}
const maxSoil=j=>{const m=String(j.maxSoil||'').match(/^\s*(\d+)/);return m?+m[1]:null};
const plus30=s=>{const[Y,M,D]=s.split('-').map(Number),x=new Date(Y,M-1,D+30);return (x.getMonth()+1)+'/'+x.getDate()+'/'+x.getFullYear()};

FF.start({
  tag:'drilling-log',key:'dl.jobs.v1',db:'dl-photos',title:'Drilling Log',list:'borings',one:'boring',many:'borings',firstId:'MW1',fileTag:'Drilling Log',
  obsHint:'Utilities, weather, calls to the KDHE project manager, changes to the plan…',sigLabel:'Geologist signature',staffLabel:'Geologist',shareLabel:'Send Excel copy',
  info:[['gwDepth','Expected groundwater depth (ft)'],['soil','Soil analytical'],['maxSoil','Maximum soil samples'],['shelby','Shelby tubes'],['waste','Soil waste disposal']],
  officeJob:['geos','drillers'],officeLabels:{gwDepth:'Groundwater depth',soil:'Soil analytical',maxSoil:'Maximum soil samples',shelby:'Shelby tubes',waste:'Soil waste disposal'},officeItem:{tdPlan:'planned depth'},
  match:['site','siteCode','due'],enteredJob:['ctype','cjoint','slot','sandSize','csrc'],
  entered:['start','end','layers','pid','td','gw','riser','screen','sandBags','bentBags','concBags','lat','lon','bench','lock','notes','swl','stick','cdist','cdir','wdia','ss','st','cont',...FILLS.flatMap(x=>[x[0]+'From',x[0]+'To'])],
  reseg:['type'],
  newJob:()=>({gwDepth:'',soil:'',maxSoil:'',shelby:'',waste:'',geos:'',drillers:'',ctype:'',cjoint:'',slot:'',sandSize:'',csrc:''}),
  newItem:j=>{const p=(j.borings||[]).slice(-1)[0]||{},o={id:'',type:'MW',date:'',tdPlan:'',start:'',end:'',driller:p.driller||'',wdia:p.wdia||'',swl:'',swlDate:'',stick:p.stick||'',cdist:'',cdir:'',rig:p.rig||'',stem:p.stem||'',dia:p.dia||'',ss:false,st:false,cont:false,layers:[],pid:[],td:'',gw:'',riser:'',screen:'',cdiam:'2',sandBags:'',bentBags:'',concBags:'',lat:'',lon:'',bench:'',lock:'',notes:'',photos:[]};FILLS.forEach(x=>{o[x[0]+'From']='';o[x[0]+'To']=''});return o},
  jobLine:()=>'',
  top:j=>`<div class="grid"><label class="f">Date<input type="date" data-j="date" value="${esc(j.date)}"></label><label class="f">Geologist<input type="text" data-j="staff" value="${esc(j.staff)}" list="geos" autocomplete="off"></label></div>${[['geos',j.geos],['drillers',j.drillers]].map(([k,v])=>`<datalist id="${k}">${X.list(v).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`).join('')}`,
  bottom:j=>{if(!j.borings.some(isMW))return'';const S=(k,l,o)=>`<label class="f">${l}<input type="text" data-j="${k}" value="${esc(j[k])}" list="l-${k}" autocomplete="off"><datalist id="l-${k}">${o.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>`;return `<section class="card"><h2>For the WWC-5s, all wells</h2><div class="two">${S('ctype','Casing type',['PVC, SCH 40','PVC, SCH 80','Stainless steel'])}${S('cjoint','Casing joints',['Threaded','Glued'])}${S('slot','Screen slot size (in)',['0.010','0.020'])}${S('sandSize','Sand size',['20/40','10/20'])}${S('csrc','Nearest contamination source',['Underground storage tank','Aboveground storage tank','Fuel storage','Sewer line'])}</div><p class="mute small" style="margin:10px 0 0">Pick from the list or type your own. These print on the WWC-5 worksheet for every well.</p></section>`},
  context:j=>{const r=[['Groundwater depth',j.gwDepth&&j.gwDepth+' ft'],['Soil analytical',j.soil],['Maximum soil samples',j.maxSoil],['Shelby tubes',j.shelby],['Soil waste',j.waste]].filter(x=>x[1]);
    return `${r.length?`<section class="card"><h2>From the work order</h2><dl class="kv">${r.map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl></section>`:''}<details class="card"><summary style="font-weight:700;font-size:17px;cursor:pointer">Soil sampling rules</summary><ul class="small" style="margin:10px 0 0;padding-left:20px;line-height:1.5"><li>Within each 5 ft interval, lab sample the <b>2 ft interval with the highest PID reading</b>, until saturation. <button type="button" class="rl" data-ref="lsa-15:15">LSA RFP 3.3.7.1</button></li><li>Keep each sample inside one interval: 0-1, 1-5, 5-10, 10-15, 15-20 or 20-25 ft. KDHE won\'t pay for one that crosses, like 4-6 ft. <button type="button" class="rl" data-ref="lsa-15:16">LSA RFP 3.3.7.1</button></li><li>Take the <b>last soil sample just above the capillary fringe</b> or at the bottom of the borehole. <button type="button" class="rl" data-ref="lsa-15:16">LSA RFP 3.3.7.1</button></li><li>Below 25 ft: PID every 5 ft until saturation. <button type="button" class="rl" data-ref="lsa-15:16">LSA RFP 3.3.7.1</button></li><li>PID bags: half full, 70°F, at least 15 minutes and no more than 60. <button type="button" class="rl" data-ref="lsa-15:16">LSA RFP 3.3.7.3</button></li></ul></details>`},
  card,checks,done,side,
  sum:w=>[w.layers.length&&w.layers.length+' layer'+(w.layers.length>1?'s':''),labs(w).length&&labs(w).length+' lab sample'+(labs(w).length>1?'s':''),filled(w.td)&&'TD '+w.td+' ft',(w.photos||[]).length&&w.photos.length+' photo'+(w.photos.length>1?'s':'')].filter(Boolean).join(' · ')||[isMW(w)?'Monitoring well':'Soil boring',filled(w.tdPlan)&&`WO ${w.tdPlan} ft`].filter(Boolean).join(' · '),
  after(w,j,el){el.querySelectorAll('[data-desc]').forEach(x=>x.textContent=describe(w.layers[+x.dataset.desc]||{})||'Pick a soil type above');const x=el.querySelector('[data-rig]');if(x)x.textContent='Rig and tools'+([w.rig,w.stem,w.dia&&w.dia+' in',w.ss&&'SS',w.st&&'ST',w.cont&&'CONT'].filter(Boolean).length?': '+[w.rig,w.stem,w.dia&&w.dia+' in',w.ss&&'SS',w.st&&'ST',w.cont&&'CONT'].filter(Boolean).join(', '):'')},
  /* the photo's location goes on the log too, unless coordinates were already entered */
  onPhoto(w,p){if(p.gps&&!filled(w.lat)&&!filled(w.lon)){w.lat=p.gps.lat;w.lon=p.gps.lon}},
  onNow(w,j,put){if(!w.date&&FF.today()!==j.date){w.date=FF.today();put('date',w.date)}},
  act(b,w,j,put,i){
    const d=b.dataset;
    if(d.add==='layers'){const p=w.layers.slice(-1)[0];w.layers.push({from:p?p.to:'0',to:'',type:'',color:'',color2:'',grain:'',firm:'',mix:[],odor:'',moist:'',drill:'Yes',wet:'',also:''})}
    else if(d.add==='pid'){const p=w.pid.slice(-1)[0],e=p&&num(p.to),a=!p?0:e==null?null:e<=1?1:Math.ceil(e/5)*5;w.pid.push({from:a==null?'':fmt(a),to:a==null?'':fmt(a?a+2:1),ppm:'',kind:'lab',time:FF.nowTime()})}
    else if(d.rm){const go=()=>{w[d.rm].splice(+d.n,1);FF.touch();FF.redraw(i)},x=w[d.rm][+d.n];if(filled(x.type)||filled(x.also)||filled(x.to)&&d.rm==='layers'||filled(x.ppm)){FF.msg('Remove this '+(d.rm==='pid'?'reading':'layer')+'?','What was entered on it will be deleted.',[['Cancel',''],['Remove','danger',go]]);return true}go();return true}
    else if(d.mix!=null){const l=w.layers[+d.mix],m=l.mix=l.mix||[],k=m.indexOf(d.t);if(k<0)m.push(d.t);else m.splice(k,1);b.classList.toggle('on',k<0);b.setAttribute('aria-pressed',k<0);return true}
    else if(d.pick){put(d.pick,FF.getp(w,d.pick)===d.v?'':d.v);b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===w[d.pick]));return true}
    else if(d.gps!=null){
      if(!navigator.geolocation){FF.msg('Location not available','Type the coordinates instead.');return true}
      const t=b.textContent;b.textContent='Finding location…';
      navigator.geolocation.getCurrentPosition(p=>{b.textContent=t;put('lat',p.coords.latitude.toFixed(6));put('lon',p.coords.longitude.toFixed(6));FF.touch();FF.msg('Location filled in',`Accurate to about ${Math.round(p.coords.accuracy*3.281)} ft. Use survey coordinates if you have them.`)},()=>{b.textContent=t;FF.msg('Could not get a location','Allow location for this form in the iPad\'s Settings, or type the coordinates.')},{enableHighAccuracy:true,timeout:20000});return true}
    else return false;
    FF.redraw(i);return true;
  },
  totals:j=>{const L=j.borings.reduce((a,w)=>a+labs(w).length,0),m=maxSoil(j),mw=j.borings.filter(isMW),ft=a=>fmt(a.reduce((s,w)=>s+(num(w.td)||0),0)),ds=mw.filter(w=>num(w.td)!=null).map(w=>w.date||j.date).filter(Boolean).sort();
    return [[ft(mw)+' ft','drilled in wells'],[ft(j.borings.filter(w=>!isMW(w)))+' ft','drilled in soil borings'],[m!=null?`${L} of ${m}`:L,m!=null?'soil samples (work order maximum)':'soil samples'],...(ds.length?[[plus30(ds[0]),'first WWC-5 due in KOLAR (30 days, K.A.R. 28-30-4)']]:[])]},
  foot:[['pdf','Make PDFs']],prints:[],
  jobClick(b){if(b.dataset.job==='pdf')pdfMenu();return false},
  pdfs:autoPDFs,
  files:j=>[excel(j)]
});
}
