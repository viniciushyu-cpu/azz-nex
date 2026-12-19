/* AZZ NEX · Vendas · 📋 Premiação Net Azzurra (só gerente) — 05/12.
   Mesmas colunas que o gerente lança no Net Azzurra (só vendedores):
   1 - EMPLACAMENTO · 2 - PRÊMIO OBJETIVO (faixa carros + seguros) · 4 - VU/TROCA · 6 - E-GVN · TOTAL.
   (SPF, Meta Loja e Lead não são usados na loja.) Conta venda FAT/REFAT com nota no mês (REFAT pela competência). */
'use strict';
(function(){
 const ger=()=>typeof papel==='function'&&papel()==='gerente';
 const EMPLAC={2000:350,1700:250,1400:75};
 const sa=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();
 const reais=n=>(+n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 let FAIXAS=null,aberto=null;
 const mesNota=v=>v.nf_emissao?String(v.nf_emissao).slice(0,7):(v.situacao==='REFAT'?v.competencia:null);
 function dono(v){
  const n=sa(v.vendedor),p=n.split(/\s+/)[0],j=n.replace(/\s+/g,'');
  return (VENDEDORES||[]).find(x=>{const al=[sa(x.nome),...(x.apelidos||[]).map(sa)];return al.includes(n)||al.includes(p)||al.includes(j);});
 }
 function calcular(mes){
  const por=new Map();
  for(const x of VENDEDORES||[])por.set(x.nome,{nome:x.nome,vendas:[]});
  for(const v of VENDAS){if(v.cancelada_em||!['FAT','REFAT'].includes(v.situacao)||mesNota(v)!==mes)continue;const d=dono(v);if(!d)continue;por.get(d.nome).vendas.push(v);}
  return [...por.values()].map(r=>({...r,...detalhe(r.vendas)})).sort((a,b)=>a.nome.localeCompare(b.nome));
 }
 /* 18/12 (gerente): detalhe para a planilha do escritório — pedido por pedido (emplacamento, carro na troca com placa, E-GVN com o cliente) */
 const temTr=v=>window.temTroca?temTroca(v):trocaOk(v.vu_troca);
 function placaTroca(v){
  const t=sa(v.vu_troca).replace(/[\s-]/g,'');let p=/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(t)?t:'';
  if(!p&&window.DN_PLACA)p=sa(DN_PLACA.get(String(v.pedido))||'').replace(/[\s-]/g,'');
  return p.length===7?p.slice(0,3)+'-'+p.slice(3):p;
 }
 function detalhe(vendas){
  const carros=vendas.length,seguros=vendas.filter(v=>v.seguro_em).length;
  const fx=(FAIXAS||[]).filter(f=>carros>=f.carros&&seguros>=f.seguros).sort((a,b)=>b.premio-a.premio)[0];
  const empL=vendas.filter(v=>EMPLAC[Math.round(+v.valor_emplacamento||0)]).map(v=>({pedido:String(v.pedido||''),valor:EMPLAC[Math.round(+v.valor_emplacamento)]}));
  const trL=vendas.filter(temTr).map(v=>({pedido:String(v.pedido||''),placa:placaTroca(v)}));
  const egL=vendas.filter(v=>v.egvn_em).map(v=>({pedido:String(v.pedido||''),cliente:sa(v.cliente).split(/\s+/)[0]||''}));
  const emp=empL.reduce((t,x)=>t+x.valor,0),troca=trL.length*200,egvn=egL.length*150,obj=fx?+fx.premio:0;
  return {carros,seguros,emp,obj,troca,egvn,total:emp+obj+troca+egvn,empL,trL,egL};
 }
 window.AzzPremiacao={detalhe,faixas:async()=>{if(!FAIXAS){try{FAIXAS=(await api('vendas_premiacao_faixas?select=carros,seguros,premio'))||[];}catch{FAIXAS=[];}}return FAIXAS;}};
 let ENVIOS={},ENV_MES='';
 async function carregarEnvios(){try{const l=await api('rpc/azz_premiacao_envios_ver',{method:'POST',body:{p_competencia:month}})||[];ENVIOS={};for(const e of l)ENVIOS[e.vendedor]=e;ENV_MES=month;}catch{ENVIOS={};}}
 const quando=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
 const mudou=(e,r)=>e&&(+e.dados.total!==r.total||+e.dados.carros!==r.carros);
 const vendInfo=nome=>(VENDEDORES||[]).find(x=>x.nome===nome)||{};
 async function abrir(){
  if(!FAIXAS){try{FAIXAS=(await api('vendas_premiacao_faixas?select=carros,seguros,premio'))||[];}catch{FAIXAS=[];}}
  let d=document.getElementById('dlgNet');
  if(!d){d=document.createElement('dialog');d.id='dlgNet';document.body.appendChild(d);
   d.addEventListener('click',async e=>{
    if(e.target===d||e.target.closest('[data-netx]'))return d.close();
    if(e.target.closest('[data-netp]'))return imprimir();
    if(e.target.closest('[data-netxls]'))return planilha();
    const r=e.target.closest('[data-netv]');if(r){aberto=aberto===r.dataset.netv?null:r.dataset.netv;return pintar();}
    const t=e.target.closest('[data-netm]');if(t){const v=VENDAS.find(x=>x.id===t.dataset.id);if(!v)return;const campo=t.dataset.netm==='seguro'?'seguro_em':'egvn_em';t.disabled=true;
     try{const x=await api('rpc/azz_vendas_premiacao_marcar',{method:'POST',body:{p_venda:v.id,p_item:t.dataset.netm,p_marcar:!v[campo]}});v.seguro_em=x.seguro_em;v.egvn_em=x.egvn_em;}catch(err){aviso('Não salvou: '+err.message,true);}pintar();}
   });}
  await carregarEnvios();pintar();if(!d.open)d.showModal();
 }
 function tabela(rows,comDetalhe){
  const tot=k=>rows.reduce((t,r)=>t+r[k],0);
  return `<table class="netTab"><thead><tr><th class="l">Vendedor</th><th>Carros</th><th>Seguros</th><th>1 - EMPLACAMENTO</th><th>2 - PRÊMIO OBJETIVO</th><th>4 - VU/TROCA</th><th>6 - E-GVN</th><th class="t">TOTAL</th>${comDetalhe?'<th class="l">Vendedor enviou?</th>':''}</tr></thead><tbody>
   ${rows.map(r=>`<tr ${comDetalhe?`data-netv="${esc(r.nome)}" class="clic ${aberto===r.nome?'on':''}"`:''}><td class="l"><b>${esc(r.nome)}</b>${comDetalhe?` <small>${aberto===r.nome?'▲':'▼'}</small>`:''}</td><td>${r.carros}</td><td>${r.seguros}</td><td>${reais(r.emp)}</td><td>${reais(r.obj)}</td><td>${reais(r.troca)}</td><td>${reais(r.egvn)}</td><td class="t">${reais(r.total)}</td>${comDetalhe?`<td class="l">${ENVIOS[r.nome]?(mudou(ENVIOS[r.nome],r)?`<span style="color:#b45309">⚠ enviou ${quando(ENVIOS[r.nome].enviado_em)} (R$ ${reais(ENVIOS[r.nome].dados.total)}) — mudou depois</span>`:`<span style="color:#15803d">✅ ${quando(ENVIOS[r.nome].enviado_em)}</span>`):'<span style="color:#94a3b8">⏳ ainda não</span>'}</td>`:''}</tr>
    ${comDetalhe&&aberto===r.nome?`<tr class="det"><td colspan="9">${r.vendas.length?r.vendas.map(v=>`<div class="netV"><span><b>${esc(v.cliente||'')}</b> · ${esc(v.modelo||'')} · pedido ${esc(v.pedido||'')} · ${v.nf_numero?'NF '+esc(v.nf_numero)+' '+esc(String(v.nf_emissao||'').slice(8,10)+'/'+String(v.nf_emissao||'').slice(5,7)):'REFAT'}${(window.temTroca?temTroca(v):trocaOk(v.vu_troca))?' · 🔁 troca':''}${EMPLAC[Math.round(+v.valor_emplacamento||0)]?' · 🪪 emplac. '+(+v.valor_emplacamento).toLocaleString('pt-BR'):''}</span>
      <span><button class="pmBt ${v.seguro_em?'on':''}" data-netm="seguro" data-id="${v.id}">${v.seguro_em?'✅':'☐'} Seguro</button> <button class="pmBt ${v.egvn_em?'on':''}" data-netm="egvn" data-id="${v.id}">${v.egvn_em?'✅':'☐'} E-GVN</button></span></div>`).join(''):'<p class="sub">Nenhuma venda faturada no mês.</p>'}</td></tr>`:''}`).join('')}
   </tbody><tfoot><tr><td class="l">TOTAL</td><td>${tot('carros')}</td><td>${tot('seguros')}</td><td>${reais(tot('emp'))}</td><td>${reais(tot('obj'))}</td><td>${reais(tot('troca'))}</td><td>${reais(tot('egvn'))}</td><td class="t">${reais(tot('total'))}</td>${comDetalhe?'<td></td>':''}</tr></tfoot></table>`;
 }
 function pintar(){
  const d=document.getElementById('dlgNet');if(!d)return;
  const rows=calcular(month);
  d.innerHTML=`<div class="dlg-head"><h2>📋 Premiação Net Azzurra · ${esc(labelMonth(month))}</h2><span><button class="btn" data-netxls>📥 Planilha do escritório</button> <button class="btn" data-netp>🖨 Imprimir</button> <button class="mini" data-netx>Fechar</button></span></div>
   <div class="netCorpo"><p class="sub">Mesmas colunas do Net Azzurra. Conta a venda <b>faturada no mês</b> (data da nota; REFAT pelo mês da venda). Seguro e E-GVN são marcados pelo vendedor (ou por você aqui). Toque no vendedor para ver as vendas.</p>
   ${tabela(rows,true)}
   <p class="sub" style="margin-top:8px">🧑‍💼 <b>Seu E-GVN (gerente)</b>: ${rows.reduce((t,r)=>t+r.egL.length,0)} E-GVN dos vendedores × R$ ${EGVN_GER} = <b>R$ ${reais(rows.reduce((t,r)=>t+r.egL.length,0)*EGVN_GER)}</b> · ${rows.filter(r=>ENVIOS[r.nome]).length} de ${rows.length} vendedores já enviaram.</p>
   <p class="sub" style="margin-top:8px">Prêmio objetivo: ${(FAIXAS||[]).sort((a,b)=>a.premio-b.premio).map(f=>`${f.carros} carros + ${f.seguros} seg. = R$ ${(+f.premio).toLocaleString('pt-BR')}`).join(' · ')} · Troca R$ 200 · E-GVN R$ 150 · Emplacamento 2.000→350 · 1.700→250 · 1.400→75</p></div>`;
 }
 function imprimir(){
  const rows=calcular(month);
  const w=window.open('','_blank');if(!w)return aviso('Libere as janelas para imprimir.',true);
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Premiação ${esc(labelMonth(month))}</title><style>body{font-family:Arial,sans-serif;margin:18px;color:#111}h1{font-size:18px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #999;padding:6px 8px;text-align:right}th{background:#e8f0ec}.l{text-align:left}.t{font-weight:bold;background:#f1f5f2}tfoot td{font-weight:bold;background:#f1f5f2}@page{size:A4 landscape;margin:12mm}</style></head><body><h1>Premiação · Renault Azzurra Caxias · ${esc(labelMonth(month))}</h1>${tabela(rows,false)}<p style="font-size:11px;color:#555">Gerado pelo AZZ NEX em ${new Date().toLocaleString('pt-BR')}</p></body></html>`);
  w.document.close();w.focus();setTimeout(()=>w.print(),300);
 }
 /* 18/12 (gerente): planilha do escritório no mesmo modelo dele (PLANILHA_MODELO_PREMIAÇÃO_MENSAL): Pagamento · Prêmio objetivo ·
    Emplacamento Vendas · Vu na troca · EGVN Garantia Estendida · Meta Loja. Gerente E-GVN = nº de E-GVN dos vendedores × EGVN_GER (gerente 18/12: R$ 30). */
 const EGVN_GER=30;
 /* 19/12 (gerente: "precisa ser igual a que te mandei, mesmo formato"): usa o modelo dele (lib/modelo-premiacao.xlsx, a planilha original
    sem os dados) e só preenche as células → mesmas abas, bordas, cores, larguras e impressão em 1 página. ExcelJS em lib/exceljs.min.js. */
 const carregar=src=>new Promise((ok,er)=>{const sc=document.createElement('script');sc.src=src;sc.onload=ok;sc.onerror=()=>er(new Error('não carregou '+src));document.head.appendChild(sc);});
 async function planilha(){
  try{if(!window.ExcelJS)await carregar('lib/exceljs.min.js?v=440');if(!window.AzzPremXlsx)await carregar('premiacao-xlsx.js?v=20261219-a');}catch(e){return aviso(e.message,true);}
  const MES=['JANEIRO','FEVEREIRO','MARÇO','ABRIL','MAIO','JUNHO','JULHO','AGOSTO','SETEMBRO','OUTUBRO','NOVEMBRO','DEZEMBRO'];
  const mi=+month.slice(5,7)-1,rot=MES[mi]+'/'+month.slice(0,4);
  const rows=calcular(month).sort((a,b)=>(vendInfo(a.nome).ordem_planilha||99)-(vendInfo(b.nome).ordem_planilha||99));
  const vend=rows.map(r=>{const i=vendInfo(r.nome);return {nome:i.nome_planilha||i.nome_completo||r.nome,mat:i.matricula||'',obj:r.obj,emp:r.emp,troca:r.troca,egvn:r.egvn,total:r.total,carros:r.carros,seguros:r.seguros,
   empL:r.empL.map(x=>x.pedido),trL:r.trL.map(x=>(x.pedido+' '+x.placa).trim()),egL:r.egL.map(x=>(x.pedido+' '+x.cliente).trim())};});
  const egGer=rows.reduce((t,r)=>t+r.egL.length,0)*EGVN_GER;
  try{
   const modelo=await (await fetch('lib/modelo-premiacao.xlsx?v=20261219-a')).arrayBuffer();
   const buf=await AzzPremXlsx.gerar(ExcelJS,modelo,{rot,d1:new Date(Date.UTC(+month.slice(0,4),mi,1)),egGer,vend});
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
   a.download='PLANILHA PREMIACAO MENSAL '+MES[mi]+' '+month.slice(0,4)+' - CAXIAS.xlsx';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
  }catch(e){return aviso('Não gerou a planilha: '+e.message,true);}
  const falt=rows.filter(r=>r.total>0&&!ENVIOS[r.nome]).map(r=>r.nome);
  aviso('📥 Planilha baixada no modelo do escritório.'+(falt.length?' Atenção: ainda não enviaram: '+falt.join(', ')+'.':' Todos os vendedores enviaram.'));
 }
 function botao(){
  const l=document.getElementById('btnLancar');if(!l)return;
  let b=document.getElementById('btnNet');
  if(!b){b=document.createElement('button');b.id='btnNet';b.className='btn';b.type='button';b.textContent='📋 Premiação';b.onclick=abrir;l.before(b);}
  b.hidden=!ger();
 }
 setInterval(botao,1500);
 const st=document.createElement('style');st.textContent=`
 #dlgNet{width:min(1100px,97vw);max-height:92vh;padding:0;border:0;border-radius:16px}#dlgNet .dlg-head{display:flex;justify-content:space-between;align-items:center}
 .netCorpo{padding:12px 20px 20px;overflow:auto;max-height:calc(92vh - 70px)}
 .netTab{width:100%;border-collapse:collapse;font-size:13px}.netTab th,.netTab td{padding:8px;border-bottom:1px solid #e4e9f1;text-align:right;white-space:nowrap}
 .netTab th{background:#b9d6c6;color:#16324f;font-size:11px}.netTab .l{text-align:left}.netTab .t{background:#e3f1e8;font-weight:800}
 .netTab tr.clic{cursor:pointer}.netTab tr.clic:hover,.netTab tr.on{background:#f5f8ff}.netTab tfoot td{font-weight:900;background:#f1f5f9}
 .netTab tr.det td{background:#fafbfc;text-align:left;white-space:normal}.netV{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px dashed #e4e9f1;flex-wrap:wrap}
 .pmBt{border:1px solid #cfd7e6;background:#fff;border-radius:9px;padding:4px 9px;font:inherit;font-weight:700;font-size:12px;cursor:pointer}.pmBt.on{background:#dcfce7;border-color:#16a34a;color:#166534}`;
 document.head.appendChild(st);
})();
