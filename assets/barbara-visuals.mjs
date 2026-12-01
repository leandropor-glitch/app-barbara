import {mountBarbara} from './barbara-orbital.mjs';
const instances=[];
for(const canvas of document.querySelectorAll('[data-barbara-orbital]')){
  if(canvas.dataset.barbaraMounted)continue;
  canvas.dataset.barbaraMounted='true';instances.push(mountBarbara(canvas));
}
const hero=document.getElementById('eyeHero');
if(hero){const canvas=document.createElement('canvas');canvas.className='barbara-hero';canvas.setAttribute('aria-hidden','true');hero.replaceChildren(canvas);instances.push(mountBarbara(canvas));}
addEventListener('pagehide',()=>instances.forEach(instance=>instance.destroy()),{once:true});
