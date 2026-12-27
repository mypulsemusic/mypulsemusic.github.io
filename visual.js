for(let i=0;i<17;i++){let f=document.createElement('i');f.textContent=i%3?'·':'❄';f.style.cssText='left:'+((i*31)%97)+'%;font-size:'+(9+i%6)+'px;animation-duration:'+(5+i%4)+'s;animation-delay:-'+i*.79+'s';$('frost').append(f)}
const disc=$('disc'),hero=$('hero'),bg=$('sea').getContext('2d'),ring=$('ring').getContext('2d');
// Browser port of the desktop shallow-water solver (liquid.py).
const pool=new Image(),water=$('water').getContext('2d');
pool.src='pool.png';
pool.onload=()=>resize();
let lake=null;
function makeLake(){
 const W=water.canvas.width,H=water.canvas.height,N=W*H,S=Math.min(W,H);
 const arr=()=>new Float32Array(N);
 const z=arr(),v=arr(),dv=arr(),grain=arr(),damping=arr(),field=arr(),surface=arr(),crest=arr();
 const src=water.getImageData(0,0,W,H),out=water.createImageData(W,H);
 let prev=null,clock=0,carry=0,until=0,fronts=[];
 const profile=new Float32Array(2048),ridge=new Float32Array(2048);
 for(let i=0;i<2048;i++){
  const r=i/512-1,q=i/146;
  profile[i]=.5-.5*Math.tanh(r*3.3)-.15*Math.exp(-30*(r-.28)**2);
  ridge[i]=.16*(1-2*q)*Math.exp(-q)
 }
 for(let i=0;i<N;i++){
  const x=i%W,y=i/W|0;
  grain[i]=1+.065*Math.sin(x*.082+y*.115)+.054*Math.cos(y*.15-x*.041);
  damping[i]=.949-.26*Math.max(0,1-Math.min(x,W-1-x,y,H-1-y)/14)**2
 }
 function emit(t,strength,touch){
  const distance=arr();
  for(let i=0;i<N;i++){
   distance[i]=Math.sqrt((i%W-W/2-dx*W/w)**2+((i/W|0)-H/2-dy*H/h)**2)
    -size*(touch ? .522 : .407)*W/w+S*(touch ? .194 : .054)*(grain[i]-1)
  }
  fronts.push({distance,t,strength,touch});if(fronts.length>5)fronts.shift();until=t+1800
 }
 function push(x,y){
  const r2=Math.max(6,size*.407*W/w)**2;
  for(let i=0;i<N;i++){
   const q=((i%W-x)**2+((i/W|0)-y)**2)*grain[i]/r2;
   const p=q>=4?0:profile[q*512|0];
   if(prev){const d=p-field[i];z[i]+=.2*d;v[i]+=.04*d}
   field[i]=p
  }
  prev=[x,y]
 }
 function advance(){
  for(let y=1;y<H-1;y++)for(let i=y*W+1,end=(y+1)*W-1;i<end;i++){
   dv[i]=.28*(z[i-1]+z[i+1]+z[i-W]+z[i+W]-4*z[i])+.062*(v[i-1]+v[i+1]+v[i-W]+v[i+W]-4*v[i])
  }
  for(let i=W;i<N-W;i++){v[i]=(v[i]+dv[i]-.002*z[i])*damping[i];z[i]+=v[i]}
  for(let i=0;i<N;i+=W){z[i]=z[i+1];z[i+W-1]=z[i+W-2]}
  z.copyWithin(0,W,2*W);z.copyWithin(N-W,N-2*W,N-W)
 }
 function tick(t){
  const x=W/2+dx*W/w,y=H/2+dy*H/h;
  if(!prev)push(W/2,H/2);
  if(Math.abs(prev[0]-x)+Math.abs(prev[1]-y)>.035){push(x,y);until=t+1800}
  if(!until)return;
  if(t>until){water.putImageData(src,0,0);until=0;z.fill(0);v.fill(0);return}
  carry+=Math.min(.05,(t-clock)/1000)*Math.max(70,S*.62);clock=t;
  while(carry>=1){advance();carry--}
  fronts=fronts.filter(f=>t-f.t<1750);crest.fill(0);
  for(const f of fronts){
   const age=Math.max(0,(t-f.t)/1000),amp=f.strength*(1-age/1.75)**1.45;
   for(let i=0;i<N;i++){
    const u=(f.distance[i]-S*.31*age)/(S*(.052+.015*age));
    if(u*u<14)crest[i]+=amp*ridge[u*u*146|0];
    const q=(u+2.65)**2;
    if(f.touch&&q<14)crest[i]+=.475*amp*Math.min(1,age*6)*ridge[q*146|0]
   }
  }
  for(let i=0;i<N;i++)surface[i]=z[i]+crest[i];
  const data=out.data,base=src.data;data.set(base);
  for(let i=W+1;i<N-W-1;i++){
   const a=(surface[i+1]-surface[i-1])*.5,b=(surface[i+W]-surface[i-W])*.5;
   const slope=(.64*a-.77*b)*S*.19,tilt=(a*a+b*b)*(S*.18)**2;
   if(tilt<.00001&&Math.abs(surface[i])<.001)continue;
   const x=i%W,y=i/W|0,depth=S*H*.0045;
   const j=4*(Math.max(0,Math.min(H-1,Math.round(y+b*depth)))*W+Math.max(0,Math.min(W-1,Math.round(x+a*depth))));
   const spec=Math.exp(-250*(slope-.55)**2)*Math.min(1,tilt*5);
   const light=Math.min(.72,Math.max(0,.065*tilt+.32*slope+.34*spec+1.6*Math.max(0,crest[i])));
   const shadow=Math.min(.61,Math.max(0,-.54*slope-.16*surface[i]-2*Math.min(0,crest[i])));
   for(let c=0;c<3;c++)data[i*4+c]=base[j+c]*(1-Math.max(light,shadow))+light*(c===0?231:(c===1?14:42)+83*spec)
  }
  water.putImageData(out,0,0)
 }
 return {tick,emit}
}
function fillPool(){
 const s=Math.min(.42,324/w,212/h),W=water.canvas.width=Math.ceil(w*s),H=water.canvas.height=Math.ceil(h*s);
 water.fillStyle='#210713';water.fillRect(0,0,W,H);
 if(pool.naturalWidth)water.drawImage(pool,0,0,W,H);
 water.globalCompositeOperation='multiply';water.fillStyle='#ff7680';water.fillRect(0,0,W,H);
 water.globalCompositeOperation='screen';
 const g=water.createRadialGradient(.5*W,.44*H,0,.5*W,.44*H,.63*W);
 g.addColorStop(0,'#520014');g.addColorStop(.7,'#2e000e');g.addColorStop(1,'#0b0006');
 water.fillStyle=g;water.fillRect(0,0,W,H);water.globalCompositeOperation='source-over';
 lake=makeLake()
}
let w,h,size,scale,dx=0,dy=0,vx=0,vy=0,tx=0,ty=0,drag=null,pressure=1,old=0;
let pressed=0,released=0,spring=null,flight=null,progressHome=1,drawSize,centerY;
const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
function clearMotion(){
 drag=spring=null;dx=dy=vx=vy=tx=ty=pressed=released=0;pressure=1
}
function resize(){
 if(flight)return;
 if(!hero.clientWidth||!hero.clientHeight){w=0;return}
 w=hero.clientWidth;h=hero.clientHeight;scale=Math.min(2,devicePixelRatio);
 size=tab==='home'?Math.max(50,Math.min(w*.88,h-150)):Math.min(h,w*.32);
 centerY=tab==='home'?h/2-15:h/2;
 drawSize=size;disc.style.width=disc.style.height=size+'px';
 disc.style.left=(tab==='home'?w/2:12+size/2)+'px';disc.style.top=centerY+'px';
 for(let [c,x,y] of [[bg,w,h],[ring,size,size]]){c.canvas.width=x*scale;c.canvas.height=y*scale;c.setTransform(scale,0,0,scale,0,0)}
 if(tab==='home')fillPool();
 else lake=null
}
new ResizeObserver(resize).observe(hero);
function goStage(to){
 const lib=$('library'),compact=to!=='home',end=compact?0:1;
 if((!flight&&progressHome===end)||innerWidth<=740||matchMedia('(prefers-reduced-motion:reduce)').matches){
  if(flight)finishStage(end);else progressHome=end;
  if(compact)clearMotion();
  hero.classList.toggle('compact',compact);lib.hidden=!compact;resize();return
 }
 if(flight&&flight.end===end)return;
 if(!flight){
  clearMotion();lib.hidden=true;hero.classList.remove('compact');const full=hero.clientHeight;
  hero.classList.add('compact');const small=hero.clientHeight;
  flight={full,small};hero.classList.add('moving');
  lib.hidden=false;lib.style.flex='none';lib.style.height=Math.max(0,full-small-11)+'px';
  w=hero.clientWidth;h=full;size=Math.max(50,Math.min(w*.88,h-150));centerY=h/2-15;
  if(!lake)fillPool();
  disc.style.width=disc.style.height=size+'px';
  ring.canvas.width=ring.canvas.height=size*scale;ring.setTransform(scale,0,0,scale,0,0)
 }
 flight.from=progressHome;flight.end=end;flight.start=performance.now();
 fly(flight.start)
}
function finishStage(end){
 flight=null;progressHome=end;
 hero.classList.toggle('compact',!end);hero.classList.remove('moving');
 hero.style.height='';hero.style.removeProperty('--pool');$('caption').style.opacity='';
 const lib=$('library');lib.hidden=!!end;lib.style.height=lib.style.opacity=lib.style.flex='';
 resize();if(end)lake?.emit(performance.now(),.82,false)
}
function fly(t){
 const {from,end,start,full,small}=flight;
 const p=progressHome=Math.max(0,Math.min(1,from+(end?1:-1)*Math.max(0,t-start)/680));
 if(p===end){finishStage(end);return}
 const edge=small+(full-small)*(1-(1-p*p)**5),move=ease(p/.76),compactSize=Math.min(small,w*.32);
 hero.style.height=edge+'px';hero.style.setProperty('--pool',ease(p/.32));
 $('library').style.opacity=1-ease(p/.61);
 hero.classList.toggle('compact',p<.42);
 $('caption').style.opacity=p<.42?1-ease(p/.28):ease((p-.57)/.33);
 disc.style.top=(edge/2-15*move)+'px';disc.style.left=((12+compactSize/2)*(1-move)+w*.5*move)+'px';
 drawSize=(compactSize+(size-compactSize)*ease(p/.78))*(1+.019*Math.sin(Math.PI*ease((p-.57)/.43)))
}
disc.onpointerdown=e=>{
 if(tab!=='home'||flight||e.button!==0||drag)return;
 drag=[e.clientX-dx,e.clientY-dy,e.pointerId];spring=null;pressed=performance.now();released=0;
 tx=dx;ty=dy;disc.setPointerCapture(e.pointerId);lake?.emit(pressed,1.18,true)
};
disc.onpointermove=e=>{
 if(!drag||drag[2]!==e.pointerId)return;
 const maxX=Math.max(1,w/2-size*.5-6),maxY=Math.max(1,centerY-60-size*.36);
 tx=Math.max(-maxX,Math.min(maxX,e.clientX-drag[0]));ty=Math.max(-maxY,Math.min(maxY,e.clientY-drag[1]))
};
disc.onlostpointercapture=e=>{
 if(!drag||drag[2]!==e.pointerId)return;
 const now=performance.now();if(old<pressed){dx=tx;dy=ty}
 spring=[now,dx,dy];released=Math.max(now,pressed+75);drag=null;vx=vy=0
};
function motion(t){
 if(flight)fly(t);
 if(drag){
  const dt=Math.min(.032,(t-old)/1000),decay=Math.exp(-76*dt);
  const a=vx+(dx-tx)*76,b=vy+(dy-ty)*76;
  dx=tx+(dx-tx+a*dt)*decay;dy=ty+(dy-ty+b*dt)*decay;
  vx=(vx-a*76*dt)*decay;vy=(vy-b*76*dt)*decay
 }else if(spring){
  const d=(t-spring[0])/1000,f=Math.exp(-8*d)*(Math.cos(11*d)+8/11*Math.sin(11*d));
  dx=spring[1]*f;dy=spring[2]*f;if(d>.98)clearMotion()
 }
 if(pressed){
  const age=Math.max(0,t-pressed),d=Math.max(0,(t-released)/1000);
  const depth=age<75?1-.5*(1-age/75)**3:released?Math.exp(-14*d)*(Math.cos(20*d)+.7*Math.sin(20*d)):1;
  pressure=1-.16*depth
 }
 disc.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale('+pressure*drawSize/size+')';
 if(!flight)lake?.tick(t)
}
const graph=$('spectrum').getContext('2d'),levels=new Float32Array(48);
const palettes=[
 ['#ffbc00','#ff3600','#ff004e','#ff009d','#c400ff','#5830ff','#009aff','#04ffe0'],
 ['#00ffcb','#009aff','#7724ff','#ff08ee','#ff1272','#ff08ee','#7724ff','#009aff','#00ffcb'],
 ['#ff056c','#ff0bdf','#7128ff','#00afff','#00ffef','#00ff7b','#d1ff00'],
 ['#aaff00','#00ff78','#00faff','#0094ff','#7c16ff','#ff00ce','#ff3100','#fff200']
];
function neonLabels(){
 $('styles').replaceChildren();
 $('styles').setAttribute('aria-label',T('Вид эквалайзера','Visualizer style'));
 (en?['Bars','Mirror','Wave','Matrix']:['Столбцы','Зеркало','Волна','Матрица']).forEach((name,i)=>{
  const b=btn($('styles'),name,()=>view(i+1),mode===i+1);
  b.setAttribute('aria-pressed',String(mode===i+1))
 })
}
function view(n){
 mode=n;
 if(n)save('neonStyle',n);
 positionYT();neonLabels()
}
$('cover').onclick=()=>{minimize();view(0)};
$('eq').onclick=()=>{minimize();view([1,2,3,4].includes(read('neonStyle',1))?read('neonStyle',1):1)};
neonLabels();
function paintNeon(t){
 const g=graph,el=g.canvas,W=el.clientWidth,H=el.clientHeight;
 if(!W||!H)return;
 const ratio=Math.min(2,devicePixelRatio);
 if(el.width!==Math.round(W*ratio)||el.height!==Math.round(H*ratio)){
  el.width=Math.round(W*ratio);el.height=Math.round(H*ratio);g.setTransform(ratio,0,0,ratio,0,0)
 }
 g.clearRect(0,0,W,H);
 const colors=palettes[mode-1],brush=g.createLinearGradient(0,0,W,0);
 colors.forEach((c,i)=>brush.addColorStop(i/(colors.length-1),c));
 const live=!!cur&&!cur.yt&&!!data&&!a.paused;
 // Embedded video exposes playback state and time, but no audio samples.
 const phase=cur?.yt&&isPlaying()?t*.003:0;
 for(let i=0;i<48;i++){
  const j=Math.round(180**(i/47)),end=Math.round(180**((i+1)/47));
  let level=0;
  if(live){
   for(let b=j;b<Math.max(j+1,end);b++)level=Math.max(level,data[b]/255);
   level=.035+.93*level
  }else level=.14+.42*Math.sin(i*.28+.7+phase)**4+.27*Math.sin(i*1.27+.4+phase*.69)**2+.1*Math.sin(i*.91-phase)**2;
  levels[i]+=(level-levels[i])*(level>levels[i] ? .68 : .28)
 }
 const sample=x=>{let k=Math.min(46,x|0);return levels[k]+(levels[k+1]-levels[k])*(x-k)};
 g.fillStyle=brush;g.strokeStyle=brush;
 g.globalAlpha=.075;g.fillRect(0,0,W,H);g.globalAlpha=1;
 for(let j=0;j<=4;j++){g.fillStyle='#ffffff16';g.fillRect(0,(H-1)*j/4,W,1)}
 if(mode===3){
  for(let layer=0;layer<3;layer++){
   g.beginPath();
   for(let j=0;j<=188;j++){
    let u=j/188;
    g.lineTo(W*u,H*.5-H*.48*sample(47*u)*Math.sin(12*Math.PI*u+layer*1.52+5*levels[3]+levels[18]))
   }
   for(const [width,alpha] of [[25,.06],[9,.28],[3.2,.97],[1,.85]]){
    g.lineWidth=width;g.globalAlpha=alpha;g.strokeStyle=width===1?'white':brush;g.stroke()
   }
  }
  g.globalAlpha=1;return
 }
 const dx=W/96;
 g.fillStyle=brush;
 for(let i=0;i<96;i++){
  const level=mode===2?levels[i<48?47-i:i-48]:sample(i*47/95);
  const height=Math.max(3,level*(H-3)),y=(H-height)/(mode===2?2:1),x=(i+.16)*dx;
  g.globalAlpha=.16;g.fillRect(x-dx*.4,y-3,1.48*dx,height+5);g.globalAlpha=1;
  if(mode===4){
   const step=Math.max(5,H/32);
   for(let b=H;b>y;b-=step)g.fillRect(x,b-step,dx*.68,step*.68)
  }else{
   g.fillRect(x,y,dx*.68,height);
   g.fillStyle='#ffffffb5';g.fillRect(x,y,dx*.68,2);g.fillStyle=brush
  }
 }
}
const sin=Math.sin,cos=Math.cos,pi=Math.PI;
function frame(t){
 requestAnimationFrame(frame);if(hero.hidden||!w||t-old<(flight||drag||spring?12:30))return;
 motion(t);old=t;const k=t/1300;
 if(analyser)analyser.getByteFrequencyData(data);
 const amp=i=>!data||a.paused?0:data[i]/255,bass=amp(3);
 if(mode&&!videoMode){paintNeon(t);return}
 if(lake&&!flight&&!drag&&!spring&&bass>.72&&t-(lake.lastBeat||0)>1050){
  lake.emit(t,.68+.47*bass,false);lake.lastBeat=t
 }
 if(tab!=='home'||flight){
 bg.clearRect(0,0,w,h);
 let grd=bg.createLinearGradient(0,0,w,0);grd.addColorStop(0,'#fa153f');grd.addColorStop(.28,'#ff544e');grd.addColorStop(.67,'#ff0750');grd.addColorStop(1,'#ff447b');
 bg.strokeStyle=grd;
 for(let i=0;i<42;i++){
 bg.beginPath();bg.globalAlpha=.12+.2*(i/42);bg.lineWidth=.8;
 for(let x=0;x<=w+6;x+=6){let u=x/w;
 let y=h*(.54+.13*sin(u*5.8+k*.4+i*.056)+.065*cos(u*11-k*.64+i*.045)+.035*sin(17*u+k+i*.07))+(i-20)*1.9;
 bg.lineTo(x,y)}bg.stroke()}
 for(let j=0;j<66;j++){let x=(.5+.5*sin(j*671))*w,y=(j*337+t*.016*(.25+(j%6)/6))%h;bg.fillStyle=j%3?'#ff7188':'#fff';bg.globalAlpha=.32+.26*sin(j+k*2);bg.beginPath();bg.arc(x,y,.5+j%4*.33,0,2*pi);bg.fill()}
 bg.globalAlpha=1;
 }
 ring.clearRect(0,0,size,size);let c=size/2;
 let glow=ring.createLinearGradient(0,0,size,size);glow.addColorStop(0,'#ff1548');glow.addColorStop(.45,'#ff8438');glow.addColorStop(.68,'#ff174f');glow.addColorStop(1,'#ff30c9');
 ring.strokeStyle=glow;ring.lineCap='round';ring.lineWidth=size/153;
 for(let i=0;i<156;i++){
 let o=2*pi*i/156,d=size*.356,L=size*(.009+.018*(1+sin(o*7+k)*cos(o*4-k))+.069*amp(2+Math.floor(Math.abs(78-i)*1.5)));
 ring.beginPath();ring.moveTo(c+d*cos(o),c+d*sin(o));ring.lineTo(c+(d+L)*cos(o),c+(d+L)*sin(o));ring.stroke()}
 document.querySelector('.brand img').style.transform='scale('+(1+bass*.08)+')'
}
fetch('tracks.json',{signal:AbortSignal.timeout(12000)}).then(r=>r.json()).then(list=>{if(!Array.isArray(list)||!list.length)throw Error();return init(list)}).catch(e=>{document.body.inert=false;document.querySelector('#panel .heading button').hidden=true;$('panel').oncancel=ev=>ev.preventDefault();const b=panel(T('Не удалось открыть медиатеку','Library unavailable'));btn(b,T('Повторить','Retry'),()=>location.reload())});
