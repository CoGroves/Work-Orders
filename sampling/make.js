MK.start({title:'Make a sampling job link',short:'GW Sampling',tag:'gw-sampling',list:'wells',one:'well',many:'wells',
  hint:'The site\'s <i>Sampling Form.xlsx</i> (best, since it has the lab details) or its monitoring work order.',
  fields:[{k:'event',l:'Event # (check this)'},{k:'freq',l:'Event frequency (check this)',o:[['','Crew picks'],['Annual','Annual'],['Semi-Annual','Semi-Annual'],['Quarterly','Quarterly'],['Monthly','Monthly']]},{k:'noPurge',l:'Sampling method',o:[['','Purge and sample'],['Y','HydraSleeve (no purge)'],['S','Set HydraSleeves only, sample later']]},{k:'bailers',l:'New bailers?'},{k:'water',l:'Water analytical'},{k:'trip',l:'Trip blank analytical'},
    {h:'Chain of custody (Pace)'},{k:'an',l:'Analyses, in COC column order, separated by ;',w:1},{k:'tb',l:'Trip blank gets analysis # (blank = no trip blank)'},{k:'matrix',l:'Matrix code'},{k:'cName',l:'Report to'},{k:'cPhone',l:'Phone'},{k:'cEmail',l:'Email'},{k:'cCc',l:'Cc email'},{k:'invTo',l:'Invoice to'},{k:'invEmail',l:'Invoice email'},{k:'labPM',l:'Lab project manager'},{k:'profile',l:'Lab profile / template'},{k:'prelog',l:'Lab prelog / bottle order'}],
  cols:[{k:'id',l:'Well, in sample order'},{k:'lock',l:'KDHE lock (old)'},{k:'status',l:'Do what',o:[['sampled','Sample'],['set','Set HydraSleeve'],['gauged','Gauge only']]},{k:'diam',l:'Diameter or type',o:[['1','1"'],['2','2"'],['4','4"'],['D','Domestic / spigot'],['G','Grab sample'],['C','Custom (crew types it)']]},{k:'tdPlan',l:'~Depth (ft)'},{k:'a',l:'Analysis #s'}],
  blank:()=>({id:'',lock:'',status:'sampled',diam:'2',tdPlan:'',a:'all'}),
  parse(wb,W){
    const wells=[],seen=new Set(),K=s=>String(s).toUpperCase(),add=(S,r0,ci,cl)=>{for(let r=r0;r<=Math.min(S.end,r0+30);r++){const id=S.t(r,ci);if(/^(current property|call the office)/i.test(id))break;if(!id||id==='0'||/^\d+"\s*well/i.test(id)||seen.has(K(id)))continue;seen.add(K(id));wells.push({id,lock:MK.lock(S.cell(r,cl)),status:'sampled',diam:'2',tdPlan:'',a:'all'})}};
    const D=MK.sheet(wb,'GW Sampling Form');if(D)add(D,9,0,10);else for(const n of['GW Sampling','GW2']){const S=MK.sheet(wb,n);if(S)add(S,8,1,11)}
    /* "~TD(ft)" list on the work order */
    for(let r=0;r<=Math.min(W.end,150);r++)for(let c=1;c<9;c++)if(/^~\s*TD/i.test(W.t(r,c))&&!W.hidden(r)){for(let k=r+1;k<r+30;k++){const w=wells.find(x=>K(x.id)===K(W.t(k,c-1)));if(w&&W.t(k,c)&&!w.tdPlan)w.tdPlan=W.t(k,c)}r=999;break}
    /* COC tabs: analysis names across the top, x marks by well */
    const readCoc=(tabs,hr,c0,c1,r0,r1,idc)=>{const an=[],m={};let n=0;for(const t of tabs){const S=MK.sheet(wb,t);if(!S)continue;const map={};for(let c=c0;c<=c1;c++){const h=S.t(hr,c);if(h){const i=an.findIndex(x=>x.toLowerCase()===h.toLowerCase());map[c]=i<0?an.push(h)-1:i}}
      for(let r=r0;r<=r1;r++){const id=K(S.t(r,idc));if(!id||id==='0')continue;for(const c in map)if(/^x$/i.test(S.t(r,+c))){(m[id]=m[id]||new Set()).add(map[c]+1);n++}}}
      if(n){const keep=an.map((_,i)=>i+1).filter(i=>Object.values(m).some(x=>x.has(i)));for(const k in m)m[k]=new Set([...m[k]].map(i=>keep.indexOf(i)+1));return{an:keep.map(i=>an[i-1]),m,n}} /* skip headings left over from the template */
      return{an,m,n}};
    const P=readCoc(['Pace COC','Pace COC2'],15,16,25,32,41,0),Q=P,o={matrix:'WT',cState:'Kansas'};
    const only=Object.keys(Q.m).filter(k=>/^(TB|TRIP)/.test(k)),tb=new Set(only.flatMap(k=>[...Q.m[k]])),str=s=>[...s].sort((a,b)=>a-b).join(',');
    let an=Q.an;const water=MK.na(W.label('Water Analytical')),trip=MK.na(W.label('Trip Blank Analytical')),warn=[];
    if(!an.length&&water){an=[water];warn.push('The COC tab has no analyses filled in, so the work order\'s list is shown as one column. Split it with ; to match the lab\'s columns.')}
    const well=wells.filter(w=>Q.m[K(w.id)]);
    if(well.length){wells.forEach(w=>w.a=Q.m[K(w.id)]?str(Q.m[K(w.id)]):'');const x=wells.filter(w=>!w.a).map(w=>w.id);if(x.length)warn.push(`No analysis is marked on the COC tab for ${x.join(', ')}.`)}
    else{const all=an.map((_,i)=>i+1).filter(i=>!tb.has(i)||an.length===tb.size);wells.forEach(w=>w.a=all.join(','));if(an.length)warn.push('No wells are marked on the COC tab, so every well gets every analysis. Check the last column.')}
    o.an=an.join('; ');o.tb=str(tb);if(!o.tb&&trip)warn.push(`The work order asks for a trip blank (${trip}). Enter which analysis # it gets.`);
    const C=MK.sheet(wb,'Pace COC');
    if(C){Object.assign(o,{cName:C.t(5,8),cPhone:C.t(6,8),cEmail:C.t(7,8),cCc:C.t(8,8),invTo:C.t(10,8),invEmail:C.t(11,8),labPM:C.t(17,27),profile:C.t(25,27),prelog:C.t(27,27)});const c2=MK.sheet(wb,'Pace COC2');if(c2&&c2.t(25,27)&&c2.t(25,27)!==o.profile)warn.push(`The two Pace COC tabs have different profile numbers (${o.profile} and ${c2.t(25,27)}). Using ${o.profile}.`)}
    /* crew drop-down, and the circled event frequency */
    const f=wb.files||{};for(const n in f)if(/worksheets\/sheet\d+\.xml$/.test(n)){const m=MK.raw(wb,n).match(/<formula1>(?:"|&quot;)([^<]*?,[^<]*?)(?:"|&quot;)<\/formula1>/);if(m&&/[a-z] [A-Z]/.test(m[1])){o.crew=m[1].split(',').map(s=>s.trim()).join('; ');break}}
    const V=MK.sheet(wb,'KDHE Invoice Form')||MK.sheet(wb,'Summary');let freq='';
    for(const n in f)if(/drawings\/drawing\d+\.xml$/.test(n)){const m=MK.raw(wb,n).match(/<xdr:from><xdr:col>(\d+)<\/xdr:col><xdr:colOff>-?\d+<\/xdr:colOff><xdr:row>([5-7])<\/xdr:row>(?:(?!CellAnchor>)[\s\S])*?prst="ellipse"/);if(m)freq=+m[1]<=1?'Annual':+m[1]===2?'Semi-Annual':+m[1]<=4?'Quarterly':'Monthly'}
    const event=V?V.t(5,6):'';
    if(/^0\s*of\b/i.test(event)){o.noPurge='S';wells.forEach(w=>w.status='set');warn.push(`This is event ${event}, so every well is marked Set HydraSleeve. Change the sampling method above if that is wrong.`)}
    return{...o,wells,event,freq,water,trip,bailers:MK.na(W.label('New Bailers')),_warn:warn,_n:parseInt(W.label('Total wells to SAMPLE'))||null,_g:parseInt(W.label('Total wells GAUGE ONLY'))||0};
  },
  warn(j){const L=j.wells.filter(w=>w.id),z=L.filter(w=>w.status==='set').length,s=L.filter(w=>w.status==='sampled').length,g=L.length-s-z,o=[],m=L.filter(w=>!w.lock&&w.diam!=='D'&&w.diam!=='G').map(w=>w.id);
    if(!L.length)o.push('No wells found on the sampling form tab. Add them here.');
    if(z){const t=(j._n||0)+(j._g||0);if(t&&t!==L.length)o.push(`The work order counts ${t} wells, but ${L.length} are listed.`)}
    if(!z&&j._n&&j._n!==s)o.push(`The work order says ${j._n} wells to sample, but ${s} ${s===1?'is':'are'} listed.`);
    if(!z&&j._g!==g)o.push(`The work order says ${j._g} gauge only, but ${g} ${g===1?'is':'are'} marked.`);
    if(m.length)o.push(`No lock number for ${m.join(', ')}.`);if(!j.site)o.push('Site name is blank.');return o}
});
/* Picking the method for the whole job also sets each well. */
document.querySelector('[data-f="noPurge"]').addEventListener('input',e=>{const S=e.target.value==='S';document.querySelectorAll('[data-c="status"]').forEach(x=>{const v=S?(x.value==='sampled'?'set':x.value):(x.value==='set'?'sampled':x.value);if(v!==x.value){x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))}})});
