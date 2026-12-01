// Bárbara — núcleo e partículas aprovados por Leandro, 01/12/2026.
// Geometria/cores da prévia v2; casas, identidade e serviços não participam do renderer.
const instances=new WeakMap();
const running=new Set();
let sharedRaf=0;
function schedule(){if(!sharedRaf&&running.size)sharedRaf=requestAnimationFrame(tickAll);}
function tickAll(ts){sharedRaf=0;for(const entry of [...running])entry.tick(ts);schedule();}
function removeRunning(entry){running.delete(entry);if(!running.size&&sharedRaf){cancelAnimationFrame(sharedRaf);sharedRaf=0;}}

export function mountBarbara(canvas,options={}){
 if(!(canvas instanceof HTMLCanvasElement))throw new TypeError('A canvas is required');
 if(instances.has(canvas))return instances.get(canvas);
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)return {setSpeechLevel(){},setState(){},resize(){},destroy(){},get talk(){return 0},set talk(_){},get state(){return 'idle'},set state(_){},get frame(){return 0},get destroyed(){return false}};
 let destroyed=false,suspended=false,visible=false,width=0,small=false,frame=0,clock=0,last=0,lastDraw=0;
 let speechLevel=0,speechTarget=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label','Bárbara: núcleo laranja luminoso, bolinhas brancas e órbitas em movimento.');
 const TAU=2*Math.PI,LENGTH=10,N=1080,clamp=v=>Math.max(0,Math.min(1,v));
 let seed=72931;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const gold=Math.PI*(3-Math.sqrt(5));
 const allDots=Array.from({length:N},(_,i)=>{const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*gold;return{x:r*Math.cos(a),y,z:r*Math.sin(a),size:.72+rand()*.48,phase:rand()*TAU,white:rand()>.12}});
 const allMoons=Array.from({length:45},(_,i)=>({r:269+(i%6)*9,phase:rand()*TAU,speed:2+(i%3),size:.7+rand()*1.7,orange:i%3===0}));
 let dots=allDots,moons=allMoons,segments=160,particleScale=1;
 function project(x,y,z,f=920){const s=f/(f-z);return{x:320+x*s,y:320+y*s,z,s}}
 function orbit(a,r,t){const x=Math.cos(a)*r,y=Math.sin(a)*r*.36,z=Math.sin(a)*r*.58,roll=-.48;return project(x*Math.cos(roll)-y*Math.sin(roll),x*Math.sin(roll)+y*Math.cos(roll),z,1300)}
 function halo(x,y,r,stops){const g=ctx.createRadialGradient(x,y,0,x,y,r);for(const [a,c]of stops)g.addColorStop(a,c);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
 function bead(o){ctx.globalAlpha=o.alpha;ctx.shadowBlur=o.r*1.8;ctx.shadowColor=o.white?'#7fcfff':'#00d9ff';ctx.fillStyle=o.white?'#f8fdff':'#21e0ff';ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,TAU);ctx.fill();ctx.shadowBlur=0}
 function draw(t){
  if(destroyed)return;
  t=((t%LENGTH)+LENGTH)%LENGTH;const p=t/LENGTH*TAU;
  ctx.setTransform(canvas.width/640,0,0,canvas.height/640,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,640,640);if(options.background){ctx.fillStyle=options.background;ctx.fillRect(0,0,640,640);}
  halo(320,320,310,[[0,'rgba(255,96,0,.13)'],[.43,'rgba(36,110,175,.05)'],[1,'rgba(0,0,0,0)']]);
  const coreR=88*(1+.025*Math.sin(p*2)+speechLevel*.055),yaw=p,pitch=.18+.035*Math.sin(p),roll=-.48;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  const objects=[];
  for(const d of dots){
   const x1=d.x*cy+d.z*sy,z1=-d.x*sy+d.z*cy,y1=d.y*cx-z1*sx,z2=d.y*sx+z1*cx;
   const ripple=1+.018*Math.sin(d.y*4+d.phase+p*2);
   const X=x1*234*ripple,Y=y1*246*ripple,Z=z2*214*ripple;
   const o=project(X*cr-Y*sr,X*sr+Y*cr,Z);const depth=clamp((z2+1)*.5);
   const radius=(1.30+2.85*Math.pow(depth,1.5))*d.size*o.s*particleScale;
   // A clear opening keeps the orange nucleus legible; particles remain volumetric.
   if(Math.hypot(o.x-320,o.y-320)<coreR+14)continue;
   objects.push({...o,kind:'dot',r:radius,alpha:.52+.48*depth,white:d.white});
  }
  for(let k=0;k<6;k++){
   const r=269+k*9;for(let j=0;j<segments;j++){
    const a=j/segments*TAU,b=(j+1)/segments*TAU,o=orbit(a,r,t),q=orbit(b,r,t);
    objects.push({kind:'line',x:o.x,y:o.y,q,z:(o.z+q.z)/2,orange:k%3===0,alpha:(k%3===0?.55:.22)+.33*clamp((o.z+185)/370),width:k%3===0?1.08:.42});
   }
  }
  for(const m of moons){const a=m.phase+p*m.speed,o=orbit(a,m.r,t);objects.push({...o,kind:'moon',r:m.size*o.s,orange:m.orange,alpha:.72+.28*clamp((o.z+185)/370)})}
  objects.sort((a,b)=>a.z-b.z);
  function render(o){
   if(o.kind==='dot'){bead(o);return}
   ctx.globalAlpha=o.alpha;const c=o.orange?'#ff9b00':'#49ddff';
   if(o.kind==='line'){ctx.lineWidth=o.width;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(o.q.x,o.q.y);ctx.stroke()}
   else{ctx.shadowColor=c;ctx.shadowBlur=o.r*5;ctx.fillStyle=o.orange?'#ffb21a':'#dcfbff';ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,TAU);ctx.fill();ctx.shadowBlur=0}
  }
  for(const o of objects)if(o.z<0)render(o);
  ctx.globalAlpha=1;halo(320,320,coreR*1.82,[[0,'rgba(255,145,0,.82)'],[.47,'rgba(255,91,0,.38)'],[1,'rgba(255,66,0,0)']]);
  const g=ctx.createRadialGradient(306,304,0,320,320,coreR);g.addColorStop(0,'#ffdf12');g.addColorStop(.13,'#ffc000');g.addColorStop(.35,'#ff9900');g.addColorStop(.62,'#ff7800');g.addColorStop(.85,'#ff5f00');g.addColorStop(1,'#ee4700');ctx.fillStyle=g;ctx.beginPath();ctx.arc(320,320,coreR,0,TAU);ctx.fill();ctx.strokeStyle='#ffa000';ctx.lineWidth=1.15;ctx.stroke();
  for(const o of objects)if(o.z>=0)render(o);
  ctx.globalAlpha=1;canvas.dataset.time=t.toFixed(5);canvas.dataset.particles=String(dots.length);canvas.dataset.loop='10';canvas.dataset.frame=String(++frame);canvas.dataset.core='orange-large';canvas.dataset.version='5.0-nucleus';canvas.dataset.speechLevel=speechLevel.toFixed(3);canvas.dataset.speechMode=speechTarget>0?'voice':'idle';
 }


 function eligible(){return !destroyed&&!suspended&&visible&&canvas.isConnected&&!document.hidden&&!reduced.matches&&options.animate!==false&&width>0;}
 const runner={tick(ts){
  if(!eligible()){removeRunning(runner);last=0;return;}
  if(last)clock=(clock+Math.min((ts-last)/1000,.1))%LENGTH;
  last=ts;
  const fps=small?18:30;
  if(!lastDraw||ts-lastDraw>=1000/fps){speechLevel+=(speechTarget-speechLevel)*.18;if(speechLevel<.001)speechLevel=0;draw(clock);lastDraw=ts;}
 }};
 function sync(){
  if(eligible()){if(!running.has(runner)){last=0;lastDraw=0;running.add(runner);}schedule();}
  else{removeRunning(runner);last=0;}
 }
 function resize(){
  if(destroyed)return;
  const rect=canvas.getBoundingClientRect();width=rect.width;
  if(!width){sync();return;}
  const dpr=Math.min(Number(devicePixelRatio)||1,2);
  const pixels=Math.min(1280,Math.max(1,Math.round(width*dpr)));
  if(canvas.width!==pixels||canvas.height!==pixels){canvas.width=canvas.height=pixels;}
  small=width<=120;const step=small?6:width<=240?2:1;
  dots=allDots.filter((_,i)=>i%step===0);moons=small?allMoons.filter((_,i)=>i%3===0):allMoons;
  segments=small?64:160;particleScale=small?1.55:1;
  if(!io)visible=rect.bottom>0&&rect.right>0&&rect.top<innerHeight&&rect.left<innerWidth;
  draw(clock);sync();
 }
 function setSpeechLevel(value){
  if(destroyed)return;
  const number=Number(value);speechTarget=Number.isFinite(number)?clamp(number):0;
  if(!eligible()&&visible&&!suspended){speechLevel=speechTarget;draw(clock);}
 }
 function setState(value){if(['idle','off','error','closed','repouso','erro'].includes(value))setSpeechLevel(0);}
 function onSpeech(event){const d=event.detail||{};setSpeechLevel(d.speaking===false?0:d.level);}
 function onMotion(){last=0;lastDraw=0;if(!destroyed)draw(clock);sync();}
 function onVisibility(){last=0;sync();}
 function onPageHide(event){if(event.persisted){suspended=true;sync();}else destroy();}
 function onPageShow(){if(destroyed)return;suspended=false;last=0;resize();sync();}
 function onWindowResize(){resize();}
 function destroy(){
  if(destroyed)return;destroyed=true;removeRunning(runner);ro?.disconnect();io?.disconnect();
  canvas.removeEventListener('barbara:speech-level',onSpeech);reduced.removeEventListener('change',onMotion);
  document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('pagehide',onPageHide);window.removeEventListener('pageshow',onPageShow);window.removeEventListener('resize',onWindowResize);
  instances.delete(canvas);delete canvas.dataset.barbaraMounted;
 }
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting===true;last=0;sync();},{threshold:.01}):null;
 const api={setSpeechLevel,setState,resize,destroy,get talk(){return speechTarget},set talk(v){setSpeechLevel(v)},get state(){return speechTarget>0?'speaking':'idle'},set state(v){setState(v)},get frame(){return frame},get destroyed(){return destroyed}};
 instances.set(canvas,api);
 canvas.addEventListener('barbara:speech-level',onSpeech);reduced.addEventListener('change',onMotion);
 document.addEventListener('visibilitychange',onVisibility);window.addEventListener('pagehide',onPageHide);window.addEventListener('pageshow',onPageShow);window.addEventListener('resize',onWindowResize);
 ro?.observe(canvas);io?.observe(canvas);resize();return api;
}
export default mountBarbara;
