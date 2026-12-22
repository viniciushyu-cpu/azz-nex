/* AZZ NEX · 📋 Minhas pendências (gerente, pedido de 06/12: "um quadro com as informações pendentes que eu devo fazer").
   Fica no topo da tela inicial do gerente. Dados: RPC azz_gerente_pendencias (só gerente).
   Grupos: HOMES (48 h+ / a abrir / aguardando aprovação), prêmio para lançar / solicitado, roleta não girada,
   planilha incompleta, carro sem classificação, cobrar galpão e troca (7+ dias), entrega hoje/amanhã não liberada.
   Bônus NÃO entra (é interno). Tocar no grupo mostra a lista; "Abrir" leva à tela certa. */
'use strict';
(function(){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let dados=null,quando=0,buscando=false;const abertos=new Set();
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 const ehGerente=()=>typeof role==='function'&&role()==='gerente';
 async function buscar(){
  if(buscando||!ehGerente())return;buscando=true;
  try{const s=sessao();if(!s?.access_token)return;
   const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/azz_gerente_pendencias',{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:'{}'});
   if(r.ok){dados=await r.json();quando=Date.now();}
  }catch{}finally{buscando=false;}
  pintar();
 }
 const COR={vermelho:['#fdecec','#b91c1c'],amarelo:['#fff4d6','#8a5a00'],azul:['#e8eefc','#2758df']};
 function html(){
  const gs=dados||[];const total=gs.reduce((t,g)=>t+(g.itens||[]).length,0);
  if(!gs.length)return `<div class="pdTit">📋 Minhas pendências <span class="pdOk">✓ tudo em dia</span></div>`;
  return `<div class="pdTit">📋 Minhas pendências <b>${total}</b><small>toque para ver</small></div>`+gs.map(g=>{
   const [bg,fg]=COR[g.cor]||COR.azul,ab=abertos.has(g.k);
   return `<div class="pdG"><button type="button" class="pdL" data-pd="${esc(g.k)}"><span class="pdN" style="background:${bg};color:${fg}">${g.itens.length}</span><span class="pdT">${esc(g.titulo)}</span><span class="pdS">${ab?'▲':'▼'}</span></button>
    ${ab?`<div class="pdI">${g.itens.map(i=>`<div>• ${esc(i)}</div>`).join('')}<button type="button" class="pdA" data-pd-abre="${esc(g.abre)}">Abrir ${g.abre==='vendas'?'Vendas':g.abre==='entregas'?'Entregas':g.abre==='estoque'?'Estoque':g.abre==='malote'?'📦 Malotes':g.abre==='pastinha'?'📁 Pastinha 0 km':'quadro A receber'} ▸</button></div>`:''}</div>`;}).join('');
 }
 function pintar(){
  if(!ehGerente()||typeof tab!=='undefined'&&tab!=='inicio'){document.getElementById('azzPend')?.remove();return;}
  const app=document.getElementById('app');if(!app||!dados&&dados!==null)return;
  const ancora=document.getElementById('azzAReceber')||app.querySelector('.compactQueues');if(!ancora)return;
  let box=document.getElementById('azzPend');
  if(!box){box=document.createElement('section');box.id='azzPend';}
  if(box.nextElementSibling!==ancora)ancora.parentNode.insertBefore(box,ancora);
  if(dados===null){box.hidden=true;return;}box.hidden=false;
  const h=html();if(box.__h!==h){box.innerHTML=h;box.__h=h;}
 }
 document.addEventListener('click',e=>{
  const l=e.target.closest('[data-pd]');if(l){const k=l.dataset.pd;abertos.has(k)?abertos.delete(k):abertos.add(k);pintar();return;}
  const a=e.target.closest('[data-pd-abre]');if(!a)return;const d=a.dataset.pdAbre;
  if(d==='malote'||d==='pastinha')return window.AzzTailaneHub?.abrir(d);
  if(d==='vendas')window.AzzVendas?.abrir();else if(d==='entregas')window.AzzEntregas?.abrir();else if(d==='estoque'&&typeof go==='function')go('estoque');
  else document.getElementById('azzAReceber')?.scrollIntoView({behavior:'smooth',block:'start'});
 });
 if(!document.getElementById('azzPendCss')){const c=document.createElement('style');c.id='azzPendCss';c.textContent=
  '#azzPend,#azzAReceber{grid-column:1/-1}#azzPend{background:#fff;border:1px solid #dfe5ee;border-left:6px solid #b91c1c;border-radius:16px;padding:12px 16px;margin:0 0 14px}#azzPend[hidden]{display:none}'+
  '.pdTit{font-size:18px;font-weight:900;color:#14202e;display:flex;align-items:center;gap:8px;margin-bottom:6px}.pdTit b{background:#b91c1c;color:#fff;border-radius:999px;padding:1px 10px;font-size:15px}.pdTit small{color:#6b7a90;font-weight:600;font-size:12px}.pdOk{color:#166534;font-size:14px;font-weight:800}'+
  '.pdG{border-top:1px solid #eef1f5}.pdL{display:flex;align-items:center;gap:10px;width:100%;background:none;border:0;padding:9px 0;cursor:pointer;text-align:left;font:inherit}'+
  '.pdN{min-width:30px;text-align:center;border-radius:999px;padding:3px 8px;font-weight:900;font-size:15px}.pdT{flex:1;font-weight:700;color:#14202e;font-size:15px}.pdS{color:#6b7a90;font-size:12px}'+
  '.pdI{padding:0 0 10px 40px;color:#33475e;font-size:14px;line-height:1.6}.pdA{margin-top:6px;border:0;background:#0b3aa8;color:#fff;font-weight:800;border-radius:10px;padding:7px 12px;cursor:pointer}';
  document.head.appendChild(c);}
 if(typeof draw==='function'){const ant=draw;draw=function(){ant.apply(this,arguments);pintar();if(Date.now()-quando>60000)buscar();};}
 setInterval(()=>{if(document.getElementById('azzPend')||ehGerente())buscar();},90000);
 setTimeout(buscar,1800);
 window.addEventListener('azz-troca-recebida',()=>setTimeout(buscar,800));
 window.AzzPendencias={atualizar:buscar};
})();
