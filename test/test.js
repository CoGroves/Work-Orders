const SITE='0-Field Forms Test',$=s=>document.querySelector(s),now=()=>new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit',second:'2-digit'});
const day=(d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)(new Date());
const KEY='larsen-test-log';let job=null,L={h:[],wait:0,off:false,last:''};try{L=JSON.parse(localStorage.getItem(KEY))||L}catch(e){}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(L))}catch(e){}};
$('#app').innerHTML=`<h1>SharePoint save test</h1><p>This saves test files to <b>${SITE} &gt; Field Notes</b>. It makes that folder if it isn't there, and doesn't touch a real job.</p>
<div class="step"><h2>1. Sign in</h2><div id="who"></div><button class="btn" id="in">Sign in</button><button class="btn alt" id="out">Sign out</button><div class="r" id="r1"></div></div>
<div class="step"><h2>2. Save an entry</h2><small>Tap it twice. The second save should update the same file.</small><br><button class="btn" id="save">Save</button><div class="r" id="r2"></div></div>
<div class="step"><h2>3. Send a photo</h2><button class="btn" id="cam">Take a photo</button><input type="file" id="pic" accept="image/*" capture="environment"><div class="r" id="r3"></div></div>
<div class="step"><h2>4. Lose signal</h2><small>1. Turn on Airplane Mode and make sure Wi-Fi is off.<br>2. Come back here and tap Save in step 2. The box below should say it is waiting.<br>3. Turn signal back on, come back here and wait 30 seconds. Don't tap Save again.</small><div class="r" id="r4"></div></div>
<div class="step"><h2>5. Come back later</h2><small>Close this and open it from the icon again after an hour. It should still be signed in.</small><div class="r" id="r5"></div></div>`;
const say=(i,t,c)=>{const e=$('#r'+i);e.textContent=t;e.className='r '+(c||'')};
const why=e=>e.kind==='denied'?'SharePoint said no. This account or the app is not allowed in that folder yet. ('+e.message+')':e.message;
function who(){const w=SP.who();$('#who').innerHTML='';if(w){const b=document.createElement('div');b.textContent='Signed in as '+(w.name||'')+' ('+(w.email||'')+')';$('#who').append(b)}$('#in').textContent=w?'Sign in again':'Sign in';$('#out').hidden=!w;['save','cam'].forEach(i=>$('#'+i).disabled=!w)}
async function where(){if(job)return job;const s=await SP.folder('01LPKKA5IBELNAQSC2ZFD34TEON633YDIY',SITE);
  const f=await SP.folder(s.id,'Field Notes'),d=await SP.folder(f.id,day+' Save Test');const p=await SP.folder(d.id,'Photos');return job={d,p}}
let going=false;
const s4=()=>{if(L.wait)say(4,L.off?`WAITING: ${L.wait} save${L.wait>1?'s':''} kept on this iPad. Trying again every 10 seconds.`:'Sending...','wait');else if(L.last)say(4,L.last,'ok')};
async function flush(){if(going||!L.wait||!SP.who())return;going=true;try{const j=await where(),n=L.h.length,k=L.wait;await SP.put(j.d.id,'Save test.txt',new Blob([L.h.join('')],{type:'text/plain'}),'text/plain');
    L.wait=Math.max(0,L.wait-k);if(L.off)L.last='WORKED: the save made without signal was sent by itself at '+now()+'.';L.off=false;keep();say(2,'Saved at '+now()+'.','ok')}
  catch(e){if(e.kind==='offline'||e.kind==='busy'){if(!L.off){L.off=true;L.h[L.h.length-1]=L.h[L.h.length-1].replace(/\n$/,' (no signal when saved)\n')}keep();say(2,'No signal. Kept on this iPad.','wait')}else say(2,why(e)+' Kept on this iPad.','bad');who()}finally{going=false;s4()}}
$('#in').onclick=()=>SP.signIn();$('#out').onclick=()=>{SP.signOut();job=null;who();say(1,'Signed out.')};
$('#save').onclick=()=>{L.h.push(`Saved ${new Date().toLocaleString()} by ${(SP.who()||{}).email}\n`);L.h=L.h.slice(-20);L.wait++;L.last='';keep();if(!L.off)say(4,'');say(2,'Saving...','wait');flush()};
$('#cam').onclick=()=>$('#pic').click();
$('#pic').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;say(3,'Sending...','wait');try{const u=URL.createObjectURL(f),im=new Image();await new Promise((a,b)=>{im.onload=a;im.onerror=()=>b(new Error('Could not read that photo.'));im.src=u});
  const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=im.naturalWidth*k;c.height=im.naturalHeight*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.82)),j=await where();await SP.put(j.p.id,'Test photo '+new Date().toTimeString().slice(0,8).replace(/:/g,'')+'.jpg',b,'image/jpeg');say(3,'Photo sent, '+Math.round(b.size/1024)+' KB, at '+now()+'.','ok')}catch(x){say(3,why(x),'bad')}};
addEventListener('online',()=>setTimeout(flush,1500));addEventListener('pageshow',()=>setTimeout(flush,1000));document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(flush,1000)});setInterval(flush,10000);
(async()=>{who();try{if(await SP.finish())say(1,'Signed in.','ok');else if(SP.who()){await SP.token();say(5,'Still signed in at '+now()+'.','ok')}}catch(e){say(1,why(e),e.kind==='offline'?'wait':'bad')}who();s4();flush()})();
