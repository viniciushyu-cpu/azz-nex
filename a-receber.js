/* AZZ NEX · "A receber" separado em duas operações (pedido do gerente, 05/12):
   🚚 Galpão (0 km, quem recebe é o Alex) e 🔁 Carro da troca (seminovo, quem recebe e dá baixa é o vendedor).
   Cada carro mostra há quantos dias está aguardando a entrada, para o gerente acompanhar e cobrar.
   Dados: RPC azz_a_receber_painel (galpão: desde o pedido; troca: desde a data da venda). */
'use strict';
(function(){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const VE=['gerente','allan','alex'];
 let dados=null,quando=0,buscando=false;
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function buscar(){
  if(buscando)return;buscando=true;
  try{
   const s=sessao();if(!s?.access_token)return;
   const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/azz_a_receber_painel',{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:'{}'});
   if(r.ok){dados=await r.json();quando=Date.now();}
  }catch{}finally{buscando=false;}
  pintar();
 }
 const cor=d=>d>=7?['#fdecec','#b91c1c']:d>=3?['#fff4d6','#8a5a00']:['#e8f7ee','#166534'];
 const diasTxt=(d,pre)=>`${pre}${d===0?'hoje':d===1?'há 1 dia':'há '+d+' dias'}`;
 function selo(d,pre){const [bg,fg]=cor(d);return `<span class="arSelo" style="background:${bg};color:${fg}">${d>=7?'🚨 ':''}${diasTxt(d,pre)}</span>`;}
 function bloco(tit,sub,itens,linha,vazio,classe){
  const atras=itens.filter(i=>i.dias>=7).length;
  return `<div class="arBloco ${classe}"><div class="arTit"><span>${tit} <b>${itens.length}</b></span>${atras?`<span class="arAtras">${atras} com 7+ dias</span>`:''}</div><small class="arSub">${sub}</small>
   ${itens.length?itens.map(linha).join(''):`<p class="arVazio">${vazio}</p>`}</div>`;
 }
 function html(){
  const g=[...(dados.galpao||[])].sort((a,b)=>b.dias-a.dias),t=[...(dados.troca||[])].sort((a,b)=>b.dias-a.dias);
  const lg=c=>`<div class="arLinha"><div><b>${esc(c.chassi)}</b> · ${esc(c.modelo||'')}${c.cor?' · '+esc(c.cor):''}${c.cliente?`<br><small>${esc(c.cliente)}</small>`:''}</div>${selo(c.dias,'pedido ')}</div>`;
  const lt=c=>`<div class="arLinha"><div><b>${esc(c.placa)}</b><br><small>${esc(c.cliente||'')}${c.modelo&&!/^a informar$/i.test(c.modelo)?' · <b class="arMod">'+esc(c.modelo)+'</b>':''}${c.vendedor?' · <b>'+esc(c.vendedor)+'</b>':''}</small></div><div class="arDir">${selo(c.dias,'vendido ')}<button type="button" class="arBtn" data-ar-troca="${esc(c.placa)}">Receber</button></div></div>`;
  return bloco('🚚 Galpão a receber','0 km pedido ao galpão · quem recebe: Alex',g,lg,'Nenhum carro a caminho do galpão.','arG')+
         bloco('🔁 Troca a receber','Seminovo da troca · quem recebe e dá baixa: o vendedor',t,lt,'Nenhum carro da troca aguardando.','arT');
 }
 function pintar(){
  const box=document.getElementById('azzAReceber');if(!box)return;
  if(!VE.includes(typeof role==='function'?role():'')||!dados){box.hidden=true;return;}
  box.hidden=false;const h=html();if(box.__h!==h){box.innerHTML=h;box.__h=h;}
  document.querySelectorAll('.azzRecVelho').forEach(x=>x.hidden=true);
 }
 if(!document.getElementById('azzARecCss')){const c=document.createElement('style');c.id='azzARecCss';c.textContent=
  '.azzAReceber{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:0 0 14px}.azzAReceber[hidden]{display:none}@media(max-width:820px){.azzAReceber{grid-template-columns:1fr}}'+
  '.arBloco{background:#fff;border:1px solid #dfe5ee;border-radius:16px;padding:14px 16px;border-top:5px solid #2f5fd0}.arBloco.arT{border-top-color:#f59e0b}'+
  '.arTit{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:17px;font-weight:800}.arTit b{font-size:20px}.arAtras{background:#fdecec;color:#b91c1c;font-size:12px;font-weight:800;border-radius:999px;padding:3px 10px}'+
  '.arSub{display:block;color:#6b7a90;margin:2px 0 6px}.arLinha{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #eef1f5}.arLinha small{color:#5b6b80}'+
  '.arDir{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}.arSelo{border-radius:999px;padding:4px 10px;font-size:13px;font-weight:800;white-space:nowrap}'+
  '.arBtn{border:0;background:#f59e0b;color:#fff;font-weight:800;border-radius:10px;padding:7px 12px;cursor:pointer}.arMod{color:#1f3b73}.arVazio{color:#6b7a90;margin:8px 0 0}';
  document.head.appendChild(c);}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-ar-troca]');if(b){e.preventDefault();window.AzzTroca?.receber(b.dataset.arTroca);}});
 window.addEventListener('azz-troca-recebida',()=>setTimeout(buscar,800));
 if(typeof draw==='function'){const ant=draw;draw=function(){ant.apply(this,arguments);pintar();if(Date.now()-quando>60000)buscar();};}
 setInterval(()=>{if(document.getElementById('azzAReceber'))buscar();},60000);
 setTimeout(buscar,1500);
 window.AzzAReceber={atualizar:buscar};
})();
