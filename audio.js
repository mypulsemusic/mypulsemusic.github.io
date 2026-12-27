'use strict';
const preset={enabled:false,auto:true,strength:65,enhance:65,bass:40,voice:30,space:30,level:60,fade:3,...read('fx',{})};
let sourceNodes=new WeakMap(),bus,raw,low,voice,stereo,limit,output,air,spare=new Audio(),fade=null,model;
fetch('model.json').then(r=>r.json()).then(v=>model=v).catch(()=>{});
function connect(el){
 if(sourceNodes.has(el))return;
 let node=ctx.createMediaElementSource(el),gain=ctx.createGain();node.connect(gain).connect(bus);sourceNodes.set(el,gain)
}
function sound(){
 if(!ctx&&window.AudioContext){
  ctx=new AudioContext();bus=ctx.createGain();raw=ctx.createAnalyser();raw.fftSize=2048;raw.smoothingTimeConstant=.38;
  const filter=(type,hz)=>{let f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;return f};
  low=filter('lowshelf',115);voice=filter('peaking',2400);voice.Q.value=.72;air=filter('highshelf',6300);
  output=ctx.createGain();limit=ctx.createDynamicsCompressor();limit.ratio.value=1;
  const split=ctx.createChannelSplitter(2),mix=ctx.createChannelMerger(2);
  stereo=[0,1,2,3].map(i=>{let g=ctx.createGain();g.gain.value=+(i===0||i===3);split.connect(g,i%2);g.connect(mix,0,Math.floor(i/2));return g});
  bus.channelCount=2;bus.channelCountMode='explicit';bus.connect(raw).connect(low).connect(voice).connect(air).connect(split);
  analyser=ctx.createAnalyser();analyser.fftSize=512;data=new Uint8Array(256);
  mix.connect(output).connect(limit).connect(analyser).connect(ctx.destination);
  connect(a);connect(spare);applyFX();setInterval(adapt,160)
 }
 if(ctx?.state==='suspended')ctx.resume()
}
function approach(p,v){p.setTargetAtTime(v,ctx.currentTime,.07)}
function applyFX(bassFactor=1,vocalFactor=1,restore=0,level=1){
 $('sound').classList.toggle('on',preset.enabled);
 if(!ctx)return;
 const mix=preset.enabled?preset.strength/100:0,s=mix*preset.space*.003;
 approach(low.gain,mix*6*preset.bass/100*bassFactor);
 approach(voice.gain,mix*4.5*preset.voice/100*vocalFactor);
 approach(air.gain,mix*restore*preset.enhance/100);
 stereo.forEach((node,i)=>approach(node.gain,i===0||i===3?1+s:-s));
 approach(output.gain,Math.pow(level,mix*preset.level/100));approach(limit.threshold,-4*mix);approach(limit.ratio,1+mix*9)
}
// Same feature layout and weights as the desktop model, aggregated for Web Audio filters.
function adapt(){
 if(!model||!preset.enabled||a.paused||cur?.yt)return;
 const bins=new Float32Array(1024);raw.getFloatFrequencyData(bins);
 const energy=bins.map(db=>Math.pow(10,db/10)),sum=energy.reduce((a,v)=>a+v,0);
 if(sum<1e-8)return;
 const p=energy.map(x=>Math.log(Math.max(1e-6,Math.sqrt(x*1024/sum))));
 const avg=(data,start,end)=>data.subarray(start,end).reduce((a,v)=>a+v,0)/(end-start);
 const mean=avg(p,0,1024)*.25,high=avg(p,720,1024)*.25,[w,b,v,c]=model;
 let correction=0,count=0;
 for(let i=180;i<730;i+=4){
  const f=[p[i]*.25,(p[i]-(p[i-1]+p[i+1])/2)*.6,(p[i]-(p[i-4]+p[i+4]+p[i-2]+p[i+2])/4)*.6,mean,i*ctx.sampleRate/2048/11025-1,high];
  let result=c[0];for(let k=0;k<b.length;k++){let z=b[k];for(let j=0;j<6;j++)z+=w[j][k]*f[j];result+=Math.tanh(z)*v[k]}
  correction+=Math.max(-3,Math.min(1.6,result));count++
 }
 const rms=new Float32Array(2048);raw.getFloatTimeDomainData(rms);const power=rms.reduce((n,x)=>n+x*x,0)/rms.length;
 const auto=preset.auto;
 applyFX(auto?Math.max(.1,Math.min(1.25,1.45-2.4*avg(energy,0,8)*8/sum)):1,auto?Math.max(.15,Math.min(1.2,1.4-2.6*avg(energy,45,220)*175/sum)):1,correction/count,power>.00001?Math.max(.48,Math.min(1.8,.165/Math.sqrt(power))):1)
}
$('sound').onclick=()=>{
 const p=panel('AI SOUND');
 msg(p,T('Для Pulse Originals и ваших аудиофайлов. YouTube управляет звуком отдельно.','For Pulse Originals and your files. YouTube manages its own sound.'));
 for(const [key,title] of Object.entries({enabled:T('Обработка','Processing'),auto:T('Автонастройка','Automatic'),strength:T('Интенсивность','Strength'),enhance:'AI Restore',bass:'Deep Bass',voice:'Crystal Voice',space:'Spatial Audio',level:'Smart Volume',fade:T('Переход, сек','Crossfade, sec')})){
  const l=document.createElement('label'),x=document.createElement('input'),n=document.createElement('span');
  l.append(title,x,n);x.type=typeof preset[key]==='boolean'?'checkbox':'range';x.max=key==='fade'?8:100;
  x.checked=!!preset[key];x.value=Number(preset[key]);
  function update(){preset[key]=x.type==='checkbox'?x.checked:Number(x.value);if(x.type==='range'){paintRange(x);n.textContent=x.value}save('fx',preset);applyFX()}
  x.oninput=update;update();p.append(l)
 }
};
function stopMix(){
 fade=null;spare.pause();for(let el of [a,spare]){const gain=sourceNodes.get(el)?.gain;if(gain){gain.cancelScheduledValues(ctx.currentTime);gain.value=1}}
}
function finishMix(){
 if(!fade)return;
 const t=fade.track;fade=null;[a,spare]=[spare,a];spare.pause();cur=t;stopMix();showInfo();record();setPlaying(!a.paused);progress(a.currentTime,a.duration)
}
function prepareMix(){
 if(!ctx||cur?.yt||a.paused||repeat||shuffle||queue.length<2||!Number.isFinite(a.duration)||fade)return;
 const t=upcoming(1),left=a.duration-a.currentTime;
 if(!t||t.yt||left>15)return;
 if(spare.dataset.key!==t.id){
  let target=spare;target.dataset.key=t.id;target.removeAttribute('src');target.load();target.preload='auto';
  sourceURL(t).then(url=>{if(target===spare&&target.dataset.key===t.id)target.src=url});return
 }
 const duration=Math.min(preset.fade,a.duration*.25,(t.duration||30)*.25);
 if(!duration||left>duration||spare.readyState<3||left<.1)return;
 const gain=sourceNodes.get(spare).gain,old=sourceNodes.get(a).gain;gain.value=0;spare.currentTime=0;spare.volume=a.volume;
 const ticket=fade={track:t};
 spare.play().then(()=>{if(ticket!==fade)return;let at=ctx.currentTime,len=Math.max(.05,a.duration-a.currentTime);
 gain.setValueAtTime(0,at);gain.linearRampToValueAtTime(1,at+len);old.setValueAtTime(1,at);old.linearRampToValueAtTime(0,at+len)
 }).catch(()=>{if(fade===ticket)stopMix()})
}
function bindAudio(el){
 el.onplaying=()=>{if(el===a&&cur&&!cur.yt)record()};
 el.onplay=el.onpause=()=>{if(el===a&&cur&&!cur.yt)setPlaying(!a.paused)};
 el.onended=()=>{if(el===a&&cur&&!cur.yt){if(fade)finishMix();else ended()}};
 el.ontimeupdate=()=>{if(el===a&&cur&&!cur.yt){progress(a.currentTime,a.duration||cur.duration);prepareMix()}};
 el.onloadedmetadata=()=>{if(el===a&&cur&&!cur.yt&&isFinite(a.duration)){cur.duration=a.duration;progress(a.currentTime,a.duration)}}
}
bindAudio(spare);applyFX();
