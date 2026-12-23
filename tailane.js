/* AZZ NEX · Tela da Tailane (secretária) — 21/12, gerente: "somente pedidos galpão, estoque com a parte de NF de seminovo e zero km,
   tudo que compete à logística de estoque e recebimento". A Tailane é surda e muda: tudo é visual (texto grande, cores, ícones),
   nada de som, e os avisos ficam na tela até ela fechar (não somem sozinhos).
   Prévia do gerente: painel.html?ver=tailane (só o login do gerente vê; ações continuam com o login dele). */
'use strict';
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const papel=()=>document.getElementById('role')?.value||'';
 const previa=()=>papel()==='gerente'&&(/[?&]ver=tailane\b/.test(location.search)||sessionStorage.getItem('azz-ver-tailane')==='1');
 const ativo=()=>papel()==='secretaria'||previa();
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function req(caminho,{method='GET',body=null}={}){const s=sessao();if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');
  const r=await fetch(AZZ_CONFIG.url+caminho,{method,headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:body?JSON.stringify(body):null});
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}if(!r.ok)throw Error(j?.message||j?.error||'Não deu certo. Confira a internet e tente de novo.');return j;}
 const rpc=(n,a)=>req('/rest/v1/rpc/'+n,{method:'POST',body:a||{}});
 const hojeISO=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
 const dias=iso=>{if(!iso)return null;return Math.max(0,Math.floor((Date.parse(hojeISO())-Date.parse(String(iso).slice(0,10)))/864e5));};
 const selo=n=>n==null?'':`<span class="tlDias ${n>=7?'v':n>=3?'a':'g'}">${n>=7?'🚨 ':''}${n===0?'hoje':n===1?'1 dia':n+' dias'}</span>`;
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
 const fim7=c=>String(c||'').slice(-7).toUpperCase();
 const primeiro=n=>{const p=String(n||'').trim().split(/\s+/)[0]||'';return p?p.charAt(0)+p.slice(1).toLowerCase():'';};

 let VENDAS=new Map(),vendasEm=0,busca='',secao='tudo',aviso=null,manual=(()=>{try{return !localStorage.getItem('azz-tailane-manual-v2');}catch{return true;}})();   // v2 (23/12): passos novos dos documentos — abre de novo 1 vez
 /* 📁 Pastinha do 0 km (21/12, gerente): manual + nota + chave reserva chegam com o carro → Tailane marca o que veio (com foto) →
    "📤 Entreguei ao vendedor" → o vendedor confirma "✅ Recebi a pastinha" na tela dele. RPCs azz_pastinha_*; fotos no bucket azz-nex-pastinhas. */
 let PAST=[],pastEm=0,form=null,PROT=null;window.addEventListener('azz-protocolo',e=>{PROT=e.detail;if(document.getElementById('tailApp'))carregarDocs(true);});const FOTOS=new Map();
 /* 23/12 gerente ("está tudo errado… embolado… quando clica em recebi não aparece pra marcar o que recebeu e nem a opção de colocar a foto"):
    bloco único 📋 Documentos com as 3 tarefas em ordem (1 processo · 2 pastinha · 3 doc do seminovo), cada linha = cliente + UM botão da vez,
    e o 📦 O malote passou. Dados por venda: azz_docs_historico('*') (mesma base do 🗂 Por venda; 0 km já entregue = resolvido). */
 let DOCS=[],docsEm=0;
 async function carregarDocs(force){if(!force&&Date.now()-docsEm<60e3)return;docsEm=Date.now();try{DOCS=await rpc('azz_docs_historico',{p_busca:'*'})||[];if(!form)desenhar();}catch(e){}}
 async function carregarPastinhas(force){if(!force&&Date.now()-pastEm<60e3)return;pastEm=Date.now();try{PAST=await rpc('azz_pastinha_lista')||[];desenhar();}catch(e){}}
 async function urlFoto(path){if(FOTOS.has(path))return FOTOS.get(path);const j=await req('/storage/v1/object/sign/azz-nex-pastinhas/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:{expiresIn:3600}});const u=AZZ_CONFIG.url+'/storage/v1'+(j.signedURL||j.signedUrl);FOTOS.set(path,u);return u;}
 function reduzir(file){return new Promise(ok=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);c.toBlob(b=>{URL.revokeObjectURL(u);ok(b||file);},'image/jpeg',.82);};img.onerror=()=>{URL.revokeObjectURL(u);ok(null);};img.src=u;});}
 async function enviarFoto(vid,file){const b=await reduzir(file);if(!b)throw Error('Esse arquivo não abre como foto. Tire a foto de novo ou escolha outra.');const s=sessao();const path=vid+'/'+Date.now()+'.jpg';
  const r=await fetch(AZZ_CONFIG.url+'/storage/v1/object/azz-nex-pastinhas/'+path,{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'image/jpeg'},body:b});
  if(!r.ok){let m='';try{m=(await r.json()).message;}catch{}throw Error('A foto não subiu'+(m?': '+m:'')+'. Tente de novo.');}return path;}
 async function carregarVendas(force){
  if(!force&&Date.now()-vendasEm<5*60e3)return;vendasEm=Date.now();
  const d=new Date(Date.now()-3*3600e3);d.setUTCMonth(d.getUTCMonth()-4);
  try{const l=await req('/rest/v1/vendas?select=chassi,pedido,cliente,vendedor,situacao,nf_numero,nf_emissao,nf_storage&cancelada_em=is.null&competencia=gte.'+d.toISOString().slice(0,7));
   VENDAS=new Map();for(const v of l||[])if(v.chassi)VENDAS.set(fim7(v.chassi),v);desenhar();}catch(e){}
 }
 const ORDEM_KM={'Test-drive':0,'Estoque':1,'Salão':2,'Vendido':3};
 function dados(){
  const D=typeof db!=='undefined'?db:{cars:[],orders:[],vuOrders:[]};
  const naLoja=c=>c.status==='recebido';
  return {
   caminho:(D.orders||[]).filter(o=>o.status==='pedido').sort((a,b)=>String(a.createdAtISO).localeCompare(String(b.createdAtISO))),
   troca:(D.vuOrders||[]).filter(o=>o.status==='pedido').sort((a,b)=>String(a.createdAtISO).localeCompare(String(b.createdAtISO))),
   // 21/12 gerente: ordem Test-drive → Estoque → Salão → Vendidos (depois os sem classificação)
   km:(D.cars||[]).filter(c=>c.type==='novo'&&naLoja(c)).sort((a,b)=>(ORDEM_KM[a.saleClass]??9)-(ORDEM_KM[b.saleClass]??9)||String(a.model).localeCompare(String(b.model))),
   semi:(D.cars||[]).filter(c=>c.type==='seminovo'&&naLoja(c))
  };
 }
 const casa=(...xs)=>!busca||xs.some(x=>norm(x).includes(norm(busca)));
 const temNF=c=>(c.nfDocuments||[]).length>0||!!c.nfLegacyPath||!!c.nfphoto;
 const nfSemiFeita=c=>temNF(c)||/feita/i.test(c.nfTransfer||'');

 function cartao(cls,titulo,linhas,botoes=''){return `<div class="tlCar ${cls}"><div class="tlCarT">${titulo}</div>${linhas.filter(Boolean).map(l=>`<div class="tlCarL">${l}</div>`).join('')}${botoes?`<div class="tlCarB">${botoes}</div>`:''}</div>`;}

 function htmlCaminho(l){
  return l.map(o=>cartao(dias(o.createdAtISO)>=7?'ruim':'',
   `${esc(o.model)} <small>${esc(o.color||'')}</small>`,
   [`Chassi <b>${esc(o.chassis)}</b> · ${esc(o.origin||'Galpão')}`,
    o.client?`Vendido: <b>${esc(o.client)}</b>${o.seller?' · '+esc(primeiro(o.seller)):''}`:`<span class="tlMut">${esc(o.saleClass||'Estoque')}</span>`,
    `Pedido em ${esc((o.createdAt||'').split(/[ ,]/)[0]||'')} ${selo(dias(o.createdAtISO))}`])).join('');
 }
 function htmlTroca(l){
  return l.map(o=>cartao(dias(o.createdAtISO)>=7?'ruim':'',
   `${esc(o.plate)} <small>${esc(/a informar/i.test(o.model||'')?'modelo a informar':o.model)}</small>`,
   [o.client?`Cliente <b>${esc(o.client)}</b>`:'',o.seller?`Vendedor <b>${esc(primeiro(o.seller))}</b> (quem recebe de praxe)`:'',`Desde ${esc((o.createdAt||'').split(/[ ,]/)[0]||'')} ${selo(dias(o.createdAtISO))}`],
   `<button data-tl="receber-troca" data-id="${esc(o.remoteId)}">📥 Receber e conferir</button>`)).join('');
 }
 function nf0km(c){
  const v=VENDAS.get(fim7(c.chassis));
  if(v?.nf_numero)return `<span class="tlOk">✅ Faturado · NF ${esc(v.nf_numero)}</span>${v.nf_storage?` <button class="tlMini" data-tl="nf-venda" data-path="${esc(v.nf_storage)}">📄 Abrir nota</button>`:''}`;
  if(v&&/REFAT/i.test(v.situacao||''))return `<span class="tlAm">⏳ REFAT · nota ainda não anexada</span>`;
  if(v)return `<span class="tlAm">⏳ Vendido · aguardando faturar</span>`;
  return `<span class="tlMut">Sem venda · carro de estoque</span>`;
 }
 function htmlKm(l){
  return l.map(c=>{const v=VENDAS.get(fim7(c.chassis)),cli=v?.cliente||c.client;
   return cartao(c.saleClass==='Pendente'||!c.saleClass?'amar':'',
   `${esc(c.model)} <small>${esc(c.color||'')}</small>`,
   [`Chassi <b>${esc(c.chassis)}</b> · <span class="tlTag">${esc(c.saleClass||'Sem classificação')}</span>`,
    cli?`Cliente <b>${esc(cli)}</b>${(v?.vendedor||c.seller)?' · '+esc(primeiro(v?.vendedor||c.seller)):''}`:'',
    `NF da venda: ${nf0km(c)}`,temNF(c)?`<button class="tlMini" data-tl="nf" data-id="${esc(c.chassis)}">📎 Nota anexada no carro</button>`:''],
   `<button data-tl="ficha" data-id="${esc(c.chassis)}">🔎 Ver carro</button><button data-tl="saida" data-id="${esc(c.remoteId)}" data-tipo="novo">🚚 Saída / transferir</button>`);}).join('');
 }
 function htmlSemi(l){
  return l.map(c=>{const nf=nfSemiFeita(c),mal=c.malote;
   return cartao(nf?'':'amar',
   `${esc(c.plate)} <small>${esc(c.model||'')} ${esc(c.color&&!/a informar/i.test(c.color)?c.color:'')}</small>`,
   [c.client?`Troca de <b>${esc(c.client)}</b>${c.seller?' · '+esc(primeiro(c.seller)):''}`:`<span class="tlMut">${esc(c.origin||'')}</span>`,
    `NF de transferência: ${nf?`<span class="tlOk">✅ Feita</span>`:`<span class="tlAm">⏳ Pendente · pedir emissão</span>`} <button class="tlMini" data-tl="nf" data-id="${esc(c.plate)}">📄 ${temNF(c)?'Abrir':'Anexar / ver'} nota</button>`,
    `Doc do seminovo: ${maloteSit(c)}`,
    c.rastreador==='Sim'||c.rastreador===true?`<span class="tlRuim">⚠ Tem rastreador · não enviar o carro antes de retirar</span>`:''],
   `<button data-tl="ficha" data-id="${esc(c.plate)}">🔎 Ver carro</button><button data-tl="saida" data-id="${esc(c.remoteId)}" data-tipo="seminovo">🚚 Saída / transferir</button>`);}).join('');
 }
 const maloteSit=c=>c.malote==='enviado'?pill('📤 Foi no malote'+(c.malote_enviado_em?' '+esc(hora(c.malote_enviado_em).split(' às')[0]):''),'az'):c.malote==='entregue'?pill('📥 Recebido · espera o malote','vd'):pill('⏳ Vendedor ainda não entregou','am');

 const hora=iso=>{if(!iso)return'';const d=new Date(iso);return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' às '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});};
 function htmlPastinhas(l){
  return l.map(x=>{const ck=(ok,t)=>`<span class="${ok?'tlOk':'tlRuim'}">${ok?'✅':'❌'} ${t}</span>`,vend=primeiro(x.vendedor)||'vendedor';
   const foto=x.foto?`<img class="tlFoto" data-foto="${esc(x.foto)}" alt="Foto da pastinha" data-tl="ver-foto" data-path="${esc(x.foto)}">`:'';
   let st,cls,bt;
   if(form&&form.id===x.id){return `<div class="tlCar edit"><div class="tlCarT">📁 ${esc(x.modelo)} <small>${esc(x.chassi)}</small></div><div class="tlCarL">Cliente <b>${esc(x.cliente||'—')}</b> · Vendedor <b>${esc(vend)}</b></div>
     <div class="tlCarL"><b>O que veio na pastinha? Toque para marcar:</b></div>
     <div class="tlTog">${[['manual','📘 Manual'],['nota','🧾 Nota'],['chave','🔑 Chave reserva']].map(([k,t])=>`<button data-tl="tog" data-k="${k}" class="${form[k]?'on':''}">${form[k]?'✅':'⬜'} ${t}</button>`).join('')}</div>
     <div class="tlCarL"><input class="tlObs" data-campo="obs" placeholder="Observação (opcional) — ex.: falta a chave reserva" value="${esc(form.obs||'')}"></div>
     <div class="tlCarL"><b>📷 Foto da pastinha</b> ${form.foto||x.foto?'<span class="tlOk">✅ foto pronta</span>':'<span class="tlMut">(tire uma foto do que veio)</span>'}<br><input type="file" accept="image/*" capture="environment" data-campo="foto"></div>
     ${form.previa?`<img class="tlFoto" src="${form.previa}" alt="">`:''}
     <div class="tlCarB"><button data-tl="salvar" class="tlPri">💾 Salvar</button><button data-tl="cancelar">Cancelar</button></div></div>`;}
   if(x.confirmada_em){cls='';st=`<span class="tlOk">✅ ${esc(vend)} confirmou que recebeu · ${esc(hora(x.confirmada_em))}</span>`;bt='';}
   else if(x.entregue_em){cls='azul';st=`<span class="tlAz">📤 ${esc(vend)} já recebeu o aviso com a foto · ${esc(hora(x.entregue_em))}<br>⏳ Aguardando ${esc(vend)} confirmar que pegou</span>`;bt=`<button data-tl="marcar" data-id="${esc(x.id)}">✏️ Corrigir</button>`;}
   else if(x.recebida_em){cls='amar';st=`<span class="tlAm">📁 Está com você · falta entregar a ${esc(vend)}</span>`;bt=`<button class="tlPri" data-tl="entregar-pastinha" data-id="${esc(x.id)}">📤 Entreguei a ${esc(vend)}</button><button data-tl="marcar" data-id="${esc(x.id)}">✏️ Corrigir</button>`;}
   else{cls='';st=`<span class="tlMut">⏳ Carro na loja · a pastinha ainda não chegou</span>`;bt=`<button class="tlPri" data-tl="marcar" data-id="${esc(x.id)}">📁 A pastinha chegou · marcar</button>`;}
   return cartao(cls,`📁 ${esc(x.modelo)} <small>${esc(x.cor||'')} · ${esc(x.chassi)}</small>`,
    [`Cliente <b>${esc(x.cliente||'—')}</b> · Vendedor <b>${esc(vend)}</b>`,x.recebida_em?`${ck(x.manual,'Manual')} · ${ck(x.nota,'Nota')} · ${ck(x.chave,'Chave reserva')}`:'',x.obs?`Obs: ${esc(x.obs)}`:'',foto,st],bt);}).join('');
 }
 /* ---- modo PLANILHA (PC, tela ≥ 760 px; gerente 21/12: "está ruim de entender") — uma linha por carro, como a planilha dela ---- */
 const largo=()=>window.innerWidth>=760;
 const pill=(t,c)=>`<span class="tlPill ${c}">${t}</span>`;
 function tabela(cab,linhas){return `<div class="tlTabW"><table class="tlTab"><thead><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table></div>`;}
 const tr=(cells,cls='')=>`<tr class="${cls}">${cells.map(c=>`<td>${c??''}</td>`).join('')}</tr>`;
 const dataCurta=st=>esc((st||'').split(/[ ,]/)[0]||'');
 function tCaminho(l){return tabela(['Modelo','Cor','Chassi','Origem','Cliente','Vendedor','Pedido em','Dias'],
  l.map(o=>tr([`<b>${esc(o.model)}</b>`,esc(o.color||''),`<b>${esc(o.chassis)}</b>`,esc(o.origin||'Galpão'),esc(o.client||'—'),esc(primeiro(o.seller)||'—'),dataCurta(o.createdAt),selo(dias(o.createdAtISO))])));}
 function tTroca(l){return tabela(['Placa','Modelo','Cliente','Vendedor','Desde','Dias',''],
  l.map(o=>tr([`<b>${esc(o.plate)}</b>`,esc(/a informar/i.test(o.model||'')?'a informar':o.model),esc(o.client||'—'),esc(primeiro(o.seller)||'—'),dataCurta(o.createdAt),selo(dias(o.createdAtISO)),`<button class="tlMini" data-tl="receber-troca" data-id="${esc(o.remoteId)}">📥 Receber</button>`])));}
 const NOME_GR={'Test-drive':'🔴 TEST DRIVE','Estoque':'⚪ ESTOQUE','Salão':'🔵 SALÃO','Vendido':'🟢 VENDIDOS'};
 function tKm(l){let gAnt=null;return tabela(['Modelo','Cor','Chassi','Classificação','Cliente','Vendedor','Nota da venda',''],
  l.map(c=>{const g=NOME_GR[c.saleClass]||'🟡 SEM CLASSIFICAÇÃO',n=l.filter(x=>(NOME_GR[x.saleClass]||'🟡 SEM CLASSIFICAÇÃO')===g).length,cab=g!==gAnt?`<tr class="grp"><td colspan="8">${g} · ${n}</td></tr>`:'';gAnt=g;return cab+(()=>{const v=VENDAS.get(fim7(c.chassis)),k=c.saleClass||'Sem classificação';
   const kc={'Test-drive':'vm','Salão':'az','Estoque':'cz','Vendido':'vd'}[k]||'am';
   return tr([`<b>${esc(c.model)}</b>`,esc(c.color||''),`<b>${esc(c.chassis)}</b>`,pill(esc(k),kc),esc(v?.cliente||c.client||'—'),esc(primeiro(v?.vendedor||c.seller)||'—'),nf0km(c),
    `<button class="tlMini" data-tl="ficha" data-id="${esc(c.chassis)}">🔎 Ver</button> <button class="tlMini" data-tl="saida" data-id="${esc(c.remoteId)}" data-tipo="novo">🚚 Saída</button>`]);})();}));}
 function tSemi(l){return tabela(['Placa','Modelo','Cor','Origem / cliente','Vendedor','NF de transferência','Doc do seminovo',''],
  l.map(c=>{const nf=nfSemiFeita(c),m=c.malote;return tr([`<b>${esc(c.plate)}</b>`,esc(c.model||''),esc(/a informar/i.test(c.color||'')?'':c.color||''),esc(c.client||c.origin||''),esc(primeiro(c.seller)||'—'),
   (nf?pill('✅ Feita','vd'):pill('⏳ Pendente','am'))+` <button class="tlMini" data-tl="nf" data-id="${esc(c.plate)}">📄 Nota</button>`,
   maloteSit(c),
   `<button class="tlMini" data-tl="ficha" data-id="${esc(c.plate)}">🔎 Ver</button> <button class="tlMini" data-tl="saida" data-id="${esc(c.remoteId)}" data-tipo="seminovo">🚚 Saída</button>`],(c.rastreador==='Sim'||c.rastreador===true)?'rast':'');}));}
 function tPastinhas(l){const ck=ok=>ok?'<span class="tlOk">✅</span>':'<span class="tlRuim">❌</span>';
  return tabela(['Modelo','Chassi','Cliente','Vendedor','Manual','Nota','Chave res.','Foto','Situação',''],
  l.map(x=>{const vend=primeiro(x.vendedor)||'—',mar=!!x.recebida_em;
   if(form&&form.id===x.id)return `<tr class="edit"><td colspan="10">${htmlPastinhas([x])}</td></tr>`;
   let st,bt;
   if(x.confirmada_em){st=pill('✅ '+esc(vend)+' confirmou','vd');bt='';}
   else if(x.entregue_em){st=pill('📤 '+esc(vend)+' avisado · aguardando confirmar','az');bt=`<button class="tlMini" data-tl="marcar" data-id="${esc(x.id)}">✏️ Corrigir</button>`;}
   else if(mar){st=pill('📁 Com você · entregar','am');bt=`<button class="tlMini pri" data-tl="entregar-pastinha" data-id="${esc(x.id)}">📤 Entreguei a ${esc(vend)}</button> <button class="tlMini" data-tl="marcar" data-id="${esc(x.id)}">✏️</button>`;}
   else{st=pill('⏳ Pastinha ainda não chegou','cz');bt=`<button class="tlMini pri" data-tl="marcar" data-id="${esc(x.id)}">📁 A pastinha chegou</button>`;}
   return tr([`<b>${esc(x.modelo)}</b>`,`<b>${esc(x.chassi)}</b>`,esc(x.cliente||'—'),esc(vend),mar?ck(x.manual):'',mar?ck(x.nota):'',mar?ck(x.chave):'',
    x.foto?`<button class="tlMini" data-tl="ver-foto" data-path="${esc(x.foto)}">📷</button>`:'',st+(x.obs?`<br><small>${esc(x.obs)}</small>`:''),bt]);}));}
 /* 📖 Como usar (21/12, gerente: "manual simples para a Tailane… em Libras") — frases curtas + ícones; o VLibras (tradutor oficial
    do governo, vlibras.gov.br) mostra o bonequinho que traduz para Libras o texto que ela tocar. */
 /* 23/12: passos novos (gerente: "já expliquei como eu quero") — recebe com FOTO na hora, envia quando o malote passa */
 const PASSOS=[
  ['👀','Tudo nesta tela','Em cima ficam os 📋 Documentos (o que fazer hoje). Embaixo, o estoque 0 km e seminovo. Allan e Alex recebem os carros: eles aparecem aqui sozinhos.'],
  ['📄','1 · Processo da venda','O vendedor te entregou o processo? No nome do cliente toque em 📥 Recebi o processo → marque os papéis → 📷 tire a foto → Salvar.'],
  ['📁','2 · Pastinha do 0 km','A pastinha (manual, nota, chave reserva) chegou do escritório? Toque em 📁 A pastinha chegou → marque → 📷 foto → Salvar. O vendedor é avisado.'],
  ['🔁','3 · Doc do seminovo','O vendedor te entregou manual, chave reserva e laudo do carro da troca? Toque em 📥 Recebi → marque → 📷 foto → Salvar.'],
  ['📦','O malote passou','O rapaz do malote chegou? Toque em 📦 O malote passou. Tudo que você recebeu já vem marcado → Confirmar → imprima o comprovante e peça a assinatura.'],
  ['🗂','Ver um cliente','Quer ver tudo de um cliente? Toque em 🗂 Ver tudo por venda e toque no nome. Verde = feito. Vermelho = falta.'],
  ['🧾','Nota do seminovo','A nota de transferência aparece no estoque seminovo. Toque em 📄 Nota → Imprimir → entregue ao Alex.'],
  ['📸','Estoque no grupo','Toque em 📸 Foto do estoque → Copiar → cole no grupo do WhatsApp.']];
 function htmlManual(){return `<section class="tlManual"><div class="tlManT"><h2>📖 Como usar</h2><button data-tl="manual">✕ Fechar</button></div>
   <div class="tlManG">${PASSOS.map(([i,t,d],k)=>`<div class="tlPasso"><div class="tlPN">${k+1}</div><div><b>${i} ${t}</b><p>${d}</p></div></div>`).join('')}</div>
   <p class="tlLibras">🤟 <b>Libras:</b> toque no botão azul de Libras (no canto da tela) e depois toque no texto. O bonequinho mostra em Libras.</p></section>`;}
 let vlib=false;function ligarLibras(){if(vlib||!ativo())return;vlib=true;try{
  const w=document.createElement('div');w.setAttribute('vw','');w.className='enabled';w.innerHTML='<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';document.body.appendChild(w);
  const sc=document.createElement('script');sc.src='https://vlibras.gov.br/app/vlibras-plugin.js';sc.onload=()=>{try{new window.VLibras.Widget('https://vlibras.gov.br/app');}catch{}};document.body.appendChild(sc);}catch{}}
 function bloco(id,icone,titulo,n,corpo,extra=''){
  if(secao!=='tudo'&&secao!==id)return '';
  return `<section class="tlBloco" id="tl-${id}"><div class="tlBlocoT"><h2>${icone} ${titulo} <span class="tlN">${n}</span></h2>${extra}</div>${n?(largo()?corpo:`<div class="tlGrade">${corpo}</div>`):`<p class="tlVazio">Nada aqui agora ✓</p>`}</section>`;
 }
 /* ---- 📋 Documentos (23/12): 3 tarefas em ordem + 📦 O malote passou ---- */
 const tit=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
 const dm=iso=>iso?new Date(iso).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'';
 const diasDe=iso=>iso?Math.max(0,Math.floor((Date.now()-new Date(iso).getTime())/864e5)):0;
 function uteis(d){if(!d)return 0;const ini=new Date(String(d).slice(0,10)+'T12:00:00'),h=new Date();h.setHours(12,0,0,0);let n=0;for(const x=new Date(ini);x<h;){x.setDate(x.getDate()+1);if(x<=h&&x.getDay()>0&&x.getDay()<6)n++;}return n;}
 const itensSemi=m=>m?.itens?[['manual','Manual'],['chave','Chave reserva'],['laudo','Laudo']].map(([k,t])=>(m.itens[k]?'✅ ':'❌ ')+t).join(' · '):'';
 function tarefas(){
  const proc=[],semi=[];
  for(const v of DOCS){
   const antes=v.zero_saiu&&v.zero_saiu<'2026-12-22',m=v.malote;   // 0 km já entregue = documentação resolvida ("os antigos esquece")
   if(!v.zero_saiu&&!(v.protocolos||[]).some(p=>!p.cancelado_em))proc.push({v,rec:v.recebido});
   if(!antes&&m&&m.recebido_carro&&m.estado!=='enviado')semi.push({v,m,falta:m.estado!=='entregue'||!m.foto});
  }
  const past=PAST.filter(x=>!x.confirmada_em),chegou=x=>!!(x.entregue_em||x.recebida_em);
  const fazer=proc.filter(x=>!x.rec).length+semi.filter(x=>x.falta).length+past.filter(x=>!chegou(x)).length;
  const malN=proc.filter(x=>x.rec).length+semi.filter(x=>x.m.estado==='entregue').length;
  return {proc,semi,past,chegou,fazer,malN};
 }
 const ln=(cls,nome,sub,dir)=>`<div class="tlLn ${cls}"><div class="tlLnT"><b>${esc(nome)}</b><small>${sub}</small></div><div class="tlLnB">${dir}</div></div>`;
 function htmlDocs(T){
  if(secao!=='tudo'&&secao!=='docs')return '';
  const achaV=v=>casa(v.cliente,v.chassi,v.pedido,v.placa,v.vendedor,v.modelo,v.malote?.placa);
  const fbt=f=>f?` <button class="tlMini" data-tl="pt-foto" data-f="${esc(f)}">📷</button>`:'';
  const P=T.proc.filter(x=>achaV(x.v)).sort((a,b)=>(!!a.rec-!!b.rec)||String(a.v.data_venda).localeCompare(String(b.v.data_venda))).map(({v,rec})=>{
   const sub=`${esc(tit(v.modelo||''))} · ${esc(primeiro(v.vendedor)||'—')} · venda ${esc(dm(v.data_venda?v.data_venda+'T12:00':''))}`;
   if(rec)return ln('ok',tit(v.cliente),sub,`<span class="tlOk">📥 Recebido ${esc(dm(rec.em))}</span><small>espera o 📦 malote</small>${fbt(rec.foto)}`);
   const u=uteis(v.data_venda);
   return ln(u>=2?'ruim':'',tit(v.cliente),sub+(u>=2?` · <span class="tlRuim">${u} dias úteis</span>`:''),`<button class="tlVez" data-tl="rec-proc" data-v="${esc(v.venda_id)}">📥 Recebi o processo</button>`);}).join('');
  const PA=T.past.filter(x=>casa(x.chassi,x.modelo,x.cliente,x.vendedor)).sort((a,b)=>T.chegou(a)-T.chegou(b)).map(x=>{
   if(form&&form.id===x.id)return htmlPastinhas([x]);
   const sub=`${esc(tit(x.modelo||''))} · ${esc(x.chassi||'')} · ${esc(primeiro(x.vendedor)||'—')}`;
   if(T.chegou(x))return ln('ok',tit(x.cliente||'—'),sub+`<br>${x.manual?'✅':'❌'} Manual · ${x.nota?'✅':'❌'} Nota · ${x.chave?'✅':'❌'} Chave reserva`,`<span class="tlAz">⏳ ${esc(primeiro(x.vendedor)||'Vendedor')} ainda não pegou</span>${x.foto?` <button class="tlMini" data-tl="ver-foto" data-path="${esc(x.foto)}">📷</button>`:''} <button class="tlMini" data-tl="marcar" data-id="${esc(x.id)}">✏️ Corrigir</button>`);
   return ln('',tit(x.cliente||'—'),sub,`<button class="tlVez" data-tl="marcar" data-id="${esc(x.id)}">📁 A pastinha chegou</button>`);}).join('');
  const S=T.semi.filter(x=>achaV(x.v)).sort((a,b)=>b.falta-a.falta).map(({v,m,falta})=>{
   const sub=`Placa <b>${esc(m.placa||'')}</b> ${esc(tit(m.modelo||''))} · ${esc(primeiro(v.vendedor)||'—')} · carro chegou ${esc(dm(m.recebido_carro))}`;
   if(!falta)return ln('ok',tit(v.cliente),sub+(m.itens?'<br>'+itensSemi(m):''),`<span class="tlOk">📥 Recebido ${esc(dm(m.entregue_em))}</span><small>espera o 📦 malote</small>${fbt(m.foto)}`);
   const d=diasDe(m.recebido_carro),vm=m.estado==='entregue';
   return ln(d>=3?'ruim':'',tit(v.cliente),sub+(vm?'<br><span class="tlAm">O vendedor marcou que entregou: confira e tire a foto</span>':''),`<button class="tlVez" data-tl="rec-semi" data-id="${esc(m.id)}">📥 Recebi · marcar + foto</button>`);}).join('');
  const col=(n,ic,t,dica,html)=>`<div class="tlCol"><h3><span class="tlColN">${n}</span> ${ic} ${t}</h3><p class="tlColD">${dica}</p>${html||'<p class="tlVazio">Nada para fazer ✓</p>'}</div>`;
  return `<section class="tlBloco tlDocs" id="tl-docs"><div class="tlBlocoT"><h2>📋 Documentos · recebo com foto, envio quando o malote passa</h2></div>
   <div class="tlTar">${col(1,'📄','Processo da venda','Vendedor entrega o processo → 📥 Recebi → marque os papéis + 📷 foto',P)}
   ${col(2,'📁','Pastinha do 0 km','Chega do escritório depois de faturar → 📁 A pastinha chegou → marque + 📷 foto',PA)}
   ${col(3,'🔁','Doc do seminovo','Manual + chave reserva + laudo do carro da troca → 📥 Recebi → marque + 📷 foto',S)}</div>
   <div class="tlMalBar"><button class="tlBig rx" data-tl="malote-passou">📦 O malote passou${T.malN?' · '+T.malN+' para enviar':''}</button><button class="tlBig ve" data-tl="por-venda">🗂 Ver tudo por venda</button></div></section>`;
 }
 function desenhar(){
  const box=document.getElementById('tailApp');if(!box)return;box.dataset.ok='1';
  const D=dados();
  const cam=D.caminho.filter(o=>casa(o.chassis,o.model,o.client,o.seller,o.color));
  const tro=D.troca.filter(o=>casa(o.plate,o.model,o.client,o.seller));
  const km=D.km.filter(c=>{const v=VENDAS.get(fim7(c.chassis));return casa(c.chassis,c.model,c.client,c.seller,c.color,v?.cliente,v?.nf_numero);});
  const semi=D.semi.filter(c=>casa(c.plate,c.model,c.client,c.seller,c.color));
  const nfPend=D.semi.filter(c=>!nfSemiFeita(c)).length,T=tarefas();
  const velho=D.caminho.filter(o=>dias(o.createdAtISO)>=7).length;
  const kmFat=D.km.filter(c=>VENDAS.get(fim7(c.chassis))?.nf_numero).length;
  const tile=(id,ic,n,t,sub,cls='')=>`<button class="tlTile ${cls} ${secao===id?'on':''}" data-tl="secao" data-s="${id}"><span class="tlTileN">${ic} ${n}</span><span class="tlTileT">${t}</span>${sub?`<span class="tlTileS">${sub}</span>`:''}</button>`;
  const dt=new Date(Date.now()-3*3600e3),DS=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  box.innerHTML=`${previa()?`<div class="tlPrevia">👁 <b>Prévia da tela da Tailane</b> — só você está vendo. Ela ainda não tem login. <button data-tl="sair-previa">✕ Sair da prévia</button></div>`:''}
   ${aviso?`<div class="tlAviso ${aviso.tipo}"><span>${esc(aviso.txt)}</span><button data-tl="fecha-aviso">OK, entendi</button></div>`:''}
   <div class="tlTopo"><div><h1>Olá, Tailane 👋</h1><p>${DS[dt.getUTCDay()]}, ${String(dt.getUTCDate()).padStart(2,'0')}/${String(dt.getUTCMonth()+1).padStart(2,'0')} · Estoque, pedidos ao galpão e recebimento</p></div>
    <div class="tlAcoes"><button class="tlBig az" data-tl="pedir">📦 Pedir carro ao galpão</button><button class="tlBig vd" data-tl="receber">📥 Receber carro</button><button class="tlBig cz" data-tl="saida-geral">🚚 Saída / transferência</button><button class="tlBig rx" data-tl="foto-estoque">📸 Foto do estoque para o grupo</button><button class="tlBig lj" data-tl="manual">📖 Como usar</button></div></div>
   ${manual?htmlManual():''}
   <div class="tlTiles">
    ${tile('tudo','📋','','Ver tudo','')}
    ${tile('docs','📋',T.fazer,'Documentos',[T.fazer?T.fazer+' para receber':'',T.malN?T.malN+' para o malote':''].filter(Boolean).join(' · ')||'em dia ✓',T.fazer?'amar':'')}
    ${tile('caminho','📦',D.caminho.length,'A caminho do galpão',velho?`🚨 ${velho} com 7+ dias`:'',velho?'ruim':'')}
    ${tile('km','🚗',D.km.length,'0 km na loja',`${kmFat} faturado${kmFat===1?'':'s'}`)}
    ${tile('semi','🚙',D.semi.length,'Seminovos na loja',nfPend?`⏳ ${nfPend} NF pendente${nfPend>1?'s':''}`:'NF em dia ✓',nfPend?'amar':'')}
   </div>
   <div class="tlBusca"><input id="tlBusca" placeholder="🔎 Procurar: chassi, placa, cliente, modelo…" value="${esc(busca)}" autocomplete="off">${busca?'<button data-tl="limpa">✕ Limpar</button>':''}</div>
   ${htmlDocs(T)}
   ${bloco('caminho','📦','Pedidos ao galpão · a caminho',cam.length,(largo()?tCaminho(cam):htmlCaminho(cam)),'<button class="tlMini" data-tl="pedir">📄 PDF para o escritório / pedir</button>')}
   ${bloco('km','🚗','Estoque 0 km · na loja',km.length,(largo()?tKm(km):htmlKm(km)))}
   ${bloco('semi','🚙','Estoque seminovo · na loja',semi.length,(largo()?tSemi(semi):htmlSemi(semi)))}`;
  pintarFotos();
 }
 function pintarFotos(){document.querySelectorAll('#tailApp img[data-foto]:not([src])').forEach(async im=>{try{im.src=await urlFoto(im.dataset.foto);}catch{im.remove();}});}
 function avisar(txt,tipo='ok'){aviso={txt,tipo};desenhar();window.scrollTo({top:0,behavior:'smooth'});}
 async function signNota(path){const j=await req('/storage/v1/object/sign/azz-nex-vendas-notas/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:{expiresIn:900}});return AZZ_CONFIG.url+'/storage/v1'+(j.signedURL||j.signedUrl);}
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('#tailApp [data-tl]');if(!b)return;const a=b.dataset.tl,id=b.dataset.id;
  if(a==='secao'){secao=secao===b.dataset.s?'tudo':b.dataset.s;desenhar();document.getElementById('tl-'+(secao==='tudo'?'docs':secao))?.scrollIntoView({behavior:'smooth',block:'start'});return;}
  if(a==='limpa'){busca='';desenhar();return;}
  if(a==='fecha-aviso'){aviso=null;desenhar();return;}
  if(a==='sair-previa'){sessionStorage.removeItem('azz-ver-tailane');history.replaceState(null,'',location.pathname+location.search.replace(/[?&]ver=tailane\b/,'').replace(/^&/,'?'));go('inicio');return;}
  if(a==='protocolo')return window.AzzProtocolo?.abrir();
  if(a==='manual'){manual=!manual;if(!manual)try{localStorage.setItem('azz-tailane-manual-v2','1');}catch{}desenhar();if(manual)window.scrollTo({top:0,behavior:'smooth'});return;}
  if(a==='foto-estoque')return window.AzzEstoqueFoto?.abrir();
  if(a==='pedir')return go('pedidos');
  if(a==='receber')return go('receber');
  if(a==='saida-geral')return go('saida');
  if(a==='saida'){if(window.AzzSaida?.abrirCarro)return AzzSaida.abrirCarro(id,b.dataset.tipo);return go('saida');}
  if(a==='ficha'){try{AzzCompact.vehicle(id);}catch{go('estoque');}return;}
  if(a==='nf'){try{AzzNF.open(id);}catch{go('estoque');}return;}
  if(a==='receber-troca'){const o=(db.vuOrders||[]).find(x=>x.remoteId===id);if(window.AzzTroca?.receber&&o)return AzzTroca.receber(o.plate);return go('receber');}
  if(a==='nf-venda'){const w=window.open('','_blank');try{const u=await signNota(b.dataset.path);if(w)w.location=u;else location.href=u;}catch(e){w?.close();avisar('Não consegui abrir a nota: '+e.message,'erro');}return;}
  if(a==='marcar'){const x=PAST.find(p=>p.id===id);form={id,manual:!!x?.manual,nota:!!x?.nota,chave:!!x?.chave,obs:x?.obs||'',arquivo:null,previa:null};desenhar();return;}
  if(a==='tog'&&form){form[b.dataset.k]=!form[b.dataset.k];desenhar();return;}
  if(a==='cancelar'){form=null;desenhar();return;}
  if(a==='ver-foto'){const w=window.open('','_blank');try{const u=await urlFoto(b.dataset.path);if(w)w.location=u;else location.href=u;}catch(e){w?.close();avisar('Não abriu a foto: '+e.message,'erro');}return;}
  if(a==='salvar'&&form){const x=PAST.find(p=>p.id===form.id);if(!form.arquivo&&!x?.foto){avisar('Falta a 📷 foto da pastinha. Tire a foto e toque em Salvar de novo.','erro');return;}
   b.disabled=true;b.textContent='Salvando…';try{let path=null;if(form.arquivo)path=await enviarFoto(form.id,form.arquivo);
    await rpc('azz_pastinha_salvar',{p_veiculo:form.id,p_manual:!!form.manual,p_nota:!!form.nota,p_chave:!!form.chave,p_obs:form.obs||null,p_foto:path});
    const falta=[!form.manual&&'manual',!form.nota&&'nota',!form.chave&&'chave reserva'].filter(Boolean);form=null;await carregarPastinhas(true);
    const vx=primeiro(x?.vendedor)||'O vendedor';avisar((falta.length?'✅ Pastinha salva. Atenção: falta '+falta.join(', ')+'. ':'✅ Pastinha salva. ')+vx+' já recebeu o aviso com a foto.');}
   catch(e){b.disabled=false;b.textContent='💾 Salvar';avisar('Não salvou: '+e.message,'erro');}return;}
  if(a==='entregar-pastinha'||a==='desfazer-pastinha'){const x=PAST.find(p=>p.id===id),v=primeiro(x?.vendedor)||'o vendedor',des=a==='desfazer-pastinha';
   b.disabled=true;try{await rpc('azz_pastinha_entregar',{p_veiculo:id,p_desfazer:des});await carregarPastinhas(true);avisar(des?'Entrega desfeita.':'📤 Entrega registrada. Agora '+v+' confirma na tela dele que recebeu.');}catch(e){b.disabled=false;avisar('Não deu certo: '+e.message,'erro');}return;}
  if(a==='malote-passou'){window.AzzProtocolo?.malote?.();return;}
  if(a==='por-venda'){window.AzzProtocolo?.abrir?.('venda');return;}
  if(a==='pt-foto'){window.AzzProtocolo?.verFoto?.(b.dataset.f);return;}
  if(a==='rec-proc'){window.AzzProtocolo?.receberProcesso?.(b.dataset.v);return;}
  if(a==='rec-semi'){const v=DOCS.find(x=>x.malote?.id===id),m=v?.malote;   // 23/12: formulário na tela (itens + foto), sem aviso do navegador
   try{const r=await window.AzzProtocolo.receberSeminovo(id,m?.placa,{cliente:v?.cliente,vendedor:v?.vendedor,itens:m?.itens});
    const c=(db.cars||[]).find(x=>x.remoteId===id);if(c)c.malote='entregue';
    avisar('✅ Doc do seminovo '+(m?.placa||'')+' recebido com foto.'+(r?.falta?.length?' Atenção: não veio '+r.falta.join(', ')+'.':'')+' Vai no 📦 malote quando o rapaz passar.');carregarDocs(true);}catch{}return;}
 });
 document.addEventListener('input',ev=>{if(form&&ev.target.closest?.('#tailApp')&&ev.target.dataset.campo==='obs')form.obs=ev.target.value;});
 document.addEventListener('change',ev=>{if(!form||!ev.target.closest?.('#tailApp')||ev.target.dataset.campo!=='foto')return;const f=ev.target.files?.[0];if(!f)return;form.arquivo=f;try{if(form.previa)URL.revokeObjectURL(form.previa);form.previa=URL.createObjectURL(f);}catch{}desenhar();});
 document.addEventListener('input',ev=>{if(ev.target.id!=='tlBusca')return;busca=ev.target.value;const pos=ev.target.selectionStart;desenhar();const i=document.getElementById('tlBusca');if(i){i.focus();try{i.setSelectionRange(pos,pos);}catch{}}});
 const CSS=`.tlPrevia{background:#1e3a8a;color:#fff;border-radius:14px;padding:12px 16px;margin-bottom:12px;font-size:16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}.tlPrevia button{margin-left:auto;border:2px solid #fff;background:transparent;color:#fff;border-radius:10px;padding:8px 14px;font-weight:800;cursor:pointer}
 .tlAviso{position:sticky;top:6px;z-index:6;display:flex;gap:12px;align-items:center;border-radius:14px;padding:14px 16px;margin-bottom:12px;font-size:18px;font-weight:800;background:#dcfce7;color:#14532d;border:3px solid #16a34a}.tlAviso.erro{background:#fee2e2;color:#7f1d1d;border-color:#dc2626}.tlAviso button{margin-left:auto;border:0;background:#0b1b2e;color:#fff;border-radius:10px;padding:10px 16px;font-weight:800;font-size:16px;cursor:pointer}
 #tailApp{font-size:16px;color:#0b1b2e;width:100%;max-width:none;margin:0;padding:4px 0 40px}.tlBig.rx{background:#7c3aed}.tlTopo{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:12px}.tlTopo h1{margin:0;font-size:28px}.tlTopo p{margin:2px 0 0;color:#475569;font-size:16px}
 .tlAcoes{display:flex;flex-wrap:wrap;gap:8px}.tlBig{min-height:56px;padding:0 18px;border:0;border-radius:14px;color:#fff;font-size:17px;font-weight:800;cursor:pointer}.tlBig.az{background:#2563eb}.tlBig.vd{background:#059669}.tlBig.cz{background:#334155}
 .tlTiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin-bottom:12px}.tlTile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;background:#fff;border:2px solid #d5dbe3;border-radius:14px;padding:12px;cursor:pointer;font:inherit;color:inherit}
 .tlTile.on{border-color:#0b1b2e;box-shadow:0 0 0 2px #0b1b2e inset}.tlTile.amar{background:#fffbeb;border-color:#f59e0b}.tlTile.ruim{background:#fef2f2;border-color:#dc2626}.tlTileN{font-size:26px;font-weight:900}.tlTileT{font-weight:800}.tlTileS{font-size:14px;color:#475569}
 .tlBusca{display:flex;gap:8px;margin-bottom:12px}.tlBusca input{flex:1;min-height:50px;border:2px solid #94a3b8;border-radius:12px;padding:0 14px;font-size:17px}.tlBusca button{border:0;background:#e2e8f0;border-radius:12px;padding:0 14px;font-weight:800;cursor:pointer}
 .tlBloco{background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:12px;margin-bottom:12px;scroll-margin-top:70px}.tlBlocoT{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.tlBlocoT h2{margin:0 0 8px;font-size:20px}.tlN{display:inline-block;min-width:30px;text-align:center;background:#0b1b2e;color:#fff;border-radius:999px;padding:1px 9px;font-size:16px}
 .tlGrade{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}.tlCar{background:#fff;border:2px solid #e2e8f0;border-left:8px solid #16a34a;border-radius:12px;padding:10px 12px}.tlCar.amar{border-left-color:#f59e0b}.tlCar.ruim{border-left-color:#dc2626;background:#fff7f7}
 .tlCarT{font-size:18px;font-weight:900;margin-bottom:4px}.tlCarT small{font-weight:700;color:#475569;font-size:15px}.tlCarL{margin:3px 0;line-height:1.35}.tlCarB{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.tlCarB button{min-height:44px;border:2px solid #0b1b2e;background:#fff;border-radius:10px;padding:0 12px;font-weight:800;font-size:15px;cursor:pointer}
 .tlMini{border:1px solid #94a3b8;background:#fff;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer;font-size:14px}.tlOk{color:#15803d;font-weight:800}.tlAm{color:#b45309;font-weight:800}.tlRuim{color:#b91c1c;font-weight:800}.tlMut{color:#64748b}.tlTag{background:#e2e8f0;border-radius:8px;padding:1px 8px;font-weight:700}
 .tlDias{display:inline-block;border-radius:8px;padding:1px 8px;font-weight:800;font-size:14px}.tlDias.g{background:#dcfce7;color:#14532d}.tlDias.a{background:#fef3c7;color:#92400e}.tlDias.v{background:#fee2e2;color:#991b1b}.tlVazio{color:#15803d;font-weight:700;margin:4px 0}.tlBig.lj{background:#ea580c}.tlBig.ve{background:#0f766e}
 .tlManual{background:#fff7ed;border:3px solid #ea580c;border-radius:16px;padding:14px;margin-bottom:14px}.tlManT{display:flex;align-items:center;justify-content:space-between}.tlManT h2{margin:0 0 8px;font-size:24px}
 #tailApp .tlManT button{border:0;background:#0b1b2e!important;color:#fff!important;border-radius:10px;padding:10px 16px;font-weight:800;font-size:16px;cursor:pointer;width:auto!important}
 .tlManG{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}.tlPasso{display:flex;gap:12px;background:#fff;border-radius:12px;padding:12px;border:1px solid #fed7aa}
 .tlPN{flex:0 0 40px;height:40px;border-radius:50%;background:#ea580c;color:#fff;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center}.tlPasso b{font-size:18px}.tlPasso p{margin:4px 0 0;font-size:17px;line-height:1.4}
 .tlLibras{margin:10px 0 0;font-size:17px;background:#dbeafe;border-radius:10px;padding:10px}
 .tlTabW{overflow-x:auto;background:#fff;border:1px solid #cbd5e1;border-radius:10px}.tlTab{width:100%;border-collapse:collapse;font-size:15px}
 .tlTab th{position:sticky;top:0;background:#e2e8f0;color:#0b1b2e;text-align:left;font-size:13px;text-transform:uppercase;letter-spacing:.02em;padding:8px 10px;border-bottom:2px solid #94a3b8;white-space:nowrap}
 .tlTab td{padding:7px 10px;border-bottom:1px solid #e2e8f0;vertical-align:middle}.tlTab tbody tr:nth-child(even){background:#f8fafc}.tlTab tbody tr:hover{background:#eef6ff}
 .tlTab tr.rast td{background:#fef2f2}.tlTab tr.grp td{background:#0b1b2e!important;color:#fff;font-weight:900;font-size:14px;letter-spacing:.04em;padding:6px 10px}.tlTab tr.edit td{background:#eff6ff;padding:10px}.tlTab td:last-child{white-space:nowrap;text-align:right}
 .tlPill{display:inline-block;border-radius:999px;padding:2px 10px;font-weight:800;font-size:13px;white-space:nowrap}.tlPill.vd{background:#dcfce7;color:#14532d}.tlPill.am{background:#fef3c7;color:#92400e}.tlPill.az{background:#dbeafe;color:#1e3a8a}.tlPill.vm{background:#fee2e2;color:#991b1b}.tlPill.cz{background:#e2e8f0;color:#334155}
 #tailApp .tlMini.pri{background:#2563eb!important;color:#fff!important;border-color:#2563eb}.tlCar.azul{border-left-color:#0e7490}.tlCar.edit{border:3px solid #2563eb;grid-column:1/-1}.tlAz{color:#0e7490;font-weight:800}.tlFoto{display:block;max-width:100%;max-height:180px;border-radius:10px;margin:6px 0;cursor:pointer;object-fit:cover}.tlTog{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.tlObs{width:100%;min-height:44px;border:2px solid #94a3b8;border-radius:10px;padding:0 10px;font-size:16px;box-sizing:border-box}
 #tailApp .tlTog button{min-height:54px;padding:0 16px;border:2px solid #94a3b8!important;border-radius:12px;font-size:17px;font-weight:800;background:#fff!important;color:#0b1b2e!important;width:auto!important;cursor:pointer}#tailApp .tlTog button.on{background:#dcfce7!important;border-color:#16a34a!important}#tailApp .tlCarB button.tlPri{background:#2563eb!important;color:#fff!important;border-color:#2563eb!important}
 #tailApp .tlTar{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}.tlCol{background:#fff;border:2px solid #cbd5e1;border-radius:14px;padding:12px}
 .tlCol h3{margin:0 0 2px;font-size:19px;display:flex;align-items:center;gap:6px}.tlColN{display:inline-flex;width:30px;height:30px;border-radius:50%;background:#0b1b2e;color:#fff;align-items:center;justify-content:center;font-size:16px}.tlColD{margin:0 0 8px;color:#475569;font-size:14px}
 .tlLn{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:2px solid #e2e8f0;border-left:8px solid #f59e0b;border-radius:12px;padding:8px 10px;margin:6px 0;background:#fff}.tlLn.ok{border-left-color:#16a34a;background:#f8fffa}.tlLn.ruim{border-left-color:#dc2626;background:#fff7f7}
 .tlLnT{display:flex;flex-direction:column;min-width:0;flex:1 1 180px}.tlLnT b{font-size:17px}.tlLnT small{color:#475569;font-size:14px;line-height:1.35}.tlLnB{display:flex;flex-direction:column;align-items:flex-end;gap:4px;text-align:right}.tlLnB small{color:#475569}
 #tailApp .tlVez{min-height:52px;padding:0 16px;border:0;border-radius:12px;background:#2563eb!important;color:#fff!important;font-size:16px;font-weight:900;cursor:pointer;width:auto!important}#tailApp .tlLn.ruim .tlVez{background:#dc2626!important}
 .tlMalBar{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}.tlDocs{background:#f5f3ff;border-color:#c4b5fd}
 #tailApp .tlCarB button,#tailApp .tlMini,#tailApp .tlBusca button{color:#0b1b2e!important;background:#fff!important;width:auto!important}#tailApp .tlBusca button{background:#e2e8f0!important}#tailApp .tlTile{color:#0b1b2e!important;width:auto!important}#tailApp .tlAviso button{color:#fff!important;background:#0b1b2e!important;width:auto!important}#tailApp .tlPrevia button{color:#fff!important;background:transparent!important;width:auto!important}`;
 function vigiar(){const box=document.getElementById('tailApp');if(box&&!box.dataset.ok){desenhar();carregarVendas();carregarPastinhas(true);carregarDocs(true);ligarLibras();window.AzzProtocolo?.contar();}}
 function iniciar(){
  if(/[?&]ver=tailane\b/.test(location.search))sessionStorage.setItem('azz-ver-tailane','1');
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  new MutationObserver(vigiar).observe(document.body,{childList:true,subtree:true});vigiar();
  setInterval(()=>{if(!document.hidden&&document.getElementById('tailApp')&&document.activeElement?.id!=='tlBusca'&&!form){desenhar();carregarVendas();carregarPastinhas();carregarDocs();}},60000);
  setInterval(()=>{if(!document.hidden&&document.getElementById('tailApp'))window.AzzProtocolo?.contar();},300000);
  // os dados do painel chegam depois da tela: redesenha quando mudam (sem piscar a busca)
  let sig='';setInterval(()=>{if(document.hidden||!document.getElementById('tailApp')||typeof db==='undefined')return;
   const n=[...(db.cars||[]),...(db.orders||[]),...(db.vuOrders||[])].reduce((t,x)=>t+(+x.remoteVersion||0)+(x.status==='recebido'?7:1),0);
   const k=(db.cars||[]).length+'/'+(db.orders||[]).length+'/'+(db.vuOrders||[]).length+'/'+n;
   if(k!==sig){sig=k;if(document.activeElement?.id!=='tlBusca'&&!form)desenhar();}},2000);
 }
 let _lg=null;window.addEventListener('resize',()=>{const l=largo();if(l!==_lg){_lg=l;if(!form)desenhar();}});
 window.AzzTailane={ativo,previa,desenhar};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',iniciar):iniciar();
})();
