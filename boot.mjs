const local=new URL(location.href).searchParams.get('visual')==='1';
if(local) await import('./local-workspace.mjs?v=nucleo20261201');
else {await import('./inicio.js?v=nucleo20261201');await Promise.all([import('./painel.js?v=nucleo20261201'),import('./dashboard-voice.mjs?v=nucleo20261201'),import('./barbara-chat.mjs?v=nucleo20261201')]);}
await import('/app-barbara/assets/barbara-visuals.mjs?v=nucleo20261201');
