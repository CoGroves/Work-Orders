/* PDF helpers shared by the field forms: text that shrinks to fit a box, signatures, logo footer. Works offline. */
const PK={};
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
  D.logo=await doc.embedPng(await get(FF.logo||'../shared/logo.png'));
  D.foot=p=>{p.drawImage(D.logo,{x:29,y:20,width:110,height:39});D.box(p,'1311 E. 25th St., Suite B, Lawrence, Kansas 66046 | 785-841-8707',p.getWidth()-400,p.getWidth()-29,p.getHeight()-34,p.getHeight()-22,{a:'r',s:8})};
  D.out=async name=>new File([await doc.save()],name,{type:'application/pdf'});
  return D;
}
/* one PDF holding all the forms, in order */
PK.join=async(files,name)=>{const d=await PDFDocument.create();for(const f of files){const s=await PDFDocument.load(await f.arrayBuffer());(await d.copyPages(s,s.getPageIndices())).forEach(p=>d.addPage(p))}return new File([await d.save()],name,{type:'application/pdf'})};
Object.assign(PK,{start,G,rgb});
}
