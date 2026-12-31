/* The signed Well Abandonment Form as a PDF, laid out like the printed one, with the photo log after it.
   Made by itself when a signed job is copied to SharePoint. Uses shared/pdfkit.js. */
const WP={};
{
const L=29,R=763,W=[44,44,51,51,73,59,59,66,51,66],xs=[L];W.forEach(w=>xs.push(xs[xs.length-1]+w));xs.push(R);
const HEAD=['Well # (MW)','SWL','Well Total Depth','Total Casing Footage Pulled','Surface Cover Type (soil / gravel / concrete / asphalt)','Surface Cover Interval (Filled)','Interval Plugged with Soil','Interval Plugged with Bentonite','Time','KDHE Well Lock (old)','NOTES'],ROWS=15,H=22;
/* smaller copies, so the PDF doesn't use much cellular data */
const small=async b=>{const u=URL.createObjectURL(b),m=new Image();try{await new Promise((a,z)=>{m.onload=a;m.onerror=z;m.src=u})}finally{URL.revokeObjectURL(u)}const k=Math.min(1,1000/Math.max(m.naturalWidth,m.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(m.naturalWidth*k);c.height=Math.round(m.naturalHeight*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);const o=await new Promise(r=>c.toBlob(r,'image/jpeg',.7));return o.arrayBuffer()};
/* wells that differ are named; the biggest matching group is "All others" so the line stays readable */
const groups=(ws,T)=>{const m=new Map();ws.forEach((w,i)=>m.set(T[i],[...(m.get(T[i])||[]),w.id||'Well']));const g=[...m].sort((a,b)=>a[1].length-b[1].length),z=g.pop();return [...g.map(([t,i])=>i.join(', ')+': '+t),(z[1].length>1?'All others':z[1][0])+': '+z[0]].join('; ')};
WP.form=async(j,X,photos)=>{
  const D=await PK.start(),N=Math.max(1,Math.ceil(j.wells.length/ROWS));
  for(let q=0;q<N;q++){
    const p=D.doc.addPage([792,612]);D.box(p,'Well Abandonment Form'+(q?' (continued)':''),L,R,20,40,{b:1,s:15});if(N>1)D.box(p,`page ${q+1} of ${N}`,R-100,R,24,38,{a:'r',s:9});
    const row=(l,v,x,x1,y)=>{const t=D.B.widthOfTextAtSize(l,10)+8;D.box(p,l,x,x1,y,y+16,{a:'l',b:1,s:10});D.box(p,v,x+t,x1,y,y+16,{a:'l',s:10,one:1});D.line(p,x+t,y+15,x1,y+15)};
    row('Site:',j.site,L,410,44);row('Address:',j.address,L,410,62);row('Date:',X.fmtDate(j.date),L,410,80);row('Field Staff:',j.staff,440,R,44);if(j.siteCode)row('KDHE Site Code:',j.siteCode,440,R,62);
    let y=102;HEAD.forEach((t,i)=>{D.rect(p,xs[i],y,xs[i+1],y+44,PK.G);D.box(p,t,xs[i],xs[i+1],y,y+44,{b:1,s:7.5})});y+=44;
    for(let i=0;i<ROWS;i++,y+=H){const w=j.wells[q*ROWS+i];for(let c=0;c<11;c++)D.rect(p,xs[c],y,xs[c+1],y+H);
      const cw=(xs[5]-xs[4]-6)/4;['S','G','C','A'].forEach((k,n)=>{const x=xs[4]+3+n*cw,on=w&&w.cover===k;D.box(p,k,x,x+cw,y,y+H,{s:9,b:on,pad:0});if(on)D.oval(p,x+cw/2-6,x+cw/2+6,y+H/2-7,y+H/2+7)});
      if(!w)continue;const v=(t,c,o)=>D.box(p,t,xs[c],xs[c+1],y,y+H,{s:9.5,...o});
      v(w.id,0,{b:1});v(w.swl,1);v(w.td,2);v(w.casing,3);v(X.iv(w.coverFrom,w.coverTo),5);v(w.soilNone?'0':X.iv(w.soilFrom,w.soilTo),6);v(X.iv(w.bentFrom,w.bentTo),7);v(X.fmtTime(w.time),8,{s:9});v(X.lockValue(w),9);v(w.notes,10,{a:'l',s:8.5})}
    if(q===N-1){const e=j.equip||{},eq=[e.jackhammer&&'Jackhammer',e.generator&&'Generator',e.hand&&'Hand tools',j.eqOther].filter(Boolean).join(', ');
      const T=j.wells.map(w=>X.matText(w)+', '+X.useText(w)),same=T.every(t=>t===T[0]);if(T.length){D.box(p,'Casing material, water well use:',L,190,y+2,y+22,{a:'l',b:1,s:9});D.box(p,same?(T.length>1?'All wells: ':'')+T[0]:groups(j.wells,T),180,R,y+2,y+22,{a:'l',s:9})}y+=20;
      D.box(p,'Observations:',L,110,y+4,y+18,{a:'l',b:1,s:9.5});D.box(p,j.obs,104,R,y+4,y+28,{a:'l',v:'top',s:9.5});D.line(p,104,y+29,R,y+29);
      D.box(p,'Equipment used:',L,120,y+31,y+45,{a:'l',b:1,s:9.5});D.box(p,eq,116,R,y+31,y+45,{a:'l',s:9.5});D.line(p,116,y+45,R,y+45);
      D.box(p,'Field Staff Signature:',370,480,548,574,{a:'r',b:1,s:9.5});await D.sig(p,j.sig,486,740,543,573);D.line(p,484,574,R,574)}
    D.foot(p)}
  for(let i=0;i<photos.length;i+=4){const p=D.doc.addPage([792,612]);D.box(p,`Photo log: ${j.site}${j.siteCode?' ('+j.siteCode+')':''}`,L,R,16,36,{b:1,s:13});
    for(let n=0;n<4&&i+n<photos.length;n++){const f=photos[i+n],x=L+(n%2)*370,y=40+(n>>1)*252,m=await D.doc.embedJpg(await small(f.blob)),k=Math.min(356/m.width,222/m.height);D.rect(p,x,y,x+364,y+246);p.drawImage(m,{x:x+(364-m.width*k)/2,y:612-y-4-m.height*k,width:m.width*k,height:m.height*k});D.box(p,f.text,x,x+364,y+229,y+245,{s:9})}
    D.foot(p)}
  return D.out(X.name);
};
}
