/* Carro da troca: aviso na tela inicial para receber o seminovo ligado à venda.
   O banco cria o seminovo "a receber" sozinho quando a venda (competência a partir de 12/2026) tem placa de troca
   (planilha ou Dealernet). Quem recebe de praxe é o vendedor; gerente, Allan, Alex e Levy também podem. */
'use strict';
(function(){
 const RECEBE=['gerente','allan','alex','vendedor','entregador'];
 const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toUpperCase();
 function meuNome(){try{return norm(operacional.identidade().nome).split(/\s+/)[0];}catch{return '';}}
 function lista(){
  const r=role();if(!RECEBE.includes(r)||typeof db==='undefined')return [];
  const todos=(db.vuOrders||[]).filter(o=>o.status==='pedido'&&o.pedido);
  if(r!=='vendedor')return todos;
  const eu=meuNome();if(!eu)return [];
  return todos.filter(o=>norm(o.seller).split(/\s+/)[0]===eu);
 }
 function html(itens){
  const vendedor=role()==='vendedor';
  const linhas=itens.map(o=>`<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid #e5e7eb;flex-wrap:wrap">
   <div style="min-width:0"><b style="font-size:17px;letter-spacing:.5px">${esc(o.plate)}</b>${o.needsData?'':' · '+esc(o.model)}<br>
   <small>${o.client?esc(o.client)+' · ':''}pedido ${esc(o.pedido)}${!vendedor&&o.seller?' · '+esc(o.seller):''}</small></div>
   <button type="button" class="primary" style="padding:10px 16px;font-weight:700" onclick="AzzTroca.receber('${esc(o.plate)}')">Receber e conferir</button></div>`).join('');
  return `<section class="card" id="azzTrocaCard" style="border-left:5px solid #f59e0b;margin-bottom:12px">
   <h3 style="margin:0 0 4px">🔁 ${itens.length===1?'Carro da troca para receber':itens.length+' carros da troca para receber'}</h3>
   <small class="muted">Quando o cliente chegar com o carro: confira os itens, tire as fotos e confirme. Ele vai para o estoque como recebido, com nota pendente.</small>
   ${linhas}</section>`;
 }
 let pondo=false;
 function colocar(){
  if(pondo)return;const app=document.getElementById('app');if(!app)return;
  const velho=document.getElementById('azzTrocaCard');
  if(typeof tab==='undefined'||tab!=='inicio'){velho?.remove();return;}
  const itens=lista();
  if(!itens.length){velho?.remove();return;}
  const novo=html(itens);
  if(velho&&velho.dataset.sig===novo)return;
  pondo=true;
  try{velho?.remove();app.insertAdjacentHTML('afterbegin',novo);document.getElementById('azzTrocaCard').dataset.sig=novo;}
  finally{pondo=false;}
 }
 function receber(placa){
  if(typeof AzzTradeIn==='undefined')return msg('Atualize a página e tente de novo.');
  AzzTradeIn.load(placa);
  setTimeout(()=>document.querySelector('.tradeInPage')?.scrollIntoView({behavior:'smooth',block:'start'}),50);
 }
 const paginaTroca=seminovoTrocaPage;seminovoTrocaPage=function(){const h=paginaTroca.apply(this,arguments);return ['vendedor','entregador'].includes(role())?`<button type="button" class="secondary" style="margin-bottom:10px" onclick="go('inicio')">← Voltar ao início</button>`+h:h;};
 const anterior=draw;draw=function(){anterior.apply(this,arguments);colocar();};
 const app=document.getElementById('app');
 if(app&&window.MutationObserver)new MutationObserver(()=>{if(!pondo&&!document.getElementById('azzTrocaCard'))colocar();}).observe(app,{childList:true});
 setInterval(colocar,4000);
 window.AzzTroca={receber,atualizar:colocar};
})();
