'use strict';
const mirrorHost=location.hostname==='mypulsemusic.github.io';
const serverRoot=mirrorHost||['localhost','127.0.0.1'].includes(location.hostname)?'https://mypulsemusic.pages.dev':'';
const $=id=>document.getElementById(id),  paths={download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',radio:'M12 12h.01M8 8Q4 12 8 16M16 8Q20 12 16 16M5 5Q-2 12 5 19M19 5Q26 12 19 19M12 10a2 2 0 1 0 .01 0',
heart:'M12 21C-9 8 7-2 12 7 17-2 33 8 12 21Z',clock:'M12 2a10 10 0 1 0 .01 0M12 6V12L16 14',list:'M8 6H21M8 12H21M8 18H21M3 6H4M3 12H4M3 18H4',note:'M9 18V5L21 3V16M9 18a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 16a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
plus:'M5 12H19M12 5V19',search:'M10 3a7 7 0 1 0 .01 0M15 15 21 21',
disc:'M12 2a10 10 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0',wave:'M3 9V15M7.5 5V19M12 2V22M16.5 6V18M21 9V15',
play:'M6 3 21 12 6 21Z',pause:'M6 4H9V20H6ZM15 4H18V20H15Z',prev:'M5 4V20M19 5 8 12 19 19Z',next:'M19 4V20M5 5 16 12 5 19Z',
repeat:'M3 11V9Q3 6 6 6H21L18 3M21 6 18 9M21 13V15Q21 18 18 18H3L6 21M3 18 6 15',
shuffle:'M3 6H6C12 6 12 18 18 18H21M18 15 21 18 18 21M3 18H6Q8 18 10 15M14 9Q16 6 18 6H21M18 3 21 6 18 9',
volume:'M3 9H7L13 4V20L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18',close:'M6 6 18 18M18 6 6 18'};
const icon=k=>'<svg viewBox="0 0 24 24" fill="'+(['play','pause','prev','next'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)));

const colors=[344,216,271,194,26,253,350,183,332,273,305,222,10,198,16,251];
function artwork(n){
 const c=document.createElement('canvas'),s=680;c.width=c.height=s;
 const g=c.getContext('2d'),h=colors[n%16],r=Math.sin;
 const grad=(a,b,x,y,...list)=>{let p=g.createLinearGradient(a,b,x,y);list.forEach((v,i)=>p.addColorStop(i/(list.length-1),v));return p};
 const col=(d,l)=>'hsl('+(h+d)+' 90% '+l+'%)';
 g.fillStyle=grad(0,0,0,490,col(-35,8),col(-19,34),col(6,61),col(33,72));g.fillRect(0,0,s,s);
 for(let i=1;i<120;i++){g.fillStyle='#fff8';g.fillRect((r(i*13)+1)*340,(r(i*71)+1)*160,i%3,i%3)}
 let x=340+r(n)*130,y=275+r(n*.8)*70;
 g.shadowBlur=75;g.shadowColor=col(17,68);g.fillStyle=grad(0,y-127,0,y+123,'#fff9cc',col(32,73),col(0,58));g.beginPath();g.arc(x,y,117+n%3*15,0,Math.PI*2);g.fill();g.shadowBlur=0;
 for(let j=0;j<4;j++){g.fillStyle=grad(0,255,0,470,col(-14,44-j*9),col(-24,27-j*7));g.beginPath();g.moveTo(0,490);
 for(let i=0;i<=s;i++){let z=i+j*678+n*153;g.lineTo(i,355+j*24-115*Math.pow(Math.abs(i-340)/340,1.4)+r(z/54)*26+r(z/24)*13+r(z/8)*4+r(z/2)*1.5)}g.lineTo(s,490);g.fill()}
 g.fillStyle=grad(0,442,0,670,col(-10,21),col(-28,5));g.fillRect(0,442,s,240);
 for(let i=0;i<2200;i++){let t=i/2200,u=442+t*238,v=340+r(i*183)*340;g.fillStyle=Math.abs(v-x)<(28+t*85)*(1+r(i*14))?col(18,70):col(-6,50);g.globalAlpha=(.65-t*.55)*(.6+.4*r(i*6));g.fillRect(v,u,4+t*45,1.4+t*2)}
 return c.toDataURL('image/jpeg',.88)
}
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('pulse.'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('pulse.'+k,JSON.stringify(v))}catch{}};
let a=$('audio');let tracks=[],queue=[],cur,tab='home',mood=0,radio=false,shuffle=false,repeat=false,mode=0;
let likes=new Set(read('likes',[])),historyIds=read('history',[]),ctx,analyser,data,noticeId;
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function notice(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(noticeId);noticeId=setTimeout(()=>$('toast').hidden=true,3500)}

