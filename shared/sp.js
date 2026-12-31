/* Saves field jobs to Larsen's SharePoint as the person signed in. The IDs here are not secrets:
   nothing opens without a Larsen Microsoft sign-in, and only inside the one folder the app was approved for. */
const SP=(()=>{
const C={tenant:'473da5e7-14fd-4b1b-87ea-4cb8420f39ab',client:'f6110eac-abbe-4ba9-8a4c-72b642af6941',drive:'b!GyacqwovJ0mcxb4XhpjhwoJnwDJldP1LtiDmWFNYCzNiJwJYnutpQqW0SDglMkOW',root:'01LPKKA5IBELNAQSC2ZFD34TEON633YDIY'};
const AUTH=`https://login.microsoftonline.com/${C.tenant}/oauth2/v2.0/`,GR='https://graph.microsoft.com/v1.0',SCOPE='openid profile offline_access https://graph.microsoft.com/Files.SelectedOperations.Selected';
const redirect=location.origin+location.pathname.replace(/[^/]*$/,''),K='larsen-sp:'+location.pathname.replace(/[^/]*$/,'');
const get=k=>{try{return JSON.parse(localStorage.getItem(K+k)||'null')}catch(e){return null}},set=(k,v)=>{try{v==null?localStorage.removeItem(K+k):localStorage.setItem(K+k,JSON.stringify(v))}catch(e){}};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),rnd=()=>b64(crypto.getRandomValues(new Uint8Array(48)));
const err=(kind,msg,x)=>Object.assign(new Error(msg),{kind},x);
const claims=t=>{try{return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))}catch(e){return {}}};
async function signIn(){const v=rnd(),state=rnd();set('pkce',{v,state});
  const ch=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
  location.assign(AUTH+'authorize?'+new URLSearchParams({client_id:C.client,response_type:'code',redirect_uri:redirect,response_mode:'fragment',scope:SCOPE,state,code_challenge:ch,code_challenge_method:'S256',prompt:'select_account'}))}
async function ask(p){let r;try{r=await net(AUTH+'token',{method:'POST',body:new URLSearchParams({client_id:C.client,scope:SCOPE,...p})},20000)}catch(e){throw err('offline','No signal')}
  const j=js(r);if(!r.ok){if(r.status>=500||r.status===429)throw err('busy','Microsoft is busy. Try again.');throw err('signin',p.grant_type==='refresh_token'?'Your sign-in ran out. Sign in again.':(j.error_description||'Sign-in failed').split(/\r?\n/)[0])}
  const old=get('tok')||{},c=claims(j.id_token||'');
  set('tok',{a:j.access_token,r:j.refresh_token||old.r,exp:Date.now()+j.expires_in*1000,name:c.name||old.name,email:c.preferred_username||old.email});return j.access_token}
/* Call once when the page opens. Returns true if it just finished a sign-in. */
async function finish(){const h=new URLSearchParams(location.hash.slice(1));if(!h.get('state')||!(h.get('code')||h.get('error')))return false;
  const p=get('pkce');history.replaceState(null,'',location.pathname);set('pkce',null);
  if(!p||p.state!==h.get('state'))throw err('signin','That sign-in did not match this form. Sign in again.');
  if(h.get('error'))throw err('signin',(h.get('error_description')||h.get('error')).split(/\r?\n/)[0]);
  await ask({grant_type:'authorization_code',code:h.get('code'),redirect_uri:redirect,code_verifier:p.v});return true}
/* A request can hang forever when signal drops part way, so give up after a while and try again later. */
function net(u,o,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);return fetch(u,{...o,signal:c.signal}).then(async r=>({ok:r.ok,status:r.status,text:await r.text()})).finally(()=>clearTimeout(t))}
const js=r=>{try{return JSON.parse(r.text)}catch(e){return {}}};
let busy=null;
async function token(force){const t=get('tok');if(!t)throw err('signin','Sign in first.');if(!force&&t.exp-Date.now()>120000)return t.a;
  if(!t.r)throw err('signin','Sign in again.');
  return busy=busy||ask({grant_type:'refresh_token',refresh_token:t.r}).finally(()=>busy=null)}
async function g(method,path,body,type,again){const a=await token(again);let r;
  try{r=await net(path.startsWith('http')?path:GR+path,{method,headers:{Authorization:'Bearer '+a,...(body!=null?{'Content-Type':type||'application/json'}:{})},body:body==null?undefined:type?body:JSON.stringify(body)},body&&body.size>2e5?120000:30000)}catch(e){throw err('offline','No signal')}
  if(r.status===401&&!again)return g(method,path,body,type,true);
  const j=js(r);if(r.ok)return j;
  const m=(j.error&&j.error.message)||'Error '+r.status;
  throw err(r.status===401?'signin':r.status===403?'denied':r.status===404?'missing':r.status===409?'exists':r.status===423?'locked':r.status===429||r.status>=500?'busy':'other',m,{status:r.status})}
const it=id=>`/drives/${C.drive}/items/${id}`,clean=n=>n.replace(/["*:<>?/\\|#%]+/g,' ').replace(/\s+/g,' ').replace(/[. ]+$/,'').trim();
async function folder(pid,name){name=clean(name);const at=()=>g('GET',`${it(pid)}:/${encodeURIComponent(name)}:?$select=id,name,webUrl`);
  try{return await at()}catch(e){if(e.kind!=='missing')throw e}
  try{return await g('POST',it(pid)+'/children',{name,folder:{},'@microsoft.graph.conflictBehavior':'fail'})}catch(e){if(e.kind==='exists')return at();throw e}}
const put=(pid,name,blob,type)=>g('PUT',`${it(pid)}:/${encodeURIComponent(clean(name))}:/content`,blob,type||blob.type||'application/octet-stream');
async function sites(code){const o=[];let u=it(C.root)+'/children?$select=id,name,folder&$top=500';while(u){const j=await g('GET',u);o.push(...j.value);u=j['@odata.nextLink']}
  return o.filter(x=>x.folder&&(!code||x.name.toUpperCase().includes(code.toUpperCase())))}
return{signIn,finish,token,sites,folder,put,g,clean,who:()=>{const t=get('tok');return t&&{name:t.name,email:t.email}},signOut:()=>set('tok',null)}
})();
