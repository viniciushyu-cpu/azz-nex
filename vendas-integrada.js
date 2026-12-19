/* AZZ NEX piloto · módulo Vendas integrado + sessão contínua.
   Não altera as telas da equipe: o botão Vendas aparece só para o gerente. */
'use strict';
(function(){
 /* Vendas abre pelo painel central (Início). */
 const VENDAS_URL=(location.protocol==='file:'?'../AZZ-NEX-Vendas-Piloto.html':'vendas.html')+'?embed=1&t='+Math.floor(Date.now()/600000);   // muda a cada 10 min: o Vendas dentro do painel nunca fica preso numa versão velha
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
  // com Vendas aberto, o menu lateral encolhe (só ícones; abre ao passar o mouse) para a planilha caber sem arrastar
  if(!document.getElementById('azzMenuFinoCss')){const c=document.createElement('style');c.id='azzMenuFinoCss';c.textContent='html.azzMenuFino .tabs{width:62px!important;padding-left:6px!important;padding-right:6px!important;transition:width .15s}html.azzMenuFino .tabs button{font-size:0!important;justify-content:center!important;padding-left:0!important;padding-right:0!important}html.azzMenuFino .tabs button *:not(svg):not(path):not(rect):not(circle):not(line):not(polyline){font-size:0!important}html.azzMenuFino .tabs>*:not(button){display:none!important}html.azzMenuFino .tabs:hover{width:226px!important;box-shadow:8px 0 24px rgba(0,0,0,.25)}html.azzMenuFino .tabs:hover button,html.azzMenuFino .tabs:hover button *{font-size:14px!important;justify-content:flex-start!important;padding-left:10px!important}';document.head.appendChild(c);}
  const fino=document.documentElement.classList.contains('azzMenuFino');
  document.documentElement.classList.toggle('azzMenuFino',!!vendasAberto);
  if(fino!==!!vendasAberto&&vendasAberto){setTimeout(posicionar,30);setTimeout(posicionar,250);}
  if(app)app.hidden=vendasAberto;
  const pode=signedIn&&(PODE_VER_VENDAS.includes(document.getElementById('role')?.value)||window.AzzVendedor?.ehVendedor?.());
  if(!pode&&vendasAberto){vendasAberto=false;if(box)box.hidden=true;if(app)app.hidden=false;}
  // marca no menu lateral: nenhum botão aceso enquanto Vendas está aberto
  document.querySelectorAll('#tabs button').forEach(b=>{if(vendasAberto)b.classList.remove('on');});
  if(!pode||vendasAberto||!app)return;
  if(!document.getElementById('azzVendasBtnCss')){const c=document.createElement('style');c.id='azzVendasBtnCss';c.textContent='#app #azzBarra button.compactNew[data-vendas-topo],#app button.compactNew[data-vendas-topo]{min-height:62px!important;padding:0 30px!important;font-size:21px!important;font-weight:900!important;border-radius:14px!important;background:#0b3aa8!important;box-shadow:0 6px 16px rgba(11,58,168,.35)!important;gap:10px!important}#app button[data-vendas-topo] svg{width:24px;height:24px}';document.head.appendChild(c);}
  // botão no painel central, ao lado de "+ Pedir carro", e nos atalhos de baixo
  const icone='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18 M7 15l4-4 3 3 6-7 M16 7h4v4"/></svg>';
  const topo=app.querySelector('.compactPageHeading .compactNew:not([data-ent-topo]), #azzBarra .compactNew:not([data-ent-topo]):not([data-vendas-topo])');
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
 // vendedor: carro da troca é recebido na janela do AZZ NEX (o Vendas avisa qual placa)
 window.addEventListener('message',e=>{if(e.source!==frame?.contentWindow||e.data?.tipo!=='azz-troca-receber')return;window.AzzTroca?.receber(e.data.placa);});
 window.addEventListener('azz-troca-recebida',()=>{try{frame?.contentWindow?.postMessage({tipo:'azz-atualizar'},'*');}catch{}});
 // vendedor: agendar a entrega dos carros dele abre o agendamento do AZZ NEX (mesma agenda do gerente/Allan/Levy, com bloqueios)
 window.addEventListener('message',e=>{if(e.source!==frame?.contentWindow||e.data?.tipo!=='azz-recarregar')return;try{typeof refreshOperational==='function'&&refreshOperational({force:true});}catch{}}); // 19/12: HOMES aprovado criou pedido → atualiza Receber/Pedidos
 window.addEventListener('message',e=>{if(e.source!==frame?.contentWindow||e.data?.tipo!=='azz-agendar')return;window.AzzEntregas?.agendar(e.data.carro||null);});
 window.addEventListener('message',e=>{if(e.source!==frame?.contentWindow||e.data?.tipo!=='azz-reagendar')return;window.AzzEntregas?.reagendarChassi(e.data.chassi||'');});
 document.addEventListener('azz-entregas-fechou',()=>{try{frame?.contentWindow?.postMessage({tipo:'azz-atualizar'},'*');}catch{}});
 window.AzzVendas={abrir:()=>abrirVendas(),aberto:()=>vendasAberto};

 const drawAnterior=draw;
 draw=function(){const r=drawAnterior.apply(this,arguments);aplicar();return r;};
 const goAnterior=go;
 go=function(t){vendasAberto=false;const r=goAnterior.apply(this,arguments);aplicar();return r;};
 const logoutAnterior=logout;
 logout=async function(){vendasAberto=false;if(frame){frame.remove();frame=null;}aplicar();return logoutAnterior.apply(this,arguments);};

 /* ---------- entrar sozinho se já houver acesso salvo neste computador ---------- */
 async function retomar(){
  const overlay=document.getElementById('loginError');
  if(!operacional.temAcessoSalvo?.()){document.getElementById('azzAbrindo')?.remove();if(overlay)overlay.textContent='Primeiro acesso neste aparelho: entre uma vez e ele fica salvo.';return;}
  let identity=null;
  const splash=document.getElementById('azzAbrindo')||document.createElement('div');
  if(!splash.id){splash.id='azzAbrindo';splash.innerHTML='<div class="azzTexto" style="color:#fff;font:600 17px system-ui">Abrindo o AZZ NEX…</div>';splash.style.cssText='position:fixed;inset:0;z-index:9999;background:#101f36;display:flex;align-items:center;justify-content:center';document.body.appendChild(splash);}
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