let en=read('lang','ru')==='en', T=(ru,eng)=>en?eng:ru;
const genreRU=['Поп','Рок','Хип-хоп','Электроника','Метал','Джаз','Классика','Lo-fi','Фонк','Шансон','Инди','R&B','Рэп','Альтернатива','Хаус'];
const genreEN=['Pop','Rock','Hip-hop','Electronic','Metal','Jazz','Classical','Lo-fi','Phonk','Chanson','Indie','R&B','Rap','Alternative','House'];
const get_moods=()=>en?['For you','Energy','Chill','Focus','Romance','Trending','New Year']:['Для меня','Бодрое','Спокойное','Для фокуса','Романтика','В тренде','Новогодние'];
let moods=get_moods();
const get_labels=()=>en?['Home','Radio','Favorites','Recent','Queue','My music','Playlists']:['Главная','Радио','Любимые','Недавние','Очередь','Моя музыка','Плейлисты'];
let labels=get_labels();
const nav=[...document.querySelectorAll('[data-tab]')];
function label(el,text){let svg=el.querySelector('svg');el.textContent='';if(svg)el.append(svg);el.append(text)}
function translate(){
 moods=get_moods();labels=get_labels();
 if(en){
 document.documentElement.lang='en';document.title='Pulse • Music';
 nav.forEach((b,i)=>label(b,labels[i]));$('query').placeholder='Song, artist or YouTube link';
 document.querySelector('.lang small').textContent='Library';
 document.querySelector('#search button:last-child').textContent='Search';
 for(let [k,t] of Object.entries({download:'Download for PC',paste:'Paste',cover:'Cover',eq:'Visualizer',movie:'Video',start:'Play',add:'Add files'}))label($(k),t);
 for(let [k,t] of Object.entries({download:'Download for PC',paste:'Paste',like:'Favorite',prev:'Previous',next:'Next',play:'Play',repeat:'Repeat',shuffle:'Shuffle',mute:'Volume'}))$(k).title=t;
 $('lang').textContent='EN | RU'
 }else{
  document.documentElement.lang='ru';document.title='Pulse — твоя музыка';
  nav.forEach((b,i)=>label(b,labels[i]));$('query').placeholder='Песня, исполнитель или ссылка YouTube';
  document.querySelector('.lang small').textContent='Медиатека';document.querySelector('#search button:last-child').textContent='Найти';
  for(const [k,t] of Object.entries({download:'Скачать для ПК',paste:'Вставить',cover:'Обложка',eq:'Эквалайзер',movie:'Видео',add:'Добавить файлы'}))label($(k),t);
  for(const [k,t] of Object.entries({download:'Скачать для ПК',paste:'Вставить',like:'В любимые',prev:'Предыдущая',next:'Следующая',repeat:'Повторить',shuffle:'Перемешать',mute:'Звук'}))$(k).title=t;
  $('lang').textContent='RU | EN'
 }
 $('query').setAttribute('aria-label',T('Поиск','Search'));
 $('pos').setAttribute('aria-label',T('Перемотка','Seek'));
 $('volume').setAttribute('aria-label',T('Громкость','Volume'));
 document.querySelector('#panel .heading button').title=T('Закрыть','Close')
}
translate();
$('lang').onclick=()=>{
 en=!en;save('lang',en?'en':'ru');translate();if(!cur)showInfo();neonLabels();dismiss();videoControls();
 if(runningConfig)stationName=moods[runningConfig.mood];
 page(tab);
};
function btn(parent,text,fn,on=false,glyph){
 let b=document.createElement('button');b.type='button';b.title=text;b.setAttribute('aria-label',text);
 if(glyph)b.innerHTML=icon(glyph);else b.textContent=text;
 b.onclick=fn;b.classList.toggle('on',on);parent.append(b);return b
}
function msg(el,text){let p=document.createElement('p');p.textContent=text;el.append(p);return p}
function panel(title){$('panelTitle').textContent=title;$('body').replaceChildren();if(!$('panel').open)$('panel').showModal();return $('body')}
const db=new Map(),sets=read('lists',[]),saved=read('videos',{}),genres=new Set(read('genres',[]));
let showOriginals=false,submitted='',selected=null,searchRows=[],searchNote='',stationRows=[],stationNote='',language=read('radioLang',''),round=0,stationToken=0,searchToken=0;
function videoRow(v){
 const key=v.list?'list:'+v.list:'yt:'+v.id;if(!/^[\w-]{11}$/.test(v.id))return null;
 const t=db.get(key)||{id:key,yt:v.id,list:v.list,art:'https://i.ytimg.com/vi/'+v.id+'/mqdefault.jpg'};
 if(!t.title||v.title!==v.id)Object.assign(t,{title:v.title,artist:v.artist||'YouTube',duration:v.duration||0});
 db.set(key,t);return t
}
function resolveIds(ids){return ids.map(id=>db.get(id)).filter(Boolean)}
function storeLibrary(){
 let data={},ids=new Set([...likes,...historyIds,...sets.flatMap(s=>s.ids),...queue.map(t=>t.id)]);
 for(let t of resolveIds([...ids]))if(t.yt)data[t.id]={id:t.yt,list:t.list,title:t.title,artist:t.artist,duration:t.duration};
 try{
  localStorage.setItem('pulse.videos',JSON.stringify(data));save('lists',sets);save('likes',[...likes]);save('history',historyIds);
  save('queue',queue.map(t=>t.id));save('current',cur?.id)
 }catch{notice(T('Хранилище браузера заполнено','Browser storage is full'))}
}
function record(){historyIds=[cur.id,...historyIds.filter(id=>id!==cur.id)].slice(0,100);storeLibrary();render()}
function showInfo(){
 for(const id of ['like','pos','play','prev','next'])$(id).disabled=!cur;
 if(!cur){
  for(let id of ['title','name'])$(id).textContent=T('Очередь пуста','Queue is empty');
  for(let id of ['artist','by'])$(id).textContent=T('Выберите трек','Choose a track');
  for(let id of ['art','thumb'])$(id).src='logo.png';
  $('like').classList.remove('on');$('badge').textContent=T('Твой Pulse','Your Pulse');
  if('mediaSession' in navigator)navigator.mediaSession.metadata=null;
  return
 }
 for(let id of ['title','name'])$(id).textContent=cur.title;
 for(let id of ['artist','by'])$(id).textContent=cur.artist;
 for(let id of ['art','thumb'])$(id).src=cur.art;
 $('badge').textContent=radio?labels[1]+' · '+stationName:T('Твой Pulse','Your Pulse');
 $('like').classList.toggle('on',likes.has(cur.id));$('end').textContent=fmt(cur.duration||0);
 if('mediaSession' in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:cur.title,artist:cur.artist})
}
function currentStation(){
 return radio&&runningConfig?.mood===mood&&runningConfig.language===language&&runningConfig.genres.length===genres.size&&runningConfig.genres.every(i=>genres.has(i))
}
function updateStart(playing){
 const b=$('start'),active=tab==='radio'&&currentStation(),on=active&&playing;
 b.hidden=!active&&!group().length;
 b.classList.toggle('on',on);
 b.title=on?T('Пауза','Pause'):T('Слушать','Play');
 b.setAttribute('aria-label',b.title);
 b.innerHTML=icon(on?'pause':'play');
 if(tab!=='radio')b.append(b.title)
}
function setPlaying(playing){
 updateStart(playing);
 if(tab!=='home')$('badge').textContent=playing?(radio?labels[1]+' · '+stationName:T('Сейчас играет','Now playing')):T('Пауза','Paused');
 $('play').innerHTML=icon(playing?'pause':'play');$('play').title=playing?T('Пауза','Pause'):T('Воспроизвести','Play');
 if('mediaSession' in navigator)navigator.mediaSession.playbackState=playing?'playing':'paused'
}
let loadSerial=0,wantPlayback=false;
const originals=new Map();
function sourceURL(t){
 if(t.file)return Promise.resolve(t.url);
 if(originals.has(t.id))return originals.get(t.id);
 const result=fetch(t.url).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(blob=>URL.createObjectURL(blob)).catch(()=>{originals.delete(t.id);return t.url});
 originals.set(t.id,result);return result
}
function load(t,go=true){
 if(!t){
  ++loadSerial;wantPlayback=false;radio=false;runningConfig=null;
  stopMix();stopYT();cur=null;a.pause();a.removeAttribute('src');a.load();
  progress(0,0);showInfo();setPlaying(false);render();storeLibrary();return
 }
 stopMix();a.pause();stopYT();cur=t;showInfo();render();progress(0,t.duration);storeLibrary();
 if(t.yt){++loadSerial;wantPlayback=go;setPlaying(false);if(go)openYT(t);return}
 a.removeAttribute('src');a.load();a.dataset.key=t.id;
 const token=++loadSerial;wantPlayback=go;
 if(go){setPlaying(true);try{sound()}catch{}}
 sourceURL(t).then(url=>{if(token!==loadSerial||cur!==t)return;a.src=url;if(wantPlayback)play()})
}
function play(){if(!cur)return;if(cur.yt){wantPlayback=true;if(!yt)openYT(cur);else yt.playVideo?.();return}
 try{sound()}catch{}
 if(!a.getAttribute('src')){wantPlayback=true;setPlaying(true);return}
 a.play().catch(e=>{if(e.name==='AbortError')return;setPlaying(false);notice(T('Ошибка воспроизведения. Проверьте сеть и формат файла.','Check your connection and audio format.'))})
}
function pause(){wantPlayback=false;stopMix();a.pause();if(cur?.yt&&!yt)stopYT();else yt?.pauseVideo?.();setPlaying(false)}
function toggle(){if(cur?.yt?isPlaying()||(!yt?.getPlayerState&&wantPlayback):!a.paused||(wantPlayback&&!a.getAttribute('src')))pause();else play()}
function upcoming(d){let i=queue.indexOf(cur);if(shuffle&&d>0&&queue.length>1)i+=Math.floor(Math.random()*(queue.length-1));return queue[(i+d+queue.length)%queue.length]}
function step(d){if(queue.length)load(upcoming(d))}
function ended(){if(repeat){if(cur.yt)yt.seekTo(0,true);else a.currentTime=0;play()}else step(1)}
function progress(n,d){$('now').textContent=fmt(n||0);$('pos').value=100*(n||0)/(d||1);$('end').textContent=fmt(d||0);paintRange($('pos'))}
function paintRange(el){el.style.setProperty('--v',100*el.value/el.max+'%')}
$('pos').oninput=e=>{stopMix();let f=e.target.value/100;if(cur?.yt)yt?.seekTo?.(yt.getDuration()*f,true);else if(isFinite(a.duration))a.currentTime=a.duration*f;paintRange(e.target)};
$('volume').value=read('volume',.65);
function volume(){let v=Number($('volume').value);a.volume=v;spare.volume=v;yt?.setVolume?.(Math.round(100*v));save('volume',v);paintRange($('volume'));$('mute').classList.toggle('on',!v)}
$('volume').oninput=volume;let last=.65;$('mute').onclick=()=>{if(a.volume)last=a.volume;$('volume').value=a.volume?0:last;volume()};
$('play').onclick=toggle;$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('repeat').onclick=()=>{stopMix();$('repeat').classList.toggle('on',repeat=!repeat)};
$('shuffle').onclick=()=>{stopMix();$('shuffle').classList.toggle('on',shuffle=!shuffle)};
function like(t){if(likes.has(t.id))likes.delete(t.id);else likes.add(t.id);storeLibrary();showInfo();render()}
$('like').onclick=()=>{if(cur)like(cur)};
let stationName='',runningConfig=null;
function group(){
 switch(tab){
 case 'sets':return selected?resolveIds(selected.ids):[];
 case 'likes':return resolveIds([...likes].reverse());
 case 'recent':return resolveIds(historyIds);
 case 'mine':return tracks.filter(t=>showOriginals?!t.file:t.file);
 case 'radio':return stationRows;
 case 'search':return searchRows;
 default:return queue;
 }}
