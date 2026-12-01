'use strict';
// Prévia explícita: carregar com ?layout=preview. O layout da base não é alterado.
if(new URLSearchParams(location.search).get('layout')==='preview'){

 const paths={seminovo_troca:'M3 13l2-7h14l2 7v6H3z M3 13h18 M6 16h2 M16 16h2 M8 3h8',inicio:'M3 10 12 3l9 7v11H3z M9 21v-8h6v8',pedidos:'M9 4h6 M8 3H5v18h14V3h-3 M8 9h8 M8 13h8 M8 17h5',receber:'M12 3v12 M7 10l5 5 5-5 M4 15v6h16v-6',complementar:'M4 4h10v4 M4 4v16h16V10 M9 15l9-9 3 3-9 9-4 1z',saida:'M12 21V9 M7 14l5-5 5 5 M4 9V3h16v6',estoque:'M3 13l2-7h14l2 7v6H3z M3 13h18 M6 19v2 M18 19v2 M6 16h2 M16 16h2',agenda:'M5 5h14v16H5z M8 3v4 M16 3v4 M5 10h14 M8 14h2 M14 14h2',preparacao:'M14 4l6 6-9 9-6-6z M4 20h16 M12 6l6 6',allan:'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2',entrega:'M4 8h16v13H4z M3 5h18v4H3z M12 5v16 M12 5C3 6 7-3 12 5 M12 5c9 1 5-8 0 0',clientes:'M16 21v-3a4 4 0 0 0-8 0v3 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M21 21v-3a4 4 0 0 0-3-4 M4 14a4 4 0 0 0-3 4v3',historico:'M4 21V3h16v18z M8 17v-4 M12 17V8 M16 17v-7'};
 const icon=key=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]||paths.inicio}"/></svg>`;
 const baseHome=home;
 home=function(){
  const tpl=document.createElement('template');tpl.innerHTML=baseHome();
  for(const b of tpl.content.querySelectorAll('.grid button')){
   const key=b.getAttribute('onclick')?.match(/go\('([^']+)'/)[1]||'inicio';
   const parts=b.innerHTML.split(/<br\s*\/?>/i);const label=parts[0].replace(/^[^\p{L}]+/u,'').trim();
   b.innerHTML=`<span class="statTop"><span>${label}</span>${icon(key)}</span><strong class="statValue">${parts[1]||'Acessar'}</strong><span class="statFoot">${key==='estoque'?'Ver estoque':key==='complementar'?'Conferir cadastros':key==='agenda'?'Ver agenda':key==='clientes'?'Ver carteira':'Ver preparação'} <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg></span>`;
  }
  if(window.AzzWorkflow)return tpl.innerHTML;
  return `<section class="dashboardIntro"><div><div class="eyebrow">AZZURRA RENAULT CAXIAS</div><h1>Visão geral da operação.</h1><p>Acompanhe os veículos e o que precisa da sua atenção.</p></div><p class="dashboardDate">${esc(new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}))}</p></section><section class="dashboardContent">${tpl.innerHTML}</section>`;
 };
 const baseDraw=draw;
 draw=function(){baseDraw();for(const b of document.querySelectorAll('#tabs button')){const key=b.getAttribute('onclick')?.match(/go\('([^']+)'/)[1]||'inicio';const copy=b.cloneNode(true);copy.querySelectorAll('.flowNavBadge').forEach(n=>n.remove());const text=copy.textContent.replace(/^[^\p{L}]+/u,'').replace(/\s*🔔\s*\d+\s*$/u,'');b.innerHTML=icon(key)+'<span>'+esc(text)+'</span>';}window.AzzWorkflow?.decorate();};
 const headerSmall=document.querySelector('header small');if(headerSmall)headerSmall.textContent='Renault Azzurra Caxias • Gestão operacional • Versão web (teste)';
 draw();
}
