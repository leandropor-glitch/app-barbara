const local=new URL(location.href).searchParams.get('visual')==='1';
if(local) await import('./local-workspace.mjs?v=1');
else {await import('./inicio.js');await Promise.all([import('./painel.js?v=phone1&refresh=1'),import('./dashboard-voice.mjs?v=refresh1'),import('./barbara-chat.mjs?v=refresh1'),import('/app-barbara/assets/barbara-visuals.mjs')]);}