function launch(list,t,station){if(!list.length)return;queue=[...list];radio=station;if(station){refillAfter=0;stationName=moods[mood];runningConfig={mood,language,genres:[...genres],excluded:new Set(),round,stamp:stationToken}}load(t)}
function newSet(t){
 const b=panel(T('Новый плейлист','New playlist')),inp=document.createElement('input');inp.type='text';inp.maxLength=60;inp.placeholder=T('Название','Name');b.append(inp);
 const create=()=>{let name=inp.value.trim();if(!name)return inp.focus();let item={name,ids:t?[t.id]:[]};sets.push(item);storeLibrary();$('panel').close();if(!t){selected=item;page('sets')}else notice(name)};
 btn(b,T('Создать','Create'),create);inp.onkeydown=e=>{if(e.key==='Enter')create()};inp.focus()
}
function addMenu(t){
 const b=panel(T('Добавить','Add'));
 btn(b,T('В очередь','To queue'),()=>{if(!queue.includes(t)){stopMix();queue.push(t);if(!cur)load(t,false);else{storeLibrary();render()}}else notice(T('Уже в очереди','Already queued'));$('panel').close()});
 btn(b,T('Новый плейлист','New playlist'),()=>newSet(t));
 for(let s of sets)btn(b,s.name,()=>{if(!s.ids.includes(t.id))s.ids.push(t.id);storeLibrary();$('panel').close();render()},s.ids.includes(t.id));
}
function removeQueued(idx,t){
 if(queue[idx]!==t)return;
 const active=isPlaying()||(wantPlayback&&(cur?.yt?!yt?.getPlayerState||yt.getPlayerState()===3:!a.getAttribute('src')));
 if(radio){runningConfig.excluded.add(t.id);if(currentStation())stationRows=stationRows.filter(row=>row!==t)}
 stopMix();queue.splice(idx,1);
 if(cur===t){load(queue[idx]||queue[0],active);return}
 storeLibrary();render()
}
function rows(el,list,fixed){
 el.replaceChildren();
 for(const [idx,t] of list.entries()){
 let row=document.createElement('div');row.className='row'+(t===cur?' active':'');
 row.innerHTML='<button class="track"><img alt="" loading="lazy"><div><b></b><span></span></div><time></time></button>';
 let image=row.querySelector('img');image.src=t.art;image.onerror=()=>{image.onerror=null;image.src='logo.png'};
 row.querySelector('b').textContent=t.title;row.querySelector('span').textContent=t.artist;row.querySelector('time').textContent=t.duration?fmt(t.duration):'';
 row.firstChild.onclick=()=>{if(t===cur&&fixed)toggle();else if(fixed)load(t);else launch(list,t,tab==='radio')};
 btn(row,T('В любимые','Favorite'),()=>like(t),likes.has(t.id),'heart');
 if(el===$('results')){
  btn(row,T('Добавить','Add'),()=>addMenu(t),false,'plus');
  if(tab==='sets'||(tab==='mine'&&t.file))btn(row,T('Убрать','Remove'),()=>{
   if(tab==='sets')selected.ids=selected.ids.filter(id=>id!==t.id);
   if(tab==='mine')return removeFile(t);
   storeLibrary();render()
  },false,'close')
 }else if(t===cur)btn(row,T('Добавить','Add'),()=>addMenu(t),false,'plus');
 if(fixed){
  const remove=btn(row,T('Убрать из очереди','Remove from queue')+' · '+t.title,()=>removeQueued(idx,t),false,'close');
  remove.className='removeQueue'
 }
 el.append(row)
 }}
