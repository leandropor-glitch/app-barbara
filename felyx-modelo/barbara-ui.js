/* Elementos da Barbara dentro da disposição do Felyx: planeta, abas com ícone e Receitas. */
(function(){
 'use strict';
 function abas(){
  var nav=document.querySelector('.appTabs');if(!nav||nav.dataset.barbara)return;nav.dataset.barbara='1';
  var rot={home:['◉','Barbara iA'],dashboard:['▦','Dashboard'],rooms:['⌂','Ambientes']};
  nav.querySelectorAll('[data-tab-target]').forEach(function(b){var r=rot[b.dataset.tabTarget];if(r){b.innerHTML='<b aria-hidden="true">'+r[0]+'</b><span>'+r[1]+'</span>';b.setAttribute('aria-label',r[1]);}});
  var rooms=nav.querySelector('[data-tab-target="rooms"]');
  var rec=document.createElement('button');rec.type='button';rec.setAttribute('role','tab');rec.dataset.tabTarget='receitas';rec.setAttribute('aria-selected','false');rec.setAttribute('aria-label','Receitas');
  rec.innerHTML='<b aria-hidden="true">♨</b><span>Receitas</span>';
  rec.addEventListener('click',function(){var hud=document.getElementById('hud');hud.dataset.tab='receitas';nav.querySelectorAll('[data-tab-target]').forEach(function(x){x.setAttribute('aria-selected',x===rec?'true':'false');});montarReceitas();});
  nav.insertBefore(rec,rooms);
 }
 function montarReceitas(){
  var box=document.getElementById('barbaraReceitas');
  if(!box){box=document.createElement('section');box.id='barbaraReceitas';box.setAttribute('aria-label','Receitas');document.getElementById('hud').appendChild(box);}
  if(box.dataset.montado)return;box.dataset.montado='1';
  var sec=document.createElement('section');sec.dataset.view='receitas';sec.className='view';box.appendChild(sec);
  if(!document.getElementById('barbaraReceitasCss')){var l=document.createElement('link');l.id='barbaraReceitasCss';l.rel='stylesheet';l.href='/app-barbara/receitas.css?v=recipes20261202';document.head.appendChild(l);}
  Promise.all([import('/app-barbara/receitas.mjs?v=recipes20261202'),window.BarbaraVoz?Promise.resolve(window.BarbaraVoz):Promise.resolve(null)]).then(function(r){
   var voz=r[1]||{};r[0].mountRecipes({local:!voz.requestRecipeExplanation,requestExplanation:voz.requestRecipeExplanation,stopExplanation:voz.stopRecipeExplanation||function(){}});
  }).catch(function(){});
 }
 function planeta(){
  var face=document.querySelector('.face');if(!face||document.getElementById('barbaraPlaneta'))return;
  var c=document.createElement('canvas');c.id='barbaraPlaneta';c.setAttribute('aria-hidden','true');face.appendChild(c);
  import('/app-barbara/assets/barbara-orbital.mjs').then(function(m){try{window.barbaraPlaneta=m.mountBarbara(c,{});}catch(e){}}).catch(function(){});
 }
 function pronto(){abas();planeta();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pronto);else pronto();
})();
