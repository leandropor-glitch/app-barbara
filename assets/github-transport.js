/* GitHub Pages transport: existing Bárbara session, no third-party cookies. */
(()=>{
 'use strict';
 if(location.origin!=='https://leandropor-glitch.github.io'||!location.pathname.startsWith('/app-barbara/'))return;
 const send=window.fetch.bind(window),key='barbara.github.session.v1',origin='https://www.vinciautomacao.com';
 const issuers=new Set(['/barbara/api/conta/entrar','/barbara/api/conta/criar','/barbara/api/conta/entrada']);
 function clear(){try{sessionStorage.removeItem(key)}catch{}}
 function session(){try{const a=JSON.parse(sessionStorage.getItem(key)||'null');if(a&&a.tokenType==='Bearer'&&/^[A-Za-z0-9_-]{32,256}$/.test(a.accessToken)&&Number.isFinite(a.expiresAt)&&a.expiresAt>Date.now()/1000)return a;}catch{}clear();return null;}
 window.fetch=async(input,init={})=>{
  const url=new URL(input instanceof Request?input.url:String(input),location.href);
  if(url.origin!==location.origin||!url.pathname.startsWith('/barbara/api/'))return send(input,init);
  const request=new Request(input instanceof Request?input:url.href,init),headers=new Headers(request.headers),a=session();
  headers.delete('Authorization');if(a)headers.set('Authorization','Bearer '+a.accessToken);
  const issuing=request.method==='POST'&&issuers.has(url.pathname);if(issuing)headers.set('X-Barbara-Session-Mode','bearer');
  const options={method:request.method,headers,credentials:'omit',cache:'no-store',redirect:'error',signal:request.signal};
  if(!['GET','HEAD'].includes(request.method))options.body=await request.arrayBuffer();
  const response=await send(origin+url.pathname+url.search,options);
  if(response.status===401||(url.pathname==='/barbara/api/conta/sair'&&response.ok))clear();
  if(issuing&&response.ok){const data=await response.clone().json(),auth=data.auth;if(!auth||auth.tokenType!=='Bearer'||!/^[A-Za-z0-9_-]{32,256}$/.test(auth.accessToken)||!Number.isFinite(auth.expiresAt)||auth.expiresAt<=Date.now()/1000)throw Error('Não foi possível abrir sua sessão. Tente novamente.');sessionStorage.setItem(key,JSON.stringify(auth));}
  return response;
 };
})();