function isPlaying(){return cur?.yt?yt?.getPlayerState?.()===1:!a.paused}

function render(){
 document.querySelector('#side h2').textContent=labels[4];$('count').textContent=queue.length;
 rows($('queue'),queue,true);if(!queue.length)msg($('queue'),T('Очередь пуста','Queue is empty'));
 if(tab==='home')return;
 let list=group(),box=$('results'),actions=$('actions');actions.replaceChildren();updateStart(isPlaying());
 $('heading').textContent=tab==='search'?T('Поиск','Search'):tab==='sets'&&selected?selected.name:labels[nav.findIndex(b=>b.dataset.tab===tab)];
 rows(box,list,tab==='queue');
 if(tab==='sets'){
  if(selected){
   btn(actions,T('Все плейлисты','All playlists'),()=>{selected=null;render()});
   btn(actions,T('Удалить плейлист','Delete playlist'),()=>{if(confirm(T('Удалить плейлист ','Delete playlist ')+selected.name+'?')){sets.splice(sets.indexOf(selected),1);selected=null;storeLibrary();render()}})
  }else{
   btn(actions,T('Создать плейлист','Create playlist'),()=>newSet());
   sets.forEach(s=>btn(box,s.name+' · '+s.ids.length,()=>{selected=s;render()}));
   if(!sets.length)msg(box,T('Добавьте песни кнопкой «+» или вставьте ссылку на плейлист в поиск.','Add songs with + or paste a playlist link in search.'));return
  }
 }
 if(tab==='search'&&searchNote)msg(actions,searchNote);
 if(tab==='search'&&list.length)btn(actions,T('Сохранить подборку','Save playlist'),()=>{let name=submitted;if(name.length>60||name.includes('://'))name='YouTube · '+(sets.length+1);selected={name,ids:list.map(t=>t.id)};sets.push(selected);storeLibrary();page('sets')});
 if(tab==='radio'){
   for(let code of ['ru','foreign'])btn(actions,code==='ru'?T('Русская','Russian'):T('Зарубежная','International'),()=>{language=language===code?'':code;save('radioLang',language);tune()},language===code);
   btn(actions,T('Жанры','Genres')+(genres.size?' · '+genres.size:''),genrePanel,genres.size>0);
   btn(actions,T('Обновить','Refresh'),()=>{round++;tune()})
  $('heading').textContent+=' · '+moods[mood];
  if(stationNote)msg(box,stationNote);
 }
 if(tab==='mine'){
  btn(actions,T('Мои файлы','My files'),()=>{showOriginals=false;render()},!showOriginals);
  btn(actions,'Pulse Originals',()=>{showOriginals=true;render()},showOriginals)
 }
 if(tab==='mine'&&!showOriginals)btn(actions,T('Выбрать файлы','Choose files'),()=>$('files').click());
 if(!list.length&&!['radio','search'].includes(tab))msg(box,({
 likes:T('Нажмите на сердечко рядом с песней.','Tap the heart next to a song.'),
 recent:T('Здесь появятся прослушанные песни.','Played songs will appear here.'),
 mine:T('Файлы хранятся только в этом браузере.','Files are stored only in this browser.')
 })[tab]||T('В подборке пока нет песен.','No tracks yet.'))
}
function page(k){
 tab=k;if(cur){$('badge').textContent=radio?labels[1]+' · '+stationName:T('Твой Pulse','Your Pulse');setPlaying(isPlaying())}$('library').classList.toggle('radio',k==='radio');nav.forEach(b=>b.classList.toggle('on',b.dataset.tab===k));$('filters').replaceChildren();
 if(k==='radio')moods.forEach((v,i)=>btn($('filters'),v,()=>{mood=i;round=0;page(k)},i===mood));
 $('library').scrollTop=0;render();goStage(k);positionYT();if(k==='radio')tune()
}
nav.forEach(b=>b.onclick=()=>{selected=null;page(b.dataset.tab)});
$('start').onclick=()=>{
 if(tab==='radio'&&currentStation())return toggle();
 const list=group();launch(list,list[0],tab==='radio');
 if(tab!=='radio')page('home')
};
function genrePanel(){
 const p=panel(T('Жанры','Genres')),choices=new Set(genres),group=document.createElement('div');p.append(group);
 (en?genreEN:genreRU).forEach((v,i)=>{let b=btn(group,v,()=>{if(choices.has(i))choices.delete(i);else choices.add(i);b.classList.toggle('on',choices.has(i))},choices.has(i))});
 btn(p,T('Сбросить','Reset'),()=>{choices.clear();group.querySelectorAll('button').forEach(b=>b.classList.remove('on'))});
 btn(p,T('Применить','Apply'),()=>{genres.clear();choices.forEach(i=>genres.add(i));save('genres',[...genres]);$('panel').close();tune()})
}
const fileDB=new Promise((resolve,reject)=>{
 const r=indexedDB.open('pulse-music',1);r.onupgradeneeded=()=>r.result.createObjectStore('audio');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
}).catch(()=>null);
async function filesOp(fn){
 const db=await fileDB;if(!db)throw Error();
 return new Promise((resolve,reject)=>{let tx=db.transaction('audio','readwrite'),r=fn(tx.objectStore('audio'));tx.oncomplete=()=>resolve(r.result);tx.onabort=()=>reject(tx.error)})
}
function addFile(f){
 let id='file:'+f.name+':'+f.size+':'+f.lastModified;if(db.has(id))return;
 let t={id,title:f.name.replace(/\.[^.]+$/,''),artist:labels[5],art:tracks[tracks.length%16].art,file:true,url:URL.createObjectURL(f)};
 tracks.push(t);db.set(id,t);return t
}
$('add').onclick=()=>$('files').click();
$('files').onchange=async e=>{
 for(let f of [...e.target.files]){
  const t=addFile(f);if(!t)continue;
  try{await filesOp(s=>s.put(f,t.id))}catch{notice(T('Файл доступен до закрытия страницы','File available until the page closes'))}
 }e.target.value='';showOriginals=false;page('mine')
};
async function removeFile(t){
 if(!confirm(T('Убрать из этого браузера?','Remove from this browser?')))return;
 try{await filesOp(s=>s.delete(t.id))}catch{}
 stopMix();tracks=tracks.filter(v=>v!==t);queue=queue.filter(v=>v!==t);
 if(cur===t)load(queue[0],false);URL.revokeObjectURL(t.url);db.delete(t.id);likes.delete(t.id);
 historyIds=historyIds.filter(v=>v!==t.id);sets.forEach(s=>s.ids=s.ids.filter(v=>v!==t.id));storeLibrary();render()
}

