// unlocks the Unity version's files as they are fetched (tools/playtest.mjs); the key comes from the page, and again when asked
const u=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));let ready=null,give=null;
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const gun=b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')));
const load=a=>(async()=>{const k=await crypto.subtle.importKey('raw',u(a),'AES-GCM',false,['decrypt']),i=await (await fetch('u.json',{cache:'no-store'})).json();
  const M=JSON.parse(await gun(await crypto.subtle.decrypt({name:'AES-GCM',iv:u(i.m)},k,await (await fetch('m.bin',{cache:'no-store'})).arrayBuffer())).text());return {k,M};})();
self.addEventListener('message',e=>{const a=e.data&&e.data.k;if(!a)return;const l=load(a);l.catch(()=>{ready=null;});if(give){give(l);give=null;}else ready=l;});
function want(){if(!ready){ready=new Promise(r=>{give=r;});self.clients.matchAll({type:'window'}).then(cs=>cs.forEach(c=>c.postMessage('pt-key')));}return ready;}
const TYPES={js:'text/javascript',wasm:'application/wasm',json:'application/json',glb:'model/gltf-binary',png:'image/png',jpg:'image/jpeg',wav:'audio/wav',ogg:'audio/ogg',mp3:'audio/mpeg'};
async function serve(path){const {k,M}=await want(),f=M.f[path];if(!f)return new Response('',{status:404});
  const bufs=await Promise.all(f.p.map(async p=>{const r=await fetch('p/'+p[0]+'.bin');if(!r.ok)throw new Error('part '+r.status);return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u(p[1])},k,await r.arrayBuffer()));}));
  let b=new Blob(bufs);if(f.z)b=await gun(b).blob();const ext=(path.match(/.(w+)$/)||[,''])[1];
  return new Response(b,{headers:{'Content-Type':TYPES[ext]||'application/octet-stream','Content-Length':String(b.size)}});}
self.addEventListener('fetch',e=>{const base=new URL('./',self.registration.scope),url=new URL(e.request.url);if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
  const path=decodeURIComponent(url.pathname.slice(base.pathname.length));if(!/^(Build|StreamingAssets)\//.test(path))return;e.respondWith(serve(path).catch(()=>new Response('',{status:502})));});
