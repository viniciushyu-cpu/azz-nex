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
 let L=[],CAD=[],aba='enviar',busca='',form=null,ov=null,carregando=false,aviso=null,HIST=null,histQ='',histT=null,histCarr=false,MAL=null,PAINEL=null,selV=null,canc=null,PASTL=[];
 const enviado=(v,p)=>(v.envios||[]).find(e=>e.processo===p);
 const envioCompleto=v=>(v.envios||[]).find(e=>e.processo==='completo');
 const completo=v=>!!envioCompleto(v);
 const pendentes=()=>L.filter(v=>!completo(v));
 const atrasada=v=>!completo(v)&&uteis(v.data_venda)>=2;
 const casa=(...xs)=>!busca||xs.some(x=>String(x||'').toUpperCase().includes(busca.toUpperCase()));
 async function carregar(){carregando=true;pintar();try{L=await rpc('azz_protocolo_lista',{p_desde:'2026-12'})||[];if(aba==='venda'||aba==='fazer')PAINEL=await rpc('azz_docs_historico',{p_busca:'*'})||[];if(aba==='fazer')PASTL=await rpc('azz_pastinha_lista')||[];if(aba==='caderno')CAD=await rpc('azz_protocolo_caderno',{p_dias:120})||[];}catch(e){aviso={t:e.message,erro:true};}carregando=false;pintar();window.dispatchEvent(new CustomEvent('azz-protocolo',{detail:resumo()}));}
 function resumo(){const p=pendentes();return {pendentes:p.length,atrasadas:p.filter(atrasada).length};}
 // 21/12 gerente: "essas 3 informações podem ser juntas… 1 botão de enviar… vai tudo em 1 processo só grampeado"
 /* 23/12 gerente: Tailane RECEBE com foto e ENVIA tudo quando o malote passa — fotos no bucket azz-nex-pastinhas (processo/, seminovo/, malote/) */
 async function tok(){if(typeof token==='function'&&typeof SB!=='undefined')return await token();let s=null;try{s=JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{}if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');return s.access_token;}
 const base=()=>typeof AZZ_CONFIG!=='undefined'?{u:AZZ_CONFIG.url,k:AZZ_CONFIG.publicKey}:{u:SB.url,k:SB.key};
 function reduzir(file){return new Promise(ok=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);c.toBlob(b=>{URL.revokeObjectURL(u);ok(b||null);},'image/jpeg',.82);};img.onerror=()=>{URL.revokeObjectURL(u);ok(null);};img.src=u;});}
 async function subirFoto(pasta,file){const blob=await reduzir(file);if(!blob)throw Error('Esse arquivo não abre como foto. Tire a foto de novo.');const path=pasta+'/'+Date.now()+'.jpg',B=base();
  const r=await fetch(B.u+'/storage/v1/object/azz-nex-pastinhas/'+path,{method:'POST',headers:{apikey:B.k,Authorization:'Bearer '+await tok(),'Content-Type':'image/jpeg'},body:blob});if(!r.ok)throw Error('A foto não subiu. Confira a internet e tente de novo.');return path;}
 async function verFoto(path){const w=window.open('','_blank');try{const B=base();const r=await fetch(B.u+'/storage/v1/object/sign/azz-nex-pastinhas/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{apikey:B.k,Authorization:'Bearer '+await tok(),'Content-Type':'application/json'},body:JSON.stringify({expiresIn:600})});const j=await r.json();if(!r.ok)throw Error(j?.message||'');w.location=B.u+'/storage/v1'+(j.signedURL||j.signedUrl);}catch(e){w?.close();msg('Não consegui abrir a foto: '+e.message,true);}}
 const itensReq=v=>['processo_venda',...(v.sem_usado?[]:['crlv','cnh','declaracao']),...(v.gnv?['ci_csv','selo']:[])];
 function htmlForm(){
  const v=L.find(x=>x.id===form.v);if(!v)return'';
  const req=itensReq(v),okIt=req.every(k=>form.itens.has(k)),ok=okIt&&!!form.file;
  const bt=(k,t)=>`<button data-pt="item" data-k="${k}" class="${form.itens.has(k)?'on':''}">${form.itens.has(k)?'✅':'⬜'} ${esc(t)}</button>`;
  return `<div class="ptForm"><h3>📥 Recebi o processo · venda ${esc(v.numero)} · ${esc(tit(v.cliente))}</h3>
   <p>Confira o processo que o vendedor entregou, toque em cada documento e <b>tire a foto</b>. O envio é depois, quando o <b>📦 malote passar</b>.</p>
   <div class="ptGrupo"><b>📄 Processo de venda</b><div class="ptItens">${bt('processo_venda','Processo de venda assinado pelo cliente')}</div></div>
   <div class="ptGrupo"><b>🔁 Carro na troca</b>${v.vu_placa&&!v.sem_usado?` <span class="ptNa">placa ${esc(v.vu_placa)}</span>`:''}
    <div class="ptItens">${v.sem_usado?`<span class="ptIsento">💵 Venda à vista / sem usado na troca — CRLV, CNH e declaração não são necessários</span><button class="ptLink" data-pt="tem-usado" data-v="${v.id}">tem usado na troca?</button>`
     :bt('crlv','CRLV')+bt('cnh','CNH')+bt('declaracao','Declaração de residência')+`<button class="ptAvista" data-pt="sem-usado" data-v="${v.id}">💵 Venda à vista / sem usado</button>`}</div></div>
   <div class="ptGrupo"><b>⛽ GNV</b><div class="ptItens">${v.gnv?bt('ci_csv','CI / CSV')+bt('selo','Selo GNV')+`<button class="ptLink" data-pt="sem-gnv" data-v="${v.id}">não tem GNV</button>`
     :`<span class="ptNa">Sem GNV</span><button class="ptLink" data-pt="tem-gnv" data-v="${v.id}">➕ tem GNV</button>`}</div></div>
   <input class="ptObs" data-campo="obs" placeholder="Observação (opcional)" value="${esc(form.obs||'')}">
   <label class="ptFoto ${form.file?'ok':''}">📷 ${form.file?'Foto do processo ✓ (trocar)':'Tirar / escolher a foto do processo (obrigatória)'}<input type="file" accept="image/*" capture="environment" data-campo="foto" hidden></label>
   ${ok?'':`<p class="ptFalta">Para salvar, marque: ${[...req.filter(k=>!form.itens.has(k)).map(k=>esc(nomeItem('completo',k))),...(form.file?[]:['📷 a foto'])].join(', ')}.</p>`}
   <div class="ptBts"><button class="ptPri" data-pt="confirmar" ${ok?'':'disabled'}>📥 Salvar recebimento</button><button data-pt="cancelar-form">Cancelar</button></div></div>`;
 }
 function tabelaEnviar(lista){
  if(!lista.length)return `<p class="ptVazio">${busca.trim()?'Nada encontrado com essa busca.':'Nada pendente ✓ — todos os processos foram enviados.'}</p>`;
  return `<div class="ptTabW"><table class="ptTab"><thead><tr><th>Nº</th><th>Cliente</th><th>Vendedor</th><th>Pedido</th><th>Venda</th><th>Carro na troca</th><th>GNV</th><th>Processo</th></tr></thead><tbody>${
   lista.map(v=>{const e=envioCompleto(v);return `<tr class="${completo(v)?'ok':atrasada(v)?'atr':''}"><td><b>${esc(v.numero)}</b></td><td><b>${esc(tit(v.cliente))}</b><br><small>${esc(tit(v.modelo||''))}</small></td><td>${esc(tit(v.vendedor||''))}</td><td>${esc(v.pedido||'')}</td>
    <td>${esc(dm(v.data_venda))}${atrasada(v)?'<br><span class="ptAtr">🚨 '+uteis(v.data_venda)+' dias úteis</span>':''}</td>
    <td>${v.sem_usado?'<span class="ptNa">💵 à vista / sem usado</span>':`🔁 ${esc(v.vu_placa||'com troca')}`}</td><td>${v.gnv?'⛽ Sim':'<span class="ptNa">—</span>'}</td>
    <td>${e?`<button class="ptOk" data-pt="comprovante" data-prot="${e.id}" title="Reimprimir comprovante">✅ Foi no malote ${nProt(e.id)}<small>${antigo(e.id)?'registro antigo · sem data':dh(e.enviado_em)}</small></button>`
     :v.recebido?`<span class="ptRec">📥 Recebido ${esc(dh(v.recebido.em))}<small>⏳ falta ir no 📦 malote</small></span>${v.recebido.foto?` <button class="ptMini" data-pt="foto" data-f="${esc(v.recebido.foto)}">📷 Foto</button>`:''} <button class="ptMini" data-pt="desfazer-rec" data-v="${v.id}">↩</button>`
     :`<button class="ptEnv ${atrasada(v)?'atr':''}" data-pt="abrir-envio" data-v="${v.id}">📥 Recebi o processo</button>`}</td></tr>`;}).join('')}</tbody></table></div>`;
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
 function htmlMalote(){
  if(MAL.carregando)return '<div class="ptForm"><p>Carregando o que está para ir…</p></div>';
  const P=MAL.processos||[],S=MAL.seminovos||[];
  const ck=(tipo,id,on)=>`<button class="ptCk ${on?'on':''}" data-pt="mal-ck" data-t="${tipo}" data-id="${esc(id)}">${on?'✅':'⬜'}</button>`;
  const lp=P.map(x=>`<div class="ptMl">${ck('p',x.venda_id,MAL.selP.has(x.venda_id))}<div><b>📄 Processo · ${esc(tit(x.cliente))}</b><small>Venda ${esc(x.numero)} · pedido ${esc(x.pedido||'')} · ${esc(tit(x.vendedor||''))} · recebido ${esc(dh(x.recebido_em))}</small></div>${x.foto?`<button class="ptMini" data-pt="foto" data-f="${esc(x.foto)}">📷</button>`:''}</div>`).join('');
  const ls=S.map(x=>`<div class="ptMl">${ck('s',x.id,MAL.selS.has(x.id))}<div><b>🔁 Doc do seminovo ${esc(x.placa||'')} · ${esc(tit(x.cliente||''))}</b><small>Manual + chave reserva + laudo · ${esc(tit(x.vendedor||''))} · recebido ${esc(dh(x.recebido_em))}</small></div>${x.foto?`<button class="ptMini" data-pt="foto" data-f="${esc(x.foto)}">📷</button>`:''}</div>`).join('');
  const n=MAL.selP.size+MAL.selS.size;
  return `<div class="ptForm"><h3>📦 O malote passou · o que vai hoje para o escritório</h3>
   ${P.length+S.length?`<p>Está tudo marcado. Tire o que <b>não</b> vai hoje.</p>${lp}${ls}
   <label class="ptFoto ${MAL.file?'ok':''}">📷 ${MAL.file?'Foto do comprovante ✓ (trocar)':'Foto do comprovante assinado (opcional)'}<input type="file" accept="image/*" capture="environment" data-campo="mal-foto" hidden></label>
   <div class="ptBts"><button class="ptPri" data-pt="mal-ok" ${n?'':'disabled'}>📦 Confirmar · ${n} documento${n===1?'':'s'} no malote</button><button data-pt="mal-fechar">Cancelar</button></div>`
   :`<p class="ptVazio">Nada recebido para enviar. Primeiro marque <b>📥 Recebi</b> no processo ou no doc do seminovo.</p><div class="ptBts"><button data-pt="mal-fechar">Fechar</button></div>`}</div>`;
 }
 async function imprimirMalote(id){
  const w=window.open('','_blank');if(!w)return msg('O navegador bloqueou a janela do comprovante. Toque em 🖨 Comprovante de novo.',true);
  let m;try{m=await rpc('azz_malote_ver',{p_id:id});}catch(e){w.close();return msg(e.message,true);}
  const lin=[...(m.processos||[]).map(x=>`<tr><td>📄 Processo · protocolo ${nProt(x.protocolo)}</td><td><b>${esc(x.cliente||'')}</b><br>Venda ${esc(x.numero)} · pedido ${esc(x.pedido||'')} · ${esc(x.vendedor||'')}<br><small>${(x.itens||[]).map(k=>esc(nomeItem('completo',k))).join(' · ')}</small></td></tr>`),
   ...(m.seminovos||[]).map(x=>`<tr><td>🔁 Doc do seminovo</td><td><b>${esc(x.cliente||'')}</b><br>Placa ${esc(x.placa||'')} · ${esc(x.modelo||'')} · pedido ${esc(x.pedido||'')}<br><small>Manual + chave reserva + laudo de avaliação</small></td></tr>`)].join('');
  const via=t=>`<div class="via"><div class="cab"><div><b>RENAULT AZZURRA CAXIAS</b><br>Malote para o Escritório Barra</div><div class="num">Malote Nº ${String(m.id).padStart(4,'0')}<small>${t}</small></div></div>
   <p>Saiu em <b>${esc(dh(m.passou_em))}</b> · por ${esc(m.por||'')}</p><table>${lin}</table>
   <div class="ass"><div>Recebido por: ________________________________</div><div>Data: ____/____/______ &nbsp; Hora: ____:____</div></div></div>`;
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Malote ${m.id}</title><style>body{font:13px Arial,sans-serif;color:#111;margin:0}@page{size:A4 portrait;margin:10mm}
   .via{border:2px solid #111;border-radius:8px;padding:12px 14px;margin:0 0 14px;page-break-inside:avoid}.cab{display:flex;justify-content:space-between;border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:8px;font-size:15px}
   .num{font-size:20px;font-weight:900;text-align:right}.num small{display:block;font-size:11px}table{width:100%;border-collapse:collapse}td{padding:5px 6px;border-bottom:1px solid #ccc;vertical-align:top}td:first-child{width:200px;font-weight:700}
   .ass{display:flex;justify-content:space-between;gap:20px;margin-top:26px}.corte{border-top:1px dashed #888;margin:6px 0 14px}@media print{.np{display:none}}</style></head>
   <body>${via('VIA DO ESCRITÓRIO')}<div class="corte"></div>${via('VIA DA LOJA · volta assinada')}<p class="np" style="text-align:center"><button onclick="print()" style="font-size:18px;padding:10px 20px">🖨 Imprimir</button></p></body></html>`);
  w.document.close();
 }
 async function abrirMalote(){MAL={carregando:true,selP:new Set(),selS:new Set(),file:null};form=null;pintar();
  try{const r=await rpc('azz_malote_pendentes');MAL={...r,selP:new Set((r.processos||[]).map(x=>x.venda_id)),selS:new Set((r.seminovos||[]).map(x=>x.id)),file:null};}
  catch(e){MAL=null;aviso={t:e.message,erro:true};}pintar();ov.querySelector('.ptForm')?.scrollIntoView({behavior:'smooth',block:'center'});}
 /* 23/12 gerente ("essa tela que criou ficou boa"): 🗂 Por venda — vendas à esquerda (toque no nome), à direita as 3 tarefas da Tailane em ordem:
    1 📤 processo (recebido → foi no malote) · 2 📥 pastinha 0 km (chega do escritório depois de faturar) · 3 📤 doc do seminovo (só com troca). Vermelho = cobrar. */
 const OK={t:'✅ Concluído',c:'#15803d',bg:'#f0fdf4',bd:'#86efac',k:0},PEND={t:'⚠ Pendente',c:'#b91c1c',bg:'#fef2f2',bd:'#fca5a5',k:3},ESP={t:'⏳ Aguardando',c:'#92400e',bg:'#fffbeb',bd:'#fcd34d',k:2},NA={t:'— Não tem',c:'#64748b',bg:'#f8fafc',bd:'#e2e8f0',k:0},FUT={t:'· Depois',c:'#64748b',bg:'#f8fafc',bd:'#e2e8f0',k:1};
 const itensSemi=m=>m?.itens?[['manual','Manual'],['chave','Chave reserva'],['laudo','Laudo']].map(([k,t])=>(m.itens[k]?'✅ ':'❌ ')+t).join(' · '):'Manual + chave reserva + laudo';
 const diasDe=iso=>iso?Math.floor((Date.now()-new Date(iso).getTime())/864e5):0;
 const fbt=f=>f?`<button class="ptMini" data-pt="foto" data-f="${esc(f)}">📷 Ver foto</button>`:'';
 function passos(v){
  const pr=(v.protocolos||[]).filter(p=>!p.cancelado_em),rc=v.recebido,P=[];
  // 23/12 gerente: "todos esses carros o zero km foi entregue, logo já foi enviado tudo por malote… os antigos esquece"
  const saiu=v.zero_saiu,antes=saiu&&saiu<'2026-12-22',okE=t=>({n:t,s:OK,l1:`0 km entregue ${dm(saiu)}`,l2:antes?'Antes do sistema · já foi tudo no malote':'Documentação já resolvida'});
  if(antes)return [okE('1 · 📤 Processo enviado'),okE('2 · 📥 Pastinha 0 km recebida'),(v.malote||v.placa)?okE('3 · 📤 Doc do seminovo enviado'):{n:'3 · 📤 Doc do seminovo enviado',s:NA,l1:'Venda sem carro na troca',l2:''}];
  if(pr.length){const p=pr[pr.length-1];P.push({n:'1 · 📤 Processo enviado',s:OK,l1:antigo(p.id)?'Enviado antes do sistema':`Foi no malote ${dh(p.enviado_em)}${p.por?' · '+esc(p.por):''}`,l2:`Protocolo ${nProt(p.id)}${rc?' · recebido '+dh(rc.em):''}`,f:rc?.foto,bt:antigo(p.id)?'':`<button class="ptMini" data-pt="comprovante" data-prot="${p.id}">🖨 Comprovante</button>`});}
  else if(rc){const d=diasDe(rc.em);P.push({n:'1 · 📤 Processo enviado',s:d>=1?PEND:ESP,l1:`Recebido ${dh(rc.em)}${rc.por?' · '+esc(rc.por):''}`,l2:d>=1?`⚠ Há ${d} dia${d>1?'s':''} e não foi no malote`:'Falta ir no 📦 malote',f:rc.foto});}
  else if(saiu)P.push(okE('1 · 📤 Processo enviado'));
  else{const u=uteis(v.data_venda);P.push({n:'1 · 📤 Processo enviado',s:u>=2?PEND:ESP,l1:'Vendedor ainda não entregou o processo à Tailane',l2:`Venda de ${dm(v.data_venda)} · ${u} dia${u===1?'':'s'} út${u===1?'il':'eis'}`,bt:L.some(x=>x.id===v.venda_id)?`<button class="ptMini" data-pt="abrir-envio" data-v="${esc(v.venda_id)}">📥 Recebi o processo</button>`:''});}
  const pa=v.pastinha,fat=!!v.nf_numero||v.situacao==='REFAT';
  if(pa?.chegou_em)P.push({n:'2 · 📥 Pastinha 0 km recebida',s:OK,l1:`Chegou do escritório ${dh(pa.chegou_em)}${pa.por?' · '+esc(pa.por):''}`,l2:pa.pegou_em?`${esc(tit(v.vendedor||'Vendedor'))} pegou ${dm(pa.pegou_em)}`:`⏳ ${esc(tit(v.vendedor||'Vendedor'))} ainda não pegou`,f:pa.foto});
  else if(saiu)P.push(okE('2 · 📥 Pastinha 0 km recebida'));
  else if(fat){const d=diasDe(v.nf_emissao);P.push({n:'2 · 📥 Pastinha 0 km recebida',s:d>5?PEND:ESP,l1:'Aguardando o escritório mandar a pastinha',l2:v.nf_emissao?`Faturado ${dm(v.nf_emissao)}${d>5?` · ⚠ há ${d} dias`:''}`:'Faturado'});}
  else P.push({n:'2 · 📥 Pastinha 0 km recebida',s:FUT,l1:'Só depois que o escritório faturar',l2:''});
  const m=v.malote;
  if(!m&&!v.placa)P.push({n:'3 · 📤 Doc do seminovo enviado',s:NA,l1:'Venda sem carro na troca',l2:''});
  else if(m?.estado==='enviado')P.push({n:'3 · 📤 Doc do seminovo enviado',s:OK,l1:`Foi no malote ${dh(m.enviado_em)}${m.malote_id?' · Nº '+String(m.malote_id).padStart(4,'0'):''}`,l2:`${itensSemi(m)} · ${esc(m.placa||'')}${m.entregue_em?' · recebido '+dm(m.entregue_em):''}`,f:m.foto});
  else if(m?.estado==='entregue'){const d=diasDe(m.entregue_em);P.push({n:'3 · 📤 Doc do seminovo enviado',s:d>=1?PEND:ESP,l1:`Recebido ${dh(m.entregue_em)} · ${esc(m.placa||'')} · ${itensSemi(m)}`,l2:d>=1?`⚠ Há ${d} dia${d>1?'s':''} e não foi no malote`:'Falta ir no 📦 malote',f:m.foto});}
  else if(m?.recebido_carro){const d=diasDe(m.recebido_carro);P.push({n:'3 · 📤 Doc do seminovo enviado',s:d>=3?PEND:ESP,l1:`${esc(tit(v.vendedor||'Vendedor'))} ainda não entregou à Tailane`,l2:`Carro da troca ${esc(m.placa||'')} chegou ${dm(m.recebido_carro)} · manual + chave reserva + laudo`,bt:`<button class="ptEnv" data-pt="rec-semi" data-id="${esc(m.id)}" data-p="${esc(m.placa||'')}">📥 Recebi · marcar + foto</button>`});}
  else P.push({n:'3 · 📤 Doc do seminovo enviado',s:FUT,l1:`Carro da troca ${esc(m?.placa||v.placa||'')} ainda não chegou`,l2:'O cliente traz manual e chave quando busca o 0 km'});
  return P;
 }
 function seloV(P){const k=Math.max(...P.map(p=>p.s.k));const todos=P.every(p=>p.s===OK||p.s===NA);return todos?{i:'✅',t:'✅ Tudo concluído',s:OK}:k===3?{i:'⚠️',t:`⚠ ${P.filter(p=>p.s===PEND).length} pendente`,s:PEND}:{i:'⏳',t:'⏳ Em andamento',s:ESP};}
 function htmlPorVenda(){
  const busc=busca.replace(/[^0-9A-Za-zÀ-ú]/g,'').length>=3;
  if(busc&&(!HIST||histQ!==busca.trim()))return '<p class="ptVazio">Procurando…</p>';
  const lista=(busc?HIST:PAINEL)||[];
  if(!lista.length)return `<p class="ptVazio">${busc?'Nada encontrado com essa busca.':carregando?'Carregando…':'Nenhuma venda.'}</p>`;
  const it=lista.map(v=>({v,P:passos(v)})).map(x=>({...x,S:seloV(x.P)}));
  const it2=busc?it:it.filter(x=>!(x.v.zero_saiu&&x.S.s===OK));it.length=0;it.push(...it2);
  if(!it.length)return '<p class="ptVazio">✅ Tudo em dia: nenhuma venda com 0 km na loja pendente de documento.</p>';
  if(!busc)it.sort((a,b)=>(b.S.s.k-a.S.s.k)||String(b.v.data_venda).localeCompare(String(a.v.data_venda)));
  if(!it.some(x=>x.v.venda_id===selV))selV=it[0].v.venda_id;
  const sel=it.find(x=>x.v.venda_id===selV),v=sel.v;
  const esq=it.map(x=>`<button class="pvItem ${x.v.venda_id===selV?'on':''}" data-pt="pv-sel" data-v="${esc(x.v.venda_id)}"><span><b>${esc(x.v.cliente||'')}</b><small>${esc(tit(x.v.modelo||''))} · ${esc(tit(x.v.vendedor||''))} · ${x.v.placa?'troca '+esc(x.v.placa):'sem troca'}</small></span><span class="pvI">${x.S.i}</span></button>`).join('');
  const dir=`<div class="pvTop"><div><h3>${esc(v.cliente||'')}</h3><small>${esc(tit(v.modelo||''))} · ${esc(v.chassi||'')} · ${esc(tit(v.vendedor||''))} · pedido ${esc(v.pedido||'')} · ${v.placa?'troca '+esc(v.placa):'sem carro na troca'}</small></div><span class="pvSelo" style="color:${sel.S.s.c};background:${sel.S.s.bg};border-color:${sel.S.s.bd}">${sel.S.t}</span></div>
   <div class="pvGrid">${sel.P.map(p=>`<div class="pvBox" style="border-color:${p.s.bd};background:${p.s.bg}"><div class="pvH"><b>${p.n}</b><span style="color:${p.s.c}">${p.s.t}</span></div><div>${p.l1}</div>${p.l2?`<small>${p.l2}</small>`:''}<div class="pvBt">${fbt(p.f)}${p.bt||''}</div></div>`).join('')}</div>
   <p class="ptDica">Cada passo se atualiza sozinho quando alguém marca no sistema. Vermelho = o que falta, é o que você cobra. 📤 vai no malote para o escritório · 📥 chega na mão da Tailane.</p>`;
  return `<div class="pvWrap"><div class="pvEsq"><div class="pvTit">Vendas com 0 km na loja · toque no nome (${it.length})</div>${esq}</div><div class="pvDir">${dir}</div></div>`;
 }
 /* 23/12 gerente: "coloca minha tela como a dela, para aparecer o que precisa fazer" — mesma visão da Tailane: 3 colunas, 1 botão da vez */
 function htmlFazer(){
  if(carregando&&!PAINEL)return '<p class="ptVazio">Carregando…</p>';
  const q=busca.trim().toUpperCase(),ac=(...xs)=>!q||xs.some(x=>String(x||'').toUpperCase().includes(q));
  const proc=[],semi=[];
  for(const v of PAINEL||[]){const antes=v.zero_saiu&&v.zero_saiu<'2026-12-22',m=v.malote;
   if(!ac(v.cliente,v.chassi,v.pedido,v.placa,v.vendedor,v.modelo,m?.placa))continue;
   if(!v.zero_saiu&&!(v.protocolos||[]).some(p=>!p.cancelado_em))proc.push({v,rec:v.recebido});
   if(!antes&&m&&m.recebido_carro&&m.estado!=='enviado')semi.push({v,m,falta:m.estado!=='entregue'||!m.foto});}
  const past=(PASTL||[]).filter(x=>!x.confirmada_em&&ac(x.cliente,x.chassi,x.vendedor,x.modelo)),chegou=x=>!!(x.entregue_em||x.recebida_em);
  const ln=(cls,nome,sub,dir)=>`<div class="fzLn ${cls}"><div class="fzT"><b>${esc(tit(nome||'—'))}</b><small>${sub}</small></div><div class="fzB">${dir}</div></div>`;
  const fb=f=>f?` <button class="ptMini" data-pt="foto" data-f="${esc(f)}">📷</button>`:'';
  const P=proc.sort((a,b)=>(!!a.rec-!!b.rec)||String(a.v.data_venda).localeCompare(String(b.v.data_venda))).map(({v,rec})=>{
   const sub=`${esc(tit(v.modelo||''))} · ${esc(tit(v.vendedor||''))} · venda ${esc(dm(v.data_venda?v.data_venda+'T12:00':''))}`;
   if(rec)return ln('ok',v.cliente,sub,`<span class="fzOk">📥 Recebido ${esc(dm(rec.em))}</span><small>espera o 📦 malote</small>${fb(rec.foto)}`);
   const u=uteis(v.data_venda);return ln(u>=2?'ruim':'',v.cliente,sub+(u>=2?` · <b class="fzR">${u} dias úteis</b>`:''),`<button class="ptEnv ${u>=2?'atr':''}" data-pt="abrir-envio" data-v="${esc(v.venda_id)}">📥 Recebi o processo</button>`);}).join('');
  const PA=past.sort((a,b)=>chegou(a)-chegou(b)).map(x=>{const sub=`${esc(tit(x.modelo||''))} · ${esc(x.chassi||'')} · ${esc(tit(x.vendedor||''))}`;
   if(chegou(x))return ln('ok',x.cliente,sub+`<br>${x.manual?'✅':'❌'} Manual · ${x.nota?'✅':'❌'} Nota · ${x.chave?'✅':'❌'} Chave reserva`,`<span class="fzAz">⏳ ${esc(tit(x.vendedor||'Vendedor'))} ainda não pegou</span>${fb(x.foto)}`);
   return ln('',x.cliente,sub,`<button class="ptEnv" data-pt="fz-past" data-id="${esc(x.id)}">📁 A pastinha chegou</button>`);}).join('');
  const S=semi.sort((a,b)=>b.falta-a.falta).map(({v,m,falta})=>{const sub=`Placa <b>${esc(m.placa||'')}</b> ${esc(tit(m.modelo||''))} · ${esc(tit(v.vendedor||''))} · carro chegou ${esc(dm(m.recebido_carro))}`;
   if(!falta)return ln('ok',v.cliente,sub+(m.itens?'<br>'+[['manual','Manual'],['chave','Chave reserva'],['laudo','Laudo']].map(([k,t])=>(m.itens[k]?'✅ ':'❌ ')+t).join(' · '):''),`<span class="fzOk">📥 Recebido ${esc(dm(m.entregue_em))}</span><small>espera o 📦 malote</small>${fb(m.foto)}`);
   const d=diasDe(m.recebido_carro);return ln(d>=3?'ruim':'',v.cliente,sub,`<button class="ptEnv ${d>=3?'atr':''}" data-pt="rec-semi" data-id="${esc(m.id)}" data-p="${esc(m.placa||'')}">📥 Recebi · marcar + foto</button>`);}).join('');
  const malN=proc.filter(x=>x.rec).length+semi.filter(x=>x.m.estado==='entregue').length;
  const col=(n,ic,t,dica,h)=>`<div class="fzCol"><h3><span class="fzN">${n}</span> ${ic} ${t}</h3><p class="fzD">${dica}</p>${h||'<p class="ptVazio">Nada para fazer ✓</p>'}</div>`;
  return `<div class="fzTar">${col(1,'📄','Processo da venda','Vendedor entrega o processo → 📥 Recebi → marque os papéis + 📷 foto',P)}
   ${col(2,'📁','Pastinha do 0 km','Chega do escritório depois de faturar → 📁 A pastinha chegou → marque + 📷 foto',PA)}
   ${col(3,'🔁','Doc do seminovo','Manual + chave reserva + laudo do carro da troca → 📥 Recebi → marque + 📷 foto',S)}</div>
   <div class="fzBar"><button class="ptMal" data-pt="malote-abrir" style="background:#7c3aed;color:#fff;border-color:#7c3aed">📦 O malote passou${malN?' · '+malN+' para enviar':''}</button></div>`;
 }

 function htmlHist(){
  if(!HIST||histQ!==busca.trim())return '<p class="ptVazio">Procurando…</p>';
  if(!HIST.length)return '<p class="ptVazio">Nada encontrado com essa busca.</p>';
  const lin=(ic,cor,quando,txt,bt='')=>`<div class="ptHl"><span class="ptHi" style="color:${cor}">${ic}</span><span class="ptHd">${esc(quando||'')}</span><span class="ptHt">${txt}</span><span>${bt}</span></div>`;
  const vd='#15803d',am='#b45309',cz='#94a3b8',vm='#b91c1c';
  return HIST.map(v=>{const it=[];
   it.push(lin('🛒',vd,dh(v.data_venda?v.data_venda+'T12:00':'').split(' ')[0],`Venda Nº ${esc(v.numero)} · pedido ${esc(v.pedido||'')}`));
   const pr=v.protocolos||[],rc=v.recebido;
   if(rc)it.push(lin('📥',vd,dh(rc.em),`Processo recebido pela Tailane${rc.por?' · '+esc(rc.por):''}`,rc.foto?`<button class="ptMini" data-pt="foto" data-f="${esc(rc.foto)}">📷 Foto</button>`:''));
   if(!pr.length&&rc)it.push(lin('📦',am,'','Processo recebido · <b>falta ir no malote</b>'));
   else if(!pr.length)it.push(lin('📄',L.some(x=>x.id===v.venda_id)?am:cz,'',`Processo ao escritório: <b>ainda não enviado</b>`,L.some(x=>x.id===v.venda_id)?`<button class="ptMini" data-pt="abrir-envio" data-v="${esc(v.venda_id)}">📤 Enviar processo</button>`:''));
   pr.forEach(p=>it.push(p.cancelado_em
    ?lin('✕',vm,antigo(p.id)?'':dh(p.enviado_em),`<s>Processo enviado · protocolo ${nProt(p.id)}</s> — <b>cancelado ${esc(dm(p.cancelado_em))}</b>${p.cancelado_motivo?' · '+esc(p.cancelado_motivo):''}`)
    :lin('📮',vd,antigo(p.id)?'antes do sistema':dh(p.enviado_em),`Processo foi no malote · <b>protocolo ${nProt(p.id)}</b>${p.malote?' · malote Nº '+String(p.malote).padStart(4,'0'):''}${p.por?' · por '+esc(p.por):''}<br><small>${(p.itens||[]).map(k=>esc(nomeItem(p.processo,k))).join(' · ')}</small>`,antigo(p.id)?'':`<button class="ptMini" data-pt="comprovante" data-prot="${p.id}">🖨 Comprovante</button>`)));
   it.push(v.nf_numero||v.situacao==='REFAT'?lin('🧾',vd,dh(v.nf_emissao).split(' ')[0],v.nf_numero?`Faturado · NF ${esc(v.nf_numero)}`:'Faturado (REFAT)'):lin('🧾',am,'','Aguardando faturar'));
   const pa=v.pastinha;
   if(pa&&pa.chegou_em){const veio=[pa.manual&&'manual',pa.nota&&'nota',pa.chave&&'chave reserva'].filter(Boolean).join(', ')||'nada marcado';
    it.push(lin('📁',vd,dh(pa.chegou_em),`Pastinha chegou${pa.por?' · marcada por '+esc(pa.por):''} · veio: ${esc(veio)}${pa.obs?'<br><small>'+esc(pa.obs)+'</small>':''}`,pa.foto?`<button class="ptMini" data-th="foto" data-f="${esc(pa.foto)}">📷 Foto</button>`:''));
    it.push(pa.pegou_em?lin('✅',vd,dh(pa.pegou_em),`Vendedor pegou a pastinha${pa.pegou_por?' · '+esc(pa.pegou_por):''}`):lin('⏳',am,'','Vendedor ainda não pegou a pastinha'));}
   else it.push(lin('📁',cz,'','Pastinha: ainda não marcada como chegou'));
   const m=v.malote;
   if(m){it.push(lin('🔁',m.recebido_carro?vd:am,dh(m.recebido_carro),m.recebido_carro?`Carro da troca recebido · ${esc(m.placa||'')} ${esc(tit(m.modelo||''))}`:`Carro da troca ${esc(m.placa||'')}: ainda não recebido`));
    if(m.recebido_carro){it.push(m.entregue_em?lin('📥',vd,dh(m.entregue_em),'Doc do seminovo recebido pela Tailane (manual, chave, laudo)',m.foto?`<button class="ptMini" data-pt="foto" data-f="${esc(m.foto)}">📷 Foto</button>`:''):lin('📥',am,'','Doc do seminovo: vendedor ainda não entregou à Tailane'));
     if(m.entregue_em)it.push(m.enviado_em?lin('📦',vd,dh(m.enviado_em),`Doc do seminovo foi no malote${m.malote_id?' Nº '+String(m.malote_id).padStart(4,'0'):''}`):lin('📦',am,'','Doc do seminovo recebido · <b>falta ir no malote</b>'));}}
   else if(v.placa)it.push(lin('🔁',cz,'',`Carro da troca ${esc(v.placa)}: ainda não cadastrado`));
   return `<div class="ptHc"><div class="ptHh"><b>${esc(v.cliente||'')}</b><small>${esc(tit(v.modelo||''))} · ${esc(v.chassi||'')} · ${esc(tit(v.vendedor||''))} · pedido ${esc(v.pedido||'')}${v.placa?' · troca '+esc(v.placa):''}</small></div>${it.join('')}</div>`;}).join('');
 }
 function pintar(){
  if(!ov)return;const pend=pendentes(),comp=L.filter(completo),atr=pend.filter(atrasada).length;
  const achar=v=>casa(v.cliente,v.pedido,v.vendedor,v.numero,v.vu_placa,v.chassi);
  const lista=[...pend.filter(achar),...(busca.trim()?comp.filter(achar):[])];   // 21/12 gerente: enviado sai da tela; só volta procurando nome, chassi ou pedido
  ov.querySelector('.ptCorpo').innerHTML=`
   ${aviso?`<div class="ptAviso ${aviso.erro?'erro':''}"><span>${esc(aviso.t)}</span><button data-pt="fecha-aviso">OK, entendi</button></div>`:''}
   <div class="ptAbas"><button data-pt="aba" data-a="fazer" class="${aba==='fazer'?'on':''}">📋 O que fazer</button><button data-pt="aba" data-a="venda" class="${aba==='venda'?'on':''}">🗂 Por venda</button><button data-pt="aba" data-a="enviar" class="${aba==='enviar'?'on':''}">⏳ A enviar <b>${pend.length}</b>${atr?` <span class="ptAtr">🚨 ${atr}</span>`:''}</button>
    ${window.AzzTailaneHub?.abas?.(aba)||''}
    <button data-pt="aba" data-a="caderno" class="${aba==='caderno'?'on':''}">📒 Caderno de protocolo</button>
    <button class="ptMal" data-pt="malote-abrir" style="background:#7c3aed;color:#fff;border-color:#7c3aed">📦 O malote passou</button>
    <input class="ptBusca" data-campo="busca" placeholder="🔎 procurar: nome, chassi, placa ou pedido" value="${esc(busca)}"></div>
   ${aba==='enviar'&&!buscando()&&aba!=='venda'?`<p class="ptDica">① Vendedor entregou o processo → <b>📥 Recebi o processo</b> + foto. ② Rapaz do malote chegou → <b>📦 O malote passou</b> e confirme o que vai. Quando tudo é enviado, a venda sai daqui e fica guardada — para ver de novo, procure pelo <b>nome, chassi ou pedido</b>. (${comp.length} já enviada${comp.length===1?'':'s'})</p>`:''}
   ${canc?`<div class="ptForm ptCanc"><h3>✕ Cancelar o protocolo ${nProt(canc.id)}</h3><p>Escreva o motivo (ex.: enviado errado, vai reenviar):</p><input class="ptObs" placeholder="Motivo"><div class="ptBts"><button class="ptPri" data-pt="canc-ok" style="background:#dc2626!important;border-color:#dc2626!important">✕ Cancelar protocolo</button><button data-pt="canc-fechar">Voltar</button></div></div>`:''}${MAL?htmlMalote():''}${form?htmlForm():''}
   ${aba==='fazer'?htmlFazer():aba==='venda'?htmlPorVenda():buscando()?htmlHist():(aba==='pastinha'||aba==='malote')?(window.AzzTailaneHub?.corpo?.(aba,busca)||''):carregando?'<p class="ptVazio">Carregando…</p>':aba==='caderno'?tabelaCaderno():tabelaEnviar(lista)}`;
 }
 function comprovante(id){
  if(antigo(id)){aviso={t:'Registro antigo: enviado ao escritório antes do protocolo existir — não tem comprovante.'};pintar();return;}
  const c=CAD.find(x=>x.id==id);let v,e;
  if(!c){for(const x of L){const y=(x.envios||[]).find(z=>z.id==id);if(y){v=x;e=y;break;}}}
  if(!c&&!e)for(const h of [...(HIST||[]),...(PAINEL||[])]){const y=(h.protocolos||[]).find(z=>z.id==id);if(y){v={...h,vu_placa:h.placa};e=y;break;}}
  const d=c?{id:c.id,processo:c.processo,itens:c.itens,obs:c.obs,destino:c.destino,enviado_em:c.enviado_em,por:c.por,numero:c.numero,pedido:c.pedido,cliente:c.cliente,vendedor:c.vendedor,modelo:c.modelo,vu_placa:c.vu_placa}
   :e?{...e,numero:v.numero,pedido:v.pedido,cliente:v.cliente,vendedor:v.vendedor,modelo:v.modelo,vu_placa:v.vu_placa}:null;
  if(!d)return msg('Protocolo não encontrado. Abra o 📒 Caderno e tente de novo.',true);
  const P=PROC[d.processo]||{nome:d.processo,ic:''};
  const via=t=>`<div class="via"><div class="cab"><div><b>RENAULT AZZURRA CAXIAS</b><br>Protocolo de envio de documentos</div><div class="num">${nProt(d.id)}<small>${t}</small></div></div>
   <table><tr><td>Para</td><td><b>${esc(d.destino||'Escritório Barra')}</b></td></tr><tr><td>Enviado em</td><td>${esc(dh(d.enviado_em))} · por ${esc(d.por||'')}</td></tr>
   <tr><td>Venda</td><td>Nº ${esc(d.numero)} · Pedido ${esc(d.pedido||'')} · ${esc(d.modelo||'')}</td></tr><tr><td>Cliente</td><td><b>${esc(d.cliente||'')}</b></td></tr><tr><td>Vendedor</td><td>${esc(d.vendedor||'')}</td></tr>
   ${d.processo==='usado'&&d.vu_placa?`<tr><td>Usado</td><td>Placa ${esc(d.vu_placa)}</td></tr>`:''}
   <tr><td>Documento</td><td><b>${esc(P.nome)}</b></td></tr><tr><td>Itens</td><td>${(d.itens||[]).map(k=>'☑ '+esc(nomeItem(d.processo,k))).join('<br>')}</td></tr>
   ${d.obs?`<tr><td>Obs.</td><td>${esc(d.obs)}</td></tr>`:''}</table>
   <div class="ass"><div>Recebido por: ________________________________</div><div>Data: ____/____/______ &nbsp; Hora: ____:____</div></div></div>`;
  const w=window.open('','_blank');if(!w)return msg('O navegador bloqueou a janela do comprovante. Toque em 🖨 Comprovante de novo.',true);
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
  if(a==='foto'){verFoto(b.dataset.f);return;}
  if(a==='malote-abrir'){abrirMalote();return;}
  if(a==='fz-past'){const x=(PASTL||[]).find(y=>y.id===b.dataset.id);try{await receberPastinha(b.dataset.id,{cliente:x?.cliente,vendedor:x?.vendedor,chassi:x?.chassi});await carregar();}catch{}return;}
  if(a==='pv-sel'){selV=b.dataset.v;pintar();return;}
  if(a==='rec-semi'){const x=[...(PAINEL||[]),...(HIST||[])].find(y=>y.malote?.id===b.dataset.id);try{await receberSeminovo(b.dataset.id,b.dataset.p,{cliente:x?.cliente,vendedor:x?.vendedor,itens:x?.malote?.itens});await carregar();aviso={t:'✅ Doc do seminovo '+(b.dataset.p||'')+' recebido com foto. Vai no 📦 malote quando o rapaz passar.'};pintar();}catch{}return;}
  if(a==='mal-fechar'){MAL=null;pintar();return;}
  if(a==='mal-ck'&&MAL){const S=b.dataset.t==='p'?MAL.selP:MAL.selS,id=b.dataset.id;S.has(id)?S.delete(id):S.add(id);pintar();return;}
  if(a==='mal-ok'&&MAL){const n=MAL.selP.size+MAL.selS.size;if(!n)return;   // 23/12: sem janela de confirmar do navegador (Tailane: tudo na tela) — o quadro do malote já é a confirmação
   b.disabled=true;try{const foto=MAL.file?await subirFoto('malote',MAL.file):null;
    const r=await rpc('azz_malote_confirmar',{p_vendas:[...MAL.selP],p_vus:[...MAL.selS],p_foto:foto});MAL=null;await carregar();window.AzzTailaneHub?.carregar?.();
    aviso={t:`📦 Malote Nº ${String(r.malote).padStart(4,'0')} registrado. Imprima o comprovante e peça para o rapaz do malote assinar.`};pintar();imprimirMalote(r.malote);}
   catch(err){b.disabled=false;aviso={t:'Não registrou: '+err.message,erro:true};pintar();}return;}
  if(a==='desfazer-rec'){if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='↩ Toque de novo para desfazer';b.style.cssText='background:#fee2e2!important;border-color:#dc2626';return;}try{await rpc('azz_processo_receber',{p_venda:b.dataset.v,p_itens:[],p_foto:null,p_desfazer:true});await carregar();}catch(err){aviso={t:err.message,erro:true};pintar();}return;}
  if(a==='aba'&&(b.dataset.a==='pastinha'||b.dataset.a==='malote')){aba=b.dataset.a;form=null;pintar();window.AzzTailaneHub?.carregar?.();return;}   // 22/12 gerente: pastinha e malote dentro do 📮
  if(a==='aba'&&(b.dataset.a==='venda'||b.dataset.a==='fazer')){aba=b.dataset.a;form=null;await carregar();return;}
  if(a==='aba'){aba=b.dataset.a;form=null;if(aba==='caderno'){carregando=true;pintar();try{CAD=await rpc('azz_protocolo_caderno',{p_dias:120})||[];}catch(err){aviso={t:err.message,erro:true};}carregando=false;}pintar();return;}
  if(a==='abrir-envio'){form={v:b.dataset.v,p:'completo',itens:new Set(),obs:'',file:null};MAL=null;pintar();ov.querySelector('.ptForm')?.scrollIntoView({behavior:'smooth',block:'center'});return;}
  if(a==='item'&&form){const k=b.dataset.k;form.itens.has(k)?form.itens.delete(k):form.itens.add(k);pintar();return;}
  if(a==='cancelar-form'){form=null;pintar();return;}
  if(a==='confirmar'&&form){const vv=L.find(x=>x.id===form.v);if(!form.file){aviso={t:'Falta a 📷 foto do processo.',erro:true};pintar();return;}
   b.disabled=true;try{const req=itensReq(vv);const foto=await subirFoto('processo/'+form.v,form.file);
    await rpc('azz_processo_receber',{p_venda:form.v,p_itens:[...form.itens].filter(k=>req.includes(k)),p_foto:foto,p_obs:form.obs||null});form=null;await carregar();
    aviso={t:`📥 Processo de ${tit(vv?.cliente||'')} recebido. Quando o malote passar, toque em 📦 O malote passou.`};pintar();}
   catch(err){b.disabled=false;aviso={t:'Não registrou: '+err.message,erro:true};pintar();}return;}
  if(a==='comprovante'){comprovante(b.dataset.prot);return;}
  if(a==='cancelar-prot'){canc={id:b.dataset.prot};pintar();ov.querySelector('.ptCanc input')?.focus();return;}
  if(a==='canc-fechar'){canc=null;pintar();return;}
  if(a==='canc-ok'&&canc){const m=(ov.querySelector('.ptCanc input')?.value||'').trim();if(!m){aviso={t:'Escreva o motivo para cancelar o protocolo.',erro:true};pintar();return;}b.dataset.prot=canc.id;canc=null;
   try{await rpc('azz_protocolo_cancelar',{p_id:+b.dataset.prot,p_motivo:m});CAD=await rpc('azz_protocolo_caderno',{p_dias:120})||[];await carregar();aviso={t:'Protocolo cancelado. Agora pode enviar de novo.'};pintar();}catch(err){aviso={t:err.message,erro:true};pintar();}return;}
  if(v&&['sem-usado','tem-usado','tem-gnv','sem-gnv'].includes(a)){
   const sem=a==='sem-usado'?true:a==='tem-usado'?false:v.sem_usado,gnv=a==='tem-gnv'?true:a==='sem-gnv'?false:v.gnv;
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
 #azzPt .ptAbas button.ptMal,#azzPt .ptMal{border:0!important;background:#7c3aed!important;color:#fff!important;border-radius:12px;padding:10px 16px;font-weight:900;font-size:16px}
 #azzPt .ptFoto{display:inline-flex;align-items:center;min-height:48px;padding:0 16px;border:2px dashed #2563eb;border-radius:12px;background:#eff6ff;color:#1e3a8a;font-weight:800;cursor:pointer;margin:6px 0}#azzPt .ptFoto.ok{border-color:#16a34a;background:#f0fdf4;color:#166534}
 #azzPt .ptRec{display:inline-flex;flex-direction:column;font-weight:800;color:#92400e}#azzPt .ptRec small{font-weight:700}
 #azzPt .ptMl{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #e2e8f0}#azzPt .ptMl small{display:block;color:#64748b}#azzPt .ptMl>div{flex:1}
 #azzPt .ptCk{min-width:48px;min-height:44px;border:2px solid #cbd5e1;border-radius:10px;background:#fff;font-size:20px}#azzPt .ptCk.on{border-color:#16a34a;background:#f0fdf4}
 #azzPt .pvWrap{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}#azzPt .pvEsq{flex:1 1 280px;max-width:360px;display:flex;flex-direction:column;gap:8px;max-height:70vh;overflow:auto}
 #azzPt .pvTit{font-size:13px;font-weight:800;color:#475569;text-transform:uppercase}#azzPt .pvItem{flex-shrink:0;display:flex;justify-content:space-between;align-items:center;gap:8px;text-align:left;border:2px solid #e2e8f0;background:#fff;border-radius:12px;padding:10px 12px;min-height:58px}
 #azzPt .pvItem.on{border-color:#1d4ed8;background:#eff6ff}#azzPt .pvItem small{display:block;color:#64748b;font-size:12px}#azzPt .pvI{font-size:18px}
 #azzPt .pvDir{flex:999 1 520px;min-width:0;border:1px solid #e2e8f0;border-radius:14px;padding:16px 18px}#azzPt .pvTop{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:12px}#azzPt .pvTop h3{margin:0;font-size:22px}#azzPt .pvTop small{color:#64748b}
 #azzPt .pvSelo{border:1px solid;border-radius:999px;padding:6px 12px;font-weight:800;white-space:nowrap}#azzPt .pvGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
 #azzPt .pvBox{border:2px solid;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:5px}#azzPt .pvH{display:flex;justify-content:space-between;gap:6px;font-size:15px}#azzPt .pvH span{font-weight:800;font-size:13px;white-space:nowrap}#azzPt .pvBox small{color:#64748b}#azzPt .pvBt{display:flex;gap:6px;flex-wrap:wrap}
 #azzPt .fzTar{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}#azzPt .fzCol{border:1px solid #e2e8f0;border-radius:14px;padding:12px;background:#f8fafc}
 #azzPt .fzCol h3{margin:0 0 2px;font-size:17px}#azzPt .fzN{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#0b1b2e;color:#fff;font-size:14px}#azzPt .fzD{margin:0 0 8px;color:#64748b;font-size:13px}
 #azzPt .fzLn{background:#fff;border:2px solid #e2e8f0;border-radius:12px;padding:10px;margin:0 0 8px;display:flex;flex-direction:column;gap:6px}#azzPt .fzLn.ruim{border-color:#fca5a5;background:#fef2f2}#azzPt .fzLn.ok{border-color:#bbf7d0}
 #azzPt .fzT small{display:block;color:#64748b}#azzPt .fzB{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#azzPt .fzB small{color:#64748b}#azzPt .fzOk{color:#15803d;font-weight:800}#azzPt .fzAz{color:#1d4ed8;font-weight:800}#azzPt .fzR{color:#b91c1c}
 #azzPt .fzBar{display:flex;gap:10px;margin-top:12px}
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
  ov.addEventListener('change',e=>{const c=e.target.dataset?.campo,f=e.target.files?.[0];if(!f)return;if(c==='foto'&&form){form.file=f;pintar();}if(c==='mal-foto'&&MAL){MAL.file=f;pintar();}});
  ov.addEventListener('input',e=>{const c=e.target.dataset?.campo;if(c==='obs'&&form)form.obs=e.target.value;if(c==='busca'){busca=e.target.value;buscarHist();const pos=e.target.selectionStart;pintar();const i=ov.querySelector('.ptBusca');i.focus();try{i.setSelectionRange(pos,pos);}catch{}}});
  aba=['pastinha','malote','caderno','enviar','venda'].includes(qual)?qual:'fazer';form=null;busca='';HIST=null;MAL=null;carregar();if(aba==='pastinha'||aba==='malote')window.AzzTailaneHub?.carregar?.();
 }
 async function contar(){try{L=await rpc('azz_protocolo_lista',{p_desde:'2026-12'})||[];}catch{return null;}const r=resumo();window.dispatchEvent(new CustomEvent('azz-protocolo',{detail:r}));return r;}
 /* 23/12 gerente (logado como Tailane): "quando clica em recebi não aparece pra marcar o que recebeu e nem a opção de colocar a foto".
    Antes: aviso do navegador + input criado na hora → a câmera não abria (o alert tira o "toque" do usuário) e não tinha a lista de itens.
    Agora: formulário NA TELA (igual ao da pastinha) — Manual · Chave reserva · Laudo de avaliação + 📷 foto obrigatória (câmera ou 🖼 Galeria).
    Usado pela tela da Tailane, pela aba 🔁 Doc do seminovo e pelo 🗂 Por venda. Sem alert/confirm (ela é surda: tudo visual). */
 function msg(t,erro){if(ov){aviso={t,erro:!!erro};pintar();return;}
  const d=document.createElement('div');d.className='azzMsgT';d.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99999;max-width:92vw;display:flex;gap:12px;align-items:center;border-radius:14px;padding:14px 16px;font:800 17px system-ui,sans-serif;color:#0b1b2e;background:'+(erro?'#fee2e2;border:3px solid #dc2626':'#dcfce7;border:3px solid #16a34a');
  d.innerHTML=`<span>${esc(t)}</span><button type="button" style="margin-left:auto;border:0;background:#0b1b2e!important;color:#fff!important;border-radius:10px;padding:10px 16px;font-weight:800;width:auto!important">OK, entendi</button>`;
  d.querySelector('button').onclick=()=>d.remove();document.body.appendChild(d);}
 const SEMI_ITENS=[['manual','📘 Manual'],['chave','🔑 Chave reserva'],['laudo','📋 Laudo de avaliação']];
 const PAST_ITENS=[['manual','📘 Manual'],['nota','📄 Nota'],['chave','🔑 Chave reserva']];
 let SEMI=null,semiBox=null;
 function semiPintar(){
  if(!semiBox)return;const f=SEMI,falta=!f.file&&!f.fotoAntiga;
  const IT=f.tipo==='past'?PAST_ITENS:SEMI_ITENS;
  semiBox.innerHTML=`<div class="smBox"><h2>${f.tipo==='past'?'📁 A pastinha do 0 km chegou':'📥 Recebi o doc do seminovo'}${f.placa?' · '+esc(f.placa):''}</h2>
   ${f.cliente?`<p class="smSub">Cliente <b>${esc(tit(f.cliente))}</b>${f.vendedor?' · vendedor <b>'+esc(tit(f.vendedor))+'</b>':''}</p>`:''}
   ${f.erro?`<div class="smErro"><span>${esc(f.erro)}</span><button type="button" data-sm="erro-ok">OK, entendi</button></div>`:''}
   <p class="smPasso"><b>1.</b> ${f.tipo==='past'?'Toque no que veio na pastinha:':'Toque no que o vendedor te entregou:'}</p>
   <div class="smItens">${IT.map(([k,t])=>`<button type="button" data-sm="item" data-k="${k}" class="${f.itens[k]?'on':''}">${f.itens[k]?'✅':'⬜'} ${t}</button>`).join('')}</div>
   <input class="smObs" data-sm-campo="obs" placeholder="Observação (opcional) — ex.: veio sem a chave reserva" value="${esc(f.obs||'')}">
   <p class="smPasso"><b>2.</b> Tire a foto do que recebeu (obrigatória):</p>
   <label class="smFoto ${f.file?'ok':''}">📷 ${f.file?'Foto pronta ✓ (tocar para trocar)':'Tirar a foto'}<input type="file" accept="image/*" capture="environment" data-sm-campo="foto" hidden></label>
   ${f.previa?`<img class="smPrev" src="${f.previa}" alt="">`:''}
   ${falta?'<p class="smFalta">📷 Falta a foto para salvar.</p>':''}
   <div class="smBts"><button type="button" class="smPri" data-sm="salvar" ${falta||f.enviando?'disabled':''}>${f.enviando?'Salvando…':'💾 Salvar recebimento'}</button><button type="button" data-sm="cancelar">Cancelar</button></div>
   <p class="smDica">Depois de salvar, ele vai junto quando o <b>📦 malote passar</b>.</p></div>`;
 }
 const SEMI_CSS=`#azzSemi{position:fixed;inset:0;z-index:99995;background:rgba(10,20,35,.6);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:14px}
  #azzSemi .smBox{background:#fff;border-radius:16px;width:min(640px,100%);padding:16px 18px 20px;font:16px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#0b1b2e;border:4px solid #2563eb}
  #azzSemi h2{margin:0 0 4px;font-size:22px}#azzSemi .smSub{margin:0 0 8px;color:#334155}#azzSemi .smPasso{margin:12px 0 4px;font-size:17px}
  #azzSemi button{font:inherit;cursor:pointer;width:auto!important;box-shadow:none!important}
  #azzSemi .smItens{display:flex;flex-wrap:wrap;gap:8px}#azzSemi .smItens button{min-height:58px;padding:0 16px;border:2px solid #94a3b8!important;border-radius:12px;background:#fff!important;color:#0b1b2e!important;font-size:17px;font-weight:800}
  #azzSemi .smItens button.on{background:#dcfce7!important;border-color:#16a34a!important}
  #azzSemi .smObs{width:100%;box-sizing:border-box;min-height:46px;border:2px solid #94a3b8;border-radius:10px;padding:0 10px;font-size:16px;margin-top:10px}
  #azzSemi .smFoto{display:inline-flex;align-items:center;min-height:56px;padding:0 18px;border:3px dashed #2563eb;border-radius:12px;background:#eff6ff;color:#1e3a8a;font-weight:900;font-size:17px;cursor:pointer}
  #azzSemi .smFoto.ok{border-color:#16a34a;background:#f0fdf4;color:#166534}#azzSemi .smPrev{display:block;max-width:100%;max-height:220px;border-radius:10px;margin:8px 0}
  #azzSemi .smFalta{color:#b91c1c;font-weight:800;margin:6px 0}#azzSemi .smBts{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
  #azzSemi .smBts button{min-height:54px;padding:0 18px;border-radius:12px;border:2px solid #0b1b2e!important;background:#fff!important;color:#0b1b2e!important;font-weight:800;font-size:17px}
  #azzSemi .smBts .smPri{background:#16a34a!important;border-color:#16a34a!important;color:#fff!important}#azzSemi .smBts .smPri:disabled{opacity:.4;cursor:not-allowed}
  #azzSemi .smErro{display:flex;gap:10px;align-items:center;background:#fee2e2;border:3px solid #dc2626;border-radius:12px;padding:10px 12px;font-weight:800;margin:8px 0}
  #azzSemi .smErro button{margin-left:auto;border:0;background:#0b1b2e!important;color:#fff!important;border-radius:10px;padding:8px 14px;font-weight:800}
  #azzSemi .smDica{color:#475569;font-size:14px;margin:10px 0 0}`;
 function receberPastinha(id,info={}){return receberSeminovo(id,info.chassi||'',{...info,tipo:'past'});}   // 23/12: mesma janela, itens da pastinha
 function receberSeminovo(id,placa,info={}){return new Promise((ok,ruim)=>{
  if(!document.getElementById('azzSemiCss')){const st=document.createElement('style');st.id='azzSemiCss';st.textContent=SEMI_CSS;document.head.appendChild(st);}
  semiBox?.remove();const it=info.itens||{};
  SEMI={id,placa,tipo:info.tipo||'semi',cliente:info.cliente||'',vendedor:info.vendedor||'',itens:{manual:!!it.manual,nota:!!it.nota,chave:!!it.chave,laudo:!!it.laudo},obs:info.obs||'',file:null,previa:null,fotoAntiga:null,erro:'',enviando:false,ok,ruim};
  semiBox=document.createElement('div');semiBox.id='azzSemi';document.body.appendChild(semiBox);
  const fechar=()=>{try{if(SEMI?.previa)URL.revokeObjectURL(SEMI.previa);}catch{}semiBox?.remove();semiBox=null;SEMI=null;};
  semiBox.addEventListener('click',async e=>{const b=e.target.closest('[data-sm]');if(!b||!SEMI)return;const a=b.dataset.sm;
   if(a==='item'){SEMI.itens[b.dataset.k]=!SEMI.itens[b.dataset.k];semiPintar();return;}
   if(a==='erro-ok'){SEMI.erro='';semiPintar();return;}
   if(a==='cancelar'){const r=SEMI.ruim;fechar();r(Error('cancelado'));return;}
   if(a==='salvar'){if(!SEMI.file){SEMI.erro='Falta a 📷 foto. Toque em "Tirar a foto".';semiPintar();return;}
    SEMI.enviando=true;SEMI.erro='';semiPintar();
    if(SEMI.tipo==='past'){try{const path=await subirFoto(SEMI.id,SEMI.file),it=SEMI.itens;
      await rpc('azz_pastinha_salvar',{p_veiculo:SEMI.id,p_manual:!!it.manual,p_nota:!!it.nota,p_chave:!!it.chave,p_obs:SEMI.obs||null,p_foto:path});
      const r=SEMI.ok,falta=PAST_ITENS.filter(([k])=>!it[k]).map(([,t])=>t.replace(/^\S+\s/,''));fechar();r({falta});}
     catch(err){if(SEMI){SEMI.enviando=false;SEMI.erro='Não salvou: '+err.message;semiPintar();}}return;}
    try{const path=await subirFoto('seminovo/'+SEMI.id,SEMI.file);
     const itens={manual:!!SEMI.itens.manual,chave:!!SEMI.itens.chave,laudo:!!SEMI.itens.laudo};
     try{await rpc('azz_vu_malote_marcar',{p_id:SEMI.id,p_foto:path,p_itens:itens,p_obs:SEMI.obs||null});}
     catch(e1){if(!/function|não encontr|could not find|schema cache/i.test(e1.message||''))throw e1;
      await rpc('azz_vu_malote_marcar',{p_id:SEMI.id,p_foto:path});}   // banco ainda sem p_itens: grava a foto (os itens ficam só na foto)
     const r=SEMI.ok,falta=SEMI_ITENS.filter(([k])=>!itens[k]).map(([,t])=>t.replace(/^\S+\s/,''));fechar();
     r({itens,falta});}
    catch(err){if(SEMI){SEMI.enviando=false;SEMI.erro='Não salvou: '+err.message;semiPintar();}}
    return;}
  });
  semiBox.addEventListener('input',e=>{if(e.target.dataset?.smCampo==='obs'&&SEMI)SEMI.obs=e.target.value;});
  semiBox.addEventListener('change',e=>{if(e.target.dataset?.smCampo!=='foto'||!SEMI)return;const f=e.target.files?.[0];if(!f)return;
   SEMI.file=f;try{if(SEMI.previa)URL.revokeObjectURL(SEMI.previa);SEMI.previa=URL.createObjectURL(f);}catch{}SEMI.erro='';semiPintar();});
  semiPintar();
 });}
 /* 23/12: "📥 Recebi o processo" chamado da tela da Tailane — abre o 📮 já com o formulário (itens + foto) daquela venda */
 async function receberProcesso(vid){
  abrir('venda');selV=vid;
  try{L=await rpc('azz_protocolo_lista',{p_desde:'2026-12'})||[];}catch(e){aviso={t:e.message,erro:true};pintar();return;}
  if(!L.some(x=>x.id===vid)){aviso={t:'Essa venda não está na lista de processos a receber (já foi enviada?).',erro:true};pintar();return;}
  form={v:vid,p:'completo',itens:new Set(),obs:'',file:null};MAL=null;pintar();ov?.querySelector('.ptForm')?.scrollIntoView({behavior:'smooth',block:'start'});
 }
 window.AzzProtocolo={abrir,contar,receberSeminovo,receberPastinha,receberProcesso,msg,malote:()=>{abrir('venda');abrirMalote();},verFoto,pintar:()=>pintar(),badge:()=>{const b=document.querySelector('[data-prot-topo]');if(b&&ultimo)marcar(b,ultimo);}};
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