document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.target.closest('button,input,dialog')&&!document.querySelector('dialog[open]')){e.preventDefault();toggle()}});
async function init(list){
 tracks=list.map((t,n)=>({...t,n,art:artwork(n),url:'audio/'+t.id.slice(6)+'.opus'}));tracks.forEach(t=>db.set(t.id,t));
 try{for(let f of await filesOp(s=>s.getAll()))addFile(f)}catch{}
 Object.values(saved).forEach(videoRow);const ids=read('queue',null);queue=ids===null?tracks.slice(0,16):resolveIds(ids);
 bindAudio(a);volume();load(queue.find(t=>t.id===read('current',''))||queue[0],false);
 if('mediaSession' in navigator)for(let [name,fn] of Object.entries({play,pause,previoustrack:()=>step(-1),nexttrack:()=>step(1)}))try{navigator.mediaSession.setActionHandler(name,fn)}catch{}
 resize();requestAnimationFrame(frame);document.body.inert=false
}





$('download').onclick=()=>{
 const body=panel(T('Скачать Pulse','Download Pulse'));
 const win=document.createElement('a');
 win.href=(mirrorHost?serverRoot:'')+'/download';win.download='Pulse-Setup-2.8.0.exe';win.className='platform';
 win.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 5l8-1v7H2zm9-1.2L22 2v9H11zM2 12h8v8l-8-1zm9 0h11v10l-11-1.8z"/></svg><div>Windows <small>2.8.0 · x64 · 159 '+T('МБ','MB')+'</small></div>'+icon('download');
 win.title=T('Скачать установщик для Windows','Download Windows installer');
 const android=document.createElement('div');android.className='platform soon';
 android.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/></svg>Android <span>'+T('Скоро','Coming soon')+'</span>';
 body.append(win,android)
};

