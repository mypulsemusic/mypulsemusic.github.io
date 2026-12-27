'use strict';
const cache=new Map();
let unavailableUntil=0;
async function catalog(type,q){
 const path=serverRoot+'/api/'+type+'?lang='+(en?'en':'ru')+'&q='+encodeURIComponent(q.slice(0,160));
 const hit=cache.get(path);if(hit?.expires>Date.now())return hit.rows;
 if(mirrorHost&&Date.now()<unavailableUntil)throw Error('catalog offline');
 let r;
 try{r=await fetch(path,{signal:AbortSignal.timeout(mirrorHost?6500:10000)});unavailableUntil=0}
 catch(error){if(mirrorHost)unavailableUntil=Date.now()+12000;throw error}
 if(!r.ok)throw Error('catalog unavailable');
 const rows=await r.json();if(!Array.isArray(rows))throw Error();
 if(cache.size>=80)cache.delete(cache.keys().next().value);
 cache.set(path,{expires:Date.now()+120000,rows});return rows
}
const query=$('query');let suggestions=0,debounce;
function dismiss(){clearTimeout(debounce);suggestions++;$('suggest').hidden=true}
query.oninput=()=>{
 dismiss();const ticket=suggestions,q=query.value.trim();
 if(q.length<2||q.includes('://'))return;
 debounce=setTimeout(async()=>{
 let names=tracks.filter(t=>t.title.toLowerCase().includes(q.toLowerCase())).map(t=>t.title);
 try{names.push(...await catalog('suggest',q))}catch{}
 if(ticket!==suggestions||document.activeElement!==query)return;
 const box=$('suggest');box.replaceChildren();
 for(let name of [...new Set(names)].slice(0,7))btn(box,name,()=>{query.value=name;find()});
 box.hidden=!box.children.length
 },320)
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('header'))dismiss()});
query.onkeydown=e=>{if(e.key==='Escape')dismiss();if(e.key==='ArrowDown'&&!$('suggest').hidden){e.preventDefault();$('suggest').firstChild?.focus()}};
$('suggest').onkeydown=e=>{if(e.key==='ArrowUp')(e.target.previousSibling||query).focus();if(e.key==='ArrowDown')e.target.nextSibling?.focus();if(e.key==='Escape'){dismiss();query.focus()}};
$('paste').onclick=async()=>{try{query.value=await navigator.clipboard.readText();find()}catch{query.focus();notice(T('Вставьте ссылку вручную','Paste a link manually'))}};
$('search').onsubmit=e=>{e.preventDefault();find()};
const ytLink=q=>{
 let u;try{u=new URL(/^https?:/i.test(q)?q:'https://'+q)}catch{return null}
 if(!/^(?:(?:www|m|music)\.)?(?:youtube\.com|youtu\.be)$/.test(u.hostname))return null;
 let id=u.hostname.endsWith('youtu.be')?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1],list=u.searchParams.get('list');
 return {id:/^[\w-]{11}$/.test(id)?id:null,list:list&&/^[\w-]{5,110}$/.test(list)?list:null}
};
async function find(){
 dismiss();const ticket=++searchToken,q=query.value.trim();
 if(!q)return page('home');
 const link=ytLink(q);
 if(link&&!link.id&&!link.list)return notice(T('Проверьте ссылку YouTube','Check the YouTube link'));
 if(link?.id&&!link.list){let t=videoRow({id:link.id,title:link.id});launch([t],t,false);page('home');return}
 if(q.includes('://')&&!link)return notice(T('Нужна ссылка YouTube','YouTube link required'));
 submitted=q;searchRows=link?[]:tracks.filter(t=>(t.title+' '+t.artist).toLowerCase().includes(q.toLowerCase()));
 searchNote=T('Ищу на YouTube…','Searching YouTube…');page('search');
 let found=[],failed=false;
 try{found=await catalog(link?'list':'search',link?.list||q)}catch{failed=true}
 if(ticket!==searchToken||tab!=='search')return;
 searchRows.push(...found.map(videoRow).filter(Boolean));
 if(link&&!found.length){
  let t=videoRow({id:link.id||'___________',list:link.list,title:'YouTube · '+link.list});
  t={...t,id:'list:'+link.list,list:link.list,title:'YouTube · '+link.list,art:'logo.png'};db.set(t.id,t);
  searchRows=[t];searchNote=T('Джем или закрытый список откроется в плеере YouTube, если доступен.','Open this mix in the YouTube player if available.')
 }else searchNote=failed?T('YouTube сейчас недоступен. Попробуйте позже.','YouTube is unavailable. Please retry.'):searchRows.length?'':T('Ничего не найдено','No matches');
 render()
}
let yt=null,ytGeneration=0,apiReady=null,videoMode=false,logged=false;
function positionYT(){
 if(tab!=='home')videoMode=false;
 const show=!!cur?.yt&&videoMode;
 $('ytBox').hidden=!show;
 $('hero').classList.toggle('neon',!!mode&&!show);
 $('movie').classList.toggle('on',show);
 $('cover').classList.toggle('on',!show&&!mode);
 $('eq').classList.toggle('on',!show&&!!mode)
}
function stopYT(){
 videoMode=false;ytGeneration++;yt?.destroy?.();yt=null;logged=false;$('ytBox').hidden=true;$('ytStatus').replaceChildren();
 let host=document.createElement('div');host.id='yt';$('ytBox').replaceChildren(host,$('ytStatus'),$('ytControls'));
 positionYT()
}
function embedAPI(){
 if(window.YT?.Player)return Promise.resolve();
 if(!apiReady)apiReady=new Promise((resolve,reject)=>{
  const s=document.createElement('script'),timeout=setTimeout(reject,12000);
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);resolve()};
  s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{clearTimeout(timeout);reject()};document.head.append(s)
 }).catch(e=>{apiReady=null;throw e});
 return apiReady
}
function ytError(t){
 if(!videoMode)notice(T('YouTube недоступен. Откройте «Видео» для проверки.','YouTube unavailable. Open Video to check.'));
 wantPlayback=false;
 const p=$('ytStatus');p.replaceChildren();msg(p,T('Встраивание недоступно или нужна проверка YouTube.','Embedding unavailable or YouTube requires verification.'));
 let link=document.createElement('a');link.href='https://www.youtube.com/'+(t.list?'playlist?list='+t.list:'watch?v='+t.yt);link.textContent=T('Открыть YouTube','Open YouTube');link.target='_blank';link.rel='noopener noreferrer';p.append(link);
 btn(p,T('Повторить','Retry'),()=>load(t));btn(p,T('Следующая','Next'),()=>step(1));setPlaying(false)
}
async function openYT(t){
 const ticket=++ytGeneration;setPlaying(true);positionYT();$('ytStatus').textContent=T('Подключение…','Connecting…');
 try{
 await embedAPI();if(ticket!==ytGeneration)return;
 let vars={origin:location.origin,playsinline:1,controls:1,rel:0};if(t.list){vars.listType='playlist';vars.list=t.list}
 yt=new YT.Player('yt',{host:'https://www.youtube-nocookie.com',videoId:t.yt==='___________'?undefined:t.yt,playerVars:vars,events:{
 onReady:e=>{if(ticket!==ytGeneration)return;$('ytStatus').textContent='';e.target.setVolume(Math.round(a.volume*100));if(wantPlayback)e.target.playVideo()},
 onStateChange:ev=>{
  if(ticket!==ytGeneration)return;
  if(ev.data!==1)setPlaying(ev.data===3&&wantPlayback);
  if(ev.data===1){
   const v=ev.target.getVideoData();if(v?.title){t.title=v.title;t.artist=v.author||t.artist;showInfo()}
   setPlaying(true);if(!logged){logged=true;record()}
  }
  if(ev.data===0){if(t.list&&!repeat&&ev.target.getPlaylistIndex()<(ev.target.getPlaylist()||[]).length-1)return;ended()}
 },
 onAutoplayBlocked:()=>{
  if(ticket!==ytGeneration)return;
  wantPlayback=false;setPlaying(false);
  notice(T('Браузер остановил запуск. Нажмите ▶ или откройте «Видео».','Autoplay blocked. Press Play or open Video.'))
 },
 onError:()=>{if(ticket===ytGeneration)ytError(t)}
 }})
 }catch{if(ticket===ytGeneration)ytError(t)}
}
setInterval(()=>{if(cur?.yt&&yt?.getCurrentTime)progress(yt.getCurrentTime(),yt.getDuration()||cur.duration)},500);
$('movie').onclick=()=>{
 if(!cur)return;
 if(cur.yt){page('home');videoMode=true;positionYT();if(!yt&&!wantPlayback){wantPlayback=true;openYT(cur)}}
 else{query.focus();notice(T('Найдите видео или вставьте ссылку YouTube','Search or paste a YouTube link'))}
};
function videoControls(){
 $('ytControls').replaceChildren();
 btn($('ytControls'),T('Закрыть видео','Close video'),()=>{minimize();view(0)},false,'close')
}
videoControls();
function minimize(){videoMode=false;positionYT()}

