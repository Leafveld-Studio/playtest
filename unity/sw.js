// Unlocks the Unity version's files as they are fetched (tools/test-page/build.mjs); the build's key comes from the page,
// and again when asked.
const u=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));let ready=null,give=null;
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const gun=b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')));
// What breaks off on the way is asked for again, past the browser's own store, after each of these waits (ms); then it is given up.
const WAITS=[1000,3000,6000];
async function tries(ask){for(let n=0;;n++){try{return await ask(n);}catch(e){if(n>=WAITS.length)throw e;await new Promise(r=>setTimeout(r,WAITS[n]));}}}
const bytes=async(name,cache)=>{const r=await fetch(name,{cache});if(!r.ok)throw new Error(name+' '+r.status);return r.arrayBuffer();};
const load=a=>(async()=>{const k=await crypto.subtle.importKey('raw',u(a),'AES-GCM',false,['decrypt']);
  return tries(async()=>{const i=await new Response(await bytes('u.json','no-store')).json();
    return {k,M:JSON.parse(await gun(await crypto.subtle.decrypt({name:'AES-GCM',iv:u(i.m)},k,await bytes('m.bin','no-store'))).text())};});})();
self.addEventListener('message',e=>{const a=e.data&&e.data.k;if(!a)return;const l=load(a);l.catch(()=>{ready=null;});if(give){give(l);give=null;}else ready=l;});
function want(){if(!ready){ready=new Promise(r=>{give=r;});self.clients.matchAll({type:'window'}).then(cs=>cs.forEach(c=>c.postMessage('pt-key')));}return ready;}
const TYPES={js:'text/javascript',wasm:'application/wasm',json:'application/json',glb:'model/gltf-binary',png:'image/png',jpg:'image/jpeg',wav:'audio/wav',ogg:'audio/ogg',mp3:'audio/mpeg'};
// A file's parts are fetched in order, each unlocked when it is in and handed on at once, so on a slow line bytes keep coming: the
// next part is asked for ahead only while they come quickly (one more at a time under QUICK ms a part, up to AHEAD, one fewer when
// slower), since parts under way together share the line and all come late.
const QUICK=3000,AHEAD=8;
async function hand(parts,k,write,lost){let ahead=1,next=0;const going=[];
  const ask=p=>{const t=Date.now(),g=tries(async n=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u(p[1])},k,await bytes('p/'+p[0]+'.bin',n?'reload':'default'))));
    g.then(()=>{ahead=Date.now()-t<QUICK?Math.min(AHEAD,ahead+1):Math.max(1,ahead-1);},lost);return g;};
  for(;;){while(going.length<ahead&&next<parts.length)going.push(ask(parts[next++]));if(!going.length)return;await write(await going.shift());}}
// A gzipped file goes through the browser's own unpacker, so the loader has the first bytes (and compiles the wasm) before the last
// part is in. A part that is given up ends the file with an error. A file the tool left packed is handed on whole.
async function serve(path,lost){const {k,M}=await want(),f=M.f[path];if(!f)return new Response('',{status:404});
  const ext=(path.match(/\.(\w+)$/)||[,''])[1],h={'Content-Type':TYPES[ext]||'application/octet-stream'};
  if(!f.z){const all=[];await hand(f.p,k,b=>{all.push(b);},lost);const b=new Blob(all);h['Content-Length']=String(b.size);return new Response(b,{headers:h});}
  h['Content-Length']=String(f.n);const d=new DecompressionStream('gzip'),w=d.writable.getWriter();
  hand(f.p,k,b=>w.write(b),lost).then(()=>w.close()).catch(e=>{w.abort(e).catch(()=>{});});
  return new Response(d.readable,{headers:h});}
self.addEventListener('fetch',e=>{const base=new URL('./',self.registration.scope),url=new URL(e.request.url);if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
  const path=decodeURIComponent(url.pathname.slice(base.pathname.length));if(!/^(Build|StreamingAssets)\//.test(path))return;
  // one of the first files (Build/) given up: the page that asked is told, once a file, since Unity's loader may say nothing; a model
  // given up is the game's own to tell
  let told=!path.startsWith('Build/');const tell=async()=>{const c=await self.clients.get(e.clientId);if(c)c.postMessage('pt-lost');},lost=()=>{if(told)return;told=true;tell().catch(()=>{});};
  e.respondWith(serve(path,lost).catch(()=>{lost();return new Response('',{status:502});}));});
