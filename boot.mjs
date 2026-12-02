const local=new URL(location.href).searchParams.get('visual')==='1';
if(local) await import('./local-workspace.mjs?v=mobile20261202');
else {await import('./inicio.js?v=final20261201');await Promise.all([import('./painel.js?v=personal20261201'),import('./dashboard-voice.mjs?v=final20261201'),import('./barbara-chat.mjs?v=final20261201')]);}
await import('/app-barbara/assets/barbara-visuals.mjs?v=final20261201');
