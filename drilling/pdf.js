/* Drilling log PDFs: the paper log's layout, and a WWC-5 worksheet in the order KOLAR asks for it. */
const DP={join:PK.join};
{
const {num,fmt,fmtDate,filled}=FF,{G}=PK,L=29,R=583;
/* choices printed on the paper form, with the picked one circled; anything else is written after them */
function circles(D,p,opts,v,x,y,s=8.5){const V=[].concat(v).filter(Boolean),all=[...opts,...V.filter(o=>!opts.includes(o))];for(const o of all){const on=V.includes(o),f=on?D.B:D.F,w=f.widthOfTextAtSize(o,s);D.box(p,o,x,x+w+4,y,y+12,{a:'l',s,b:on,one:1});if(on)D.oval(p,x-2,x+w+6,y,y+12);x+=w+12}}
DP.logs=async(j,X,photos)=>{
  const D=await PK.start(),W=[30,30,222,40,52,44,46,42,48],xs=[L];W.forEach(w=>xs.push(xs[xs.length-1]+w));
  for(const w of X.used(j)){
    const N=Math.max(1,Math.ceil(Math.max(w.layers.length,w.pid.length)/8)),mw=X.isMW(w);
    for(let q=0;q<N;q++){
      const p=D.doc.addPage([612,792]);D.rect(p,L,28,440,41,G,1);D.box(p,'DRILLING LOG FORM'+(q?' (continued)':''),L,440,28,41,{a:'l',b:1,s:10.5});D.box(p,`page ${q+1} of ${N}`,470,R,28,41,{a:'r',s:9});
      const row=(l,v,x,x1,y)=>{const t=D.B.widthOfTextAtSize(l,8.5)+6;D.box(p,l,x,x1,y,y+13,{a:'l',b:1,s:8.5});D.box(p,v,x+t,x1,y,y+13,{a:'l',s:9,one:1});D.line(p,x,y+13,x1,y+13)};
      row('Site:',j.site,L,222,46);row('Date:',fmtDate(w.date||j.date),L,222,61);row('Geologist:',j.staff,L,222,76);row('Driller:',w.driller,L,222,91);
      D.box(p,'Sampling Equip:',L,100,106,119,{a:'l',b:1,s:8.5});circles(D,p,['SS','ST','CONT'],[w.ss&&'SS',w.st&&'ST',w.cont&&'CONT'],102,106);D.line(p,L,119,222,119);
      row('ID:',w.id,234,350,46);row('KDHE:',j.siteCode,234,350,61);row('Start Time:',w.start,234,350,91);row('End Time:',w.end,234,350,106);
      [['Rig:',X.RIGS.slice(0,2),w.rig,46],['Stem:',['HS','SS','PR'],w.stem,61],['Dia. Borehole (in):',['7.25','3','2.25'],w.dia,76],['Field Screening:',['PID'],w.pid.some(x=>filled(x.ppm)||x.ppm==='0')?'PID':'',91]].forEach(([l,o,v,y])=>{const t=D.B.widthOfTextAtSize(l,8.5)+10;D.box(p,l,362,R,y,y+13,{a:'l',b:1,s:8.5});circles(D,p,o,v,362+t,y);D.line(p,362,y+14,R,y+14)});
      if(mw&&num(w.wdia)!=null)row('Hole opened to (in):',w.wdia,362,R,106);
      let y=126;const hd=(t,a,b,y0,y1)=>{D.rect(p,xs[a],y0,xs[b],y1,G);D.box(p,t,xs[a],xs[b],y0,y1,{b:1,s:8})};
      hd('Depth (ft)',0,2,y,y+14);hd('From:',0,1,y+14,y+36);hd('To:',1,2,y+14,y+36);['Lithologic Description','petro odor','moisture','Drilling','PID Sample Interval','PID Reading (ppm)','Sample Time'].forEach((t,i)=>hd(t,i+2,i+3,y,y+36));y+=36;
      for(let i=0;i<8;i++,y+=50){const l=w.layers[q*8+i],s=w.pid[q*8+i];for(let c=0;c<9;c++)D.rect(p,xs[c],y,xs[c+1],y+50);const v=(t,c,o)=>D.box(p,t,xs[c],xs[c+1],y,y+50,{s:9.5,...o});
        if(l){v(l.from,0);v(l.to,1);v(X.describe(l),2,{a:'l',s:9.5,pad:4});v(l.odor,3,{s:8});v(l.moist,4,{s:8});v(l.drill,5,{s:8.5})}
        if(s){v((X.GEO[s.kind]?X.GEO[s.kind]+'\n':'')+X.rng(s.from,s.to),6);v(s.ppm,7);v(s.kind==='pid'?'not sampled':s.time,8,s.kind==='pid'?{s:7}:{})}}
      if(q<N-1)D.box(p,'Continued on the next page',L,R,y+4,y+18,{a:'l',s:9});
      else{y+=6;D.rect(p,L,y,268,y+130);D.box(p,'NOTES:',L,100,y+2,y+14,{a:'l',b:1,s:8.5});D.box(p,[w.notes,w.lat&&w.lon&&`GPS ${w.lat}, ${w.lon}`,w.bench&&'Benchmark: '+w.bench,j.obs&&'Job notes: '+j.obs].filter(Boolean).join('\n'),L,268,y+15,y+128,{a:'l',v:'top',s:8.5});
        D.rect(p,268,y,428,y+130);D.box(p,'Completion Details:',268,428,y+2,y+15,{b:1,s:9});
        const wt=X.water(w);[['Total MW/SB Depth (ft):',w.td],['Water First Seen (ft):',wt==null?'':fmt(wt)],['Riser Length (ft):',mw?w.riser:''],['Screen Length (ft):',mw?w.screen:''],['Casing Diam (in):',mw?w.cdiam:''],['KDHE Lock / Tag:',mw?w.lock:'']].forEach(([a,b],i)=>{const Y=y+18+i*18;D.box(p,a,270,378,Y,Y+18,{a:'r',s:8});D.rect(p,380,Y,426,Y+18);D.box(p,b,380,426,Y,Y+18,{s:9.5,one:1})});
        D.rect(p,428,y,R,y+130);X.FILLS.forEach((f,i)=>{const Y=y+2+i*18;D.box(p,f[1]+' (ft):',430,510,Y,Y+18,{a:'r',s:8});D.rect(p,513,Y,581,Y+18);D.box(p,X.rng(w[f[0]+'From'],w[f[0]+'To']),513,581,Y,Y+18,{s:9.5})});y+=130}
      D.box(p,'Geologist Signature:',240,300,712,736,{a:'r',b:1,s:8.5});await D.sig(p,j.sig,306,500,704,734);D.line(p,304,736,R,736);D.foot(p);
    }
  }
  if(photos.length)for(const c of FF.chunk(photos,4)){const p=D.doc.addPage([612,792]);D.box(p,`Photo log: ${j.site}${j.siteCode?' ('+j.siteCode+')':''}`,L,R,20,40,{b:1,s:13});
    for(let i=0;i<c.length;i++){const m=await D.doc.embedJpg(c[i].bytes),x=L+(i%2)*280,y=46+(i>>1)*335,k=Math.min(266/m.width,300/m.height);D.rect(p,x,y,x+274,y+328);p.drawImage(m,{x:x+(274-m.width*k)/2,y:792-y-4-m.height*k,width:m.width*k,height:m.height*k});D.box(p,c[i].cap,x,x+274,y+308,y+326,{s:8})}D.foot(p)}
  return D.out(FF.base(j)+' Drilling Logs.pdf');
};
DP.wwc=async(j,X)=>{
  const D=await PK.start(),M=X.used(j).filter(X.isMW);
  for(const w of M){
    const p=D.doc.addPage([612,792]);let y=26;D.box(p,`WWC-5 WORKSHEET: ${w.id||''}`,L,R,y,y+20,{a:'l',b:1,s:14});y+=20;D.box(p,`${j.site}${j.address?', '+j.address:''}${j.siteCode?'   KDHE '+j.siteCode:''}. For typing into KOLAR. Shaded boxes are still blank.`,L,R,y,y+13,{a:'l',s:8.5});y+=18;
    const st=X.screenTop(w),sb=X.screenBot(w),wt=X.water(w),n=v=>v==null?'':fmt(v),F=X.fills(w),sand=F.find(x=>x.k==='sand'),sealed=F.filter(x=>['grout','bentonite','concrete'].includes(x.k));
    const PALE=PK.rgb(.93,.95,.87),sec=t=>{D.rect(p,L,y,R,y+14,G);D.box(p,t,L,R,y,y+14,{a:'l',b:1,s:9});y+=14},cells=a=>{const cw=(R-L)/a.length;a.forEach(([l,v],i)=>{const x=L+i*cw;D.rect(p,x,y,x+cw,y+25,filled(v)||v==='0'?undefined:PALE);D.box(p,l,x,x+cw,y+1,y+10,{a:'l',s:6.8});D.box(p,v,x,x+cw,y+10,y+24,{a:'l',s:9.5,b:1})});y+=25};
    sec('Well');cells([['Well ID',w.id],['Date completed',fmtDate(w.date||j.date)],['KDHE lock / tag',w.lock],['KDHE project code',j.siteCode]]);cells([['Latitude',w.lat],['Longitude',w.lon],['Location of well',j.address]]);
    sec('Nearest source of possible contamination');cells([['Source',j.csrc],['Distance from well (ft)',w.cdist],['Direction from well',w.cdir]]);
    sec('Borehole and casing');cells([['Borehole interval (ft)',num(w.td)!=null?'0-'+fmt(num(w.td)):''],['Borehole diameter (in)',n(X.hole(w))],['Casing above ground (in)',w.stick],['Casing type',j.ctype]]);cells([['Blank casing interval (ft)',st!=null?'0-'+fmt(st):''],['Blank casing diameter (in)',w.cdiam],['Casing joints',j.cjoint]]);
    sec('Screen, gravel pack and grout');cells([['Screen interval (ft)',sb!=null?fmt(st)+'-'+fmt(sb):''],['Slot size (in)',j.slot],['Gravel pack interval (ft)',sand?fmt(sand.a)+'-'+fmt(sand.b):''],['Gravel pack size',j.sandSize]]);cells([['Grout and seal, material and interval (ft)',sealed.map(x=>`${x.n} ${fmt(x.a)}-${fmt(x.b)}`).join(';  ')]]);
    sec('Water');cells([['Depth of completed well (ft)',w.td],['Groundwater encountered (ft)',n(wt)],['Static water level (ft)',w.swl],['Date measured',w.swlDate?fmtDate(w.swlDate):'']]);
    sec('Lithologic log');const rh=Math.min(26,(690-y)/Math.max(1,w.layers.length));for(const l of w.layers){D.rect(p,L,y,69,y+rh);D.rect(p,69,y,109,y+rh);D.rect(p,109,y,R,y+rh);D.box(p,l.from,L,69,y,y+rh,{s:9});D.box(p,l.to,69,109,y,y+rh,{s:9});D.box(p,X.kolar(l),109,R,y,y+rh,{a:'l',s:9});y+=rh}
    D.foot(p);
  }
  return D.out(FF.base(j)+' WWC-5 Worksheet.pdf');
};
}