const holiday=/нов(?:ый|ым|ого|ому)\s+год|новогод|рождеств|снегуроч|дед мороз|ёлочк|елочк|бубенц|три белых коня|пять минут|звенит январская|christmas|xmas|new year|jingle|let it snow|santa claus|winter wonderland|feliz navidad|silent night|auld lang syne/i;
const excluded=/trailer|karaoke|podcast|#shorts|review|болливуд|shah rukh|bollywood|full audio song|мультфильм|караоке|подкаст|разбор|сборник|урок|интервью|обзор|новости/i;
const ruMood=['популярные песни','бодрые хиты','спокойные песни','музыка для фокуса','песни про любовь','популярные хиты топ чарт','новогодние песни новый год'];
const intlMood=['popular songs','upbeat dance hits','chill acoustic songs','focus instrumental','romantic love songs','trending music charts','Christmas hits'];
let genreMap={};
const genreReady=fetch('genres.json').then(r=>r.json()).then(d=>genreMap=d).catch(()=>{});
function properGenre(t,index){
 const spec=genreMap[genreRU[index]];if(!spec)return false;
 const s=(t.artist+' '+t.title).toLowerCase().replace(/[^\p{L}\d]+/gu,' ');
 return spec.names.some(n=>(' '+s+' ').includes(' '+n+' '))||new RegExp('(?:^| )(?:'+spec.pattern+')(?: |$)','i').test(s)
}
async function stationBatch(config,turn,pass){
 if(config.genres.length)await genreReady;
 const {mood:i,language:lang,genres:gs}=config;
 const jobs=[],seed=resolveIds(historyIds).find(t=>t.yt&&t.artist!=='YouTube');
 for(let region of lang?[lang]:['ru','foreign']){
  let ru=region==='ru',keys=gs.length?[gs[turn%gs.length]]:[null];
  if(gs.length>1)keys.push(gs[(turn+1)%gs.length]);
  for(let key of keys){
   const g=key===null?'':(ru?genreRU:genreEN)[key];
   let term=(ru?ruMood:intlMood)[i];
   if(!pass&&i===0&&seed&&/[а-яё]/i.test(seed.artist)===ru)term=seed.artist;
   if(i===6&&turn%2)term=ru?'новогодние хиты песни рождество':'christmas classics new year songs';
   let suffix=ru?['русские официальный клип','русские песни аудио','русские хиты'][turn%3]:['official music video','official audio','lyrics'][turn%3];
   if(pass&&key!==null&&i!==6){
    const names=(genreMap[genreRU[key]]?.names||[]).filter(n=>/[а-яё]/i.test(n)===ru);
    if(names.length)term=names[(turn+pass-1)%names.length]
   }
   if(pass&&i!==6)suffix+=ru?['',' песни',' музыка',' сингл'][pass]:['',' hits',' single',' song'][pass];
   const q=i===6&&ru?[g,['новый год песня новогодняя official video','Новый год официальное аудио новогодняя песня topic','новый год песня официальный клип новый год поп'][turn%3]].join(' ').trim():[g,term,suffix].join(' ').trim();
   jobs.push(catalog('search',q).then(rows=>rows.filter(t=>{
    if(t.duration<60||t.duration>600||excluded.test(t.title))return false;
    if((lang||i===6)&&/[а-яё]/i.test(t.title+' '+t.artist)!==ru)return false;
    if(i===6&&!holiday.test(t.title))return false;
    return !gs.length||gs.some(genre=>properGenre(t,genre))
   })).catch(()=>[]))
  }
 }
 const lists=await Promise.all(jobs),all=new Map();
 const songs=new Set();
 for(let j=0;j<48;j++)for(let list of lists){
  let v=list[j];if(!v)continue;
  const title=v.title.toLowerCase().replace(/\([^()]*\)|\[[^\]]*\]/g,'').trim();
  if(title.includes(' - ')&&songs.has(title))continue;
  songs.add(title);all.set(v.id,videoRow(v))
 }
 return [...all.values()].slice(0,32)
}
function appendUnique(target,list,omit){
 const key=t=>t.title.toLowerCase().replace(/\([^()]*\)|\[[^\]]*\]/g,'').trim();
 const names=new Set(target.map(key)),ids=new Set(target.map(t=>t.id));
 for(const t of list){
  const name=key(t);
  if(ids.has(t.id)||omit?.has(t.id)||(name.includes(' - ')&&names.has(name)))continue;
  target.push(t);ids.add(t.id);names.add(name)
 }
}
async function collectStation(config,turn,valid,added,existing=[]){
 const all=[...existing],base=all.length;
 for(let pass=0;pass<4&&valid()&&all.length-base<14;pass++){
  const rows=await stationBatch(config,turn+pass,pass);
  if(!valid())return;
  const before=all.length;
  appendUnique(all,rows,config.excluded);
  if(all.length>before)added(all.slice(before,base+32));
  if(config.mood===6&&pass===2)break
 }
}
async function tune(){
 const stamp=++stationToken,config={mood,language,genres:[...genres]};
 const valid=()=>stamp===stationToken&&tab==='radio';
 stationRows=[];stationNote=T('Подбираю музыку…','Finding music…');render();

 await collectStation(config,round,valid,rows=>{
  const started=currentStation()&&runningConfig.stamp===stamp?runningConfig:null;
  if(started)appendUnique(queue,rows,started.excluded);
  appendUnique(stationRows,rows,started?.excluded);
  stationNote='';render();if(started)storeLibrary()
 });
 if(!valid())return;
 stationNote=stationRows.length?'':Date.now()<unavailableUntil?T('Сервер радио недоступен. В «Моей музыке» доступны ваши файлы и Pulse Originals.','Radio unavailable. Open My music for local files and Pulse Originals.'):T('Нет подходящих песен. Попробуйте другой жанр или обновите подборку.','No matches. Try another genre or refresh.');
 render()
}
let filling=false,refillAfter=0;
async function refill(){
 if(!radio||filling||!runningConfig||queue.indexOf(cur)<queue.length-8||Date.now()<refillAfter)return;
 const cfg=runningConfig;filling=true;
 try{
  await collectStation(cfg,++cfg.round,()=>radio&&cfg===runningConfig,rows=>{
   appendUnique(queue,rows,cfg.excluded);
   if(queue.indexOf(cur)>90)queue.splice(0,60);
   if(currentStation())appendUnique(stationRows,rows,cfg.excluded);
   storeLibrary();render()
  },queue)
 }finally{filling=false;if(cfg===runningConfig)refillAfter=Date.now()+16000}
}
setInterval(refill,3000);
