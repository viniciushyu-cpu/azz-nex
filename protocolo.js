/* AZZ NEX · 📮 Documentos enviados ao escritório (21/12, gerente: "caderno de protocolo … o escritório diz não ter recebido").
   Por venda, 3 processos que vão separados para o Escritório Barra:
     📄 Processo de venda (documentos assinados pelo cliente)            — sempre
     🔁 Usado da troca: CRLV + CNH + Declaração de residência (obrigatórios) — some se "venda à vista / sem usado na troca"
     ⛽ GNV: CI/CSV + Selo (obrigatórios)                                   — só se a venda tem GNV
   Cada envio = protocolo numerado (azz_protocolos) + comprovante para imprimir e o escritório assinar. 📒 Caderno = histórico.
   Abre por AzzProtocolo.abrir(): tela da Tailane (painel) e botão no Vendas do gerente. Funciona nas duas páginas. */
'use strict';
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PROC={venda:{ic:'📄',nome:'Processo de venda',itens:[['processo_venda','Processo de venda assinado pelo cliente']]},
  usado:{ic:'🔁',nome:'Usado da troca',itens:[['crlv','CRLV'],['cnh','CNH'],['declaracao','Declaração de residência']]},
  gnv:{ic:'⛽',nome:'GNV',itens:[['ci_csv','CI / CSV'],['selo','Selo GNV']]}};
 PROC.completo={ic:'📮',nome:'Processo completo (grampeado)',itens:[...PROC.venda.itens,...PROC.usado.itens,...PROC.gnv.itens]};   // 21/12: 1 envio só por venda
 const nomeItem=(p,k)=>k==='registro_antigo'?'Enviado antes do sistema (registro antigo)':(PROC[p]?.itens.find(i=>i[0]===k)||[k,k])[1];
 const antigo=id=>Number(id)>=900000;   // 21/12: vendas enviadas antes do protocolo existir (registro antigo, sem data)
 const nProt=id=>antigo(id)?'antes do sistema':'Nº '+String(id).padStart(4,'0');
 const dh=iso=>{if(!iso)return'';const d=new Date(iso);return d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});};
 const dm=iso=>{if(!iso)return'';const d=new Date(iso);return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});};
 const tit=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
 // dias úteis (seg–sex) desde a data da venda
 function uteis(d){if(!d)return 0;const ini=new Date(String(d).slice(0,10)+'T12:00:00'),h=new Date();h.setHours(12,0,0,0);let n=0;for(const x=new Date(ini);x<h;){x.setDate(x.getDate()+1);if(x<=h&&x.getDay()>0&&x.getDay()<6)n++;}return n;}
 async function rpc(n,a){
  if(typeof api==='function'&&typeof SB!=='undefined')return api('rpc/'+n,{method:'POST',body:a||{}});   // vendas.html
  let s=null;try{s=JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{}
  if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');
  const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/'+n,{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify(a||{})});
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}if(!r.ok)throw Error(j?.message||'Não deu certo. Confira a internet e tente de novo.');return j;
 }
 let L=[],CAD=[],aba='enviar',busca='',form=null,ov=null,carregando=false,aviso=null,HIST=null,histQ='',histT=null,histCarr=false;
 const enviado=(v,p)=>(v.envios||[]).find(e=>e.processo===p);
 const envioCompleto=v=>(v.envios||[]).find(e=>e.processo==='completo');
 const completo=v=>!!envioCompleto(v);
 const pendentes=()=>L.filter(v=>!completo(v));
 const atrasada=v=>!completo(v)&&uteis(v.data_venda)>=2;
 const casa=(...xs)=>!busca||xs.some(x=>String(x||'').toUpperCase().includes(busca.toUpperCase()));
 async function carregar(){carregando=true;pintar();try{L=await rpc('azz_protocolo_lista',{p_desde:'2026-12'})||[];if(aba==='caderno')CAD=await rpc('azz_protocolo_caderno',{p_dias:120})||[];}catch(e){aviso={t:e.message,erro:true};}carregando=false;pintar();window.dispatchEvent(new CustomEvent('azz-protocolo',{detail:resumo()}));}
 function resumo(){const p=pendentes();return {pendentes:p.length,atrasadas:p.filter(atrasada).length};}
 // 21/12 gerente: "essas 3 informações podem ser juntas… 1 botão de enviar… vai tudo em 1 processo só grampeado"
 const itensReq=v=>['processo_venda',...(v.sem_usado?[]:['crlv','cnh','declaracao']),...(v.gnv?['ci_csv','selo']:[])];
 function htmlForm(){
  const v=L.find(x=>x.id===form.v);if(!v)return'';
  const req=itensReq(v),ok=req.every(k=>form.itens.has(k));
  const bt=(k,t)=>`<button data-pt="item" data-k="${k}" class="${form.itens.has(k)?'on':''}">${form.itens.has(k)?'✅':'⬜'} ${esc(t)}</button>`;
  return `<div class="ptForm"><h3>📮 Enviar processo · venda ${esc(v.numero)} · ${esc(tit(v.cliente))}</h3>
   <p>Destino: <b>Escritório Barra</b>. Confira o processo grampeado e toque em cada documento que está indo:</p>
   <div class="ptGrupo"><b>📄 Processo de venda</b><div class="ptItens">${bt('processo_venda','Processo de venda assinado pelo cliente')}</div></div>
   <div class="ptGrupo"><b>🔁 Carro na troca</b>${v.vu_placa&&!v.sem_usado?` <span class="ptNa">placa ${esc(v.vu_placa)}</span>`:''}
    <div class="ptItens">${v.sem_usado?`<span class="ptIsento">💵 Venda à vista / sem usado na troca — CRLV, CNH e declaração não são necessários</span><button class="ptLink" data-pt="tem-usado" data-v="${v.id}">tem usado na troca?</button>`
     :bt('crlv','CRLV')+bt('cnh','CNH')+bt('declaracao','Declaração de residência')+`<button class="ptAvista" data-pt="sem-usado" data-v="${v.id}">💵 Venda à vista / sem usado</button>`}</div></div>
   <div class="ptGrupo"><b>⛽ GNV</b><div class="ptItens">${v.gnv?bt('ci_csv','CI / CSV')+bt('selo','Selo GNV')+`<button class="ptLink" data-pt="sem-gnv" data-v="${v.id}">não tem GNV</button>`
     :`<span class="ptNa">Sem GNV</span><button class="ptLink" data-pt="tem-gnv" data-v="${v.id}">➕ tem GNV</button>`}</div></div>
   <input class="ptObs" data-campo="obs" placeholder="Observação (opcional)" value="${esc(form.obs||'')}">
   ${ok?'':`<p class="ptFalta">Para enviar, marque: ${req.filter(k=>!form.itens.has(k)).map(k=>esc(nomeItem('completo',k))).join(', ')}.</p>`}
   <div class="ptBts"><button class="ptPri" data-pt="confirmar" ${ok?'':'disabled'}>📮 Confirmar envio e imprimir comprovante</button><button data-pt="cancelar-form">Cancelar</button></div></div>`;
 }
 function tabelaEnviar(lista){
  if(!lista.length)return `<p class="ptVazio">${busca.trim()?'Nada encontrado com essa busca.':'Nada pendente ✓ — todos os processos foram enviados.'}</p>`;
  return `<div class="ptTabW"><table class="ptTab"><thead><tr><th>Nº</th><th>Cliente</th><th>Vendedor</th><th>Pedido</th><th>Venda</th><th>Carro na troca</th><th>GNV</th><th>Processo para o escritório</th></tr></thead><tbody>${
   lista.map(v=>{const e=envioCompleto(v);return `<tr class="${completo(v)?'ok':atrasada(v)?'atr':''}"><td><b>${esc(v.numero)}</b></td><td><b>${esc(tit(v.cliente))}</b><br><small>${esc(tit(v.modelo||''))}</small></td><td>${esc(tit(v.vendedor||''))}</td><td>${esc(v.pedido||'')}</td>
    <td>${esc(dm(v.data_venda))}${atrasada(v)?'<br><span class="ptAtr">🚨 '+uteis(v.data_venda)+' dias úteis</span>':''}</td>
    <td>${v.sem_usado?'<span class="ptNa">💵 à vista / sem usado</span>':`🔁 ${esc(v.vu_placa||'com troca')}`}</td><td>${v.gnv?'⛽ Sim':'<span class="ptNa">—</span>'}</td>
    <td>${e?`<button class="ptOk" data-pt="comprovante" data-prot="${e.id}" title="Reimprimir comprovante">✅ Enviado ${nProt(e.id)}<small>${antigo(e.id)?'registro antigo · sem data':dh(e.enviado_em)}</small></button>`:`<button class="ptEnv ${atrasada(v)?'atr':''}" data-pt="abrir-envio" data-v="${v.id}">📤 Enviar processo</button>`}</td></tr>`;}).join('')}</tbody></table></div>`;
 }
 function tabelaCaderno(){
  // 21/12 gerente: numerados (Nº 0001…) em cima, mais novo primeiro; registros antigos embaixo
  const l=CAD.filter(c=>casa(c.cliente,c.pedido,c.vendedor,c.vu_placa,String(c.id))).sort((x,y)=>(antigo(x.id)-antigo(y.id))||(y.id-x.id));
  if(!l.length)return `<p class="ptVazio">Nenhum protocolo ainda.</p>`;
  return `<div class="ptTabW"><table class="ptTab"><thead><tr><th>Protocolo</th><th>Enviado em</th><th>Documento</th><th>Itens</th><th>Venda / cliente</th><th>Vendedor</th><th>Quem enviou</th><th></th></tr></thead><tbody>${
   l.map(c=>`<tr class="${c.cancelado_em?'canc':''}"><td><b>${nProt(c.id)}</b></td><td>${antigo(c.id)?'registro antigo · sem data':esc(dh(c.enviado_em))}</td><td>${PROC[c.processo]?.ic||''} ${esc(PROC[c.processo]?.nome||c.processo)}</td>
    <td>${(c.itens||[]).map(k=>esc(nomeItem(c.processo,k))).join(' · ')}${c.obs?`<br><small>${esc(c.obs)}</small>`:''}</td>
    <td>Venda ${esc(c.numero)} · ped. ${esc(c.pedido||'')}<br><b>${esc(tit(c.cliente))}</b></td><td>${esc(tit(c.vendedor||''))}</td><td>${esc(c.por||'')}</td>
    <td>${c.cancelado_em?`<span class="ptAtr">✕ cancelado ${esc(dm(c.cancelado_em))}</span><br><small>${esc(c.cancelado_motivo||'')}</small>`:`<button class="ptMini" data-pt="comprovante" data-prot="${c.id}">🖨 Comprovante</button> <button class="ptMini" data-pt="cancelar-prot" data-prot="${c.id}">✕ Cancelar</button>`}</td></tr>`).join('')}</tbody></table></div>`;
 }
 /* 23/12 gerente: "joguei o PAULO CESAR e só apareceu o envio do processo" → com busca (3+ letras) aparece TUDO da venda,
    qualquer data: protocolos (inclusive cancelados), pastinha (foto) e malote — azz_docs_historico */
 const buscando=()=>busca.replace(/[^0-9A-Za-zÀ-ú]/g,'').length>=3;
 function buscarHist(){clearTimeout(histT);if(!buscando()){HIST=null;histQ='';return;}
  histT=setTimeout(async()=>{const q=busca.trim();histCarr=true;pintar();try{HIST=await rpc('azz_docs_historico',{p_busca:q})||[];histQ=q;}catch(e){HIST=[];aviso={t:e.message,erro:true};}histCarr=false;pintar();},400);}
 function htmlHist(){
  if(!HIST||histQ!==busca.trim())return '<p class="ptVazio">Procurando…</p>';
  if(!HIST.length)return '<p class="ptVazio">Nada encontrado com essa busca.</p>';
  const lin=(ic,cor,quando,txt,bt='')=>`<div class="ptHl"><span class="ptHi" style="color:${cor}">${ic}</span><span class="ptHd">${esc(quando||'')}</span><span class="ptHt">${txt}</span><span>${bt}</span></div>`;
  const vd='#15803d',am='#b45309',cz='#94a3b8',vm='#b91c1c';
  return HIST.map(v=>{const it=[];
   it.push(lin('🛒',vd,dh(v.data_venda?v.data_venda+'T12:00':'').split(' ')[0],`Venda Nº ${esc(v.numero)} · pedido ${esc(v.pedido||'')}`));
   const pr=v.protocolos||[];
   if(!pr.length)it.push(lin('📄',L.some(x=>x.id===v.venda_id)?am:cz,'',`Processo ao escritório: <b>ainda não enviado</b>`,L.some(x=>x.id===v.venda_id)?`<button class="ptMini" data-pt="abrir-envio" data-v="${esc(v.venda_id)}">📤 Enviar processo</button>`:''));
   pr.forEach(p=>it.push(p.cancelado_em
    ?lin('✕',vm,antigo(p.id)?'':dh(p.enviado_em),`<s>Processo enviado · protocolo ${nProt(p.id)}</s> — <b>cancelado ${esc(dm(p.cancelado_em))}</b>${p.cancelado_motivo?' · '+esc(p.cancelado_motivo):''}`)
    :lin('📮',vd,antigo(p.id)?'antes do sistema':dh(p.enviado_em),`Processo enviado ao escritório · <b>protocolo ${nProt(p.id)}</b>${p.por?' · por '+esc(p.por):''}<br><small>${(p.itens||[]).map(k=>esc(nomeItem(p.processo,k))).join(' · ')}</small>`,antigo(p.id)?'':`<button class="ptMini" data-pt="comprovante" data-prot="${p.id}">🖨 Comprovante</button>`)));
   it.push(v.nf_numero||v.situacao==='REFAT'?lin('🧾',vd,dh(v.nf_emissao).split(' ')[0],v.nf_numero?`Faturado · NF ${esc(v.nf_numero)}`:'Faturado (REFAT)'):lin('🧾',am,'','Aguardando faturar'));
   const pa=v.pastinha;
   if(pa&&pa.chegou_em){const veio=[pa.manual&&'manual',pa.nota&&'nota',pa.chave&&'chave reserva'].filter(Boolean).join(', ')||'nada marcado';
    it.push(lin('📁',vd,dh(pa.chegou_em),`Pastinha chegou${pa.por?' · marcada por '+esc(pa.por):''} · veio: ${esc(veio)}${pa.obs?'<br><small>'+esc(pa.obs)+'</small>':''}`,pa.foto?`<button class="ptMini" data-th="foto" data-f="${esc(pa.foto)}">📷 Foto</button>`:''));
    it.push(pa.pegou_em?lin('✅',vd,dh(pa.pegou_em),`Vendedor pegou a pastinha${pa.pegou_por?' · '+esc(pa.pegou_por):''}`):lin('⏳',am,'','Vendedor ainda não pegou a pastinha'));}
   else it.push(lin('📁',cz,'','Pastinha: ainda não marcada como chegou'));
   const m=v.malote;
   if(m){it.push(lin('🔁',m.recebido_carro?vd:am,dh(m.recebido_carro),m.recebido_carro?`Carro da troca recebido · ${esc(m.placa||'')} ${esc(tit(m.modelo||''))}`:`Carro da troca ${esc(m.placa||'')}: ainda não recebido`));
    if(m.recebido_carro){it.push(m.entregue_em?lin('📦',vd,dh(m.entregue_em),'Malote entregue à Tailane (manual, chave, laudo)'):lin('📦',am,'','Malote: vendedor ainda não entregou à Tailane'));
     if(m.entregue_em)it.push(m.enviado_em?lin('📤',vd,dh(m.enviado_em),'Malote enviado ao escritório'):lin('📤',am,'','Malote recebido · falta enviar ao escritório'));}}
   else if(v.placa)it.push(lin('🔁',cz,'',`Carro da troca ${esc(v.placa)}: ainda não cadastrado`));
   return `<div class="ptHc"><div class="ptHh"><b>${esc(v.cliente||'')}</b><small>${esc(tit(v.modelo||''))} · ${esc(v.chassi||'')} · ${esc(tit(v.vendedor||''))} · pedido ${esc(v.pedido||'')}${v.placa?' · troca '+esc(v.placa):''}</small></div>${it.join('')}</div>`;}).join('');
 }
 function pintar(){
  if(!ov)return;const pend=pendentes(),comp=L.filter(completo),atr=pend.filter(atrasada).length;
  const achar=v=>casa(v.cliente,v.pedido,v.vendedor,v.numero,v.vu_placa,v.chassi);
  const lista=[...pend.filter(achar),...(busca.trim()?comp.filter(achar):[])];   // 21/12 gerente: enviado sai da tela; só volta procurando nome, chassi ou pedido
  ov.querySelector('.ptCorpo').innerHTML=`
   ${aviso?`<div class="ptAviso ${aviso.erro?'erro':''}"><span>${esc(aviso.t)}</span><button data-pt="fecha-aviso">OK, entendi</button></div>`:''}
   <div class="ptAbas"><button data-pt="aba" data-a="enviar" class="${aba==='enviar'?'on':''}">⏳ A enviar <b>${pend.length}</b>${atr?` <span class="ptAtr">🚨 ${atr}</span>`:''}</button>
    ${window.AzzTailaneHub?.abas?.(aba)||''}
    <button data-pt="aba" data-a="caderno" class="${aba==='caderno'?'on':''}">📒 Caderno de protocolo</button>
    <input class="ptBusca" data-campo="busca" placeholder="🔎 procurar: nome, chassi, placa ou pedido" value="${esc(busca)}"></div>
   ${aba==='enviar'&&!buscando()?`<p class="ptDica">Aqui ficam só as vendas com documento <b>para enviar</b>. Quando tudo é enviado, a venda sai daqui e fica guardada — para ver de novo, procure pelo <b>nome, chassi ou pedido</b>. (${comp.length} já enviada${comp.length===1?'':'s'})</p>`:''}
   ${form?htmlForm():''}
   ${buscando()?htmlHist():(aba==='pastinha'||aba==='malote')?(window.AzzTailaneHub?.corpo?.(aba,busca)||''):carregando?'<p class="ptVazio">Carregando…</p>':aba==='caderno'?tabelaCaderno():tabelaEnviar(lista)}`;
 }
 function comprovante(id){
  if(antigo(id)){aviso={t:'Registro antigo: enviado ao escritório antes do protocolo existir — não tem comprovante.'};pintar();return;}
  const c=CAD.find(x=>x.id==id);let v,e;
  if(!c){for(const x of L){const y=(x.envios||[]).find(z=>z.id==id);if(y){v=x;e=y;break;}}}
  if(!c&&!e)for(const h of HIST||[]){const y=(h.protocolos||[]).find(z=>z.id==id);if(y){v={...h,vu_placa:h.placa};e=y;break;}}
  const d=c?{id:c.id,processo:c.processo,itens:c.itens,obs:c.obs,destino:c.destino,enviado_em:c.enviado_em,por:c.por,numero:c.numero,pedido:c.pedido,cliente:c.cliente,vendedor:c.vendedor,modelo:c.modelo,vu_placa:c.vu_placa}
   :e?{...e,numero:v.numero,pedido:v.pedido,cliente:v.cliente,vendedor:v.vendedor,modelo:v.modelo,vu_placa:v.vu_placa}:null;
  if(!d)return alert('Protocolo não encontrado. Abra o 📒 Caderno e tente de novo.');
  const P=PROC[d.processo]||{nome:d.processo,ic:''};
  const via=t=>`<div class="via"><div class="cab"><div><b>RENAULT AZZURRA CAXIAS</b><br>Protocolo de envio de documentos</div><div class="num">${nProt(d.id)}<small>${t}</small></div></div>
   <table><tr><td>Para</td><td><b>${esc(d.destino||'Escritório Barra')}</b></td></tr><tr><td>Enviado em</td><td>${esc(dh(d.enviado_em))} · por ${esc(d.por||'')}</td></tr>
   <tr><td>Venda</td><td>Nº ${esc(d.numero)} · Pedido ${esc(d.pedido||'')} · ${esc(d.modelo||'')}</td></tr><tr><td>Cliente</td><td><b>${esc(d.cliente||'')}</b></td></tr><tr><td>Vendedor</td><td>${esc(d.vendedor||'')}</td></tr>
   ${d.processo==='usado'&&d.vu_placa?`<tr><td>Usado</td><td>Placa ${esc(d.vu_placa)}</td></tr>`:''}
   <tr><td>Documento</td><td><b>${esc(P.nome)}</b></td></tr><tr><td>Itens</td><td>${(d.itens||[]).map(k=>'☑ '+esc(nomeItem(d.processo,k))).join('<br>')}</td></tr>
   ${d.obs?`<tr><td>Obs.</td><td>${esc(d.obs)}</td></tr>`:''}</table>
   <div class="ass"><div>Recebido por: ________________________________</div><div>Data: ____/____/______ &nbsp; Hora: ____:____</div></div></div>`;
  const w=window.open('','_blank');if(!w)return alert('Permita a janela para imprimir o comprovante.');
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Protocolo ${nProt(d.id)}</title><style>body{font:13px Arial,sans-serif;color:#111;margin:0}@page{size:A4 portrait;margin:10mm}
   .via{border:2px solid #111;border-radius:8px;padding:12px 14px;margin:0 0 14px;page-break-inside:avoid}.cab{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:8px;font-size:15px}
   .num{font-size:22px;font-weight:900;text-align:right}.num small{display:block;font-size:11px;font-weight:700}table{width:100%;border-collapse:collapse}td{padding:5px 6px;border-bottom:1px solid #ccc;vertical-align:top}td:first-child{width:95px;color:#444;font-weight:700}
   .ass{display:flex;justify-content:space-between;gap:20px;margin-top:26px;font-size:13px}.corte{border-top:1px dashed #888;margin:6px 0 14px;text-align:center;font-size:10px;color:#666}@media print{.np{display:none}}</style></head>
   <body>${via('VIA DO ESCRITÓRIO')}<div class="corte">✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -</div>${via('VIA DA LOJA · volta assinada')}
   <p class="np" style="text-align:center"><button onclick="print()" style="font-size:16px;padding:10px 18px">🖨 Imprimir</button></p><script>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close();
 }
 async function clique(e){
  const b=e.target.closest('#azzPt [data-pt]');if(!b)return;const a=b.dataset.pt,v=L.find(x=>x.id===b.dataset.v);
  if(a==='fechar'){ov.remove();ov=null;form=null;return;}
  if(a==='fecha-aviso'){aviso=null;pintar();return;}
  if(a==='aba'&&(b.dataset.a==='pastinha'||b.dataset.a==='malote')){aba=b.dataset.a;form=null;pintar();window.AzzTailaneHub?.carregar?.();return;}   // 22/12 gerente: pastinha e malote dentro do 📮
  if(a==='aba'){aba=b.dataset.a;form=null;if(aba==='caderno'){carregando=true;pintar();try{CAD=await rpc('azz_protocolo_caderno',{p_dias:120})||[];}catch(err){aviso={t:err.message,erro:true};}carregando=false;}pintar();return;}
  if(a==='abrir-envio'){form={v:b.dataset.v,p:'completo',itens:new Set(),obs:''};pintar();ov.querySelector('.ptForm')?.scrollIntoView({behavior:'smooth',block:'center'});return;}
  if(a==='item'&&form){const k=b.dataset.k;form.itens.has(k)?form.itens.delete(k):form.itens.add(k);pintar();return;}
  if(a==='cancelar-form'){form=null;pintar();return;}
  if(a==='confirmar'&&form){const P=PROC[form.p],vv=L.find(x=>x.id===form.v);
   if(!confirm(`Confirmar o ENVIO do processo ao Escritório Barra?\n\n${vv?.cliente||''}${vv?.sem_usado?' · venda à vista / sem usado':''}\n${[...form.itens].filter(k=>itensReq(vv).includes(k)).map(k=>'☑ '+nomeItem('completo',k)).join('\n')}`))return;
   b.disabled=true;try{const req=itensReq(vv);const r=await rpc('azz_protocolo_enviar',{p_venda:form.v,p_processo:'completo',p_itens:[...form.itens].filter(k=>req.includes(k)),p_obs:form.obs||null});form=null;await carregar();
    aviso={t:`📮 Envio registrado: protocolo ${nProt(r.protocolo)}. Imprima o comprovante e peça para o escritório assinar.`};pintar();comprovante(r.protocolo);}
   catch(err){b.disabled=false;aviso={t:'Não registrou: '+err.message,erro:true};pintar();}return;}
  if(a==='comprovante'){comprovante(b.dataset.prot);return;}
  if(a==='cancelar-prot'){const m=prompt('Motivo para cancelar o protocolo '+nProt(b.dataset.prot)+' (ex.: enviado errado, vai reenviar):');if(!m)return;
   try{await rpc('azz_protocolo_cancelar',{p_id:+b.dataset.prot,p_motivo:m});CAD=await rpc('azz_protocolo_caderno',{p_dias:120})||[];await carregar();aviso={t:'Protocolo cancelado. Agora pode enviar de novo.'};pintar();}catch(err){aviso={t:err.message,erro:true};pintar();}return;}
  if(v&&['sem-usado','tem-usado','tem-gnv','sem-gnv'].includes(a)){
   const sem=a==='sem-usado'?true:a==='tem-usado'?false:v.sem_usado,gnv=a==='tem-gnv'?true:a==='sem-gnv'?false:v.gnv;
   if(a==='sem-usado'&&!confirm('Venda de '+v.cliente+' é À VISTA / SEM USADO NA TROCA?\nAssim CRLV, CNH e declaração ficam dispensados.'))return;
   try{await rpc('azz_protocolo_config',{p_venda:v.id,p_sem_usado:sem,p_gnv:gnv});await carregar();if(form)ov.querySelector('.ptForm')?.scrollIntoView({block:'center'});}catch(err){aviso={t:err.message,erro:true};pintar();}return;}
 }
 const CSS=`#azzPt{position:fixed;inset:0;z-index:99990;background:rgba(10,20,35,.55);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:14px}
 #azzPt .ptBox{background:#fff;border-radius:16px;width:min(1280px,100%);padding:14px 16px 20px;font:15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#0b1b2e}
 #azzPt .ptTop{display:flex;align-items:center;gap:10px;margin-bottom:10px}#azzPt .ptTop h2{margin:0;font-size:22px}#azzPt .ptTop button{margin-left:auto}
 #azzPt button{font:inherit;cursor:pointer}#azzPt .ptX{border:0;background:#e2e8f0;border-radius:10px;padding:10px 16px;font-weight:800}
 #azzPt .ptAbas{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;align-items:center}#azzPt .ptAbas button{border:2px solid #cbd5e1;background:#fff;border-radius:12px;padding:10px 14px;font-weight:800}
 #azzPt .ptAbas button.on{background:#0b1b2e;color:#fff;border-color:#0b1b2e}#azzPt .ptBusca{margin-left:auto;min-width:240px;min-height:44px;border:2px solid #94a3b8;border-radius:12px;padding:0 12px;font-size:16px}
 #azzPt .ptTabW{overflow-x:auto;border:1px solid #cbd5e1;border-radius:10px}#azzPt .ptTab{width:100%;border-collapse:collapse}#azzPt .ptTab th{background:#e2e8f0;text-align:left;font-size:13px;padding:8px 10px;white-space:nowrap}
 #azzPt .ptTab td{padding:8px 10px;border-top:1px solid #e2e8f0;vertical-align:middle}#azzPt .ptTab tr.atr td{background:#fef2f2}#azzPt .ptTab tr.ok td{background:#f0fdf4}#azzPt .ptDica{margin:0 0 10px;color:#475569;font-size:14px}#azzPt .ptGrupo{background:#fff;border:1px solid #bfdbfe;border-radius:12px;padding:8px 10px;margin:8px 0}#azzPt .ptGrupo>b{font-size:16px}#azzPt .ptIsento{font-weight:800;color:#166534;background:#dcfce7;border-radius:10px;padding:10px 12px}#azzPt .ptTab tr.canc td{opacity:.55;text-decoration:line-through}#azzPt .ptTab tr.canc td:last-child{text-decoration:none}
 #azzPt .ptEnv{border:0;background:#2563eb;color:#fff;border-radius:10px;padding:8px 14px;font-weight:800}#azzPt .ptEnv.atr{background:#dc2626}
 #azzPt .ptOk{border:0;background:#dcfce7;color:#14532d;border-radius:10px;padding:6px 10px;font-weight:800;display:inline-flex;flex-direction:column;align-items:flex-start;line-height:1.15}#azzPt .ptOk small{font-weight:600}
 #azzPt .ptNa{color:#64748b;font-weight:700;margin-right:6px}#azzPt .ptLink{border:0;background:none;color:#2563eb;text-decoration:underline;font-size:13px;padding:2px 4px;display:block}
 #azzPt .ptAtr{color:#b91c1c;font-weight:800;font-size:13px}#azzPt .ptMini{border:1px solid #94a3b8;background:#fff;border-radius:8px;padding:5px 9px;font-weight:700;font-size:13px}
 #azzPt .ptVazio{color:#15803d;font-weight:800;padding:10px}#azzPt .ptForm{border:3px solid #2563eb;background:#eff6ff;border-radius:14px;padding:12px 14px;margin-bottom:12px}#azzPt .ptForm h3{margin:0 0 6px;font-size:19px}
 #azzPt .ptItens{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#azzPt .ptItens button{min-height:54px;padding:0 18px;border:2px solid #94a3b8;border-radius:12px;background:#fff;font-size:17px;font-weight:800}
 #azzPt .ptItens button.on{background:#dcfce7;border-color:#16a34a}#azzPt .ptObs{width:100%;box-sizing:border-box;min-height:44px;border:2px solid #94a3b8;border-radius:10px;padding:0 10px;font-size:16px}
 #azzPt .ptFalta{color:#b91c1c;font-weight:800;margin:6px 0}#azzPt .ptBts{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#azzPt .ptBts button{min-height:50px;padding:0 16px;border-radius:12px;border:2px solid #0b1b2e;background:#fff;font-weight:800}
 #azzPt .ptBts .ptPri{background:#16a34a;border-color:#16a34a;color:#fff}#azzPt .ptBts .ptPri:disabled{opacity:.4;cursor:not-allowed}
 #azzPt .ptAviso{display:flex;gap:12px;align-items:center;border-radius:12px;padding:12px 14px;margin-bottom:10px;font-weight:800;background:#dcfce7;border:3px solid #16a34a}#azzPt .ptAviso.erro{background:#fee2e2;border-color:#dc2626}#azzPt .ptAviso button{margin-left:auto;border:0;background:#0b1b2e;color:#fff;border-radius:10px;padding:8px 14px;font-weight:800}
 /* o painel pinta todo botão de branco: aqui as cores ficam fixas para dar para ler (21/12) */
 #azzPt button{color:#0b1b2e!important;width:auto!important;box-shadow:none!important;text-shadow:none!important}
 #azzPt .ptX{background:#e2e8f0!important}#azzPt .ptAbas button{background:#fff!important}#azzPt .ptAbas button.on{background:#0b1b2e!important;color:#fff!important}
 #azzPt .ptEnv{background:#2563eb!important;color:#fff!important}#azzPt .ptEnv.atr{background:#dc2626!important}
 #azzPt .ptOk{background:#dcfce7!important;color:#14532d!important}#azzPt .ptLink{background:none!important;color:#2563eb!important}
 #azzPt .ptMini{background:#fff!important}#azzPt .ptItens button{background:#fff!important;color:#0b1b2e!important}#azzPt .ptItens button.on{background:#dcfce7!important}
 #azzPt .ptBts button{background:#fff!important;color:#0b1b2e!important}#azzPt .ptBts .ptPri{background:#16a34a!important;color:#fff!important}
 #azzPt .ptAviso button{background:#0b1b2e!important;color:#fff!important}
 #azzPt .ptHc{border:1px solid #e2e8f0;border-radius:12px;padding:10px 14px;margin:0 0 12px;background:#fff}
 #azzPt .ptHh{display:flex;flex-direction:column;margin-bottom:6px} #azzPt .ptHh b{font-size:17px} #azzPt .ptHh small{color:#64748b}
 #azzPt .ptHl{display:grid;grid-template-columns:26px 130px minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 0;border-top:1px solid #f1f5f9;font-size:14px}
 #azzPt .ptHi{font-size:17px;text-align:center} #azzPt .ptHd{color:#475569;font-size:13px} #azzPt .ptHt small{color:#64748b}
 #azzPt .ptAvista{min-height:54px;padding:0 16px;border:2px dashed #16a34a!important;border-radius:12px;background:#f0fdf4!important;color:#166534!important;font-weight:800;font-size:16px}`;
 function abrir(qual){
  if(!document.getElementById('azzPtCss')){const st=document.createElement('style');st.id='azzPtCss';st.textContent=CSS;document.head.appendChild(st);}
  ov?.remove();ov=document.createElement('div');ov.id='azzPt';
  ov.innerHTML=`<div class="ptBox"><div class="ptTop"><h2>📮 Documentos ao escritório${window.AzzTailaneHub?.pode?.()?' · pastinha · malote':''}</h2><button class="ptX" data-pt="fechar">✕ Fechar</button></div><div class="ptCorpo"></div></div>`;
  document.body.appendChild(ov);ov.addEventListener('click',clique);
  ov.addEventListener('input',e=>{const c=e.target.dataset?.campo;if(c==='obs'&&form)form.obs=e.target.value;if(c==='busca'){busca=e.target.value;buscarHist();const pos=e.target.selectionStart;pintar();const i=ov.querySelector('.ptBusca');i.focus();try{i.setSelectionRange(pos,pos);}catch{}}});
  aba=['pastinha','malote','caderno'].includes(qual)?qual:'enviar';form=null;busca='';HIST=null;carregar();if(aba==='pastinha'||aba==='malote')window.AzzTailaneHub?.carregar?.();
 }
 async function contar(){try{L=await rpc('azz_protocolo_lista',{p_desde:'2026-12'})||[];}catch{return null;}const r=resumo();window.dispatchEvent(new CustomEvent('azz-protocolo',{detail:r}));return r;}
 window.AzzProtocolo={abrir,contar,pintar:()=>pintar(),badge:()=>{const b=document.querySelector('[data-prot-topo]');if(b&&ultimo)marcar(b,ultimo);}};
 /* botão no Vendas do gerente (ao lado do IPVA), com o número de pendentes */
 function botao(){if(typeof SB==='undefined')return;const ref=document.getElementById('btnIpva')||document.getElementById('btnCartao')||document.getElementById('btnTabelaPrecos');
  if(!ref||document.getElementById('btnProtocolo'))return;let papel='';try{papel=typeof ROLE!=='undefined'?ROLE:'';}catch{}
  const b=document.createElement('button');b.className='btn';b.id='btnProtocolo';b.title='Documentos enviados ao escritório (protocolo)';b.textContent='📮 Docs escritório';b.onclick=abrir;ref.after(b);
  contar().then(r=>{if(!r)b.remove();else if(r.pendentes)b.innerHTML=`📮 Docs escritório <b style="background:${r.atrasadas?'#dc2626':'#f59e0b'};color:#fff;border-radius:999px;padding:0 7px;margin-left:4px">${r.pendentes}</b>`;});}
 /* 21/12 gerente: botão na tela principal do AZZ NEX, ao lado do "+ Pedir carro" (gerente e Allan; a Tailane tem o dela) */
 let ultimo=null;
 function botaoPainel(){
  const esq=document.querySelector('#azzBarra .esq');const papel=document.getElementById('role')?.value||'';
  if(!esq||!['gerente','allan'].includes(papel)||window.AzzTailane?.ativo?.())return;
  let b=esq.querySelector('[data-prot-topo]');
  if(!b){b=document.createElement('button');b.type='button';b.className='compactNew';b.dataset.protTopo='1';b.style.cssText='display:inline-flex;align-items:center;gap:8px;background:#0f766e;position:relative';
   b.innerHTML='📮 Documentos ao escritório<span data-prot-n style="display:none;position:absolute;top:-8px;right:-8px;min-width:22px;height:22px;border-radius:999px;color:#fff;font-size:12px;font-weight:900;align-items:center;justify-content:center;padding:0 5px;border:2px solid #fff"></span>';
   b.onclick=abrir;const ped=[...esq.children].find(x=>/pedir carro/i.test(x.textContent));ped?ped.after(b):esq.appendChild(b);}
  if(ultimo)marcar(b,ultimo);else if(!botaoPainel.pediu){botaoPainel.pediu=1;contar();}
 }
 function marcar(b,r){const n=b.querySelector('[data-prot-n]');if(!n)return;const x=window.AzzTailaneHub?.extra?.()||{n:0,atr:0},q=r.pendentes+x.n;   // 22/12: soma pastinhas e malotes em aberto
  if(q){n.style.display='inline-flex';n.textContent=q;n.style.background=(r.atrasadas||x.atr)?'#dc2626':'#f59e0b';}else n.style.display='none';}
 window.addEventListener('azz-protocolo',e=>{ultimo=e.detail;const b=document.querySelector('[data-prot-topo]');if(b)marcar(b,ultimo);});
 if(typeof SB==='undefined'){new MutationObserver(()=>{if(!document.querySelector('[data-prot-topo]'))botaoPainel();}).observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(()=>{if(['gerente','allan'].includes(document.getElementById('role')?.value||''))contar();},5000);
  setInterval(()=>{if(!document.hidden&&document.querySelector('[data-prot-topo]'))contar();},300000);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(botao,1800));else setTimeout(botao,1800);
 setTimeout(botao,4500);
})();
