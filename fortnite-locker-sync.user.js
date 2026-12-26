// ==UserScript==
// @name         Fortnite.GG • Locker Sync
// @name:it      Fortnite.GG • Sincronizza locker
// @namespace    local.fortnite.sync
// @version      1.8.0
// @description  Preview and selectively import Epic Games cosmetics into your own Fortnite.GG locker.
// @description:it Confronto manuale del locker con anteprima e importazione degli oggetti selezionati.
// @match        https://fortnite.gg/locker*
// @inject-into  content
// @noframes
// @run-at       document-end
// @grant        GM_xmlhttpRequest
// @grant        GM.openInTab
// @connect      fortnite-api.com
// @connect      account-public-service-prod.ol.epicgames.com
// @connect      fortnite-public-service-prod11.ol.epicgames.com
// @updateURL    none
// @downloadURL  none
// @license      MIT
// ==/UserScript==
/* Locker sync adaptation of https://github.com/ItsReepze/fngg-locker-importer v4.1.1
MIT License
Copyright (c) 2026 ItsReepze
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
'use strict';
const config=Object.freeze({
  minCatalogEntries:20000,
  maxEncodedLength:31000,
  requestTimeoutMs:60000,
  snapshotTimeoutMs:9000,
  renderIdleTimeoutMs:7000,
  sessionFallbackSeconds:7200,
  sessionSafetyMarginMs:30000
});
const lang=(document.documentElement.lang||'en').toLowerCase().split(/[-_]/)[0]==='it'?'it':'en';
const tr=(en,it)=>lang==='it'?it:en;
const siteBase='https://fortnite.gg';
const page=new URL(location.href);
if(!/^\/locker\/?$/.test(page.pathname)||page.searchParams.has('custom-sort')||
   page.searchParams.has('import')||window.top!==window.self)return;
let active=false,runController=null;

const switchToken = 'OThmN2U0MmMyZTNhNGY4NmE3NGViNDNmYmI0MWVkMzk6MGEyNDQ5YTItMDAxYS00NTFlLWFmZWMtM2U4MTI5MDFjNGQ3';
const epicBase = 'https://account-public-service-prod.ol.epicgames.com';
const fnBase = 'https://fortnite-public-service-prod11.ol.epicgames.com';

function lockerURL(id){
  if(!/^[1-9]\d*$/.test(String(id)))throw Error(tr('Invalid locker link.','Link del locker non valido.'));
  return siteBase+'/locker?id='+id;
}
function readLockerId(doc=document){
  if(!doc.querySelector('#change-privacy'))throw Error(tr('Open your own locker.','Apri il tuo locker.'));
  const current=new URL(location.href),ids=current.searchParams.getAll('id');
  if(ids.length){
    if(ids.length!==1)throw Error(tr('Invalid locker link.','Link del locker non valido.'));
    lockerURL(ids[0]);
    return ids[0];
  }
  // The site's own locker link also works when the address has no id parameter.
  const linked=new Set();
  for(const a of doc.querySelectorAll('a[href*="/locker?id="]')){
    try{
      const url=new URL(a.href,siteBase),values=url.searchParams.getAll('id');
      if(url.origin===siteBase&&/^\/locker\/?$/.test(url.pathname)&&values.length===1){
        lockerURL(values[0]);linked.add(values[0]);
      }
    }catch{}
  }
  if(linked.size!==1)throw Error(tr('Open your own locker using its Fortnite.GG link.','Apri il tuo locker dal suo link su Fortnite.GG.'));
  return [...linked][0];
}
function validDay(day){
  if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const date=new Date(day+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day;
}
function canceled(){
  return Object.assign(new Error(tr('Canceled','Interrotto')),{name:'AbortError'});
}
function assertRunning(signal){
  if(signal.aborted||!active)throw canceled();
}
function pause(ms,signal){
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(canceled());return}
    const onAbort=()=>{clearTimeout(timer);reject(canceled())};
    const timer=setTimeout(()=>{
      signal.removeEventListener('abort',onAbort);
      resolve();
    },ms);
    signal.addEventListener('abort',onAbort,{once:true});
  });
}

// Epic credentials are only passed to Epic. Public catalog requests carry no account data.
function request(url, authorization, body, signal) {
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(canceled());return}
    const hostname=new URL(url).hostname;
    const headers = {};
    if (authorization) headers.Authorization = authorization;
    if (body) headers['Content-Type'] = body==='{}' ? 'application/json' : 'application/x-www-form-urlencoded';
    let handle,settled=false;
    function finish(error,data){
      if(settled)return;
      settled=true;clearTimeout(timer);
      signal.removeEventListener('abort',onAbort);
      if(error)reject(error);else resolve(data);
    }
    function abort(error){
      if(settled)return;
      finish(error);
      try{handle?.abort()}catch{}
    }
    const onAbort=()=>abort(canceled());
    const connectionError=()=>new Error(tr('Could not connect to ','Connessione non riuscita a ')+hostname);
    const timeoutError=()=>new Error(tr('Request timed out: ','Tempo scaduto per la richiesta a ')+hostname);
    // Keep an independent deadline: some managers ignore timeout in fetch mode.
    const timer=setTimeout(()=>abort(timeoutError()),config.requestTimeoutMs);
    signal.addEventListener('abort',onAbort,{once:true});
    try{
      handle=GM_xmlhttpRequest({url,method:body?'POST':'GET',headers,data:body,anonymous:true,
        timeout:config.requestTimeoutMs,redirect:'error',
        onerror:()=>finish(connectionError()),ontimeout:()=>abort(timeoutError()),
        onabort:()=>finish(signal.aborted?canceled():connectionError()),
        onload(r){
          let data;
          try{data=JSON.parse(r.responseText)}catch{}
          if(r.status===200&&data)finish(null,data);
          else finish(Object.assign(new Error(hostname+' • HTTP '+r.status),
            {code:String(data?.errorCode||data?.error||'')}));
        }
      });
    }catch(error){finish(error)}
  });
}

// The deadline covers the response body as well as the initial connection.
async function fetchData(url,options,type,signal,timeoutMs=config.requestTimeoutMs){
  assertRunning(signal);
  const controller=new AbortController(),hostname=new URL(url,siteBase).hostname;
  let timedOut=false;
  const onAbort=()=>controller.abort();
  signal.addEventListener('abort',onAbort,{once:true});
  const timer=setTimeout(()=>{timedOut=true;controller.abort()},timeoutMs);
  try{
    const response=await fetch(url,{...options,signal:controller.signal});
    if(!response.ok)throw Object.assign(new Error(hostname+' • HTTP '+response.status),{status:response.status});
    const data=await response[type]();
    assertRunning(signal);
    return data;
  }catch(error){
    if(signal.aborted)throw canceled();
    if(timedOut)throw new Error(tr('Request timed out: ','Tempo scaduto per la richiesta a ')+hostname);
    throw error;
  }finally{
    clearTimeout(timer);
    signal.removeEventListener('abort',onAbort);
  }
}

async function login(signal) {
  assertRunning(signal);
  const oauth=epicBase+'/account/api/oauth/';
  const token=body=>request(oauth+'token','Basic '+switchToken,body,signal);
  const client=await token('grant_type=client_credentials');
  assertRunning(signal);
  const device=await request(oauth+'deviceAuthorization','Bearer '+client.access_token,'prompt=login',signal);
  assertRunning(signal);
  const link=new URL(device.verification_uri_complete);
  if(link.protocol!=='https:' || !/(^|\.)epicgames\.com$/i.test(link.hostname)) throw Error(tr('Invalid Epic Games link','Link Epic non valido'));
  status.textContent=tr('Waiting for Epic Games to confirm sign-in…','In attesa della conferma di Epic Games…');
  const onReturn=()=>{
    if(active && !document.hidden)
      status.textContent=tr('Checking Epic Games sign-in…','Verifica dell’accesso a Epic Games…');
  };
  window.addEventListener('focus',onReturn);
  document.addEventListener('visibilitychange',onReturn);
  try {
    // The boolean form is compatible with managers that do not accept an options object.
    // false means open in the foreground, not in the background.
    await GM.openInTab(link.href,false);
    assertRunning(signal);
    const end=Date.now()+1000*(device.expires_in||600);
    let delay=Math.max(5,Number(device.interval)||5)*1000;
    while(active && Date.now()<end){
      await pause(Math.min(delay,Math.max(0,end-Date.now())),signal);
      assertRunning(signal);
      if(Date.now()>=end)break;
      try {
        const session=await token('grant_type=device_code&device_code='+encodeURIComponent(device.device_code));
        assertRunning(signal);
        if(!session.access_token || !session.account_id) throw Error(tr('Invalid session','Sessione non valida'));
        return {account_id:session.account_id,access_token:session.access_token,expires_in:session.expires_in,displayName:session.displayName||''};
      } catch(e) {
        if(/slow_down/.test(e.code)) delay+=5000;
        else if(!/pending/.test(e.code)) throw e;
      }
    }
    throw Error(tr('Sign-in expired. Try again.','Accesso scaduto. Riprova.'));
  } finally {
    window.removeEventListener('focus',onReturn);
    document.removeEventListener('visibilitychange',onReturn);
  }
}

function valid(ids,allowEmpty=false){
  return Array.isArray(ids)&&(allowEmpty||ids.length>0)&&ids.every(n=>Number.isSafeInteger(n)&&n>0)
    && new Set(ids).size===ids.length;
}
function locker(doc=document){
  const counter=doc.querySelector('#js-locker-count');
  const text=(counter?.textContent||'').trim();
  const count=text?Number(text.replace(/[.,\s]/g,'')):NaN;
  let raw,fromScript=false;
  for(const script of doc.querySelectorAll('script:not([src])')){
    const match=script.textContent.match(/\bLockerItems\s*[:=]\s*(\[[\s\d,"']*\])/);
    if(!match)continue;
    try{raw=JSON.parse(match[1].replace(/'/g,'"').replace(/,\s*\]$/,']'));}catch{}
    if(Array.isArray(raw)&&raw.length===count&&valid(raw.map(Number),true)){fromScript=true;break}
  }
  if(!fromScript){
    raw=Array.from(doc.querySelectorAll('.locker-items a[href*="cosmetics?id="]'),
      a=>Number(new URL(a.href,siteBase).searchParams.get('id')));
  }
  if(!Array.isArray(raw)) throw Error(tr('Locker items unavailable.','Elenco LockerItems non disponibile.'));
  const ids=Array.from(raw,Number);
  // An explicit empty LockerItems array is required to distinguish an empty
  // locker from a page that has not finished rendering its contents.
  if(!doc.querySelector('#change-privacy')||!counter||!valid(ids,true)||count!==ids.length||(!count&&!fromScript))
    throw Error(tr('Incomplete locker. Clear filters and reload.','Armadio incompleto. Rimuovi i filtri e ricarica la pagina.'));
  return ids;
}
function mapped(items,catalog){
  const map=new Map(), result=new Set(), details=new Map(), skipped=new Set();
  for(const [key,val] of Object.entries(catalog)){
    const k=key.toLowerCase(), n=Number(val);
    if(!Number.isSafeInteger(n)||n<=0) continue;
    map.set(k,map.has(k)&&map.get(k)!==n ? null : n);
  }
  if(map.size<config.minCatalogEntries) throw Error(tr('Incomplete catalog.','Catalogo incompleto.'));
  for(const item of items){
    if(item.quantity===0)continue;
    const [prefix,key]=String(item.templateId||'').toLowerCase().split(':');
    if(!key) continue;
    const id=map.get(key);
    if(id){result.add(id);details.set(id,{key,prefix:String(item.templateId).split(':')[0]})}
    else if(map.has(key)||/^(athena(character|backpack|pickaxe|dance|glider|itemwrap|skydivecontrail|musicpack|loadingscreen|petcarrier|shoes)|homebasebannericon|sparkssong|vehiclecosmetics_)/.test(prefix)) skipped.add(key);
  }
  if(!result.size&&skipped.size)throw Error(tr('No cosmetics could be mapped. Try again after the catalog updates.','Nessun cosmetico riconosciuto. Riprova dopo l’aggiornamento del catalogo.'));
  return {result,skipped,details};
}
// Validate complete item lists for both first imports and existing lockers.
function compare(existing,incoming){
  if(!valid(existing,true)||!valid([...incoming],true))throw Error(tr('Incomplete locker data.','Lettura parziale.'));
  const before=new Set(existing);
  return [...incoming].filter(id=>!before.has(id)).sort((a,b)=>a-b);
}
function merge(existing,incoming){
  return [...new Set([...existing,...incoming])].sort((a,b)=>a-b);
}
// Raw DEFLATE, fixed Huffman block. Input is the ASCII date and numeric deltas.
// Keep compression local and independent of browser stream/ArrayBuffer handling.
function deflateLocker(raw){
  const output=[], last=new Map();
  let bits=0, used=0;
  function put(value,width){
    bits|=value<<used;used+=width;
    while(used>=8){output.push(bits&255);bits>>>=8;used-=8}
  }
  function huffman(value,width){
    for(let b=width-1;b>=0;b--)put((value>>>b)&1,1);
  }
  function symbol(n){
    if(n<144)huffman(48+n,8);
    else if(n<256)huffman(400+n-144,9);
    else if(n<280)huffman(n-256,7);
    else huffman(192+n-280,8);
  }
  const lengths=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  const distances=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  put(3,3);
  for(let i=0;i<raw.length;){
    const j=last.get(raw.slice(i,i+4));
    let n=0;
    if(j!==undefined && i-j<=32768){
      while(n<258 && i+n<raw.length && raw[i+n]===raw[j+n])n++;
    }
    if(n<4){symbol(raw.charCodeAt(i));n=1}
    else{
      let l=0,d=0;
      while(lengths[l+1]<=n)l++;
      while(distances[d+1]<=i-j)d++;
      symbol(257+l);
      put(n-lengths[l],l===28?0:Math.max(0,(l>>2)-1));
      huffman(d,5);
      put(i-j-distances[d],Math.max(0,(d>>1)-1));
    }
    for(let end=i+n;i<end;i++)last.set(raw.slice(i,i+4),i);
  }
  symbol(256);
  if(used)output.push(bits&255);
  return output;
}
function importLink(ids,createdDay,lockerId){
  if(!valid(ids)) throw Error(tr('Invalid item list.','Elenco non valido.'));
  if(!validDay(createdDay))throw Error(tr('Invalid Epic profile creation date.','Data di creazione del profilo Epic non valida.'));
  const home=lockerURL(lockerId);
  const raw=createdDay+','+ids.map((n,i)=>n-(ids[i-1]||0)).join(',');
  const bytes=deflateLocker(raw);
  let binary='';
  for(let i=0;i<bytes.length;i+=4096)binary+=String.fromCharCode(...bytes.slice(i,i+4096));
  const encoded=btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  if(encoded.length>config.maxEncodedLength) throw Error(tr('Import link too long.','Link troppo lungo.'));
  return home+'&import='+encoded;
}
async function collect(session,signal){
  const items=[];
  let createdDay;
  for(const id of ['athena','common_core']){
    assertRunning(signal);
    const url=fnBase+'/fortnite/api/game/v2/profile/'+encodeURIComponent(session.account_id)+'/client/QueryProfile?profileId='+id+'&rvn=-1';
    const response=await request(url,'Bearer '+session.access_token,'{}',signal);
    assertRunning(signal);
    const data=response.profileChanges?.find(x=>x.changeType==='fullProfileUpdate')?.profile;
    if(!data||!data.items||typeof data.items!=='object'||Array.isArray(data.items))throw Error(tr('Incomplete profile.','Profilo incompleto.'));
    if(data.profileId!==id||data.accountId!==session.account_id)throw Error(tr('Epic profile does not match the signed-in account.','Il profilo Epic non corrisponde all’account connesso.'));
    if(id==='athena'){
      createdDay=String(data.created||'').slice(0,10);
      if(!validDay(createdDay))throw Error(tr('Invalid Epic profile creation date.','Data di creazione del profilo Epic non valida.'));
    }
    items.push(...Object.values(data.items));
  }
  const catalog=await fetchData('/api/items.json',{cache:'no-store',credentials:'omit'},'json',signal);
  assertRunning(signal);
  return {...mapped(items,catalog),createdDay};
}

// Same-origin HTML snapshot, no background tab or shared GM storage.
async function fresh(lockerId,signal){
  assertRunning(signal);
  const home=lockerURL(lockerId);
  try{
    const html=await fetchData(home,{credentials:'same-origin',cache:'no-store'},'text',signal,config.snapshotTimeoutMs);
    const doc=new DOMParser().parseFromString(html,'text/html');
    if(doc.querySelector('#change-privacy')){
      try{return locker(doc)}catch{}
    }
  }catch(e){
    if(signal.aborted||e.status)throw e;
  }
  assertRunning(signal);
  return renderedLocker(lockerId,signal);
}
// When the page builds its list dynamically, read a fresh rendered copy.
async function renderedLocker(lockerId,signal){
  assertRunning(signal);
  const frame=document.createElement('iframe');
  frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;z-index:-1';
  frame.src=lockerURL(lockerId);
  document.body.append(frame);
  let progress=0,last=Date.now(),expected=0;
  try{
    while(active && Date.now()-last<config.renderIdleTimeoutMs){
      await pause(120,signal);
      assertRunning(signal);
      const doc=frame.contentDocument;
      if(!doc?.querySelector('#change-privacy'))continue;
      const nodes=doc.querySelectorAll('.locker-items a[href*="cosmetics?id="]');
      const total=Number((doc.querySelector('#js-locker-count')?.textContent||'').replace(/\D/g,''));
      expected=total;
      if(!progress || nodes.length===total){
        try{return locker(doc)}catch{}
      }
      if(nodes.length>progress){
        progress=nodes.length;last=Date.now();
        status.textContent=tr('Reading locker… ','Lettura locker… ')+progress+' / '+(total||'?');
      }
      frame.contentWindow.scrollTo(0,doc.documentElement.scrollHeight);
    }
    const reason=expected && progress===expected
      ? tr('Invalid or duplicate IDs. ','ID non validi o duplicati. ')
      : tr('Incomplete locker. ','Locker incompleto. ');
    throw Error(reason+tr('Items read: ','Oggetti letti: ')+progress+' / '+(expected||'?'));
  }finally{frame.remove()}
}
async function descriptions(ids,details,signal){
  const wanted=new Set(ids.map(id=>details.get(id).key)),metadata=new Map();
  for(const path of ['cosmetics/br','cosmetics/cars','cosmetics/tracks','cosmetics/instruments','cosmetics/lego/kits','banners']){
    assertRunning(signal);
    if(!wanted.size)break;
    try{
      const response=await request('https://fortnite-api.com/v2/'+path+'?language='+lang,undefined,undefined,signal);
      assertRunning(signal);
      if(!Array.isArray(response.data))continue;
      for(const x of response.data){
        const k=String(x?.id||'').toLowerCase();
        if(!wanted.has(k))continue;
        const name=x.name||x.title;
        if(name){
          metadata.set(k,{name,type:x.type?.displayValue||x.type?.value||({'cosmetics/tracks':tr('Jam Track','Brano jam'),'banners':tr('Banner','Stendardo')})[path]});
          wanted.delete(k);
        }
      }
    }catch(error){if(signal.aborted)throw error}
  }
  return ids.map(id=>{
    const {key,prefix}=details.get(id),meta=metadata.get(key);
    return {id,name:meta?.name||key,type:meta?.type||prefix,known:!!meta};
  }).sort((a,b)=>a.type.localeCompare(b.type)||a.name.localeCompare(b.name));
}
function approved(existing,incoming,selected){
  compare(existing,incoming);
  return merge(existing,selected.filter(id=>incoming.has(id)));
}

async function confirmImport(ids,lockerId,signal){
  let lastError;
  for(const ms of [1500,2500,4500]){
    await pause(ms,signal);
    try{
      const actual=await fresh(lockerId,signal);
      assertRunning(signal);
      const seen=new Set(actual);
      if(ids.every(n=>seen.has(n)))return actual;
    }catch(error){
      if(signal.aborted)throw error;
      lastError=error;
    }
  }
  const message=tr('Import not confirmed. The iframe may be blocked. Reload your locker before retrying.','Importazione non confermata. L’iframe potrebbe essere bloccato. Ricarica il locker prima di riprovare.');
  throw new Error(message+(lastError?tr(' Last read error: ',' Ultimo errore di lettura: ')+lastError.message:''));
}

// Inherit the live Fortnite.GG button, font faces and theme variables.
// The dialog is isolated so the site's item handlers never toggle the locker.
function el(tag,text='',cls=''){
  const node=document.createElement(tag);
  node.className=cls;node.textContent=text;
  if(tag==='button')node.type='button';
  return node;
}
const launcher=el('button',tr('Import','Importa'),'button');
const reorder=document.querySelector('a[href*="custom-sort"]');
// Epic Games mark via Simple Icons v14 (https://simpleicons.org/).
const ns='http://www.w3.org/2000/svg';
const logo=document.createElementNS(ns,'svg'),mark=document.createElementNS(ns,'path');
logo.setAttribute('viewBox','0 0 24 24');
logo.setAttribute('aria-hidden','true');
logo.setAttribute('width','19');logo.setAttribute('height','19');
logo.style.cssText='display:block;flex:none;margin-top:-4px';
mark.setAttribute('fill','currentColor');
mark.setAttribute('d','M3.537 0C2.165 0 1.66.506 1.66 1.879V18.44a4.262 4.262 0 00.02.433c.031.3.037.59.316.92.027.033.311.245.311.245.153.075.258.13.43.2l8.335 3.491c.433.199.614.276.928.27h.002c.314.006.495-.071.928-.27l8.335-3.492c.172-.07.277-.124.43-.2 0 0 .284-.211.311-.243.28-.33.285-.621.316-.92a4.261 4.261 0 00.02-.434V1.879c0-1.373-.506-1.88-1.878-1.88zm13.366 3.11h.68c1.138 0 1.688.553 1.688 1.696v1.88h-1.374v-1.8c0-.369-.17-.54-.523-.54h-.235c-.367 0-.537.17-.537.539v5.81c0 .369.17.54.537.54h.262c.353 0 .523-.171.523-.54V8.619h1.373v2.143c0 1.144-.562 1.71-1.7 1.71h-.694c-1.138 0-1.7-.566-1.7-1.71V4.82c0-1.144.562-1.709 1.7-1.709zm-12.186.08h3.114v1.274H6.117v2.603h1.648v1.275H6.117v2.774h1.74v1.275h-3.14zm3.816 0h2.198c1.138 0 1.7.564 1.7 1.708v2.445c0 1.144-.562 1.71-1.7 1.71h-.799v3.338h-1.4zm4.53 0h1.4v9.201h-1.4zm-3.13 1.235v3.392h.575c.354 0 .523-.171.523-.54V4.965c0-.368-.17-.54-.523-.54zm-3.74 10.147a1.708 1.708 0 01.591.108 1.745 1.745 0 01.49.299l-.452.546a1.247 1.247 0 00-.308-.195.91.91 0 00-.363-.068.658.658 0 00-.28.06.703.703 0 00-.224.163.783.783 0 00-.151.243.799.799 0 00-.056.299v.008a.852.852 0 00.056.31.7.7 0 00.157.245.736.736 0 00.238.16.774.774 0 00.303.058.79.79 0 00.445-.116v-.339h-.548v-.565H7.37v1.255a2.019 2.019 0 01-.524.307 1.789 1.789 0 01-.683.123 1.642 1.642 0 01-.602-.107 1.46 1.46 0 01-.478-.3 1.371 1.371 0 01-.318-.455 1.438 1.438 0 01-.115-.58v-.008a1.426 1.426 0 01.113-.57 1.449 1.449 0 01.312-.46 1.418 1.418 0 01.474-.309 1.58 1.58 0 01.598-.111 1.708 1.708 0 01.045 0zm11.963.008a2.006 2.006 0 01.612.094 1.61 1.61 0 01.507.277l-.386.546a1.562 1.562 0 00-.39-.205 1.178 1.178 0 00-.388-.07.347.347 0 00-.208.052.154.154 0 00-.07.127v.008a.158.158 0 00.022.084.198.198 0 00.076.066.831.831 0 00.147.06c.062.02.14.04.236.061a3.389 3.389 0 01.43.122 1.292 1.292 0 01.328.17.678.678 0 01.207.24.739.739 0 01.071.337v.008a.865.865 0 01-.081.382.82.82 0 01-.229.285 1.032 1.032 0 01-.353.18 1.606 1.606 0 01-.46.061 2.16 2.16 0 01-.71-.116 1.718 1.718 0 01-.593-.346l.43-.514c.277.223.578.335.9.335a.457.457 0 00.236-.05.157.157 0 00.082-.142v-.008a.15.15 0 00-.02-.077.204.204 0 00-.073-.066.753.753 0 00-.143-.062 2.45 2.45 0 00-.233-.062 5.036 5.036 0 01-.413-.113 1.26 1.26 0 01-.331-.16.72.72 0 01-.222-.243.73.73 0 01-.082-.36v-.008a.863.863 0 01.074-.359.794.794 0 01.214-.283 1.007 1.007 0 01.34-.185 1.423 1.423 0 01.448-.066 2.006 2.006 0 01.025 0zm-9.358.025h.742l1.183 2.81h-.825l-.203-.499H8.623l-.198.498h-.81zm2.197.02h.814l.663 1.08.663-1.08h.814v2.79h-.766v-1.602l-.711 1.091h-.016l-.707-1.083v1.593h-.754zm3.469 0h2.235v.658h-1.473v.422h1.334v.61h-1.334v.442h1.493v.658h-2.255zm-5.3.897l-.315.793h.624zm-1.145 5.19h8.014l-4.09 1.348z');
logo.append(mark);launcher.prepend(logo);
launcher.style.cssText='margin:5px;display:inline-flex;align-items:center;gap:6px;vertical-align:middle';
launcher.title=tr('Import from Epic Games','Importa da Epic Games');
if(reorder)reorder.after(launcher);
else (document.querySelector('.wishlist-card')||document.body).prepend(launcher);
const host=el('div'),root=host.attachShadow({mode:'closed'}),style=el('style');
style.textContent=`
*{box-sizing:border-box}
dialog{background:#2f3136;color:white;font:16px/1.35 fn-normal,Helvetica,Arial,sans-serif;
 padding:0;border:1px solid #ffffff20;border-radius:14px;width:min(760px,94vw);max-width:94vw;
 max-height:90dvh;box-shadow:0 12px 64px #0009;color-scheme:dark}
dialog[open]{display:flex;flex-direction:column}
dialog:not(.wide){width:min(440px,94vw)}
dialog::backdrop{background:#090b11bc}
header,footer,.tools{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header{background:#24262b;padding:17px 20px;justify-content:space-between}
h2{font:28px/1 fn,Impact,sans-serif;text-transform:uppercase;margin:4px 0 0}
p{padding:16px 20px;margin:0;color:#e3e5ea;overflow-wrap:anywhere}
button,a{cursor:pointer;color:inherit}
button{border:0;background:#50545e;border-radius:8px;font:18px/25px fn,Impact,sans-serif;
 text-transform:uppercase;padding:7px 14px 3px;box-shadow:inset 0 2px #ffffff38,0 4px 10px #0003}
button:hover:not(:disabled){filter:brightness(1.13)}
button:disabled{opacity:.45;cursor:default}
.primary{background:var(--fngg-yellow,#fce51e);color:#000;box-shadow:inset 0 2px #fff,0 4px 10px #0004}
button:focus-visible,a:focus-visible,label:has(input:focus-visible){outline:3px solid white;outline-offset:2px}
.tools{padding:0 20px 12px;justify-content:space-between}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px;padding:5px 20px 18px;overflow:auto;min-height:0}
article{min-width:0;background:#393c43;border-radius:8px;box-shadow:0 0 10px #0003;position:relative}
label{position:relative;display:block;border-radius:8px;cursor:pointer}
label:has(:checked){box-shadow:0 0 0 3px var(--fngg-yellow,#fce51e)}
input{position:absolute;top:6px;left:6px;width:21px;height:21px;accent-color:var(--fngg-yellow,#fce51e);cursor:pointer}
img{display:block;width:100%;max-width:104px;margin:0 auto;aspect-ratio:1;object-fit:cover;background:#23252a;border-radius:8px}
strong,small{display:block;padding:0 9px;overflow-wrap:anywhere}
strong{font:16px/1.15 fn,Impact,sans-serif;margin:8px 0 4px;text-transform:uppercase}
small{font-size:14px;color:#dcdee5;padding-bottom:9px}
a{display:block;font-size:14px;text-decoration:none;padding:9px;color:#9ad9ff}
a:hover{text-decoration:underline}
footer{padding:14px 20px;background:#24262b;justify-content:flex-end}
[hidden]{display:none!important}
@media(max-width:410px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
const dialog=el('dialog'),header=el('header'),title=el('h2',tr('Import from Epic Games','Importa da Epic Games')),
 status=el('p'),tools=el('div','','tools'),grid=el('div','','grid'),footer=el('footer'),
 close=el('button',tr('Cancel','Annulla')),ok=el('button','','primary'),toggle=el('button'),count=el('span');
status.setAttribute('role','status');
dialog.setAttribute('aria-label',tr('Import from Epic Games','Importa da Epic Games'));
header.append(title);tools.append(count,toggle);footer.append(close,ok);
dialog.append(header,status,tools,grid,footer);root.append(style,dialog);document.body.append(host);
let committed=false,reloadReady=false;
function clearList(){
  tools.hidden=grid.hidden=ok.hidden=true;
  grid.replaceChildren();dialog.classList.remove('wide');
  ok.onclick=toggle.onclick=null;
}
function dismiss(){
  if(committed)return;
  active=false;runController?.abort();dialog.close();
}
close.onclick=()=>{if(reloadReady)location.reload();else dismiss()};
dialog.oncancel=e=>{e.preventDefault();dismiss()};
function preview(rows,expires,signal){
  return new Promise(resolve=>{
    if(signal.aborted){resolve([]);return}
    dialog.classList.add('wide');
    tools.hidden=grid.hidden=ok.hidden=false;
    const chosen=new Set(rows.filter(r=>r.known).map(r=>r.id)),checks=[];
    function update(){
      ok.textContent=tr('Import (','Importa (')+chosen.size+')';ok.disabled=!chosen.size;
      toggle.textContent=chosen.size===rows.length?tr('Deselect all','Deseleziona tutti'):tr('Select all','Seleziona tutti');
      count.textContent=chosen.size+tr(' of ',' di ')+rows.length+tr(' selected',' selezionati');
    }
    for(const r of rows){
      const tile=el('article'),label=el('label'),check=el('input'),img=el('img'),link=el('a',tr('Details ↗','Dettagli ↗'));
      check.type='checkbox';check.checked=chosen.has(r.id);checks.push([check,r.id]);
      check.onchange=()=>{if(check.checked)chosen.add(r.id);else chosen.delete(r.id);update()};
      img.loading='lazy';img.alt='';img.onerror=()=>{img.hidden=true};
      img.src='/img/items/'+r.id+'/icon.jpg';
      link.href='/cosmetics?id='+r.id;link.target='_blank';link.rel='noopener noreferrer';
      label.append(img,check,el('strong',r.name),el('small',r.type+' · #'+r.id+(r.known?'':tr(' · ID only',' · solo ID'))));
      tile.append(label,link);grid.append(tile);
    }
    let settled=false;
    function finish(ids){
      if(settled)return;
      settled=true;clearTimeout(timer);
      signal.removeEventListener('abort',onAbort);
      clearList();resolve(ids);
    }
    const onAbort=()=>finish([]);
    const timer=setTimeout(()=>finish([]),Math.max(1,expires-Date.now()));
    signal.addEventListener('abort',onAbort,{once:true});
    toggle.onclick=()=>{const all=chosen.size!==rows.length;chosen.clear();for(const [c,id] of checks){c.checked=all;if(all)chosen.add(id)}update()};
    ok.onclick=e=>{if(e.isTrusted&&active&&chosen.size)finish(Date.now()<expires?[...chosen]:[])};
    update();
  });
}
async function once(lockerId,signal){
  status.textContent=tr('Checking locker…','Verifico il locker…');
  if(readLockerId()!==lockerId)throw Error(tr('Locker changed. Reload and try again.','Locker cambiato. Ricarica e riprova.'));
  assertRunning(signal);
  status.textContent=tr('Connecting to Epic Games…','Connessione a Epic…');
  const session=await login(signal);
  assertRunning(signal);
  const expires=Date.now()+1000*(Number(session.expires_in)||config.sessionFallbackSeconds)-config.sessionSafetyMarginMs;
  status.textContent=tr('Comparing items with Fortnite.GG…','Confronto gli oggetti con Fortnite.GG…');
  const {result,skipped,details,createdDay}=await collect(session,signal);
  assertRunning(signal);
  const current=await fresh(lockerId,signal);
  assertRunning(signal);
  const ids=compare(current,result);
  const note=skipped.size?tr(' Unmatched IDs skipped: ',' ID non riconosciuti esclusi dal confronto: ')+skipped.size+'.':'';
  if(!ids.length){status.textContent=tr('No new items found.','Nessuna novità tra gli oggetti riconosciuti.')+note;return}
  status.textContent=tr('Loading item names and types…','Recupero nomi e categorie…');
  const rows=await descriptions(ids,details,signal);
  assertRunning(signal);
  title.textContent=ids.length+tr(ids.length===1?' new item':' new items',' novità');
  const account=session.displayName||session.account_id;
  status.textContent=tr('Epic account: ','Account Epic: ')+account+tr(' · Fortnite.GG locker #',' · Locker Fortnite.GG #')+lockerId+'. '+tr('Select items to add.','Scegli gli oggetti da aggiungere.')+note;
  const selected=await preview(rows,expires,signal);
  assertRunning(signal);
  if(!selected.length)throw Error(tr('Session expired. Start a new import.','Sessione scaduta. Ripeti il controllo.'));
  status.textContent=tr('Checking the latest locker…','Verifico il locker aggiornato…');
  const latest=await fresh(lockerId,signal);
  assertRunning(signal);
  const next=approved(latest,result,selected);
  if(Date.now()>=expires)throw Error(tr('Session expired. Start a new import.','Sessione scaduta. Ripeti il controllo.'));
  if(next.length===latest.length){status.textContent=tr('Selected items are already in your locker.','Gli oggetti scelti sono già presenti.');return}
  status.textContent=tr('Preparing import link…','Preparazione del link di importazione…');
  const url=importLink(next,createdDay,lockerId);
  assertRunning(signal);
  if(Date.now()>=expires)throw Error(tr('Session expired. Start a new import.','Sessione scaduta. Ripeti il controllo.'));
  committed=true;close.disabled=true;
  title.textContent=tr('Importing','Importazione');
  status.textContent=tr('Waiting for Fortnite.GG to confirm…','Attendo la conferma da Fortnite.GG…');
  // Submit exactly once. Only the read-only confirmation may be retried.
  const frame=document.createElement('iframe');
  frame.setAttribute('aria-hidden','true');
  frame.tabIndex=-1;
  frame.style.cssText='position:fixed;left:-2000px;top:0;width:1024px;height:720px;opacity:0;pointer-events:none;border:0';
  frame.referrerPolicy='no-referrer';
  let actual;
  try{
    frame.src=url;
    document.body.append(frame);
    actual=await confirmImport(next,lockerId,signal);
  }finally{frame.remove()}

  title.textContent=tr('Locker updated','Locker aggiornato');
  status.textContent=tr('Items added: ','Oggetti aggiunti: ')+(next.length-latest.length)+tr('. Total: ','. Totale: ')+actual.length+'.';
  reloadReady=true;
}
launcher.onclick=async e=>{
  if(!e.isTrusted||launcher.disabled)return;
  const controller=new AbortController();
  runController=controller;
  const {signal}=controller;
  launcher.disabled=true;active=true;committed=false;reloadReady=false;close.className='';
  clearList();close.textContent=tr('Cancel','Annulla');title.textContent=tr('Import from Epic Games','Importa da Epic Games');
  try{
    dialog.showModal();
    const lockerId=readLockerId();
    if(navigator.locks)await navigator.locks.request('locker-sync-'+lockerId,{ifAvailable:true},async lock=>{
      if(!lock)throw Error(tr('Another tab is already checking your locker.','Controllo già avviato in un’altra scheda.'));
      assertRunning(signal);
      await once(lockerId,signal);
    });
    else await once(lockerId,signal);
  }catch(err){
    if(!signal.aborted){
      title.textContent=committed?tr('Check your locker','Verifica necessaria'):tr('Import stopped','Controllo interrotto');
      status.textContent=err.message;
    }
  }finally{
    controller.abort();runController=null;
    active=committed=false;clearList();
    close.disabled=launcher.disabled=false;
    close.className=reloadReady?'primary':'';
    close.textContent=reloadReady?tr('Reload','Ricarica'):tr('Close','Chiudi');
  }
};
})();
