import './inicio.js?v=final20261201';
import {LiveSession} from './voice-runtime/live.mjs?v=final20261201';
import {confirmCommand, actionLabel} from './voice-runtime/control.mjs';

const mic = document.getElementById('dashboardMic');
const status = document.getElementById('dashboardVoiceStatus');
const eye = window.barbaraDashboardOrbital;
const labels = {pensando:'Preparando a conversa…', ouvindo:'Ouvindo…', falando:'Respondendo…', erro:'A conversa encontrou um problema.'};
const routes = new Set(['/barbara/api/ia/token', '/barbara/api/ia/ferramenta','/barbara/api/ia/contexto', '/barbara/api/ia/comando']);
let session;
let confirmation;

async function api(path, method = 'GET', body) {
  if (!routes.has(path)) throw new Error('Operação indisponível.');
  const response = await fetch(path, {
    method, credentials:'same-origin', cache:'no-store', redirect:'error',
    signal:AbortSignal.timeout(30000),
    ...(body === undefined ? {} : {
      headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
    })
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(response.status === 401 ? 'Entre novamente para conversar.' : 'Não foi possível concluir esta operação.');
    error.code = data.error;
    throw error;
  }
  return data;
}

function stop() {
  const previous = session;
  session = undefined;
  previous?.stop();
  confirmation?.close();
  mic.setAttribute('aria-pressed','false');
  if (eye) { eye.setSpeechLevel(0); }
}

function presentCommand(request, owner) {
  if (session !== owner) return;
  confirmation?.close();
  const dialog = document.createElement('dialog');
  confirmation = dialog;
  const text = document.createElement('p');
  text.textContent = actionLabel(request);
  const yes = document.createElement('button');
  yes.textContent = 'Confirmar ação';
  const no = document.createElement('button');
  no.textContent = 'Cancelar';
  dialog.append(text, yes, no);
  document.body.append(dialog);
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (confirmation === dialog) confirmation = undefined;
  }, {once:true});
  no.onclick = () => dialog.close();
  yes.onclick = async () => {
    yes.disabled = true;
    try {
      const result = await confirmCommand(api, request);
      status.textContent = result.confirmed ? 'Ação confirmada.' : 'O aparelho não confirmou a ação.';
    } catch (error) { status.textContent = error.message; }
    finally { dialog.close(); }
  };
  dialog.showModal();
}

if (mic && status) {
  mic.disabled = true;
  window.palanteerProfile.then(profile => {
    mic.disabled = false;
    mic.addEventListener('click', async () => {
      if (session) {
        stop();
        status.textContent = 'Conversa encerrada.';
        return;
      }
      const current = new LiveSession({
        api, profile,
        onState(value) { if (session === current && labels[value]) status.textContent = labels[value]; },
        onText(text) { if (session === current) status.textContent = text; },
        onLevel(input,output) { if (eye && session === current) eye.setSpeechLevel(output || 0); },
        onClose() {
          if (session === current) {
            stop();
            status.textContent = 'Conversa encerrada.';
          }
        },
        onError(text) { if (!session || session === current) status.textContent = text; },
        onCommand(request) { presentCommand(request,current); }
      });
      session = current;
      mic.setAttribute('aria-pressed','true');
      try { await current.start(true); if(session===current&&current.active)current.text('Cumprimente brevemente em português, apresente-se como Barbara iA e pergunte em que pode ajudar.'); }
      catch (error) { if (!session || session === current) status.textContent = error.message; }
    });
  }).catch(error => {
    const login=error.status===401;
    status.textContent=login?'Entre na sua conta para conversar.':error.status===403?'Seu acesso está indisponível.':'Não foi possível conectar. Toque para tentar novamente.';
    mic.disabled=false;mic.setAttribute('aria-label',login?'Entrar para conversar com Barbara iA':'Tentar conexão novamente');
    mic.addEventListener('click',()=>login?location.assign('/app-barbara/login/'):location.reload());
  });
  window.addEventListener('hashchange', () => {
    if (session && !['','#barbara','#geral','#dashboard'].includes(location.hash)) stop();
  });
  window.addEventListener('pagehide',stop);
}
