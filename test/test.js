const SITE='Power Flows Test Site',$=s=>document.querySelector(s),now=()=>new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit',second:'2-digit'});
const day=(d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)(new Date());
const KEY='larsen-test-queue';let job=null,n=0,q=[];try{q=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(q))}catch(e){}};
$('#app').innerHTML=`<h1>SharePoint save test</h1><p>This saves test files to <b>${SITE} &gt; Field Notes</b>. It doesn't touch a real job.</p>
<div class="step"><h2>1. Sign in</h2><div id="who"></div><button class="btn" id="in">Sign in</button><button class="btn alt" id="out">Sign out</button><div class="r" id="r1"></div></div>
<div class="step"><h2>2. Save an entry</h2><small>Tap it twice. The second save should update the same file.</small><br><button class="btn" id="save">Save</button><div class="r" id="r2"></div></div>
<div class="step"><h2>3. Send a photo</h2><button class="btn" id="cam">Take a photo</button><input type="file" id="pic" accept="image/*" capture="environment"><div class="r" id="r3"></div></div>
<div class="step"><h2>4. Lose signal</h2><small>Turn on Airplane Mode (and Wi-Fi off), tap Save, then turn signal back on. It should send by itself.</small><div class="r" id="r4"></div></div>
<div class="step"><h2>5. Come back later</h2><small>Close this and open it from the icon again after an hour. It should still be signed in.</small><div class="r" id="r5"></div></div>`;
const say=(i,t,c)=>{const e=$('#r'+i);e.textContent=t;e.className='r '+(c||'')};
const why=e=>e.kind==='denied'?'SharePoint said no. This account or the app is not allowed in that folder yet. ('+e.message+')':e.message;
function who(){const w=SP.who();$('#who').innerHTML='';if(w){const b=document.createElement('div');b.textContent='Signed in as '+(w.name||'')+' ('+(w.email||'')+')';$('#who').append(b)}$('#in').textContent=w?'Sign in again':'Sign in';$('#out').hidden=!w;['save','cam'].forEach(i=>$('#'+i).disabled=!w)}
async function where(){if(job)return job;const s=(await SP.sites()).filter(x=>x.name.startsWith(SITE));if(!s.length)throw new Error('Signed in, but the test site folder was not found.');
  const f=await SP.folder(s[0].id,'Field Notes'),d=await SP.folder(f.id,day+' Save Test');const p=await SP.folder(d.id,'Photos');return job={d,p}}
let going=false;
async function flush(){if(going||!q.length||!SP.who())return;going=true;try{const j=await where();while(q.length){const x=q[q.length-1];await SP.put(j.d.id,'Save test.txt',new Blob([x],{type:'text/plain'}),'text/plain');q=q.slice(q.indexOf(x)+1);keep()}say(2,'Saved at '+now()+'. Look in SharePoint.','ok');if($('#r4').textContent)say(4,'Sent by itself at '+now()+'.','ok')}
  catch(e){if(e.kind==='offline'){say(2,'Kept on this iPad.','wait');say(4,'No signal. '+q.length+' save'+(q.length>1?'s':'')+' waiting on this iPad.','wait')}else say(2,why(e)+' Kept on this iPad.','bad');who()}finally{going=false}}
$('#in').onclick=()=>SP.signIn();$('#out').onclick=()=>{SP.signOut();job=null;who();say(1,'Signed out.')};
$('#save').onclick=()=>{q.push(`Test entry ${++n} saved ${new Date().toLocaleString()} by ${(SP.who()||{}).email}\n`);keep();say(2,'Saving...','wait');flush()};
$('#cam').onclick=()=>$('#pic').click();
$('#pic').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;say(3,'Sending...','wait');try{const u=URL.createObjectURL(f),im=new Image();await new Promise((a,b)=>{im.onload=a;im.onerror=()=>b(new Error('Could not read that photo.'));im.src=u});
  const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=im.naturalWidth*k;c.height=im.naturalHeight*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.82)),j=await where();await SP.put(j.p.id,'Test photo '+new Date().toTimeString().slice(0,8).replace(/:/g,'')+'.jpg',b,'image/jpeg');say(3,'Photo sent, '+Math.round(b.size/1024)+' KB, at '+now()+'.','ok')}catch(x){say(3,why(x),'bad')}};
addEventListener('online',()=>setTimeout(flush,1500));setInterval(flush,15000);
(async()=>{who();try{if(await SP.finish())say(1,'Signed in.','ok');else if(SP.who()){await SP.token();say(5,'Still signed in at '+now()+'.','ok')}}catch(e){say(1,why(e),e.kind==='offline'?'wait':'bad')}who();flush()})();
