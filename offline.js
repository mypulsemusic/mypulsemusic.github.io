'use strict';
// Bump the shell revision when deploying changes to the static player.
const prefix='pulse-web-'+new URL(self.registration.scope).pathname+':';
const revision=prefix+'shell-1',audio=prefix+'originals-1';
const shell=['./','style.css','player.js','visual.js','audio.js','video.js','tracks.json','model.json','genres.json'];
const pictures=['logo.png','pool.png','word.png','favicon.ico'];
const absolute=file=>new URL(file,self.registration.scope).href;
const assets=new Set([...shell,...pictures].map(absolute));
const originals=new Set(Array.from({length:16},(_,i)=>absolute('audio/air'+String(i).padStart(2,'0')+'.opus')));
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const store=await caches.open(revision);
  await store.addAll(shell.map(file=>new Request(absolute(file),{cache:'reload'})));
  await Promise.allSettled(pictures.map(file=>store.add(new Request(absolute(file),{signal:AbortSignal.timeout(12000)}))))
 })())
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix+'shell-')&&name!==revision)await caches.delete(name);
  await self.clients.claim()
 })())
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||req.headers.has('range'))return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 let key=url.href;
 if(req.mode==='navigate'&&(url.pathname===new URL(self.registration.scope).pathname||url.pathname===new URL('index.html',self.registration.scope).pathname))key=absolute('./');
 const song=originals.has(key);
 if(!song&&!assets.has(key))return;
 event.respondWith((async()=>{
  const store=await caches.open(song?audio:revision);
  const hit=await store.match(key);
  if(hit)return hit;
  const response=await fetch(req);
  if(response.status===200&&!response.redirected&&(!song||response.headers.get('content-type')?.startsWith('audio/'))){
   try{await store.put(key,response.clone())}catch{}
  }
  return response
 })())
});
