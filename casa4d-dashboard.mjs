import * as T from './casa4d-view/vendor/three.module.js';
import {OrbitControls} from './casa4d-view/vendor/OrbitControls.js';
import {buildProjectScene} from './casa4d-view/project-scene.mjs';
import {listFloors} from './casa4d-view/geometry-scene.mjs';
import {modelHouse} from './casa4d-view/demo.mjs';
import {prepareCommand,confirmCommand} from './casa4d-view/control.mjs';
export async function mountCasa4D({root,profile,request=api}){
 const e=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text)n.textContent=text;Object.assign(n,attrs);return n;};
 root.replaceChildren();root.classList.add('pal-casa4d');
 const css=e('style');css.textContent=`.pal-casa4d{color:#F4F4F7;background:#0A0A0C;padding:18px;border-radius:24px}.pal-casa4d .c4-floors button[aria-selected=true]{border-color:#C8FF00;color:#C8FF00}.pal-casa4d button,.pal-casa4d a{font:inherit;color:inherit;background:rgba(255,255,255,.035);border:1px solid #ffffff1a;border-radius:14px;padding:10px 16px;cursor:pointer}.pal-casa4d button:focus-visible,.pal-casa4d a:focus-visible{outline:2px solid #70eaff}.pal-casa4d button:disabled{opacity:.45;cursor:default}.pal-casa4d .c4-toolbar{display:flex;gap:8px;flex-wrap:wrap}.pal-casa4d .c4-stage{height:480px;min-height:320px;position:relative;overflow:hidden;border:1px solid #ffffff1a;border-radius:24px;margin:16px 0;background:#111318}.pal-casa4d canvas{display:block;width:100%;height:100%;touch-action:none}.pal-casa4d .c4-detail{background:rgba(255,255,255,.035);border:1px solid #ffffff1a;border-radius:24px;padding:18px;backdrop-filter:blur(18px)}.pal-casa4d .c4-status{color:#A4A4AE}.pal-casa4d .c4-tip{position:absolute;top:12px;left:12px;max-width:80%;padding:8px 12px;background:#0a0a0cdd;border-radius:14px;pointer-events:none}.pal-casa4d iframe{width:100%;height:780px;border:0;border-radius:24px}@media(max-width:600px){.pal-casa4d .c4-stage{height:360px}.pal-casa4d{padding:12px}}`;
 root.append(css);const status=e('p','Carregando…',{className:'c4-status'});root.append(status);
 let disposed=false,scene,renderer,controls,observer,frame,group,context=null,project,states={},full=profile?.plano==='Full';
 const cleanup=()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();controls?.dispose();scene?.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});renderer?.dispose();root.replaceChildren();};
 const toolbar=e('div',null,{className:'c4-toolbar'});root.append(toolbar);
 if(profile?.test_mode&&profile?.capabilities?.catalog===false){status.textContent='Nenhuma planta ou casa conectada nesta conta de teste.';return {destroy:cleanup};}
 function editor(){let wrap=root.querySelector('.c4-editor');if(wrap){wrap.hidden=!wrap.hidden;return;}wrap=e('section',null,{className:'c4-editor'});wrap.append(e('h3','Configurar Casa 4D'),e('p','Anexe sua planta, confira os nomes dos cômodos e veja sua casa em volume.'));const iframe=e('iframe',null,{src:'/app-barbara/casa4d/?configurar=1',title:'Editor autenticado Casa 4D',loading:'lazy'});wrap.append(iframe);root.append(wrap);}
 try{
  if(!profile)profile=await request('/barbara/api/ia/perfil');full=profile?.plano==='Full';
  if(full){context=await request('/barbara/api/casa4d/context');const result=await request('/barbara/api/casa4d/project');project=result.project;if(!project){status.textContent='Sua Casa 4D está pronta para configurar.';toolbar.append(e('a','Configurar no onboarding',{href:'/app-barbara/onboarding/?retomar=casa4d'}));return {destroy:cleanup};}project={...project,catalog:context.catalog};try{states=(await request('/barbara/api/casa4d/devices/states')).states||{};}catch{states={};}}
  else project=modelHouse();
 }catch(err){status.textContent='Não foi possível abrir sua Casa 4D: '+err.message;return {destroy:cleanup};}
 status.textContent=full?'Sua planta cadastrada · estados somente quando confirmados pela casa':'Casa modelo fictícia · prévia do plano Top · nenhum dispositivo real';
 if(!full)toolbar.append(e('a','Liberar no plano Top',{href:'/app-barbara/onboarding/'}));
 if(full){const edit=e('button','Enviar ou editar planta',{type:'button'});edit.onclick=editor;toolbar.append(edit);}
 const stage=e('div',null,{className:'c4-stage'}),tip=e('div','Arraste para girar. Toque num aparelho para ver ações.',{className:'c4-tip'});stage.append(tip);root.append(stage);
 const detail=e('section',null,{className:'c4-detail'});detail.setAttribute('aria-live','polite');root.append(detail);
 async function action(device,action,value){
  const adapter=(path,method,body)=>request(path,{method,body});
  try{const prepared=await prepareCommand(adapter,{deviceId:device.id,action,value});detail.replaceChildren(e('h3',device.name),e('p','Confirme esta ação na sua casa.'));const yes=e('button','Confirmar ação',{type:'button'}),no=e('button','Cancelar',{type:'button'});yes.onclick=async()=>{yes.disabled=true;try{const result=await confirmCommand(adapter,prepared);if(!result.confirmed)throw new Error('Estado final não confirmado.');states[device.id]=result.state;show(device.id);}catch(err){detail.append(e('p',err.message));}};no.onclick=()=>show(device.id);detail.append(yes,no);}catch(err){detail.append(e('p',err.message));}
 }
 function show(id){const device=project.catalog.find(d=>d.id===id);if(!device)return;const state=states[id];detail.replaceChildren(e('h3',device.name),e('p',!full?'Exemplo da casa modelo.':state?.available?'Estado observado: '+state.status:'Estado desconhecido; não há confirmação do aparelho.'));
  const actions=device.kind==='climate'?[['Ligar','on'],['Desligar','off'],['Ajustar para 23 °C','temperature',23]]:device.kind==='scene'?[['Ativar cena','activate']]:[['Ligar','on'],['Desligar','off']];
  for(const [label,command,value] of actions){const button=e('button',label,{type:'button',disabled:!full||context?.controlsAvailable!==true});button.onclick=()=>action(device,command,value);detail.append(button);}detail.append(e('p',full?'Uma ação exige confirmação antes do envio.':'Prévia: as ações não são executadas.'));
 }
 const deviceList=e('div',null,{className:'c4-toolbar'});for(const d of project.catalog){const b=e('button',d.name,{type:'button'});b.onclick=()=>show(d.id);deviceList.append(b);}root.append(deviceList);
 try{
  renderer=new T.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.outputColorSpace=T.SRGBColorSpace;stage.prepend(renderer.domElement);
  scene=new T.Scene();scene.background=new T.Color('#111318');scene.add(new T.HemisphereLight(0xf3eddf,0x484f46,2.1));const sun=new T.DirectionalLight(0xfff2d8,3);sun.position.set(8,12,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
  const floors=listFloors(project);let floor=floors[0]||null;
  const disposeGroup=g=>g?.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});
  const built=buildProjectScene(T,project,{floor});group=built.group;scene.add(group);const box=new T.Box3().setFromObject(group),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());let span=Math.max(size.x,size.z,5);
  const camera=new T.PerspectiveCamera(42,1,.1,200);camera.position.set(center.x+span*.8,span*1.05,center.z+span*.9);controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(center);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.48;controls.minDistance=span*.4;controls.maxDistance=span*3;
  const top=e('button','Vista de cima',{type:'button'}),angled=e('button','Perspectiva',{type:'button'});top.onclick=()=>camera.position.set(center.x,.01+span*1.5,center.z+.01);angled.onclick=()=>camera.position.set(center.x+span*.8,span*1.05,center.z+span*.9);toolbar.append(top,angled);
  if(floors.length>1){
   // Uma aba por pavimento lido na planta; a cena é refeita só com aquele andar.
   const tabs=e('div',null,{className:'c4-toolbar c4-floors'});tabs.setAttribute('role','tablist');
   const select=name=>{floor=name;scene.remove(group);disposeGroup(group);group=buildProjectScene(T,project,{floor}).group;scene.add(group);const b=new T.Box3().setFromObject(group);b.getCenter(center);b.getSize(size);span=Math.max(size.x,size.z,5);controls.target.copy(center);camera.position.set(center.x+span*.8,span*1.05,center.z+span*.9);controls.minDistance=span*.4;controls.maxDistance=span*3;for(const t of tabs.children)t.setAttribute('aria-selected',String(t.dataset.floor===name));};
   for(const name of floors){const t=e('button',name,{type:'button'});t.dataset.floor=name;t.setAttribute('role','tab');t.setAttribute('aria-selected',String(name===floor));t.onclick=()=>select(name);tabs.append(t);}
   root.insertBefore(tabs,stage);
  }
  const ray=new T.Raycaster(),pointer=new T.Vector2();function pointAt(ev){const rect=renderer.domElement.getBoundingClientRect();pointer.set((ev.clientX-rect.left)/rect.width*2-1,-(ev.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);const f=ray.intersectObject(group,true).find(x=>x.object.userData.automationPoint);return f?.object.userData||null;}
  function hit(ev){const rect=renderer.domElement.getBoundingClientRect();pointer.set((ev.clientX-rect.left)/rect.width*2-1,-(ev.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);for(const found of ray.intersectObject(group,true)){let object=found.object;while(object){if(object.userData.catalogId)return object.userData.catalogId;object=object.parent;}}return null;}
  renderer.domElement.addEventListener('pointermove',ev=>{const id=hit(ev),d=project.catalog.find(d=>d.id===id);const ap=d?null:pointAt(ev);tip.textContent=d?d.name+' · toque para ações':ap?`${ap.descricao}${ap.comodo?' · '+ap.comodo:''} · ${ap.origem==='planta'?'desenhado na planta':'sugestão da IA'}`:'Arraste para girar. Toque num aparelho para ver ações.';});renderer.domElement.addEventListener('click',ev=>{const id=hit(ev);if(id)show(id);});
  observer=new ResizeObserver(()=>{const width=stage.clientWidth,height=stage.clientHeight;if(width&&height){renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}});observer.observe(stage);
  function draw(){if(disposed)return;frame=requestAnimationFrame(draw);if(root.getClientRects().length){controls.update();renderer.render(scene,camera);}}draw();
  detail.append(e('p','Selecione um aparelho na planta ou na lista.'));
 }catch(err){stage.replaceChildren(e('p','Visualização 3D indisponível: '+err.message));if(full)editor();}
 return {destroy:cleanup};
}
async function api(path,{method='GET',body}={}){const r=await fetch(path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});const j=await r.json();if(!r.ok)throw Error(j.error||'Falha de carregamento');return j;}
