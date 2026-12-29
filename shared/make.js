/* Office page: turn a work order workbook into a job link for a field form.
   The workbook is read in this browser only. Nothing is uploaded. */
const MK={};
{
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=v=>v==null?'':String(v).replace(/\s+/g,' ').trim();
MK.text=text;MK.esc=esc;
MK.na=v=>/^(na|n\/a|none|tbd|0)?$/i.test(text(v))?'':text(v);
/* sheet reader that knows which rows are hidden; leftover sections from old jobs are kept in hidden rows */
MK.sheet=(wb,name)=>{const n=wb.SheetNames.find(x=>x.trim().toLowerCase()===name.toLowerCase());if(!n)return null;const ws=wb.Sheets[n],R=XLSX.utils.decode_range(ws['!ref']||'A1');
  const S={end:R.e.r,cell:(r,c)=>{const x=ws[XLSX.utils.encode_cell({r,c})];return x?x.v:null},hidden:r=>!!((ws['!rows']||[])[r]||{}).hidden};
  S.t=(r,c)=>text(S.cell(r,c));
  S.find=(l,c=0,from=0,to=S.end)=>{for(let r=from;r<=to;r++)if(!S.hidden(r)&&S.t(r,c).toLowerCase().startsWith(l.toLowerCase()))return r;return -1};
  S.exact=l=>{for(let r=0;r<=S.end;r++)if(!S.hidden(r)&&S.t(r,0)===l)return r;return -1};S.label=(l,c=0)=>{const r=S.find(l,c);return r<0?'':S.t(r,c+1)};return S};
/* raw XML inside the workbook, for things the reader skips (drop-down lists, circles) */
MK.raw=(wb,n)=>{const f=(wb.files||{})[n];if(!f)return'';const c=f.content||f._data||f;try{return typeof c==='string'?c:new TextDecoder().decode(c instanceof Uint8Array?c:Uint8Array.from(c.getContent?c.getContent():c))}catch(e){return''}};
MK.lock=v=>typeof v==='number'?String(Math.trunc(v)).padStart(7,'0'):text(v);
MK.date=v=>{const p=n=>String(n).padStart(2,'0');if(typeof v==='number'){const d=XLSX.SSF.parse_date_code(v);return `${d.y}-${p(d.m)}-${p(d.d)}`}if(v instanceof Date)return v.toISOString().slice(0,10);let m=text(v).match(/^(\d{4})-(\d\d)-(\d\d)/);if(m)return m[0];m=text(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);return m?`${m[3].length===2?'20'+m[3]:m[3]}-${p(m[1])}-${p(m[2])}`:''};
MK.common=W=>{
  const nr=W.find('NOTES'),grab=l=>{const r=nr<0?-1:W.find(l,0,nr,nr+12);if(r<0)return'';const o=[];for(let k=r;k<=Math.min(r+6,W.end);k++){if(k>r&&(W.t(k,0)||!W.t(k,1)))break;if(W.hidden(k))continue;const L=[];for(let c=1;c<=8;c++)if(W.t(k,c))L.push(W.t(k,c));if(L.length)o.push(L.join(' '))}return o.join('\n')};
  const sc=grab('Site Contact'),other=grab('Other');
  return{site:W.label('Site Name'),address:W.label('Site Address'),siteCode:W.label('KDHE Site Code'),due:MK.date(W.cell(4,5)),pm:W.label('Project Manager'),siteNotes:[sc&&'Site contact: '+sc,other].filter(Boolean).join('\n')}};
const b64=b=>{let s='';new Uint8Array(b).forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
MK.start=C=>{
const APP=new URL('./',location.href).href;let job=null,share=null,N=0;
document.body.insertAdjacentHTML('afterbegin',`<header><div class="brand">Environmental Services by Larsen &amp; Associates, Inc.</div><h1>${esc(C.title)}</h1></header><main>
<section class="card"><h2>1. Pick the site's work order</h2><label class="drop" id="drop" for="file"><b>Drop the work order here, or click to choose it</b><span class="mute small">${C.hint} It is read on this computer only and is not uploaded anywhere.</span></label><input type="file" id="file" accept=".xlsx,.xlsm" hidden><div class="err" id="err" role="alert" hidden></div></section>
<section class="card" id="review" hidden><h2>2. Check what the crew will get</h2><dl id="info"></dl><div class="fld">${C.fields.map(x=>x.h?`<h3 style="grid-column:1/-1;margin:10px 0 0;font-size:16px">${x.h}</h3>`:`<label${x.w?' style="grid-column:1/-1"':''}>${x.l}${x.o?`<select data-f="${x.k}">${x.o.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`:`<input data-f="${x.k}" autocomplete="off">`}</label>`).join('')}</div>
<table><thead><tr>${C.cols.map(c=>`<th>${c.l}</th>`).join('')}<th></th></tr></thead><tbody id="rows"></tbody></table><button class="btn" id="addRow" style="margin-top:10px">+ Add a ${C.one}</button><div class="warn" id="warns"></div>
<label for="notes" style="display:block;font-weight:700;margin-top:16px">Site notes for the crew</label><textarea id="notes" placeholder="Gate code, who to call on arrival, where to park, traffic control, utilities, anything the crew should know"></textarea><div class="small mute">Filled from the work order's notes. Add anything else; it goes into the link.</div></section>
<section class="card" id="send" hidden><h2>3. Send it to the field</h2><div class="out"><div><textarea id="link" readonly aria-label="Job link"></textarea><div class="row" style="margin-top:10px"><button class="btn pri" id="copy">Copy link</button><a class="btn" id="email" target="_blank" rel="noopener">Email it (Outlook)</a><button class="btn" id="copyEmail">Copy email with QR</button><button class="btn" id="saveQR">Save QR image</button><button class="btn" id="share" hidden>Share / text…</button><button class="btn" id="json">Download job file</button></div>
<div class="row" style="margin-top:8px"><span class="ok" id="copied" role="status" hidden></span></div>
<ol class="steps small mute" style="margin-top:14px"><li>On the iPad, copy the link, open the <b>${esc(C.short)}</b> icon and tap <b>Paste job link</b>. This works without signal.</li><li>Tapping the link or scanning the code also works, but the job opens in Safari, which keeps its own separate list of jobs.</li><li>Sent an updated link? If nothing has been entered yet, the job is replaced. If the crew has started, only office details change and every field entry is kept.</li></ol></div>
<div><div id="qr" aria-label="QR code of the job link"></div><div class="small mute" style="text-align:center;margin-top:6px">Scan with the iPad camera</div></div></div></section>
<p class="small mute">Field form: <a href="./" style="color:var(--deep)">open the ${esc(C.short)} form</a></p></main>`);
const fail=t=>{const e=$('#err');e.textContent=t;e.hidden=false;$('#review').hidden=$('#send').hidden=true};
const toast=t=>{const e=$('#copied');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,9000)};
const rows=()=>{$('#rows').innerHTML=job[C.list].map((w,i)=>`<tr>${C.cols.map(c=>`<td>${c.o?`<select data-r="${i}" data-c="${c.k}" aria-label="${c.l}">${c.o.map(o=>`<option value="${o[0]}" ${w[c.k]===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select>`:`<input data-r="${i}" data-c="${c.k}" value="${esc(w[c.k])}" aria-label="${c.l}" autocomplete="off">`}</td>`).join('')}<td style="width:44px"><button class="btn" data-x="${i}" aria-label="Remove ${esc(w.id)}" style="padding:0 12px">×</button></td></tr>`).join('')};
function render(){
  $('#info').innerHTML=[['Site',job.site],['Address',job.address],['KDHE site code',job.siteCode],['Due date',job.due],['Project manager',job.pm]].map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)||'<span class="mute">(blank)</span>'}</dd>`).join('');
  document.querySelectorAll('[data-f]').forEach(x=>x.value=job[x.dataset.f]??'');$('#notes').value=job.siteNotes||'';rows();$('#review').hidden=false;out()}
async function out(){
  const n=++N,clean=Object.fromEntries(Object.entries(job).filter(([k,v])=>k[0]!=='_'&&v!==''&&v!=null&&v!==false));clean.app=C.tag;clean[C.list]=job[C.list].filter(w=>w.id).map(w=>Object.fromEntries(Object.entries(w).filter(e=>e[1]!=='')));
  const buf=await new Response(new Blob([JSON.stringify(clean)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();if(n!==N)return;
  const url=APP+'?z'+b64(buf),cnt=clean[C.list].length,subj=`${C.short} job: ${job.site}`;$('#link').value=url;job._clean=clean;
  const ids=clean[C.list].map(w=>w.id.toUpperCase()),dup=ids.filter((x,i)=>ids.indexOf(x)!==i);
  $('#warns').innerHTML=[...(job._warn||[]),...(dup.length?[`Listed twice: ${[...new Set(dup)].join(', ')}.`]:[]),...C.warn(job)].map(esc).join('<br>');
  const body=`${subj} (${cnt} ${C.many}).\n\nCopy this link, open the ${C.short} icon on the iPad and tap "Paste job link":\n${url}\n`;
  $('#email').href='https://outlook.office.com/mail/deeplink/compose?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body);
  share={title:subj,text:`${subj} (${cnt} ${C.many}). Paste this link into the ${C.short} form:`,url};$('#share').hidden=!(navigator.share&&(!navigator.canShare||navigator.canShare(share)));
  const q=$('#qr');q.innerHTML='';try{new QRCode(q,{text:url,width:440,height:440,correctLevel:QRCode.CorrectLevel.L})}catch(e){q.textContent='This link is too long for a QR code. Use the link or the job file.'}
  $('#send').hidden=false}
const png=()=>new Promise((res,rej)=>{const s=$('#qr canvas');if(!s)return rej(Error('no qr'));const c=document.createElement('canvas');c.width=500;c.height=556;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,500,556);x.drawImage(s,30,30,440,440);x.fillStyle='#1f2617';x.textAlign='center';x.font='600 22px Arial';x.fillText(`${C.short}: ${job.site}`,250,504,460);x.font='15px Arial';x.fillText('Scan with the iPad camera',250,528);c.toBlob(b=>b?res(b):rej(Error('png')),'image/png')});
const dl=(b,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n.replace(/[^\w .-]+/g,'').trim();document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)};
async function handle(f){$('#err').hidden=true;if(!f)return;if(!/\.xls[xm]$/i.test(f.name))return fail('That isn\'t an Excel work order. Pick the .xlsx file.');
  if(typeof XLSX==='undefined')return fail('This page needs an internet connection to read Excel files. Check the connection and reload.');
  try{const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellStyles:true,bookFiles:true}),W=MK.sheet(wb,'Work Order');if(!W)return fail('This file has no "Work Order" tab. Pick the site\'s work order.');job={...MK.common(W),...C.parse(wb,W)};render();$('#review').scrollIntoView({behavior:'smooth',block:'start'})}catch(e){console.error(e);fail('Could not read that file. Open it in Excel, save it, and try again.')}}
$('#file').addEventListener('change',e=>{handle(e.target.files[0]);e.target.value=''});const dz=$('#drop');
['dragenter','dragover'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over')}));['dragleave','drop'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.remove('over')}));dz.addEventListener('drop',e=>handle(e.dataTransfer.files[0]));
let tm;const soon=()=>{clearTimeout(tm);tm=setTimeout(out,250)};
$('#review').addEventListener('input',e=>{const t=e.target;if(t.dataset.f)job[t.dataset.f]=t.value.trim();else if(t.dataset.c)job[C.list][+t.dataset.r][t.dataset.c]=t.value.trim();else if(t.id==='notes')job.siteNotes=t.value.trim();else return;soon()});
$('#rows').addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b){job[C.list].splice(+b.dataset.x,1);rows();out()}});
$('#addRow').addEventListener('click',()=>{job[C.list].push(C.blank());rows();$('#rows tr:last-child input').focus()});
$('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#link').value)}catch(e){$('#link').select();document.execCommand('copy')}toast('Link copied')});
$('#email').addEventListener('click',()=>{navigator.clipboard.write([new ClipboardItem({'image/png':png()})]).then(()=>toast('QR code copied too. In the new email, press Ctrl+V to paste it.')).catch(()=>{})});
$('#copyEmail').addEventListener('click',async()=>{try{const u=$('#link').value,h=png().then(b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})).then(d=>new Blob([`<div style="font-family:Arial,sans-serif;font-size:14px"><p><b>${esc(share.title)}</b></p><p>Copy this link, open the ${esc(C.short)} icon on the iPad and tap Paste job link:<br><a href="${esc(u)}">${esc(u)}</a></p><p><img src="${d}" width="250" height="278" alt="QR code for the job link"></p></div>`],{type:'text/html'}));await navigator.clipboard.write([new ClipboardItem({'text/html':h,'text/plain':new Blob([share.title+'\n'+u],{type:'text/plain'})})]);toast('Email copied. Paste it into a new message.')}catch(e){toast('Could not copy here. Use Save QR image and attach it.')}});
$('#saveQR').addEventListener('click',async()=>{try{dl(await png(),`${job.site} ${C.short} QR.png`)}catch(e){toast('Could not make the QR image.')}});
$('#share').addEventListener('click',()=>navigator.share(share).catch(()=>{}));
$('#json').addEventListener('click',()=>dl(new Blob([JSON.stringify(job._clean,null,1)],{type:'application/json'}),`${job.due||new Date().toISOString().slice(0,10)} ${job.site} ${C.short} job.json`));
};
}
