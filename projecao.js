/* AZZ NEX · 📈 Projeção do mês (gerente, 18/12: "projeção de venda em relação aos faturados, na minha tela e no resultado:
   tantas vendas em relação ao fim do mês e vendas diárias, quanto vou atingir").
   Dados: RPC azz_projecao_mes (vendas por competência; dias de venda = seg–sáb, dias de faturar = seg–sex, sem domingo/feriado).
   Tela inicial do gerente: quadro acima das pendências. No Vendas (Painel) o mesmo texto é montado por window.AzzProjecao.html(). */
'use strict';
(function(){
 const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
 const n1=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
 /* 19/12 (gerente): "os caminhos — onde devo seguir pra cobrar" (só gerente recebe p.caminho) */
 const escH=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function caminho(p){const g=(p&&p.caminho)||[];if(!g.length)return '';
  return `<div class="pjCam"><div class="pjCamT">🎯 Onde cobrar para chegar na meta</div>${g.map(x=>`<div class="pjCamG"><b>${escH(x.titulo)} <span>${x.itens.length}</span></b>${x.itens.map(i=>`<div>• ${escH(i)}</div>`).join('')}</div>`).join('')}</div>`;}
 function html(p){
  if(!p||!p.mes)return '';
  const mes=MES[+p.mes.slice(5,7)-1],acabou=!p.dias_fat_restantes&&!p.dias_venda_restantes;
  const meta=p.meta,pf=p.proj_faturados,pv=p.proj_vendidos;
  let status='';
  if(meta){
   if(p.faturados>=meta)status=`<div class="pjSt ok">🎉 Meta de ${meta} já batida (${p.faturados} faturados)${acabou?'':` — no ritmo fecha com ~${pf}`}.</div>`;
   else if(acabou)status=`<div class="pjSt nao">Mês fechado: ${p.faturados} de ${meta} faturados.</div>`;
   else if(pf>=meta)status=`<div class="pjSt ok">✅ No ritmo atual <b>bate a meta</b> (~${pf} de ${meta}). Faltam ${p.falta_meta} faturados em ${p.dias_fat_restantes} dias úteis = <b>${n1(p.precisa_fat_dia)} por dia</b> (hoje faz ${n1(p.media_fat_dia)}/dia).</div>`;
   else status=`<div class="pjSt nao">⚠ No ritmo atual <b>não bate a meta</b> (~${pf} de ${meta}, faltariam ${meta-pf}). Precisa faturar <b>${n1(p.precisa_fat_dia)} por dia</b> nos ${p.dias_fat_restantes} dias úteis que faltam (hoje faz ${n1(p.media_fat_dia)}/dia).</div>`;
  }
  return `<div class="pjTit">📈 Projeção de ${mes}${acabou?' (mês encerrado)':''}</div>
   <div class="pjGrid">
    <div><b>${p.vendidos}</b><small>vendas até agora</small></div>
    <div><b>${n1(p.media_vendas_dia)}</b><small>vendas por dia<br>(${p.dias_venda_passados} de ${p.dias_venda_total} dias, seg–sáb)</small></div>
    <div class="pjF"><b>~${pv??'—'}</b><small>vendas no fim do mês</small></div>
    <div><b>${p.faturados}</b><small>faturados até agora</small></div>
    <div><b>${n1(p.media_fat_dia)}</b><small>faturados por dia<br>(${p.dias_fat_passados} de ${p.dias_fat_total} dias úteis)</small></div>
    <div class="pjF"><b>~${pf??'—'}</b><small>faturados no fim do mês${meta?` · meta ${meta}`:''}</small></div>
   </div>${status}${caminho(p)}<div class="pjNota">Sem contar domingos e feriados${p.feriados?` (${p.feriados})`:''}. Sábado conta só para venda (não fatura).</div>`;
 }
 const CSS='.pjTit{font-size:17px;font-weight:900;color:#14202e;margin-bottom:8px}.pjGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}'+
  '.pjGrid>div{background:#f5f8fc;border-radius:12px;padding:8px 10px}.pjGrid b{display:block;font-size:24px;font-weight:900;color:#14202e;line-height:1.1}'+
  '.pjGrid small{color:#5b6b80;font-size:12px;line-height:1.3}.pjGrid .pjF{background:#e8f0fe}.pjGrid .pjF b{color:#1d4ed8}'+
  '.pjSt{margin-top:8px;font-size:14px;font-weight:600;border-radius:10px;padding:8px 10px}.pjSt.ok{background:#dcfce7;color:#14532d}.pjSt.nao{background:#fff4d6;color:#7a4b00}'+
  '.pjCam{margin-top:10px;border-top:1px solid #e4e9f1;padding-top:8px}.pjCamT{font-weight:900;color:#14202e;margin-bottom:4px}.pjCamG{margin:6px 0;font-size:13.5px;color:#33475e;line-height:1.5}.pjCamG b{display:block;color:#14202e;font-size:14px}.pjCamG b span{background:#1d4ed8;color:#fff;border-radius:999px;padding:0 7px;font-size:12px;margin-left:4px}'+
  '.pjNota{margin-top:6px;color:#6b7a90;font-size:12px}'+
  '@media(max-width:700px){.pjGrid{grid-template-columns:repeat(2,1fr)}}';
 window.AzzProjecao={html,css:CSS};
 if(!document.getElementById('azzProjCss')){const c=document.createElement('style');c.id='azzProjCss';c.textContent=CSS+
  '#azzProj{grid-column:1/-1;background:#fff;border:1px solid #dfe5ee;border-left:6px solid #1d4ed8;border-radius:16px;padding:12px 16px;margin:0 0 14px}#azzProj[hidden]{display:none}';document.head.appendChild(c);}
 /* ---- tela inicial do gerente (AZZ NEX) ---- */
 if(typeof AZZ_CONFIG==='undefined')return;
 let dados=null,quando=0,buscando=false;
 const ehGerente=()=>typeof role==='function'&&role()==='gerente';
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function buscar(){
  if(buscando||!ehGerente())return;buscando=true;
  try{const s=sessao();if(!s?.access_token)return;
   const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/azz_projecao_mes',{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:'{}'});
   if(r.ok){dados=await r.json();quando=Date.now();}
  }catch{}finally{buscando=false;}
  pintar();
 }
 function pintar(){
  if(!ehGerente()||typeof tab!=='undefined'&&tab!=='inicio'){document.getElementById('azzProj')?.remove();return;}
  const app=document.getElementById('app');if(!app||!dados)return;
  const ancora=document.getElementById('azzPend')||document.getElementById('azzAReceber')||app.querySelector('.compactQueues');if(!ancora)return;
  let box=document.getElementById('azzProj');if(!box){box=document.createElement('section');box.id='azzProj';}
  if(box.nextElementSibling!==ancora)ancora.parentNode.insertBefore(box,ancora);
  const h=html(dados);if(box.__h!==h){box.innerHTML=h;box.__h=h;}
 }
 if(typeof draw==='function'){const ant=draw;draw=function(){ant.apply(this,arguments);pintar();if(Date.now()-quando>120000)buscar();};}
 setInterval(()=>{if(ehGerente())buscar();},300000);
 setTimeout(buscar,2200);
})();
