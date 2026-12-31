/* One office page for every field form. Each form's own job link page does the reading and checking (shown in a frame),
   so a change to one of those pages shows up here too. Files are read on this computer only. */
{
const $=(s,r=document)=>r.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F=[{k:'plug',name:'Well plugging',icon:'Well Plug',sub:'Plugging work order',src:'../make.html'},
 {k:'gw',name:'Groundwater sampling',icon:'GW Sampling',sub:'Sampling form or work order',src:'../sampling/make.html'},
 {k:'dl',name:'Drilling log',icon:'Drilling Log',sub:'LSA, RBCA or well installation',src:'../drilling/make.html'}];
const on=new Set();let file=null;
$('#app').innerHTML=`<section class="card"><h2>1. What work is on this job?</h2><p class="mute" style="margin:0 0 12px">Pick every type that applies. Each one makes its own form for the crew.</p><div class="picks" role="group" aria-label="Type of work">${F.map(f=>`<button class="pick" data-k="${f.k}" aria-pressed="false"><b>${f.name}</b><span>${f.sub}</span></button>`).join('')}</div></section>
<section class="card"><h2>2. Drop in the site's work order</h2><label class="drop off" id="drop" for="file"><b>Drop the work order here, or click to choose it</b><span class="mute small" id="hint">Pick the type of work first.</span></label><input type="file" id="file" accept=".xlsx,.xlsm" hidden><div class="err" id="err" role="alert" hidden></div>
<div class="file" id="got" hidden><span>Using <b id="fname"></b></span><button class="btn" id="again">Start another site</button></div></section>
<div id="forms"></div>
<section class="card all" id="all" hidden><h2>Send them all together</h2><div id="list"></div><div class="row"><button class="btn pri" id="copyAll">Copy all links</button><a class="btn" id="mailAll" target="_blank" rel="noopener">Email them all (Outlook)</a></div><div class="ok" id="said" role="status" style="margin-top:8px" hidden></div></section>`;
const bad=t=>{const e=$('#err');e.textContent=t||'';e.hidden=!t};
const picked=()=>F.filter(f=>on.has(f.k));
const isX=f=>/\.xls[xm]$/i.test(f.name)?'':'That isn\'t an Excel work order. Pick the .xlsx file.';
const HIDE='header,#drop,main>.card:first-of-type>h2,main>p:last-of-type{display:none!important}main{max-width:none!important;padding:0!important}body{background:transparent!important;overflow:hidden}main>.card:first-of-type:not(:has(#err:not([hidden]))){display:none!important}';
function feed(f,x){f.file=x;$('.fn',f.el).textContent=x===file?'':'Using '+x.name;const w=f.fr.contentWindow,d=w.document,i=d.querySelector('#file');if(!i)return;
  const t=new w.DataTransfer();t.items.add(new w.File([x],x.name,{type:x.type}));i.files=t.files;i.dispatchEvent(new w.Event('change',{bubbles:true}))}
function open(f){
  if(f.el){f.el.hidden=false;if(f.ready&&!f.file)feed(f,file);return}
  f.el=document.createElement('section');f.el.className='form';f.el.innerHTML=`<div class="hd"><h2>${f.name}</h2><span class="small mute fn"></span><label class="btn">Use a different file<input type="file" accept=".xlsx,.xlsm" hidden></label></div>`;
  f.fr=document.createElement('iframe');f.fr.title=f.name+' job link';f.fr.allow='clipboard-write';f.ready=false;f.file=null;
  f.fr.onload=()=>{const w=f.fr.contentWindow,d=w.document;const s=d.createElement('style');s.textContent=HIDE;d.head.append(s);d.querySelectorAll('main>.card>h2').forEach(h=>h.textContent=h.textContent.replace(/^\d+\.\s*/,''));w.Element.prototype.scrollIntoView=()=>{};
    new w.ResizeObserver(()=>{f.fr.style.height=Math.max(80,d.querySelector('main').getBoundingClientRect().height+4)+'px'}).observe(d.querySelector('main'));f.ready=true;if(file)feed(f,f.file||file)};
  $('input',f.el).onchange=e=>{const x=e.target.files[0];e.target.value='';if(!x)return;const m=isX(x);if(m)return bad(m);bad();feed(f,x)};
  f.el.append(f.fr);f.fr.src=f.src;
  const after=F.slice(F.indexOf(f)+1).find(x=>x.el);$('#forms').insertBefore(f.el,after?after.el:null)}
function show(){F.forEach(f=>{$(`.pick[data-k=${f.k}]`).setAttribute('aria-pressed',on.has(f.k));if(file&&on.has(f.k))open(f);else if(f.el)f.el.hidden=true});
  $('#drop').classList.toggle('off',!on.size);$('#hint').textContent=on.size?'It is read on this computer only and is not uploaded anywhere.':'Pick the type of work first.';$('#got').hidden=!file;$('#drop').hidden=!!file;if(file)$('#fname').textContent=file.name;sum()}
function take(x){if(!x)return;if(!on.size)return bad('Pick the type of work first, then drop the file.');const m=isX(x);if(m)return bad(m);bad();file=x;F.forEach(f=>f.file=null);show();setTimeout(()=>$('#forms').scrollIntoView({behavior:'smooth',block:'start'}),500)}
document.querySelectorAll('.pick').forEach(b=>b.onclick=()=>{const k=b.dataset.k;on.has(k)?on.delete(k):on.add(k);bad();show()});
$('#file').onchange=e=>{take(e.target.files[0]);e.target.value=''};
const dz=$('#drop');dz.addEventListener('click',e=>{if(!on.size){e.preventDefault();bad('Pick the type of work first, then drop the file.')}});
['dragover','drop'].forEach(t=>addEventListener(t,e=>e.preventDefault()));
['dragenter','dragover'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over')}));['dragleave','drop'].forEach(t=>dz.addEventListener(t,()=>dz.classList.remove('over')));dz.addEventListener('drop',e=>{e.preventDefault();take(e.dataTransfer.files[0])});
$('#again').onclick=()=>{F.forEach(f=>{if(f.el)f.el.remove();f.el=f.fr=f.file=null;f.ready=false});file=null;on.clear();bad();show();scrollTo({top:0,behavior:'smooth'})};
/* what each frame has made so far */
const read=f=>{try{const d=f.fr.contentWindow.document;return d.querySelector('#send').hidden?null:{url:d.querySelector('#link').value,site:d.querySelector('#info dd').textContent.trim(),warn:!!d.querySelector('#warns').textContent.trim()}}catch(e){return null}};
let last='';
function sum(){const L=file?picked().map(f=>({f,r:f.fr&&read(f)})):[],k=JSON.stringify(L.map(x=>[x.f.k,x.r]));if(k===last)return;last=k;
  $('#all').hidden=L.length<2;const good=L.filter(x=>x.r&&x.r.url),sites=[...new Set(good.map(x=>x.r.site))],site=sites[0]&&sites[0]!=='(blank)'?sites[0]:'Field job';
  $('#list').innerHTML=(sites.length>1?`<div class="warn" style="margin-bottom:8px">These are for different sites: ${sites.map(esc).join(', ')}. Check the files.</div>`:'')+'<ul>'+L.map(x=>`<li><b>${x.f.name}</b>: ${x.r&&x.r.url?(x.r.warn?'ready, but read the warning on that form first':'ready'):'not ready yet. Check that form above.'}</li>`).join('')+'</ul>';
  $('#copyAll').disabled=!good.length;const subj=`Field job: ${site}`,body=good.length?`${subj}\n\nThere ${good.length===1?'is 1 form':'are '+good.length+' forms'} for this job. For each one, copy its link, open that form's icon on the iPad and tap "Paste job link".\n\n${good.map(x=>`${x.f.name.toUpperCase()} (open the ${x.f.icon} icon)\n${x.r.url}`).join('\n\n')}\n`:'';
  sum.body=body;const u='https://outlook.office.com/mail/deeplink/compose?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body),m=$('#mailAll'),ok=good.length&&u.length<7500;m.hidden=!ok;if(ok)m.href=u;
  $('#said').hidden=!(good.length&&!ok);if(good.length&&!ok)$('#said').textContent='These links are too long for the email button. Copy them all and paste them into an email.'}
setInterval(sum,400);
$('#copyAll').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText(sum.body)}catch(e){const t=document.createElement('textarea');t.value=sum.body;document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}const s=$('#said');s.textContent=ok?'Copied. Paste it into an email or text.':'Could not copy. Copy each link above instead.';s.hidden=false};
show();
}
