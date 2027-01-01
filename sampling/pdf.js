/* Makes real PDF files on the iPad, offline. The Pace and KDHE pages are the office workbook's own forms
   (pace.pdf, kdhe.pdf, with nothing filled in); entries and signatures are drawn on top. */
const PDFS={};
{
const {num,fmt,fmtDate}=FF,{PDFDocument,StandardFonts,rgb,degrees}=PDFLib;
const K=rgb(0,0,0),G=rgb(.859,.882,.753);
const safe=s=>String(s??'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2010-\u2015]/g,'-').replace(/\t/g,' ').replace(/[^\n\x20-\x7e\xa0-\xff]/g,'?');
const get=async n=>{const S=window.FF_FILES;if(S&&S[n])return Uint8Array.from(atob(S[n]),c=>c.charCodeAt(0));const r=await fetch(n);if(!r.ok)throw new Error(n);return r.arrayBuffer()};
/* cut the empty space off a signature so it fits small boxes */
const trimSig=d=>new Promise((res,rej)=>{const m=new Image();m.onerror=rej;m.onload=()=>{const c=document.createElement('canvas');c.width=m.width;c.height=m.height;const x=c.getContext('2d');x.drawImage(m,0,0);const p=x.getImageData(0,0,c.width,c.height).data;let a=c.width,b=c.height,q=0,r=0;for(let i=0;i<c.height;i++)for(let k=0;k<c.width;k++)if(p[(i*c.width+k)*4+3]>20){a=Math.min(a,k);q=Math.max(q,k);b=Math.min(b,i);r=Math.max(r,i)}if(q<=a)return res(null);const o=document.createElement('canvas');o.width=q-a+7;o.height=r-b+7;o.getContext('2d').drawImage(c,a-3,b-3,o.width,o.height,0,0,o.width,o.height);res(o.toDataURL('image/png'))};m.src=d});
async function start(){
  const doc=await PDFDocument.create(),F=await doc.embedFont(StandardFonts.Helvetica),B=await doc.embedFont(StandardFonts.HelveticaBold),sigs=new Map(),tpl={};
  const D={doc,F,B};
  const wrap=(t,f,s,w)=>{const out=[];for(const para of safe(t).split('\n')){let l='';for(let word of para.split(/\s+/)){while(f.widthOfTextAtSize(word,s)>w&&word.length>1){let k=word.length-1;while(k>1&&f.widthOfTextAtSize((l?l+' ':'')+word.slice(0,k),s)>w)k--;if(l){out.push(l);l='';continue}out.push(word.slice(0,k));word=word.slice(k)}const n=l?l+' '+word:word;if(f.widthOfTextAtSize(n,s)<=w)l=n;else{out.push(l);l=word}}out.push(l)}return out};
  /* text in a box measured from the top left; shrinks and wraps so nothing is cut off */
  D.box=(p,t,x0,x1,y0,y1,o={})=>{if(t==null||t==='')return;const f=o.b?B:F,w=x1-x0-(o.pad??2)*2,h=y1-y0;let s=o.s||8,L;for(;;){L=wrap(t,f,s,w);if((L.length*s*1.15<=h+.5&&(!o.one||L.length===1))||s<=4)break;s-=.25}
    let y=o.v==='top'?y0+s:y0+(h-L.length*s*1.15)/2+s*.95;const H=p.getHeight();for(const l of L){const tw=f.widthOfTextAtSize(l,s),x=o.a==='l'?x0+(o.pad??2):o.a==='r'?x1-tw-(o.pad??2):x0+(x1-x0-tw)/2;p.drawText(l,{x,y:H-y,size:s,font:f,color:K});y+=s*1.15}};
  D.up=(p,t,x0,x1,y0,y1,s=6.5)=>{if(!t)return;let L;for(;;){L=wrap(t,F,s,y1-y0-5);if(L.length*s*1.1<=x1-x0-1||s<=3.5)break;s-=.25}const H=p.getHeight();let x=x0+(x1-x0-L.length*s*1.1)/2+s*.85;for(const l of L){p.drawText(l,{x,y:H-y1+3,size:s,font:F,rotate:degrees(90),color:K});x+=s*1.1}};
  D.sig=async(p,d,x0,x1,y0,y1)=>{if(!d)return;if(!sigs.has(d)){const t=await trimSig(d);sigs.set(d,t?await doc.embedPng(t):null)}const m=sigs.get(d);if(!m)return;const k=Math.min((x1-x0)/m.width,(y1-y0)/m.height);p.drawImage(m,{x:x0,y:p.getHeight()-y1+(y1-y0-m.height*k)/2,width:m.width*k,height:m.height*k})};
  D.line=(p,x0,y0,x1,y1,t=.6)=>p.drawLine({start:{x:x0,y:p.getHeight()-y0},end:{x:x1,y:p.getHeight()-y1},thickness:t,color:K});
  D.rect=(p,x0,y0,x1,y1,c,t=.6)=>p.drawRectangle({x:x0,y:p.getHeight()-y1,width:x1-x0,height:y1-y0,borderWidth:t,borderColor:K,...(c?{color:c}:{})});
  D.oval=(p,x0,x1,y0,y1)=>p.drawEllipse({x:(x0+x1)/2,y:p.getHeight()-(y0+y1)/2,xScale:(x1-x0)/2,yScale:(y1-y0)/2,borderWidth:1,borderColor:K});
  D.page=async n=>{if(!tpl[n])tpl[n]=await PDFDocument.load(await get(n));const[q]=await doc.copyPages(tpl[n],[0]);return doc.addPage(q)};
  D.logo=await doc.embedPng(await get('../shared/logo.png'));
  D.foot=p=>{p.drawImage(D.logo,{x:29,y:20,width:110,height:39});D.box(p,'1311 E. 25th St., Suite B, Lawrence, Kansas 66046 | 785-841-8707',p.getWidth()-400,p.getWidth()-29,p.getHeight()-34,p.getHeight()-22,{a:'r',s:8})};
  D.out=async name=>new File([await doc.save()],name,{type:'application/pdf'});
  return D;
}
/* one PDF holding all the forms, in order */
PDFS.join=async(files,name)=>{const d=await PDFDocument.create();for(const f of files){const s=await PDFDocument.load(await f.arrayBuffer());(await d.copyPages(s,s.getPageIndices())).forEach(p=>d.addPage(p))}return new File([await d.save()],name,{type:'application/pdf'})};
const when=(j,w)=>w.date||j.date;

/* ---------- groundwater sampling form, notes and photo log ---------- */
PDFS.form=async(j,X,photos)=>{
  const D=await start(),P=FF.chunk(j.wells,20),L=29,R=763;
  const W=[52,46,46,46,54,46,48,48,60,72,64,64,44,44],xs=[L];W.forEach(w=>xs.push(xs[xs.length-1]+w));
  for(let q=0;q<P.length;q++){
    const p=D.doc.addPage([792,612]);D.box(p,'GROUNDWATER SAMPLING FORM'+(q?' - Continued':''),L,R,22,44,{b:1,s:15});
    [['Site:',j.site],['City:',j.address],['KDHE ID:',j.siteCode],['Date:',fmtDate(j.date)]].forEach(([a,b],i)=>{const y=48+i*14;D.box(p,a,L,L+48,y,y+13,{a:'l',b:1,s:9});D.box(p,b,L+50,L+290,y,y+13,{a:'l',s:9,one:1});D.line(p,L+50,y+13,L+290,y+13)});
    [['Field Staff:',j.staff],['Arrival Time:',X.dt(j.date,j.arrive)],['Departure Time:',X.dt(j.departDate||j.date,j.depart)],...(P.length>1?[['Page:',`${q+1} of ${P.length}`]]:[])].forEach(([a,b],i)=>{const y=48+i*14;D.box(p,a,450,530,y,y+13,{a:'l',b:1,s:9});D.box(p,b,532,R,y,y+13,{a:'l',s:9,one:1});D.line(p,532,y+13,R,y+13)});
    let y=112;const hd=(t,a,b,y0,y1)=>{D.rect(p,xs[a],y0,xs[b],y1,G);D.box(p,t,xs[a],xs[b],y0,y1,{b:1,s:7.5})};
    hd('Well ID',0,1,y,y+32);hd('DEPTHS (ft) (prior to purging)',1,4,y,y+13);hd('PURGE VOLUMES (gal)*',4,6,y,y+13);hd('PURGE TIME',6,8,y,y+13);hd('SAMPLING',8,10,y,y+13);hd('KDHE LOCK',10,12,y,y+13);hd('Bailed Dry',12,13,y,y+32);hd('New Bailer',13,14,y,y+32);
    ['Product','SWL','Total','Calculated','Actual','Start','End','SWL (prior to sampling)','Sample Time','Old','New'].forEach((t,i)=>hd(t,i+1,i+2,y+13,y+32));y+=32;
    const n=Math.max(15,P[q].length),h=n>15?14.5:18;
    for(let i=0;i<n;i++,y+=h){
      const w=P[q][i];for(let c=0;c<14;c++)D.rect(p,xs[c],y,xs[c+1],y+h);if(!w)continue;
      const v=(t,c,o)=>D.box(p,t,xs[c],xs[c+1],y,y+h,{s:8.5,...o});v(w.id,0,{b:1});
      const span=(t,a,b)=>{p.drawRectangle({x:xs[a]+.5,y:612-y-h+.5,width:xs[b]-xs[a]-1,height:h-1,color:rgb(1,1,1)});D.box(p,t,xs[a],xs[b],y,y+h,{s:8.5})};
      if(w.status==='noaccess'){span('Not accessed: '+w.reason,1,10);v(w.lock,10);continue}
      if(X.typ(w)){span(X.typTxt(w)+(X.typ(w)==='D'&&w.start?`. Water on ${w.start}.`:''),1,9);v(w.time?(when(j,w)!==j.date?fmtDate(when(j,w)).replace(/\/\d+$/,'')+' ':'')+w.time:'',9);if(w.newBailer)v('Y',13);continue}
      v(w.product,1);v(w.swl,2);v(w.td,3);
      if(X.gauged(w))span(w.status==='set'?'HydraSleeve set, not sampled':'Gauged only',4,10);
      else{if(X.np(w,j))span(X.ns(w,j)?'HydraSleeve, not purged. New sleeve set.':'HydraSleeve, not purged',4,9);else{v(fmt(X.calc(w)),4);v(w.actual,5);v(w.start,6);v(w.end,7);v(w.swl2,8)}v(w.time?(when(j,w)!==j.date?fmtDate(when(j,w)).replace(/\/\d+$/,'')+' ':'')+w.time:'',9)}
      v(X.lockOld(w),10);v(w.newLock,11);
      [[X.dry(w,j),12],[w.newBailer?'Y':X.np(w,j)||w.status==='set'?'':'N',13]].forEach(([a,c])=>{D.box(p,'Y  /  N',xs[c],xs[c+1],y,y+h,{s:8.5});if(a){const m=(xs[c]+xs[c+1])/2+(a==='Y'?-6.6:6.4);D.oval(p,m-5.2,m+5.2,y+h/2-5.4,y+h/2+5.4)}});
    }
    y+=4;D.box(p,'Current property use: '+(j.use||''),L,600,y,y+13,{a:'l',s:8.5,b:1});D.line(p,L,y+13,600,y+13);
    D.box(p,'Call the office for instructions if access to a well cannot be obtained or a sample cannot be collected.',L,600,y+14,y+24,{a:'l',s:7.5});
    if(!q){D.box(p,j.obs,L,600,y+25,y+58,{a:'l',v:'top',s:8.5})}D.line(p,L,y+59,600,y+59);
    D.box(p,'FIELD STAFF SIGNATURE:',L,150,y+64,y+84,{a:'l',b:1,s:8.5});await D.sig(p,j.sig,152,400,y+61,y+87);D.line(p,150,y+88,400,y+88);
    D.rect(p,640,y,R,y+13,G);D.box(p,'Purge Vol.* gal/ft (3 well vol)',640,R,y,y+13,{b:1,s:7});[['1"','0.125'],['2"','0.5'],['4"','2'],['5"','3.25'],['6"','4.5']].forEach((r,i)=>{const a=y+13+i*11;D.rect(p,640,a,701,a+11);D.rect(p,701,a,R,a+11);D.box(p,r[0],640,701,a,a+11,{s:7});D.box(p,r[1],701,R,a,a+11,{s:7})});
    D.foot(p);
  }
  const N=j.wells.filter(X.hasNote),nc=[[ 'Well ID',48],['Bolts replaced (#)',44],['New lid',38],['New gasket',40],['New J-plug',40],['New bailer',40],['Threads tapped (#)',44],['Vault ear broken (#)',44],['Vault ear stripped (#)',46],['Pad loose',38],['Pad broken',40],['MS',28],['MSD',30],['Dup',28],['Notes',186]],nx=[L];nc.forEach(c=>nx.push(nx[nx.length-1]+c[1]));
  if(N.length)for(const ws of FF.chunk(N,13)){
    const p=D.doc.addPage([792,612]);D.box(p,'GROUNDWATER SAMPLING FORM NOTES (CONTINUED)',L,R,22,44,{b:1,s:14});D.box(p,`${j.site}, ${j.address}    ${j.siteCode}    ${fmtDate(j.date)}`,L,R,46,60,{s:9.5});
    let y=68;nc.forEach((c,i)=>{D.rect(p,nx[i],y,nx[i+1],y+30,G);D.box(p,c[0],nx[i],nx[i+1],y,y+30,{b:1,s:7})});y+=30;const T=v=>v?'X':'';
    for(const w of ws){[w.id,w.bolts||'',T(w.lid),T(w.gasket),T(w.jplug),T(w.newBailer),w.tap||'',w.earBroken||'',w.earStripped||'',T(w.padLoose),T(w.padBroken),T(w.ms),T(w.msd),T(w.dup),[X.typTxt(w),X.custTxt(w,j),X.lnapl(w),w.dup&&'Dup sample taken from this well',w.notes].filter(Boolean).join('. ')].forEach((t,i)=>{D.rect(p,nx[i],y,nx[i+1],y+28);D.box(p,String(t),nx[i],nx[i+1],y,y+28,{s:8,b:!i,a:i===14?'l':0})});y+=28}
    D.box(p,'FIELD STAFF SIGNATURE:',L,150,y+10,y+30,{a:'l',b:1,s:8.5});await D.sig(p,j.sig,152,400,y+6,y+32);D.line(p,150,y+34,400,y+34);D.foot(p);
  }
  if(photos.length)for(const c of FF.chunk(photos,4)){const p=D.doc.addPage([792,612]);D.box(p,`Photo log: ${j.site}${j.siteCode?' ('+j.siteCode+')':''}`,L,R,18,38,{b:1,s:13});
    for(let i=0;i<c.length;i++){const m=await D.doc.embedJpg(c[i].bytes),x=L+(i%2)*371,y=42+(i>>1)*255,k=Math.min(355/m.width,225/m.height);D.rect(p,x,y,x+363,y+248);p.drawImage(m,{x:x+(363-m.width*k)/2,y:612-y-4-m.height*k,width:m.width*k,height:m.height*k});D.box(p,c[i].cap,x,x+363,y+231,y+246,{s:8.5})}D.box(p,FF.fmtDate(j.date),L,R,565,580,{s:8})}
  return D.out(FF.base(j)+' Sampling Form.pdf');
};

/* ---------- KDHE event summary ---------- */
PDFS.kdhe=async(j,X)=>{
  const D=await start(),V=[32.8,97.6,162.4,209.3,287.2,483.8,536.2],T=[197.9];for(let i=0;i<22;i++)T.push(215.5+i*20.864);
  const P=FF.chunk(j.wells,22),O={'Annual':[105,141],'Semi-Annual':[170,230],'Quarterly':[256,304],'Monthly':[346,388]};
  for(let q=0;q<P.length;q++){
    const p=await D.page('kdhe.pdf');[[j.site,98,287,66],[j.siteCode,98,287,87],[X.dates(j),98,287,108],[j.staff,356,484,87],[j.event,331,484,108]].forEach(([t,a,b,y])=>D.box(p,t,a,b,y,y+13,{a:'l',s:9.5,one:1}));
    if(O[j.freq])D.oval(p,O[j.freq][0],O[j.freq][1],132,150);
    P[q].forEach((w,i)=>{const c=(t,k,o)=>D.box(p,t,V[k],V[k+1],T[i],T[i+1],o);c(w.id,0,{a:'l',s:9.5});if(w.status==='sampled'&&w.time)c('X',1,{b:1,s:11});if(X.gauged(w))c('X',2,{b:1,s:11});if(w.status==='noaccess')c('X',3,{b:1,s:11});c(X.other(w,j),4,{a:'l',s:8});if(w.newBailer)c('X',5,{b:1,s:11})});
    if(q===P.length-1)[[1,w=>w.status==='sampled'&&w.time],[2,X.gauged],[3,w=>w.status==='noaccess'],[5,w=>w.newBailer]].forEach(([k,f])=>D.box(p,String(j.wells.filter(f).length),V[k],V[k+1],653.7,674.5,{b:1,s:10}));
    if(P.length>1)D.box(p,`Page ${q+1} of ${P.length}`,484,580,20,30,{s:8});
    await D.sig(p,j.sig,290,480,738,767);
  }
  return D.out(FF.base(j)+' KDHE Summary.pdf');
};

/* ---------- chain of custody ---------- */
PDFS.coc=async(j,X)=>{
  const D=await start(),S=X.samples(j),A=X.analyses(j),hands=j.hands||[];
  const dt=s=>{if(!s)return'';const[a,b]=s.split('T');return fmtDate(a)+' '+b};
  /* more analyses or handoffs than the form has room for would be lost, so stop instead */
  if(A.length>10)throw new Error('The Pace form has room for 10 analyses.');
  const P=FF.chunk(S,10);
  for(let q=0;q<P.length;q++){
      const p=await D.page('pace.pdf'),V=[471.9,489.6,507.3,525,542.7,560.4,578.1,595.8,613.5,631.1,648.8],l=(t,x,x1,y,o)=>D.box(p,t,x,x1,y,y+9.5,{a:'l',s:7.5,pad:0,one:1,...o});
      l(j.cName,303,470,60.5);l(j.cPhone,303,470,71.5);l(j.cEmail,303,470,82.7);l(j.cCc,303,470,93.8);l(j.site,89.4,246,116.2);l(j.siteCode,89.4,246,147.5);l(j.invTo,303,470,116.2);l(j.invEmail,303,470,127.3);l(j.po,303,470,143);l(j.cState,350,470,170);
      l(j.labPM,658,730,170.5,{b:1});l(j.profile,658,730,227.5,{b:1,s:8.5});l(j.prelog,658,730,246.5,{b:1,s:8.5});
      A.forEach((a,i)=>D.up(p,a,V[i],V[i+1],161.5,276.3));
      P[q].forEach((s,i)=>{const y=276.3+i*18.11,y1=y+18.11,c=(t,a,b,o)=>D.box(p,t,a,b,y,y1,{s:8,...o});c(s.id,35.2,199.2,{a:'l',pad:6,s:9});c(s.mx||j.matrix,199.2,223.4);c(s.date&&fmtDate(s.date),328.9,375.2);c(s.time,375.2,408.6);c(s.nc,408.6,427.2);s.a.forEach(k=>c('X',V[k],V[k+1],{b:1,s:10}));c(s.note,648.8,741.2)});
      l(j.staff,345,470,458,{s:8.5});await D.sig(p,j.sig,335,468,472,496);D.box(p,j.remarks,474,754,466,476.5,{a:'l',s:7.5});
      const Y=[496.9,515.6,534.6,553.1,571.3];
      for(let i=0;i<Math.min(4,hands.length);i++){const h=hands[i],y=Y[i],y1=Y[i+1];if(i)l(h.rc,36,112,y+8.5,{s:7});await D.sig(p,h.rs,116,222,y+.5,y1-.5);D.box(p,dt(h.rt),248,328,y+4,y1,{s:8.5});l(h.cc,330,400,y+8.5,{s:7});await D.sig(p,h.cs,402,523,y+.5,y1-.5);D.box(p,dt(h.ct),549,630,y+4,y1,{s:8.5})}
      D.box(p,String(q+1),658,688,557,569,{b:1,s:10});D.box(p,String(P.length),699,730,557,569,{b:1,s:10});
  }
  return D.out(FF.base(j)+' COC.pdf');
};
}
