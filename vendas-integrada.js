/* AZZ NEX piloto · módulo Vendas integrado + sessão contínua.
   Não altera as telas da equipe: o botão Vendas aparece só para o gerente. */
'use strict';
(function(){
 /* Vendas abre pelo painel central (Início). */
 const VENDAS_URL=(location.protocol==='file:'?'../AZZ-NEX-Vendas-Piloto.html':'vendas.html')+'?embed=1';
 const PODE_VER_VENDAS=['gerente'];
 let vendasAberto=false,frame=null,box=null;

 /* ---------- caixa do Vendas (fica fora do #app para não recarregar a cada atualização) ---------- */
 function montarCaixa(){
  if(box)return box;
  box=document.createElement('div');box.id='vendasBox';box.hidden=true;
  box.style.cssText='position:fixed;right:0;bottom:0;background:#fff;z-index:5;border-left:1px solid #d3dbeb';
  document.getElementById('app').after(box);
  window.addEventListener('resize',posicionar);
  return box;
 }
 // Vendas ocupa toda a área ao lado do menu e abaixo do cabeçalho: uma barra de rolagem só
 function posicionar(){
  if(!box)return;
  const header=document.querySelector('header'),tabs=document.getElementById('tabs');
  const topo=header?Math.max(0,header.getBoundingClientRect().bottom):0;
  const lado=tabs&&getComputedStyle(tabs).position==='fixed'&&tabs.offsetWidth?tabs.getBoundingClientRect().right:0;
  box.style.top=topo+'px';box.style.left=lado+'px';
 }
 function enviarSessao(){
  if(!frame?.contentWindow)return;
  let s=null;try{s=JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{}
  if(s)frame.contentWindow.postMessage({tipo:'azz-sessao',sessao:s},'*');
 }
 function abrirVendas(){
  vendasAberto=true;montarCaixa();
  if(!frame){frame=document.createElement('iframe');frame.title='AZZ NEX · Vendas';frame.style.cssText='width:100%;height:100%;border:0;display:block';frame.addEventListener('load',enviarSessao);frame.src=VENDAS_URL;box.appendChild(frame);}
  else enviarSessao();
  window.scrollTo(0,0);aplicar();
 }
 function aplicar(){
  const app=document.getElementById('app');
  if(box){box.hidden=!vendasAberto;if(vendasAberto)posicionar();}
  document.documentElement.style.overflow=vendasAberto?'hidden':'';
  if(app)app.hidden=vendasAberto;
  const pode=signedIn&&PODE_VER_VENDAS.includes(document.getElementById('role')?.value);
  if(!pode&&vendasAberto){vendasAberto=false;if(box)box.hidden=true;if(app)app.hidden=false;}
  // marca no menu lateral: nenhum botão aceso enquanto Vendas está aberto
  document.querySelectorAll('#tabs button').forEach(b=>{if(vendasAberto)b.classList.remove('on');});
  if(!pode||vendasAberto||!app)return;
  // botão no painel central, ao lado de "+ Pedir carro", e nos atalhos de baixo
  const icone='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18 M7 15l4-4 3 3 6-7 M16 7h4v4"/></svg>';
  const topo=app.querySelector('.compactPageHeading .compactNew');
  if(topo&&!app.querySelector('[data-vendas-topo]')){
   const grupo=document.createElement('div');grupo.style.cssText='display:flex;gap:10px;align-items:center;flex-wrap:wrap';
   topo.replaceWith(grupo);
   const v=document.createElement('button');v.type='button';v.className='compactNew';v.dataset.vendasTopo='1';
   v.style.cssText='display:inline-flex;align-items:center;gap:8px';v.innerHTML=icone+'Vendas';v.onclick=abrirVendas;
   grupo.append(v,topo);
  }
  const atalhos=app.querySelector('.compactShortcuts');
  if(atalhos&&!atalhos.querySelector('[data-vendas-atalho]')){
   const a=document.createElement('button');a.type='button';a.dataset.vendasAtalho='1';a.innerHTML=icone+'Vendas';a.onclick=abrirVendas;atalhos.prepend(a);
  }
 }
 // o iframe avisa quando renovar o acesso → guarda para os dois lados
 window.addEventListener('message',e=>{
  if(e.source!==frame?.contentWindow||e.data?.tipo!=='azz-sessao-atualizada')return;
  try{const atual=JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');if(!atual||(e.data.sessao?.expires_at||0)>(atual.expires_at||0))localStorage.setItem('azz-nex-sessao-unica',JSON.stringify(e.data.sessao));}catch{}
 });
 window.addEventListener('azz-sessao',enviarSessao);

 const drawAnterior=draw;
 draw=function(){const r=drawAnterior.apply(this,arguments);aplicar();return r;};
 const goAnterior=go;
 go=function(t){vendasAberto=false;const r=goAnterior.apply(this,arguments);aplicar();return r;};
 const logoutAnterior=logout;
 logout=async function(){vendasAberto=false;if(frame){frame.remove();frame=null;}aplicar();return logoutAnterior.apply(this,arguments);};

 /* ---------- entrar sozinho se já houver acesso salvo neste computador ---------- */
 async function retomar(){
  const overlay=document.getElementById('loginError');
  if(!operacional.temAcessoSalvo?.()){if(overlay)overlay.textContent='Primeiro acesso neste aparelho: entre uma vez e ele fica salvo.';return;}
  let identity=null;
  const splash=document.createElement('div');splash.id='azzAbrindo';
  splash.innerHTML='<div style="font:800 30px system-ui;color:#fff;letter-spacing:.5px">AZZ <span style="color:#8fb0ff">NEX</span></div><div class="gira"></div><div style="font:600 16px system-ui;color:#c8d3e6">Abrindo o AZZ NEX…</div>';
  splash.style.cssText='position:fixed;inset:0;z-index:9999;background:#101f36;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px';
  const st=document.createElement('style');st.textContent='#azzAbrindo .gira{width:42px;height:42px;border-radius:50%;border:4px solid rgba(255,255,255,.2);border-top-color:#8fb0ff;animation:azzg 0.9s linear infinite}@keyframes azzg{to{transform:rotate(360deg)}}';
  document.head.appendChild(st);document.body.appendChild(splash);
  const tirar=()=>{splash.remove();};
  for(let tentativa=1;tentativa<=4;tentativa++){
   if(overlay)overlay.textContent='Abrindo seu acesso salvo…';
   try{identity=await operacional.retomar();break;}
   catch(e){if(!e.temporario||tentativa===4){tirar();if(overlay)overlay.textContent=e.temporario?'Sem internet agora. Seu acesso continua salvo: tente de novo em instantes.':'';return;}await new Promise(r=>setTimeout(r,1500*tentativa));}
  }
  try{
   if(overlay)overlay.textContent='';
   if(!identity){tirar();if(overlay)overlay.textContent='Seu acesso salvo expirou. Entre de novo uma vez.';return;}
   const user=Object.entries(AZZ_CONFIG.users).find(([,u])=>u.role===identity.funcao);
   if(user)document.getElementById('authUser').value=user[0];
   $('role').value=phaseRoles[identity.funcao];
   document.getElementById('identity').textContent=identity.nome+' • '+identity.funcao;
   signedIn=true;formDirty=false;await refreshOperational({force:true});document.body.classList.remove('locked');window.AzzEconomicSync?.start();
   aplicar();tirar();
  }catch(e){tirar();if(overlay)overlay.textContent='Não consegui abrir o acesso salvo ('+(e&&e.message||'erro')+'). Entre com a senha.';try{signedIn=false;}catch{}}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',retomar);else retomar();
})();
