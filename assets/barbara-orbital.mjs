// Bárbara · Iconic — approved orbital, visual 4.1 (2026-11-30).
// Shell, disc and fog are independent of speech. Only the orange nucleus reacts.
let sharedSprites=null, sharedShellSprites=null;
const instances=new WeakMap();
export function mountBarbara(canvas, options={}) {
  if (!(canvas instanceof HTMLCanvasElement)) throw new TypeError('A canvas is required');
  if (instances.has(canvas)) return instances.get(canvas);
  const root=canvas,ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx) return {setSpeechLevel(){},destroy(){},get talk(){return 0},set talk(v){}};
  let speechLevel=0,speechTarget=0,speechPeak=0,destroyed=false,raf=0,renderAt=0,small=false;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Bárbara: partículas azul oceano, ciano e branco em uma elipse tridimensional, com disco orbital e núcleo laranja.');
  const TAU=Math.PI*2, N=960, reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduced.matches, visible=false, clock=.8, last=0, frame=0, seed=72931;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const smooth=v=>v*v*(3-2*v);
  const palette=[
    [0,[19,44,124]],[.14,[47,99,241]],[.29,[45,215,247]],
    [.43,[255,140,48]],[.54,[255,83,8]],[.69,[255,250,240]],
    [.81,[15,29,80]],[.91,[3,7,22]],[1,[19,44,124]]
  ];
  const oceanFloor=[36,107,209];
  const shellPalette=[[0,oceanFloor],[.32,[53,213,242]],[.58,[245,253,255]],[.80,[53,213,242]],[1,oceanFloor]];
  function shellRGB(v,sat=1){
    v=((v%1)+1)%1;let i=0;while(i<shellPalette.length-2&&v>shellPalette[i+1][0])i++;
    const [a,c]=shellPalette[i],[b,d]=shellPalette[i+1],f=smooth((v-a)/(b-a));
    const rgb=c.map((x,j)=>x+(d[j]-x)*f),gray=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
    return rgb.map((x,j)=>Math.round(clamp(gray+(x-gray)*sat,oceanFloor[j],255)));
  }
  function rgbAt(v,sat=1){
    v=((v%1)+1)%1;let i=0;while(i<palette.length-2&&v>palette[i+1][0])i++;
    const [a,c]=palette[i],[b,d]=palette[i+1],f=smooth((v-a)/(b-a));
    const rgb=c.map((x,j)=>x+(d[j]-x)*f),gray=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
    return rgb.map(x=>Math.round(clamp(gray+(x-gray)*sat,0,255)));
  }
  function color(v,alpha=1,sat=1){const c=rgbAt(v,sat);return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;}
  function makeSprite(c,solid=false){
    const s=document.createElement('canvas');s.width=s.height=48;const g=s.getContext('2d');
    const [r,b,k]=c;
    let grad=g.createRadialGradient(24,24,0,24,24,24);
    grad.addColorStop(0,`rgba(${r},${b},${k},.28)`);
    grad.addColorStop(.38,`rgba(${r},${b},${k},.045)`);grad.addColorStop(1,`rgba(${r},${b},${k},0)`);
    g.fillStyle=grad;g.fillRect(0,0,48,48);
    grad=g.createRadialGradient(21.5,21,0,24,24,9);
    grad.addColorStop(0,`rgb(${Math.round(r*.81+48)},${Math.round(b*.81+48)},${Math.round(k*.81+48)})`);
    grad.addColorStop(.74,`rgb(${r},${b},${k})`);
    const edge=solid?c.map((x,j)=>Math.max(oceanFloor[j],Math.round(x*.93))):c.map(x=>Math.round(x*.72));
    grad.addColorStop(1,`rgb(${edge[0]},${edge[1]},${edge[2]})`);
    g.fillStyle=grad;g.beginPath();g.arc(24,24,9,0,TAU);g.fill();return s;
  }
  if (!sharedSprites) sharedSprites=Array.from({length:5},(_,bank)=>Array.from({length:160},(_,i)=>makeSprite(rgbAt(i/160,.84+bank*.09))));
  if (!sharedShellSprites) sharedShellSprites=Array.from({length:5},(_,bank)=>Array.from({length:160},(_,i)=>makeSprite(shellRGB(i/160,.84+bank*.09),true)));
  const sprites=sharedSprites, shellSprites=sharedShellSprites;
  const gold=Math.PI*(3-Math.sqrt(5));
  const dots=Array.from({length:N},(_,i)=>{
    const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*gold;
    return {id:i,x:Math.cos(a)*r,y,z:Math.sin(a)*r,phase:rand()*TAU,cycle:5.4+rand()*3.7,offset:rand(),size:.80+rand()*.4};
  });
  const satellites=Array.from({length:64},(_,i)=>({r:142+Math.pow(i/63,.85)*134,phase:rand()*TAU,period:.72+rand()*.9,tail:.38+rand()*.68,size:.48+rand()*.52,offset:rand()}));
  const dust=Array.from({length:1400},()=>({r:134+rand()*143,angle:rand()*TAU,phase:rand(),size:.32+rand()*.48,speed:1.7+rand()*2.3,lift:(rand()-.5)*10}));
  function project(x,y,z,focal=375){const scale=focal/(focal-z);return {x:320+x*scale,y:320+y*scale,z,scale};}
  function glow(x,y,r,stops){const g=ctx.createRadialGradient(x,y,0,x,y,r);for(const [a,c]of stops)g.addColorStop(a,c);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
  function orbitPoint(a,r,t){
    const tilt=-.30+.035*Math.sin(t*.35),X=Math.cos(a)*r,Y=Math.sin(a)*r*.24,Z=Math.sin(a)*r*.96;
    return project(X*Math.cos(tilt)-Y*Math.sin(tilt),X*Math.sin(tilt)+Y*Math.cos(tilt),Z,850);
  }
  function draw(){
    const t=clock, pulse=speechLevel, R=96;
    ctx.setTransform(canvas.width/640,0,0,canvas.height/640,0,0);ctx.clearRect(0,0,640,640);
    const yaw=t*TAU/13.7,pitch=.20+.12*Math.sin(t*.62),roll=-.16;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    const objects=[];let first=null, lowSize=10, highSize=0, near=0,far=0;
    for(const p of dots){
      const wave=.66*Math.sin(p.y*4.5+p.z*2.3-t*1.75)+.34*Math.sin(p.x*3.8-p.y*2.1+p.z*3.2+t*1.1);
      const ripple=1+.105*wave;
      const x1=p.x*cy+p.z*sy,z1=-p.x*sy+p.z*cy;
      const y1=p.y*cx-z1*sx,z2=p.y*sx+z1*cx;
      const X=x1*R*ripple*1.30,Y=y1*R*ripple*.77,Z=z2*R*ripple*.95;
      const pos=project(X*cr-Y*sr,X*sr+Y*cr,Z);
      const depth=clamp((z2+1)/2);
      const phase=(t/7.3+p.y*.35+p.z*.22+p.x*.22+p.offset*.20+2)%1;
      // Every shell particle cycles ocean blue → cyan → white. Its body remains opaque, including at the back.
      const life=.5-.5*Math.cos(phase*TAU);
      const local=.5+.5*Math.sin(t*1.4+p.y*4+p.x*2);
      const radius=(.76+1.06*Math.pow(depth,1.2))*p.size*pos.scale*(.65+life*.43+.12*local);
      const alpha=1;
      const sat=(.5+.5*Math.sin(p.y*3+p.z*2+t*.75));
      const particle={kind:'particle',...pos,radius,alpha,phase,sprite:shellSprites[Math.min(4,Math.floor(sat*5))][Math.floor(phase*160)%160]};
      objects.push(particle);if(p.id===0)first={phase:+phase.toFixed(3),radius:+radius.toFixed(3),alpha,rgb:shellRGB(phase),z:+Z.toFixed(2)};
      lowSize=Math.min(lowSize,radius);highSize=Math.max(highSize,radius);if(Z>0)near++;else far++;
    }
    // Fast micro-moons leave curved, dissipating trails in one tilted disc, never complete drawn rings.
    for(const m of satellites){
      const a=t*TAU/m.period+m.phase,phase=(t/3.8+m.offset)%1,head=orbitPoint(a,m.r,t);
      for(let j=0;j<12;j++){
        const f=j/12,p1=orbitPoint(a-m.tail*(1-f),m.r,t),p2=orbitPoint(a-m.tail*(1-(j+1)/12),m.r,t);
        const depth=clamp((p1.z/277+1)/2);
        objects.push({kind:'trail',z:(p1.z+p2.z)/2,p1,p2,width:.35+depth*.42,alpha:(.045+.40*Math.pow(f,1.6))*(.40+.60*depth),phase:(phase-.1*(1-f)+1)%1});
      }
      objects.push({kind:'satellite',...head,radius:m.size*head.scale,alpha:.6+.4*clamp((head.z/277+1)/2),phase});
    }
    for(const d of dust){const pos=orbitPoint(d.angle+t*d.speed,d.r,t);pos.y+=d.lift;objects.push({kind:'dust',...pos,radius:d.size*pos.scale,phase:(t/6+d.phase)%1,alpha:.34+.44*clamp((pos.z/277+1)/2)});}
    objects.sort((a,b)=>a.z-b.z);
    ctx.globalCompositeOperation='lighter';
    // The former circular cloud is compressed into the disc plane.
    ctx.save();ctx.translate(320,320);ctx.rotate(-.30);ctx.scale(1,.29);
    glow(0,0,294,[[0,'rgba(255,243,217,0)'],[.35,'rgba(21,46,114,.025)'],[.48,'rgba(46,113,234,.16)'],[.68,'rgba(255,117,36,.17)'],[.87,'rgba(65,137,231,.13)'],[1,'rgba(10,19,52,0)']]);ctx.restore();
    // A soft inner cloud joins the neon-orange center to the approved outer disc.
    ctx.save();ctx.translate(320,320);ctx.rotate(-.30);ctx.scale(1,.42);
    glow(0,0,171,[[0,'rgba(255,113,8,.22)'],[.18,'rgba(255,133,27,.15)'],[.45,'rgba(103,211,255,.11)'],[.74,'rgba(49,133,225,.065)'],[1,'rgba(36,107,209,0)']]);
    ctx.restore();
    function render(o){
      ctx.globalAlpha=o.alpha;
      if(o.kind==='particle'){const r=o.radius*2.65;ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.drawImage(o.sprite,o.x-r,o.y-r,2*r,2*r);ctx.globalCompositeOperation='lighter';}
      else if(o.kind==='trail'){ctx.lineWidth=o.width;ctx.strokeStyle=color(o.phase);ctx.beginPath();ctx.moveTo(o.p1.x,o.p1.y);ctx.lineTo(o.p2.x,o.p2.y);ctx.stroke();}
      else if(o.kind==='dust'){ctx.fillStyle=color(o.phase);ctx.beginPath();ctx.arc(o.x,o.y,o.radius,0,TAU);ctx.fill();}
      else{const r=o.radius*3.1;ctx.drawImage(sprites[4][Math.floor(o.phase*160)%160],o.x-r,o.y-r,2*r,2*r);}
    }
    for(const o of objects)if(o.z<0)render(o);
    ctx.globalAlpha=1;
    glow(320,320,36+pulse*7,[[0,'rgba(255,112,0,.93)'],[.16,'rgba(255,117,5,.72)'],[.4,'rgba(255,102,0,.24)'],[1,'rgba(255,111,8,0)']]);
    for(const o of objects)if(o.z>=0)render(o);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    glow(320,320,13+pulse*3,[[0,'rgba(255,138,10,1)'],[.35,'rgba(255,112,0,1)'],[.60,'rgba(255,97,0,.98)'],[1,'rgba(255,96,0,0)']]);
    root.dataset.frame=String(++frame);root.dataset.time=t.toFixed(3);
    root.dataset.particleSample=JSON.stringify(first);
    root.dataset.sizeRange=JSON.stringify([+lowSize.toFixed(2),+highSize.toFixed(2)]);
    root.dataset.layers=JSON.stringify({near,far,microMoons:satellites.length,dust:dust.length,discRadius:277,bodyEquatorialRadius:125});
    root.dataset.shellOpacity='1';root.dataset.shellColorFloor='#246bd1';root.dataset.core='neon-orange';
    root.dataset.bodyRadius='96';root.dataset.fogIntensity='.22';
    speechPeak=Math.max(speechPeak,speechLevel);root.dataset.speechPeak=speechPeak.toFixed(3);root.dataset.speechLevel=speechLevel.toFixed(3);root.dataset.speechMode=speechTarget>0?'voice':'idle';
    root.dataset.version='4.1-production';
  }
  function setSpeechLevel(value) {
    speechTarget=Number.isFinite(Number(value))?clamp(Number(value)):0;
    if(paused||small){speechLevel=speechTarget;draw();}
  }
  function resize(){
    const rect=canvas.getBoundingClientRect(),w=rect.width;
    if(!w)return;
    const dpr=Math.min(devicePixelRatio||1,2);
    const next=Math.max(1,Math.round(w*dpr));
    if(canvas.width!==next||canvas.height!==next){canvas.width=canvas.height=next;}
    // Small marks retain the approved geometry without many competing animation loops.
    small=options.animate===false||(options.animate!==true&&w<=88);
    draw();
  }
  function onSpeech(event){const data=event.detail||{};setSpeechLevel(data.speaking===false?0:data.level);}
  function onMotion(event){paused=event.matches;last=0;draw();}
  function onVisibility(){last=0;}
  const ro=new ResizeObserver(resize),io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=0;},{threshold:.01});
  ro.observe(canvas);io.observe(canvas);
  root.addEventListener('barbara:speech-level',onSpeech);
  reduced.addEventListener('change',onMotion);
  document.addEventListener('visibilitychange',onVisibility);
  function loop(ts){
    if(destroyed)return;
    if(visible&&!document.hidden&&!paused&&!small){
      if(last)clock+=Math.min((ts-last)/1000,.05);
      speechLevel+=(speechTarget-speechLevel)*.18;
      if(speechLevel<.001)speechLevel=0;
      if(ts-renderAt>=1000/40){draw();renderAt=ts;}
    }
    last=ts;raf=requestAnimationFrame(loop);
  }
  const api={
    setSpeechLevel,
    get talk(){return speechTarget},set talk(value){setSpeechLevel(value)},
    get state(){return speechTarget>0?'speaking':'idle'},set state(value){if(['idle','off','error','closed'].includes(value))setSpeechLevel(0)},
    get frame(){return frame},
    destroy(){destroyed=true;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();root.removeEventListener('barbara:speech-level',onSpeech);reduced.removeEventListener('change',onMotion);document.removeEventListener('visibilitychange',onVisibility);instances.delete(canvas);}
  };
  instances.set(canvas,api);resize();raf=requestAnimationFrame(loop);return api;
}
export default mountBarbara;
